import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const site = process.env.TEST_URL || "http://localhost:5173";
const problems = [];
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER,
  args: ["--disable-gpu"],
});
try {
  const p = await browser.newPage();
  p.on("pageerror", (e) => problems.push(e.message));
  // Includes anything the content security policy blocks in a built site.
  p.on("console", (m) => {
    if (m.type() === "error") problems.push(m.text());
  });
  p.setDefaultTimeout(6000);
  await p.goto(site);
  for (const width of [1380, 390, 320, 820, 1024]) {
    await p.setViewportSize({ width, height: 850 });
    for (const path of [
      "/",
      "/demo/overview",
      "/demo/inbox",
      "/demo/schedule",
      "/demo/reviews",
      "/demo/team",
      "/demo/insights",
      "/privacy",
      "/app/login",
    ]) {
      await p.goto(site + "/#" + path);
      await p.waitForTimeout(150);
      await p.evaluate(() => document.fonts.ready);
      if (await p.evaluate(() => document.body.scrollWidth > window.innerWidth))
        problems.push(`Overflow at ${width} on ${path}`);
      if (width === 1380 || width === 390)
        await p.screenshot({
          path: "test-results/" + width + path.split("/").pop() + ".png",
          fullPage: true,
        });
    }
    console.log(width, "checked");
  }
  assert.deepEqual(problems, []);
  console.log("PASS no overflow, page errors or blocked content");
} finally {
  await browser.close();
}
