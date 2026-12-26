// Team-mode regressions for declines, drafts, deadlines, disconnection and expired sessions.
// Every scenario owns a separate browser context and workspace, so they run concurrently.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const server = "http://localhost:5173/";
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER,
  args: ["--disable-gpu"],
});
const email = () => crypto.randomUUID() + "@example.test";
async function board(minutes = 3) {
  const context = await browser.newContext({
    viewport: { width: 1340, height: 880 },
  });
  const p = await context.newPage();
  p.setDefaultTimeout(12000);
  const account = { email: email(), password: "K1!" + crypto.randomUUID() };
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const fill = (n, x) => p.locator('[name="' + n + '"]').fill(x);
  await p.goto(server + "#/app/signup");
  await fill("name", "Robin");
  await fill("email", account.email);
  await fill("password", account.password);
  await click("Create account");
  await fill("team", "Harbor");
  await click("Create workspace");
  await click("Ask a question");
  await fill("ask", "Ship the crop?");
  await p.locator("[role=dialog] select").selectOption("Design");
  await fill("minutes", "30");
  await click("Submit question");
  await p.locator("[role=dialog]").waitFor({ state: "hidden" });
  await p
    .getByRole("button", { name: "Offer time", exact: true })
    .first()
    .click();
  await p.locator("input[value=Design]").check();
  await fill("minutes", String(minutes));
  await click("Add window");
  await p.locator(".line .status.Scheduled").waitFor();
  return { context, p, click, fill, account, line: p.locator(".line").first() };
}
const draft = "Yes, with the wider margin.";
const scenarios = {
  async "decline excludes the reviewer until an explicit retry"() {
    const b = await board();
    await b.line.click();
    await b.click("Decline");
    await b.p.locator("[role=dialog]").waitFor({ state: "hidden" });
    await b.p.locator(".line .status.Unassigned").waitFor({ timeout: 7000 });
    await b.line.click();
    await b.click("Ask declined reviewers again");
    await b.p.locator(".line .status.Scheduled").waitFor();
  },
  async "draft survives a replan while the reviewer is typing"() {
    const b = await board();
    await b.line.click();
    await b.fill("answer", draft);
    const other = await b.context.newPage();
    await other.goto(b.p.url());
    await other.locator(".avail").first().click();
    await other.getByRole("button", { name: "Withdraw", exact: true }).click();
    await b.p
      .locator(".line .status.Unassigned")
      .waitFor({ state: "attached" });
    assert.equal(
      await b.p.locator("[name=answer]").inputValue({ timeout: 3000 }),
      draft,
    );
  },
  async "open form keeps the chosen deadline as time passes"() {
    const b = await board();
    await b.click("Ask a question");
    await b.fill("minutes", "10");
    const due = b.p.locator("[role=dialog] .when b"),
      before = await due.innerText();
    await b.p.route("**/ko_time*", (r) =>
      r.fulfill({ json: Date.now() / 1000 + 180 }),
    );
    await b.p.waitForTimeout(11500);
    assert.equal(await due.innerText(), before);
  },
  async "offline answer is not claimed and can be retried"() {
    const b = await board();
    await b.line.click();
    await b.fill("answer", draft);
    await b.context.setOffline(true);
    await b.click("Answer");
    await b.p.locator("[role=dialog] [role=alert]").waitFor();
    assert.equal(await b.p.getByText("Answer recorded").count(), 0);
    assert.equal(await b.p.locator("[name=answer]").inputValue(), draft);
    await b.context.setOffline(false);
    await b.click("Answer");
    await b.p.getByText("Answer recorded").waitFor();
  },
  async "draft returns after an expired session signs back in"() {
    const b = await board();
    await b.line.click();
    await b.fill("answer", draft);
    await b.context.clearCookies();
    // The client caches a short-lived token, so also reject it like the server would.
    const expired = (r) =>
      r.fulfill({ status: 401, json: { message: "JWT expired" } });
    await b.p.route("**/rest/**", expired);
    await b.p.locator("[name=password]").waitFor();
    assert.equal(await b.p.getByText("Ship the crop?").count(), 0);
    await b.p.unroute("**/rest/**", expired);
    await b.fill("email", b.account.email);
    await b.fill("password", b.account.password);
    await b.click("Sign in");
    await b.line.click();
    assert.equal(await b.p.locator("[name=answer]").inputValue(), draft);
  },
  async "review next walks through the whole batch"() {
    const b = await board();
    await b.click("Ask a question");
    await b.fill("ask", "Ship the banner?");
    await b.p.locator("[role=dialog] select").selectOption("Design");
    await b.fill("minutes", "40");
    await b.click("Submit question");
    await b.p.locator(".line .status.Scheduled").nth(1).waitFor();
    await b.p.locator('a[href$="/reviews"]').first().click();
    await b.click("Review next");
    await b.p.locator(".prompt", { hasText: "Ship the crop?" }).waitFor();
    await b.fill("answer", "Yes to the crop.");
    await b.click("Answer");
    await b.p.locator(".prompt", { hasText: "Ship the banner?" }).waitFor();
    assert.equal(await b.p.locator("[name=answer]").inputValue(), "");
    await b.fill("answer", "Yes to the banner.");
    await b.click("Answer");
    await b.p.locator("[role=dialog]").waitFor({ state: "hidden" });
    await b.p.locator(".line .status.Answered").nth(1).waitFor();
  },
  async "an offered window can be edited"() {
    const b = await board(5);
    await b.p.locator(".avail").first().click();
    await b.fill("minutes", "20");
    await b.fill("length", "4");
    await b.click("Save changes");
    await b.p.locator("[role=dialog]").waitFor({ state: "hidden" });
    assert.equal(await b.p.locator(".avail").count(), 1);
    await b.p.getByText("Changed · was Robin at").first().waitFor();
  },
  async "a conflicting edit keeps the draft and can be resubmitted"() {
    const b = await board();
    await b.click("Ask a question");
    await b.fill("ask", "Use the blue one?");
    const other = await b.context.newPage();
    await other.goto(b.p.url());
    await other.locator(".avail").first().click();
    await other.getByRole("button", { name: "Withdraw", exact: true }).click();
    await b.p.locator(".avail").waitFor({ state: "detached" });
    await b.click("Submit question");
    await b.click("Keep draft and use latest revision");
    assert.equal(
      await b.p.locator("[name=ask]").inputValue(),
      "Use the blue one?",
    );
    await b.click("Submit question");
    await b.p.locator(".line", { hasText: "Use the blue one?" }).waitFor();
  },
  async "the demo labels changed assignments in text"() {
    const p = await browser.newPage({ viewport: { width: 390, height: 880 } });
    p.setDefaultTimeout(8000);
    await p.goto(server + "#/demo/overview");
    await p.getByRole("button", { name: "2 Earlier deadline" }).click();
    await p.getByText("Changed · was Sam at 9:05 AM").first().waitFor();
    await p.screenshot({ path: "test-results/390changed.png", fullPage: true });
    await p.setViewportSize({ width: 1380, height: 900 });
    await p.screenshot({ path: "test-results/1380changed.png" });
  },
  async "dialogs hold focus and insights charts render at full size"() {
    const p = await browser.newPage({ viewport: { width: 1340, height: 880 } });
    p.setDefaultTimeout(8000);
    await p.goto(server + "#/demo/overview");
    const ask = p.getByRole("button", { name: "Ask a question", exact: true });
    await ask.focus();
    await p.keyboard.press("Enter");
    await p.locator("[name=ask]:focus").waitFor();
    for (let i = 0; i < 20; i++) await p.keyboard.press("Tab");
    await p.locator("[role=dialog] :focus").waitFor({ state: "attached" });
    await p.keyboard.press("Escape");
    await p.locator("[role=dialog]").waitFor({ state: "hidden" });
    await p.waitForFunction(() =>
      document.activeElement.textContent.includes("Ask a question"),
    );
    await p.goto(server + "#/demo/insights");
    const ring = p.getByRole("progressbar", { name: "Answers by deadline" });
    assert.equal(Math.round((await ring.boundingBox()).width), 124);
    const name = await p.getByText("Cancelled", { exact: true }).boundingBox();
    const count = await p.locator(".insight p", { hasText: /^0$/ }).last();
    assert.ok(Math.abs((await count.boundingBox()).y - name.y) < 12);
  },
};
let failed = 0;
try {
  await Promise.all(
    Object.entries(scenarios).map(async ([name, run]) => {
      try {
        await run();
        console.log("PASS", name);
      } catch (e) {
        failed++;
        console.log(
          "FAIL",
          name,
          "|",
          e.message.split("\n").slice(0, 4).join(" "),
        );
      }
    }),
  );
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
