import { spawn } from "node:child_process";
import process from "node:process";

const jobs = ["server/start.mjs", "node_modules/vite/bin/vite.js"].map(
  (script) =>
    spawn(process.execPath, [script], { stdio: "inherit", windowsHide: true }),
);
let closing = false;
function stop(code = 0) {
  if (closing) return;
  closing = true;
  jobs.forEach((job) => job.kill());
  process.exitCode = code;
}
jobs.forEach((job) => job.on("exit", (code) => stop(code ?? 0)));
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
