import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const site = process.env.TEST_URL || "http://localhost:5173";
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER,
  args: ["--disable-gpu"],
});
try {
  for (const width of [1380, 390, 320]) {
    const p = await browser.newPage({ viewport: { width, height: 880 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(6000);
    await p.goto(site);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const check = async (n) =>
      assert.equal(
        await p.locator(".summary strong").first().innerText(),
        n + " / 4",
      );
    await p.getByText("Try the demo").click();
    await check(4);
    await click("First available");
    await check(3);
    await click("2 Earlier deadline");
    await check(3);
    await click("3 Add Aya’s minute");
    await check(4);
    await click("Reset");
    await p.locator(".line").nth(2).click();
    await click("Edit question");
    await click("+3m");
    await click("Save changes");
    await check(3);
    await click("Undo");
    await check(4);
    await p.locator(".appointment").first().click();
    await p.locator("textarea").fill("Approved");
    await click("Answer");
    await p.waitForFunction(
      () => document.querySelectorAll(".line").length === 3,
    );
    await click("Offer time");
    await p.getByText("Operations", { exact: true }).last().click();
    await click("Add window");
    await p.locator("[role=dialog]").waitFor({ state: "hidden" });
    await click("Reset");
    await check(4);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "coverage, scenario, edit, undo, answer, availability, reset",
    );
  }
} finally {
  await browser.close();
}
