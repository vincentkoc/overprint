import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { preview } from "../tools/preview.js";

let server, url, browser;
before(async () => {
  ({ server, url } = await preview());
  browser = process.env.WEBKIT_PATH
    ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
    : await chromium.launch({ channel: "chromium" });
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function papers(t, width = 390, query = "", height = 844) {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 600,
    hasTouch: width < 600,
    reducedMotion: "reduce",
  });
  t.after(() => p.close());
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, []));
  p.setDefaultTimeout(6000);
  await p.goto(url + query + "#papers");
  await p.getByRole("heading", { name: "Papers." }).waitFor();
  const proofRef = p.locator(".papers-ref");
  return {
    p,
    button: (name) => p.getByRole("button", { name, exact: true }),
    warning: () => p.getByRole("button", { name: /Undefined reference/ }),
    badge: () => p.locator(".papers-checks .op-badge").innerText(),
    announced: () =>
      p.locator(".papers > .op-sr-only[role=status]").innerText(),
    log: () => p.getByRole("log", { name: "Proof log" }).innerText(),
    line: (n) =>
      p.getByRole("list", { name: "note.tex" }).locator(`li[data-line="${n}"]`),
    reference: async () => [
      await proofRef.getAttribute("data-ref"),
      (await proofRef.innerText()).split("\n")[0].trim(),
    ],
    focused: () =>
      p.evaluate(() => {
        const el = document.activeElement;
        return (
          el.dataset.line ||
          el.className.split(" ").find((c) => c.startsWith("papers")) ||
          el.textContent.trim()
        );
      }),
    fits: async (at) =>
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
        at,
      ),
  };
}

