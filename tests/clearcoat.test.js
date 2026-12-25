import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";
import { preview } from "../tools/preview.js";

let model, server, url, browser;
before(async () => {
  const { outputFiles } = await build({
    entryPoints: ["site/clearcoat/paint.ts"],
    bundle: true,
    write: false,
    format: "esm",
  });
  model = await import(
    "data:text/javascript;base64," +
      Buffer.from(outputFiles[0].contents).toString("base64")
  );
  ({ server, url } = await preview());
  browser = await chromium.launch({ channel: "chromium" });
});
after(async () => {
  await browser?.close();
  server?.close();
});

const PANELS = 10;
// The pad works by time under pressure, so move at the speed of a hand.
async function stroke(page, [x1, y1], [x2, y2]) {
  await page.mouse.move(x1, y1);
  await page.mouse.down();
  for (let i = 1; i <= 30; i++) {
    await page.mouse.move(x1 + ((x2 - x1) * i) / 30, y1 + ((y2 - y1) * i) / 30);
    await page.waitForTimeout(16);
  }
}
function finish(job, choose) {
  const paint = model.createPaint(job);
  for (let panel = 0; panel < PANELS; panel++)
    for (const pad of choose(paint.resprayed[panel]))
      for (const cell of model.route(panel)) paint.work(cell, pad, 1);
  return { paint, result: model.verdict(paint.report()) };
}

test("a careful job passes on every car and cutting everything does not", () => {
  assert.equal(model.jobs.length, 3);
  for (const job of model.jobs) {
    assert.equal(finish(job, () => []).result.stamp, "Not yet");
    assert.equal(
      finish(job, (thin) => [thin ? "polish" : "cut", "finish"]).result.stamp,
      "Show finish",
      job.id,
    );
    assert.equal(
      finish(job, () => ["cut", "finish"]).result.stamp,
      "Too thin",
      job.id,
    );
  }
});

test("a resprayed panel reads thickest and holds the least clear", () => {
  for (const job of model.jobs) {
    const paint = model.createPaint(job);
    const all = Array.from({ length: PANELS }, (_, i) => i);
    const thin = all.filter((i) => paint.resprayed[i]);
    const stock = all.filter((i) => !paint.resprayed[i]);
    assert.ok(thin.length);
    const clear = (i) => paint.layers(i)[0].depth;
    assert.ok(
      Math.min(...thin.map(paint.total)) > Math.max(...stock.map(paint.total)),
    );
    assert.ok(Math.max(...thin.map(clear)) < Math.min(...stock.map(clear)));
  }
});

test("clear coat never grows back and a burn stays a burn", () => {
  const paint = model.createPaint(model.jobs[0]);
  const cell = model.route(1)[900];
  let last = paint.clearAt(cell);
  for (const pad of ["cut", "polish", "finish", "cut"]) {
    paint.work(cell, pad, 1);
    assert.ok(paint.clearAt(cell) < last);
    last = paint.clearAt(cell);
  }
  paint.work(cell, "cut", 40);
  assert.equal(paint.clearAt(cell), 0);
  paint.work(cell, "finish", 5);
  assert.ok(paint.burned(cell));
  assert.equal(model.verdict(paint.report()).stamp, "Respray");
});

async function bay(t, options = {}) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 960 },
    reducedMotion: "reduce",
    ...options,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(6000);
  await page.goto(url + "?theme=pop#clearcoat");
  const canvas = page.locator(".cc-stage canvas");
  await canvas.waitFor();
  return {
    page,
    canvas,
    button: (name) => page.getByRole("button", { name, exact: true }),
    tool: (name) =>
      page
        .getByRole("group", { name: "Tool" })
        .getByRole("button", { name: new RegExp("^" + name) }),
    panel: (name) =>
      page
        .getByRole("group", { name: "Panels" })
        .getByRole("button", { name: new RegExp("^" + name) }),
    gloss: async () =>
      parseFloat(
        await page
          .getByRole("meter", { name: "Gloss" })
          .getAttribute("aria-valuetext"),
      ),
    // Car units to page pixels, on a stage showing the whole car.
    point: async (x, y) => {
      const box = await canvas.boundingBox();
      return [box.x + (x / 1000) * box.width, box.y + (y / 440) * box.height];
    },
  };
}

