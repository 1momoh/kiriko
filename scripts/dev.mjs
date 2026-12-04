/**
 * Runs both the Kiriko payment backend (server/index.mjs) and the Vite frontend together.
 * Keeps all testnet keys on the local backend; never exposes them to the browser.
 */
import { spawn } from "node:child_process";

const children = [];

function launch(name, command, args) {
  const child = spawn(command, args, {
    stdio: "inherit",
    env: process.env,
  });
  child.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`[dev] ${name} exited with code ${code}`);
    }
    shutdown(code ?? 0);
  });
  children.push(child);
  return child;
}

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      try {
        child.kill("SIGTERM");
      } catch {}
    }
  }
  process.exit(code);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

launch("server", process.execPath, ["server/index.mjs"]);
launch("vite", process.platform === "win32" ? "npx.cmd" : "npx", ["vite"]);