test("following the warning, applying the correction and refreshing resolves the reference, and Reset restores it", async (t) => {
  const b = await papers(t);
  const { p, button } = b;
  assert.equal(await p.title(), "Papers · Overprint");
  assert.match(
    await p.locator(".papers").innerText(),
    /simulation with fixed examples\. It does not run TeX, upload, fetch or save/,
  );
  assert.equal(await b.badge(), "1 warning");
  assert.deepEqual(await b.reference(), ["unresolved", "??"]);
  assert.match(await b.log(), /Reference `tab:drying' on page 1 undefined/);
  assert.equal(await p.locator(".papers-trim").count(), 4);
  assert.equal(
    await p.getByRole("table").filter({ hasText: "Coated art" }).count(),
    1,
  );
  await b.fits("opening");

  await b.warning().tap();
  assert.equal(await b.focused(), "13");
  assert.match(await b.line(13).innerText(), /\\ref\{tab:drying\}/);
  assert.match(await b.announced(), /Line 13 of note\.tex/);
  assert.equal(await b.line(13).getAttribute("data-flag"), "warning");
  // An impatient double click applies the correction once and lands nowhere else.
  await button("Apply correction").dblclick();
  assert.match(await b.line(13).innerText(), /\\ref\{tab:dry\}/);
  assert.equal(await b.line(13).getAttribute("data-flag"), "changed");
  assert.equal(await b.focused(), "papers-refresh");
  assert.equal(await b.badge(), "Proof out of date");
  assert.match(await b.announced(), /proof is out of date/);
  // The proof does not change until it is refreshed.
  assert.deepEqual(await b.reference(), ["unresolved", "??"]);
  assert.match(await p.locator(".papers-state").innerText(), /^Out of date/);
  await b.fits("edited");

  await button("Refresh proof").tap();
  assert.deepEqual(await b.reference(), ["resolved", "1"]);
  assert.equal(await b.badge(), "No warnings");
  assert.equal(await b.focused(), "papers-state");
  assert.match(
    await p.locator(".papers-state").innerText(),
    /Table 1 resolves\. No warnings\./,
  );
  assert.match(await b.announced(), /Proof refreshed at 10:25\. Table 1/);
  assert.match(await b.log(), /at 10:25[\s\S]*No warnings\.$/);
  assert.doesNotMatch(await b.log(), /undefined/);
  assert.equal(await b.warning().count(), 0);
  await b.fits("clean");

  await button("Reset").tap();
  assert.equal(await b.badge(), "1 warning");
  assert.deepEqual(await b.reference(), ["unresolved", "??"]);
  assert.match(await b.line(13).innerText(), /tab:drying/);
  assert.match(await b.log(), /at 10:24[\s\S]*undefined/);
  assert.equal(await b.warning().count(), 1);
  assert.match(await b.announced(), /Reset\. .*1 warning/);
});

test("confused paths: refreshing early keeps the warning and the warning finds its file", async (t) => {
  const b = await papers(t);
  const { p, button } = b;
  await button("Refresh proof").tap();
  assert.deepEqual(await b.reference(), ["unresolved", "??"]);
  assert.equal(await b.badge(), "1 warning");
  assert.match(await b.announced(), /1 warning remains/);
  assert.match(await p.locator(".papers-source .op-meta").innerText(), /18/);
  await p.getByRole("button", { name: "table-drying.tex" }).tap();
  assert.equal(
    await p.getByRole("list", { name: "table-drying.tex" }).count(),
    1,
  );
  assert.match(
    await p.locator(".papers-lines").innerText(),
    /\\label\{tab:dry\}/,
  );
  await b.warning().tap();
  assert.equal(
    await p
      .getByRole("button", { name: "note.tex", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(await b.focused(), "13");
  await b.fits("files");
});

test("the whole round trip works by keyboard alone", async (t) => {
  const b = await papers(t, 1320, "", 995);
  const { p } = b;
  await b.warning().focus();
  await p.keyboard.press("Enter");
  assert.equal(await b.focused(), "13");
  await p.keyboard.press("Tab");
  assert.equal(await b.focused(), "Apply correction");
  await p.keyboard.press("Enter");
  assert.equal(await b.focused(), "papers-refresh");
  await p.keyboard.press("Enter");
  assert.equal(await b.focused(), "papers-state");
  assert.deepEqual(await b.reference(), ["resolved", "1"]);
  await p.getByRole("button", { name: "Reset" }).focus();
  await p.keyboard.press("Enter");
  assert.equal(await b.focused(), "Reset");
  assert.deepEqual(await b.reference(), ["unresolved", "??"]);
  await p.keyboard.press("Control+k");
  const search = p.getByRole("combobox", { name: "Search commands" });
  await search.fill("papers");
  await search.press("Enter");
  assert.equal(new URL(p.url()).hash, "#papers");
  await p.goto(url + "#admin");
  await p.keyboard.press("Control+k");
  await search.fill("papers");
  await search.press("Enter");
  await p.getByRole("heading", { name: "Papers." }).waitFor();
  assert.equal(
    await p
      .getByRole("navigation", { name: "Workspace" })
      .getByRole("link", { name: "Papers" })
      .count(),
    1,
  );
});

for (const width of [390, 1320]) {
  test(`source and proof stay readable, unscrolled and focus-visible at ${width} px in every theme`, async (t) => {
    const b = await papers(t, width);
    const { p } = b;
    for (const theme of ["pop", "mono", "night", "ink"]) {
      await p.goto(url + "?theme=" + theme + "#papers");
      await p.locator(".papers-page").waitFor();
      const at = width + " " + theme;
      await b.fits(at);
      for (const region of [".papers-lines", ".papers-page", "table"]) {
        const box = await p
          .locator(".papers " + region)
          .first()
          .boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width, at + region);
      }
      await b.warning().click();
      const ring = () =>
        p.evaluate(() => {
          const s = getComputedStyle(document.activeElement);
          return s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2;
        });
      assert.ok(await ring(), at + " line focus");
      await p.getByRole("button", { name: "Apply correction" }).click();
      assert.ok(await ring(), at + " refresh focus");
      await p.getByRole("button", { name: "Refresh proof" }).click();
      assert.ok(await ring(), at + " state focus");
      const inView = await p.locator(".papers-state").evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight;
      });
      assert.ok(inView, at + " state in view");
      await b.fits(at + " clean");
    }
  });
}

test("the simulation stores nothing and requests nothing", async (t) => {
  const b = await papers(t);
  const { p, button } = b;
  const keys = () =>
    p.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]);
  const stored = await keys();
  const requests = [];
  p.on("request", (r) => requests.push(r.url()));
  await b.warning().tap();
  await button("Apply correction").tap();
  await button("Refresh proof").tap();
  await button("Reset").tap();
  assert.deepEqual(requests, []);
  assert.deepEqual(await keys(), stored);
  assert.equal(await p.locator(".papers input, .papers textarea").count(), 0);
});

test("at 1320 x 995 the story comes first and reads cleanly in every theme", async (t) => {
  const b = await papers(t, 1320, "", 995);
  const { p } = b;
  for (const theme of ["pop", "mono", "night", "ink"]) {
    await p.goto(url + "?theme=" + theme + "#papers");
    await p.locator(".papers-page").waitFor();
    const at = "1320 " + theme;
    const look = await p.evaluate(() => {
      const $ = (s) => document.querySelector(s);
      const top = (s) => $(s).getBoundingClientRect().top;
      const panels = [...document.querySelectorAll(".papers > .sheet")];
      const codes = [...document.querySelectorAll(".papers-lines code")];
      return {
        order: panels.map((el) => el.className.match(/papers-\w+/)[0]),
        tops: panels.map((el) => el.getBoundingClientRect().top),
        line: top("[data-line='13']"),
        fix: top(".papers-fix"),
        unresolved: top(".papers-ref[data-ref='unresolved']"),
        height: innerHeight,
        byline: getComputedStyle($(".papers-page header p")).textAlign,
        body: getComputedStyle($(".papers-page h4 + p")).textAlign,
        backgrounds: [
          ...new Set(codes.map((c) => getComputedStyle(c).backgroundColor)),
        ],
        tint: getComputedStyle($("[data-line='13']")).backgroundColor,
        logSize: getComputedStyle($("pre.op-log")).fontSize,
        sourceSize: getComputedStyle($(".papers-lines code")).fontSize,
        heads: [".papers-source > .bar", ".papers-proof > .bar"].map(
          (s) => $(s).getBoundingClientRect().height,
        ),
        built:
          $(".papers-proof > .bar > .op-meta").getBoundingClientRect().left -
          $("#papers-proof").getBoundingClientRect().right,
      };
    });
    // DOM order is visual order: checks, then source beside proof, then the log.
    assert.deepEqual(
      look.order,
      ["papers-checks", "papers-source", "papers-proof", "papers-log"],
      at,
    );
    assert.ok(look.tops[0] < look.tops[1], at + " checks first");
    assert.equal(look.tops[1], look.tops[2], at + " source beside proof");
    assert.ok(look.tops[3] > look.tops[2], at + " log last");
    for (const key of ["line", "fix", "unresolved"])
      assert.ok(look[key] < look.height, `${at} ${key} starts in the window`);
    assert.equal(look.byline, "center", at + " byline");
    assert.equal(look.body, "justify", at + " wide proof");
    assert.deepEqual(look.backgrounds, ["rgba(0, 0, 0, 0)"], at + " code");
    assert.notEqual(look.tint, "rgba(0, 0, 0, 0)", at + " line 13 tint");
    assert.equal(look.logSize, look.sourceSize, at + " log size");
    assert.equal(look.heads[0], look.heads[1], at + " header heights");
    assert.ok(look.built >= 0 && look.built < 24, at + " built time");
  }
  // The correction box and the note after it keep the code transparent too.
  await p.goto(url + "?theme=night#papers");
  await b.warning().click();
  const after = async () =>
    p.evaluate(() => [
      ...new Set(
        [...document.querySelectorAll("[data-line='13'] code")].map(
          (c) => getComputedStyle(c).backgroundColor,
        ),
      ),
    ]);
  assert.deepEqual(await after(), ["rgba(0, 0, 0, 0)"], "correction box");
  await p.getByRole("button", { name: "Apply correction" }).click();
  assert.deepEqual(await after(), ["rgba(0, 0, 0, 0)"], "corrected note");
});

test("the proof aligns left on a phone so words keep even gaps", async (t) => {
  const { p } = await papers(t);
  const align = await p
    .locator(".papers-page h4 + p")
    .first()
    .evaluate((el) => getComputedStyle(el).textAlign);
  assert.equal(align, "start");
  assert.equal(
    await p
      .locator(".papers-page header p")
      .evaluate((el) => getComputedStyle(el).textAlign),
    "center",
  );
});

test("the source asks for no date and keeps the warning on line 13", async (t) => {
  const b = await papers(t);
  const { p } = b;
  assert.match(
    await b.line(4).innerText(),
    /\\author\{Field note 7\}\\date\{\}/,
  );
  assert.equal(await b.line(18).count(), 1);
  assert.equal(await b.line(19).count(), 0);
  assert.match(await b.line(13).innerText(), /\\ref\{tab:drying\}/);
  assert.match(await b.log(), /undefined on input line 13\./);
  assert.match(await p.locator(".papers-source .op-meta").innerText(), /^18/);
});

test("on a phone the proof keeps units and references with their numbers and does not hyphenate", async (t) => {
  const { p, button, warning } = await papers(t);
  const page = p.locator(".papers-page");
  assert.equal(
    await page
      .locator("h4 + p")
      .first()
      .evaluate((el) => getComputedStyle(el).hyphens),
    "none",
  );
  // The tops of the characters on either side of each tie are on one line.
  const together = () =>
    page.evaluate((el) => {
      const text = (s) => {
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const found = [];
        for (let n; (n = walk.nextNode());) {
          const i = n.data.indexOf(s);
          if (i >= 0) found.push([n, i]);
        }
        return found;
      };
      const top = (n, i) => {
        const r = document.createRange();
        r.setStart(n, i);
        r.setEnd(n, i + 1);
        return Math.round(r.getBoundingClientRect().top);
      };
      const ties = { "48 %": 3, "21 °C": 3, "Section 1": 8 };
      const out = {};
      for (const [s, k] of Object.entries(ties)) {
        const [[n, i]] = text(s);
        out[s] = top(n, i) === top(n, i + k);
      }
      const table = text("Table ").find(
        ([n]) => !n.parentElement.closest("caption"),
      );
      const ref = el.querySelector(".papers-ref");
      out.Table = top(...table) === Math.round(ref.getBoundingClientRect().top);
      out.label = ref.textContent.replace(/\s+/g, " ").trim();
      return out;
    });
  const tied = { "48 %": true, "21 °C": true, "Section 1": true, Table: true };
  assert.deepEqual(await together(), {
    ...tied,
    label: "?? (unresolved reference)",
  });
  assert.match(
    (await page.locator("h4 + p").nth(1).textContent()).replace(/\s+/g, " "),
    /^Table \?\? \(unresolved reference\) lists/,
  );
  await warning().tap();
  await button("Apply correction").tap();
  await button("Refresh proof").tap();
  assert.deepEqual(await together(), { ...tied, label: "1" });
  assert.match(
    (await page.locator("h4 + p").nth(1).textContent()).replace(/\s+/g, " "),
    /^Table 1 lists/,
  );
});

test("the wide proof stays justified and hyphenated", async (t) => {
  const { p } = await papers(t, 1320, "", 995);
  const style = await p
    .locator(".papers-page h4 + p")
    .first()
    .evaluate((el) => [
      getComputedStyle(el).textAlign,
      getComputedStyle(el).hyphens,
    ]);
  assert.deepEqual(style, ["justify", "auto"]);
});