test("the whole job works from the keyboard, ending in a pass", async (t) => {
  const { page, button, tool, panel } = await bay(t);
  const press = async (control, key = "Enter") => {
    await control.focus();
    await page.keyboard.press(key);
  };
  await press(panel("Trunk"));
  assert.match(await page.locator(".cc-coach").innerText(), /second paint job/);
  await press(button("Sound trunk · 3 left"));
  assert.match(await page.locator(".cc-coach").innerText(), /painted twice/);
  await press(tool("Cut"));
  for (const name of [
    "Nose",
    "Hood",
    "Right fender",
    "Left fender",
    "Right door",
    "Left door",
    "Roof",
    "Right quarter",
    "Left quarter",
  ]) {
    await press(panel(name), "Space");
    await press(button("Cut " + name.toLowerCase()));
  }
  await press(panel("Trunk"));
  await press(tool("Polish"));
  await press(button("Polish trunk"));
  await press(tool("Finish"));
  await press(button("Finish whole car"));
  await press(button("Hand over"));
  const sheet = page.getByRole("dialog", { name: "Handover sheet" });
  assert.match(await sheet.innerText(), /show finish/i);
  assert.match(await sheet.innerText(), /Trunk · resprayed/);
  await press(button("Next car"));
  assert.equal(
    await page.getByRole("combobox", { name: "Car" }).inputValue(),
    "find",
  );
});

test("dragging polishes only what the pad touches, and lingering burns through", async (t) => {
  const { page, tool, panel, gloss, point } = await bay(t);
  const start = await gloss();
  const roof = await panel("Roof").innerText();
  await tool("Polish").click();
  await stroke(page, await point(180, 200), await point(300, 200));
  await page.mouse.up();
  await page.waitForFunction(
    (n) =>
      parseFloat(
        document.querySelector(".cc-scale").getAttribute("aria-valuetext"),
      ) > n,
    start,
  );
  assert.equal((await panel("Roof").innerText()).at(-1), roof.at(-1));
  await tool("Cut").click();
  await page.mouse.move(...(await point(230, 280)));
  await page.mouse.down();
  await page.getByText(/through the clear on the hood/).waitFor();
  await page.mouse.up();
  assert.match(await panel("Hood").innerText(), /Burned/);
  assert.equal(await page.locator(".cc-burn").count(), 1);
});

test("soundings run out, comparison has a slider and starting over resets", async (t) => {
  const { page, button, tool, panel, gloss } = await bay(t);
  const start = await gloss();
  for (const [i, name] of ["Nose", "Roof", "Left door"].entries()) {
    await panel(name).click();
    await button(`Sound ${name.toLowerCase()} · ${3 - i} left`).click();
  }
  await panel("Trunk").click();
  assert.ok(await button("Sound trunk · 0 left").isDisabled());
  await tool("Polish").click();
  await button("Polish whole car").click();
  await page.waitForFunction(
    (n) =>
      parseFloat(
        document.querySelector(".cc-scale").getAttribute("aria-valuetext"),
      ) > n,
    start,
  );
  await button("Compare").click();
  const slider = page.getByRole("slider", {
    name: "Before and after position",
  });
  await slider.press("Home");
  assert.equal(await slider.getAttribute("aria-valuetext"), "0% before");
  await button("Compare").click();
  assert.equal(await slider.count(), 0);
  await button("Start over").click();
  assert.equal(await gloss(), start);
});

test("the machine pass animates, can be stopped and keeps its progress", async (t) => {
  const { button, tool, gloss } = await bay(t, {
    reducedMotion: "no-preference",
  });
  const start = await gloss();
  await tool("Cut").click();
  await button("Cut whole car").click();
  await new Promise((resolve) => setTimeout(resolve, 500));
  await button("Stop").click();
  await button("Cut whole car").waitFor();
  const stopped = await gloss();
  assert.ok(stopped > start, stopped + " after " + start);
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(await gloss(), stopped);
});

