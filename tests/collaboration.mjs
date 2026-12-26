import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const server = "http://localhost:5173/";
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER,
  args: ["--disable-gpu"],
});
const errs = [];
const user = async (name, url) => {
  const p = await browser.newPage({ viewport: { width: 1340, height: 880 } });
  p.setDefaultTimeout(12500);
  p.on("pageerror", (e) => errs.push(e.message));
  const get = (s) => p.locator(s),
    btn = (name) => p.getByRole("button", { name, exact: true }),
    click = (name) => btn(name).click();
  const fill = (n, x) => get('[name="' + n + '"]').fill(x);
  const link = (name) => p.getByRole("link", { name, exact: true }).click();
  await p.goto(url);
  if (url !== server + "#/app/signup") await click("Create an account");
  await fill("name", name);
  await fill("email", crypto.randomUUID() + "@example.test");
  await fill("password", "K1!" + crypto.randomUUID());
  await click("Create account");
  return { p, get, click, fill, link };
};
try {
  const a = await user("Marin", server + "#/app/signup");
  await a.fill("team", "Coastline");
  await a.click("Create workspace");
  await a.link("Team");
  await a.click("Invite member");
  await a.click("Create invitation link");
  const url = await a.get("[role=dialog] input").inputValue();
  await a.click("Close");
  const b = await user("Sam", url);
  await b.click("Join workspace");
  await b.click("Offer time");
  await b.get("input[value=Design]").check();
  await b.fill("minutes", "3");
  await b.click("Add window");
  await a.get(".person").filter({ hasText: "Design" }).waitFor();
  console.log(
    "PASS signup, create, one-use invite, join and live availability",
  );
  await a.link("Overview");
  await a.click("Ask a question");
  await a.fill("ask", "Use the full bleed version?");
  await a.get("select").selectOption("Design");
  await a.click("Submit question");
  await a.get(".line .status.Scheduled").waitFor();
  await b.get(".line .status.Scheduled").waitFor();
  await b.get('a[href$="/reviews"]').click();
  await b.click("Review next");
  await b.fill("answer", "Yes, use it.");
  await b.click("Answer");
  await a.get(".line").waitFor({ state: "hidden" });
  await a.link("Decisions");
  await a.click("Closed");
  await a.get(".line").click();
  await a.p.getByText("Yes, use it.").waitFor();
  await a.click("Close");
  await a.link("Insights");
  const dl = a.p.waitForEvent("download");
  await a.click("Export totals");
  assert.equal((await dl).suggestedFilename(), "knock-once-insights.json");
  await a.link("Team");
  await a.click("Remove Sam");
  await a.click("Remove member");
  await b.p.getByText("Your workspaces").waitFor();
  assert.deepEqual(errs, []);
  console.log(
    "PASS submit, reviewer assignment, answer sync, history, export, removal across two browser contexts",
  );
} catch (e) {
  for (const c of browser.contexts())
    for (const p of c.pages())
      console.log((await p.locator("body").innerText()).slice(-400));
  throw e;
} finally {
  await browser.close();
}
