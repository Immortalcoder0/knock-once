import { chromium } from "@playwright/test";
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER,
  args: ["--disable-gpu"],
});
try {
  const p = await browser.newPage();
  p.on("pageerror", (e) => console.log("ERROR", e.message));
  p.setDefaultTimeout(6000);
  await p.goto("http://localhost:5173");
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
      "/app/login",
    ]) {
      await p.goto("http://localhost:5173/#" + path);
      await p.waitForTimeout(150);
      await p.evaluate(() => document.fonts.ready);
      if (await p.evaluate(() => document.body.scrollWidth > window.innerWidth))
        console.log("Overflow", width, path);
      if (width === 1380 || width === 390)
        await p.screenshot({
          path: "test-results/" + width + path.split("/").pop() + ".png",
          fullPage: true,
        });
    }
    console.log(width, "checked");
  }
} finally {
  await browser.close();
}
