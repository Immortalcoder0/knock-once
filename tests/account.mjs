// Account emails, passwords, reminders and leaving, on the local stack.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const site = "http://localhost:5173/";
const mail = process.env.TEST_MAIL || "http://localhost:8025";
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER,
  args: ["--disable-gpu"],
});

async function emailLink(address, subject) {
  for (let i = 0; i < 40; i++) {
    const query = encodeURIComponent(`to:${address}`);
    const { messages } = await fetch(
      `${mail}/api/v1/search?query=${query}`,
    ).then((r) => r.json());
    const found = messages.find((m) => subject.test(m.Subject));
    if (found) {
      const { Text, HTML } = await fetch(
        `${mail}/api/v1/message/${found.ID}`,
      ).then((r) => r.json());
      const link = (Text || HTML).match(/https?:\/\/[^\s"<>)]+/);
      return link[0].replaceAll("&amp;", "&");
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw Error("No email matched " + subject);
}

async function person(name) {
  const context = await browser.newContext();
  // Record notifications and let the test pretend the tab is hidden.
  await context.addInitScript(() => {
    window.sent = [];
    window.Notification = class {
      static permission = "granted";
      static requestPermission = async () => "granted";
      constructor(title, options) {
        window.sent.push({ title, ...options });
      }
      close() {}
    };
  });
  const p = await context.newPage();
  p.setDefaultTimeout(8000);
  const ui = {
    p,
    email: crypto.randomUUID() + "@example.test",
    password: "K1!" + crypto.randomUUID(),
    click: (label) =>
      p.getByRole("button", { name: label, exact: true }).click(),
    fill: (field, value) => p.locator(`[name="${field}"]`).fill(value),
    see: (text) => p.getByText(text).first().waitFor(),
    closed: () => p.locator("[role=dialog]").waitFor({ state: "hidden" }),
    async signIn(password) {
      await p.goto(site + "#/app/login");
      await ui.fill("email", ui.email);
      await ui.fill("password", password);
      await ui.click("Sign in");
    },
  };
  await p.goto(site + "#/app/signup");
  await ui.fill("name", name);
  await ui.fill("email", ui.email);
  await ui.fill("password", ui.password);
  await ui.click("Create account");
  await ui.see("Your workspaces");
  return ui;
}

try {
  const [ann, bo] = await Promise.all([person("Ann"), person("Bo")]);
  await ann.fill("team", "Launch");
  await ann.click("Create workspace");
  await ann.see("Start your first check-in");

  await ann.click("Your account");
  await ann.see("Not confirmed");
  await ann.click("Send confirmation link");
  await ann.see("Check your email for the link.");
  const confirm = await ann.p.context().newPage();
  await confirm.goto(await emailLink(ann.email, /verif|confirm/i));
  await confirm.getByText("Your workspaces").waitFor();
  await confirm.close();
  await ann.p.reload();
  await ann.click("Your account");
  await ann.see(/· Confirmed/);
  console.log("PASS email confirmation returns to the app");

  const changed = "K2!" + crypto.randomUUID();
  await ann.fill("current", "wrong-password");
  await ann.fill("next", changed);
  await ann.click("Change password");
  await ann.p.locator("[role=dialog] [role=alert]").waitFor();
  await ann.fill("current", ann.password);
  await ann.click("Change password");
  await ann.see("Password changed.");
  console.log("PASS password change needs the current password");

  await ann.p.getByText("Notify me when my check-in opens").click();
  await ann.p.locator("[role=switch]:checked").waitFor({ state: "attached" });
  await ann.p.keyboard.press("Escape");
  await ann.closed();
  await ann.p.evaluate(() =>
    Object.defineProperty(document, "visibilityState", {
      get: () => "hidden",
    }),
  );
  await ann.click("Ask a question");
  await ann.fill("ask", "Private launch detail?");
  await ann.p.locator("[role=dialog] select").selectOption("Design");
  await ann.click("Submit question");
  await ann.closed();
  await ann.click("Offer time");
  await ann.p.locator("input[value=Design]").check();
  await ann.fill("minutes", "0");
  await ann.fill("length", "5");
  await ann.click("Add window");
  await ann.closed();
  await ann.p.waitForFunction(() => window.sent.length > 0);
  const sent = await ann.p.evaluate(() => window.sent);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body, "1 question is waiting in Launch.");
  console.log("PASS one reminder, without the question text");

  await ann.p.getByRole("link", { name: "Team", exact: true }).click();
  await ann.click("Invite member");
  await ann.click("Create invitation link");
  const invite = await ann.p
    .getByRole("textbox", { name: "Invitation link" })
    .inputValue();
  await ann.p.keyboard.press("Escape");
  await bo.p.goto(invite);
  await bo.click("Join workspace");
  await bo.p.getByRole("link", { name: "Team", exact: true }).click();
  await ann.see("Bo");
  await ann.click("Workspace settings");
  await ann.fill("title", "Launch week");
  await ann.click("Save name");
  await ann.closed();
  await bo.p.locator(".company", { hasText: "Launch week" }).waitFor();
  await bo.click("Leave workspace");
  await bo.p
    .locator("[role=dialog]")
    .getByRole("button", { name: "Leave workspace", exact: true })
    .click();
  await bo.see("Your workspaces");
  assert.equal(await bo.p.locator(".org").count(), 0);
  await ann.p.locator(".person").nth(1).waitFor({ state: "detached" });
  await ann.click("Workspace settings");
  const remove = ann.p
    .locator("[role=dialog]")
    .getByRole("button", { name: "Delete workspace", exact: true });
  assert.ok(await remove.isDisabled());
  await ann.p.getByLabel("Type Launch week to confirm").fill("Launch week");
  await remove.click();
  await ann.see("Your workspaces");
  assert.equal(await ann.p.locator(".org").count(), 0);
  console.log("PASS rename, leave and confirmed delete");

  await bo.p.goto(site + "#/demo/overview");
  const covered = bo.p.locator(".summary strong").first();
  await bo.click("2 Earlier deadline");
  await bo.click("Private saves");
  await bo.click("Save current plan");
  await bo.see("Saved privately · revision 1");
  await bo.p.keyboard.press("Escape");
  await bo.click("Reset");
  assert.equal(await covered.innerText(), "4 / 4");
  await bo.click("Private saves");
  await bo.click("Load saved plan");
  await bo.closed();
  assert.equal(await covered.innerText(), "3 / 4");
  console.log("PASS a saved demo plan loads back unchanged");

  await bo.p.goto(site + "#/app");
  await bo.click("Sign out");
  await bo.p.waitForURL(/signedout/);
  await bo.p.goto(site + "#/app/login");
  await bo.click("Forgot password?");
  await bo.fill("email", bo.email);
  await bo.click("Send reset link");
  await bo.see("a reset link is on its way");
  await bo.p.goto(await emailLink(bo.email, /reset/i));
  const next = "K3!" + crypto.randomUUID();
  await bo.fill("password", next);
  await bo.click("Save password");
  await bo.see("Welcome back");
  await bo.signIn(bo.password);
  await bo.p.locator("[role=alert]").waitFor();
  await bo.signIn(next);
  await bo.see("Your workspaces");
  console.log("PASS password reset replaces the old password");
} finally {
  await browser.close();
}
