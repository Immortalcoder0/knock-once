// Checks for R02, R03, R08 and R10. Scenarios run concurrently in separate accounts.
// The late answer scenario waits for a real one-minute deadline to pass.
import { chromium } from "@playwright/test";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import assert from "node:assert/strict";
const server = "http://localhost:5173/";
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER,
  args: ["--disable-gpu"],
});
const minute = () => Math.floor(Date.now() / 60000);
async function team() {
  const api = createClient("http://localhost:3001", "hpk_v1.local");
  const account = {
    email: crypto.randomUUID() + "@example.test",
    password: "K1!" + crypto.randomUUID(),
  };
  const made = await api.auth.signUp.email({ ...account, name: "Robin" });
  if (made.error) throw Error(made.error.message);
  let id = null,
    revision = 0;
  const act = async (cmd, payload) => {
    const r = await api.rpc("ko_change", {
      cmd,
      payload,
      workspace: id,
      expected: revision,
      request_id: crypto.randomUUID(),
    });
    if (r.error) throw Error(cmd + " " + r.error.message);
    revision++;
    return r.data;
  };
  id = await act("create", { name: "Robin", team: "Harbor" });
  const ask = async (text, due) => {
    const q = crypto.randomUUID();
    await act("ask", { id: q, ask: text, due, skill: "Design" });
    return q;
  };
  const offer = async (start, end) => {
    const w = crypto.randomUUID();
    await act("offer", { id: w, start, end, skills: ["Design"] });
    return w;
  };
  async function open(view) {
    const context = await browser.newContext({
      viewport: { width: 1340, height: 880 },
    });
    const p = await context.newPage();
    p.setDefaultTimeout(12000);
    await p.goto(server + "#/app/login");
    await p.locator('[name="email"]').fill(account.email);
    await p.locator('[name="password"]').fill(account.password);
    await p.locator("form button[type=submit]").click();
    await p.getByText("Your workspaces").waitFor();
    await p.goto(server + "#/app/" + id + "/" + view);
    const dialog = p.locator("[role=dialog]");
    return {
      p,
      dialog,
      click: (name) =>
        p.getByRole("button", { name, exact: true }).first().click(),
      fill: (n, x) => p.locator('[name="' + n + '"]').fill(x),
      see: (text) => dialog.getByText(text, { exact: true }).waitFor(),
    };
  }
  return { act, ask, offer, open };
}
const scenarios = {
  async "R02 invalid fields are explained in place and valid ones are kept"() {
    const b = await (await team()).open("overview");
    await b.click("Ask a question");
    await b.fill("ask", "   ");
    await b.fill("context", "Square crop only");
    await b.dialog.locator("select").selectOption("Design");
    await b.fill("minutes", "0");
    await b.click("Submit question");
    await b.see("Write a question.");
    await b.see("Enter a whole number from 1 to 1440.");
    assert.equal(
      await b.p.evaluate(() => document.activeElement.name),
      "ask",
      "focus moves to the first invalid field",
    );
    assert.equal(
      await b.p.locator('[name="ask"]').getAttribute("aria-invalid"),
      "true",
    );
    await b.fill("ask", "Ship the crop?");
    await b.fill("minutes", "20");
    assert.equal(await b.dialog.getByText("Write a question.").count(), 0);
    assert.equal(
      await b.p.locator('[name="context"]').inputValue(),
      "Square crop only",
    );
    await b.click("Submit question");
    await b.dialog.waitFor({ state: "hidden" });
    await b.p.locator(".line").getByText("Ship the crop?").waitFor();
  },
  async "R03 missing skills and overlapping time are rejected in the form"() {
    const t = await team();
    const m = minute();
    await t.offer(m + 10, m + 14);
    const b = await t.open("team");
    await b.click("Offer time");
    await b.fill("length", "9");
    await b.click("Add window");
    await b.see("Choose at least one skill.");
    await b.see("Enter 1 to 5 minutes.");
    await b.p.locator("input[value=Design]").check();
    await b.fill("minutes", "11");
    await b.fill("length", "2");
    await b.click("Add window");
    await b.dialog.getByText("Time overlaps another window").waitFor();
    assert.ok(await b.p.locator("input[value=Design]").isChecked());
    await b.fill("minutes", "30");
    await b.click("Add window");
    await b.dialog.waitFor({ state: "hidden" });
  },
  async "R08 one prompt covers a batch, blank answers explain, Discuss closes"() {
    const t = await team();
    const m = minute();
    await t.ask("Ship the crop?", m + 20);
    await t.ask("Use the blue one?", m + 20);
    await t.offer(m, m + 5);
    const b = await t.open("overview");
    const prompt = b.p.locator("a.due");
    await prompt.waitFor();
    assert.equal(await prompt.count(), 1);
    assert.match(await prompt.innerText(), /2 waiting/);
    await prompt.click();
    await b.click("Review next");
    await b.fill("answer", "   ");
    await b.click("Answer");
    await b.see("Write an answer.");
    const first = await b.dialog.locator(".prompt").innerText();
    await b.click("Discuss");
    await b.dialog.locator(".prompt").filter({ hasNotText: first }).waitFor();
    assert.equal(await b.dialog.getByText("Write an answer.").count(), 0);
    await b.click("Close");
    await b.p.getByRole("link", { name: "Decisions", exact: true }).click();
    await b.click("Closed");
    await b.p.locator(".line .status.Discuss").waitFor();
  },
  async "R10 an answer after the deadline is recorded and labeled late"() {
    const t = await team();
    // Leave enough of the current minute to set up before the deadline.
    if (Date.now() % 60000 > 50000)
      await new Promise((done) => setTimeout(done, 10500));
    const m = minute();
    const q = await t.ask("Ship the crop?", m + 1);
    const window = await t.offer(m, m + 5);
    await t.act("reserve", { id: window, items: [q] });
    await new Promise((done) =>
      setTimeout(done, (m + 1) * 60000 - Date.now() + 1500),
    );
    await t.act("answer", { id: q, window, answer: "Yes" });
    const b = await t.open("insights");
    await b.p.getByText(/Answered late by Robin/).waitFor();
    await b.p.getByText("0 on time out of 1 due.").waitFor();
  },
};
const results = await Promise.allSettled(
  Object.entries(scenarios).map(async ([name, run]) => {
    try {
      await run();
      console.log("PASS " + name);
    } catch (e) {
      console.log("FAIL " + name + "\n  " + String(e.message).slice(0, 700));
      throw e;
    }
  }),
);
await browser.close();
process.exitCode = results.some((r) => r.status === "rejected") ? 1 : 0;
