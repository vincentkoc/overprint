import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright";
import { preview } from "../tools/preview.js";

test("Omotenashi recovers from malformed saved cards without rewriting them", async (t) => {
  const { server, url } = await preview();
  t.after(() => server.close());
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const key = "overprint:omotenashi:v1";
  const malformed = JSON.stringify({ contacts: [null], edges: [] });
  await page.addInitScript(
    ({ key, malformed }) => localStorage.setItem(key, malformed),
    { key, malformed },
  );
  await page.goto(url + "omotenashi.html");
  await page.getByText("Saved cards could not be read.", { exact: false }).waitFor();
  assert.equal(
    await page.locator(".om-card-shell .om-person-name").textContent(),
    "Aiko Tanaka",
  );
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), key), malformed);
});

test("Omotenashi cycles cards and prints only the two public faces", async (t) => {
  const { server, url } = await preview();
  t.after(() => server.close());
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.goto(url + "omotenashi.html");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const name = page.locator(".om-card-shell .om-person-name");
  await click("Previous contact");
  assert.equal(await name.textContent(), "Uma Park");
  await click("Next contact");
  assert.equal(await name.textContent(), "Aiko Tanaka");
  await click("JP");
  assert.equal(await name.textContent(), "田中 藍子");
  await click("Flip to Side B (Note)");
  const note = await page.locator(".om-note-quote").innerText();
  assert.ok(note.length > 0);
  await page.emulateMedia({ media: "print" });
  const faces = page.locator("#om-print-sheet .om-print-slot");
  assert.deepEqual(await faces.locator(".om-person-name").allTextContents(), [
    "Aiko Tanaka",
    "田中 藍子",
  ]);
  assert.ok(!(await page.locator("body").innerText()).includes(note));
  for (const face of await faces.all()) {
    const box = await face.boundingBox();
    assert.ok(Math.abs(box.width - (91 * 96) / 25.4) < 0.1);
    assert.ok(Math.abs(box.height - (55 * 96) / 25.4) < 0.1);
  }
});
