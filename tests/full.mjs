// Runs every test that needs the local stack. Creates disposable accounts.
import { spawn } from "node:child_process";
const run = (name) =>
  new Promise((resolve) => {
    let output = "";
    const child = spawn(process.execPath, [`tests/${name}.mjs`]);
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("exit", (code) => {
      console.log(`\n${code === 0 ? "ok" : "FAILED"} · ${name}\n${output}`);
      resolve(code === 0);
    });
  });
const passed = await Promise.all(
  [
    "private",
    "teams",
    "membership",
    "collaboration",
    "resilience",
    "requirements",
    "account",
  ].map(run),
);
process.exit(passed.every(Boolean) ? 0 : 1);
