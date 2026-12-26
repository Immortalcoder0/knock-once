import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER,
  args: ["--disable-gpu"],
});
try {
  for (const width of [1280, 960, 768, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 940 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(10000);
    await page.goto("http://localhost:5173");
    const btn = (name) => page.getByRole("button", { name, exact: true });
    const metrics = async (n) =>
      assert.equal(
        await page.locator(".metrics strong").first().innerText(),
        n + " / 4",
      );
    await page.waitForSelector(".metrics");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await page.screenshot({
      path: "test-results/board" + width + ".png",
      fullPage: true,
    });
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    await metrics(4);
    await btn("First available").click();
    await metrics(3);
    await page.waitForTimeout(350);
    await page.screenshot({
      path: "test-results/comparison" + width + ".png",
      fullPage: true,
    });
    await btn("2 Earlier deadline").click();
    await metrics(3);
    await btn("3 Add Aya’s minute").click();
    await metrics(4);
    await btn("Reset").click();
    await page.locator(".question").nth(2).click();
    await page.locator("[name=due]").fill("3");
    await btn("Save changes").click();
    await metrics(3);
    await btn("Undo").click();
    await metrics(4);
    await page.locator(".tasks button").first().click();
    await page.locator("[name=answer]").fill("Approved");
    await btn("Save answer").click();
    assert.equal(await page.locator(".question").count(), 3);
    await btn("My plans").click();
    await page.waitForSelector("input[type=email]");
    if (width === 1280) {
      await btn("Create account").click();
      await page
        .locator("[name=email]")
        .fill(crypto.randomUUID() + "@example.test");
      await page.locator("[name=password]").fill("Kn1!" + crypto.randomUUID());
      await btn("Sign up").click();
      await btn("Save current plan").click();
      await page.getByText(/Saved privately/).waitFor();
      await btn("Close").click();
      await btn("Reset").click();
      await metrics(4);
      await btn("My plans").click();
      await btn("Load saved plan").click();
      await page.locator("dialog").waitFor({ state: "hidden" });
      assert.equal(await page.locator(".question").count(), 3);
      console.log("PASS local browser account signup, save, reset and restore");
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "board, planner modes, replan, undo, review, sign-in page",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
