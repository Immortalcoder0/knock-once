// Serves the built site and runs the demo tests on it. Needs no backend.
import { spawn } from "node:child_process";
import { preview } from "vite";
const server = await preview({ preview: { port: 4173, strictPort: true } });
const run = (file) =>
  new Promise((resolve) => {
    spawn(process.execPath, [file], {
      stdio: "inherit",
      env: { ...process.env, TEST_URL: "http://localhost:4173" },
    }).on("exit", resolve);
  });
const results = await Promise.all([
  run("tests/preview.mjs"),
  run("tests/views.mjs"),
]);
await server.close();
process.exit(results.some((code) => code !== 0) ? 1 : 0);