test("a phone stroke stays put, and the handover sheet is accessible", async (t) => {
  const { page, button, tool, canvas, gloss } = await bay(t, {
    viewport: { width: 320, height: 720 },
    isMobile: true,
    hasTouch: true,
  });
  const start = await gloss();
  await tool("Cut").tap();
  await canvas.scrollIntoViewIfNeeded();
  const frame = () =>
    page.locator(".cc-stage > svg").first().getAttribute("viewBox");
  const box = await canvas.boundingBox();
  const from = await frame();
  const middle = box.y + box.height / 2;
  await stroke(page, [box.x + 60, middle], [box.x + box.width - 20, middle]);
  assert.equal(await frame(), from);
  await page.mouse.up();
  await page.waitForFunction(
    (n) =>
      parseFloat(
        document.querySelector(".cc-scale").getAttribute("aria-valuetext"),
      ) > n,
    start,
  );
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  );
  // The small map reaches panels that are off the zoomed stage.
  await page.locator(".cc-map [data-panel]").last().tap();
  assert.match(await page.locator(".cc-coach").innerText(), /^Trunk reads/);
  await page.waitForFunction(
    (old) =>
      document.querySelector(".cc-stage > svg").getAttribute("viewBox") !== old,
    from,
  );
  await button("Hand over").tap();
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const issues = await page.evaluate(async () =>
    (await window.axe.run(document)).violations.map(
      (v) => v.id + " " + v.nodes[0].target.join(" "),
    ),
  );
  assert.deepEqual(
    issues.filter((i) => !i.startsWith("region")),
    [],
  );
});

test("meeting the brief stamps the car once, and only when it passes", async (t) => {
  const { page, button, tool, panel } = await bay(t);
  const stamp = page.locator(".cc-won");
  await tool("Polish").click();
  await button("Polish whole car").click();
  await button("Polish whole car").click();
  assert.equal(await stamp.count(), 0);
  await tool("Finish").click();
  await button("Finish whole car").click();
  await stamp.waitFor({ state: "attached" });
  assert.match(await page.locator(".cc-coach").innerText(), /^Show finish/);
  await panel("Trunk").click();
  await tool("Cut").click();
  await button("Cut trunk").click();
  assert.equal(await stamp.count(), 0);
});

// Clearcoat redesign: the comparison needs the whole car, even from a zoomed panel.
test("phone comparison shows both ends and restores the selected panel", async (t) => {
  const { page, button } = await bay(t, {
    viewport: { width: 390, height: 844 },
  });
  const frame = page.locator(".cc-stage > svg").first();
  const initial = await frame.getAttribute("viewBox");
  await button("Compare").click();
  await page.waitForFunction(
    () =>
      document.querySelector(".cc-stage > svg").viewBox.baseVal.width === 1000,
  );
  await button("Compare").click();
  await page.waitForFunction(
    (expected) =>
      document.querySelector(".cc-stage > svg").getAttribute("viewBox") ===
      expected,
    initial,
  );
});

// On a phone, switching the motor on should give immediate audible feedback.
test("motor sound previews on tap, idles quietly and plays on a pass", async (t) => {
  const { page, button, tool } = await bay(t, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await page.evaluate(() => {
    // Sample actual Web Audio output without depending on a physical speaker.
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (target, ...args) {
      if (target === this.context.destination) {
        const meter = this.context.createAnalyser();
        connect.call(this, meter);
        const samples = new Float32Array(meter.fftSize);
        window.motorContext = this.context;
        window.peak = () => {
          meter.getFloatTimeDomainData(samples);
          return Math.max(...samples);
        };
      }
      return connect.call(this, target, ...args);
    };
  });
  const toggle = page.getByRole("switch", { name: "Motor sound" });
  const audible = () =>
    page.waitForFunction(() => window.peak?.() > 0.01, null, { timeout: 2000 });
  const quiet = () => page.waitForFunction(() => window.peak() < 0.001);
  await toggle.tap();
  await audible();
  await quiet();
  await tool("Polish").tap();
  await button("Polish hood").tap();
  await audible();
  await toggle.tap();
  // A closed analyser retains its last buffer. Check the output device itself.
  await page.waitForFunction(() => window.motorContext.state === "closed");
});

// Keep the simulator out of Components and the catalogue out of Clearcoat.
test("each lazy route loads only its own example bundle on a direct visit", async (t) => {
  for (const [route, selector, bundle] of [
    ["components", ".example", "catalogue.js"],
    ["clearcoat", ".cc-stage canvas", "clearcoat.js"],
  ]) {
    const page = await browser.newPage();
    t.after(() => page.close());
    const requests = [];
    page.on("request", (request) => {
      const file = new URL(request.url()).pathname.slice(1);
      if (file === "catalogue.js" || file === "clearcoat.js")
        requests.push(file);
    });
    await page.goto(url + "#" + route);
    await page.locator(selector).first().waitFor();
    assert.deepEqual(requests, [bundle], route);
  }
});
