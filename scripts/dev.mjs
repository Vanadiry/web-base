import { spawn } from "node:child_process";
import path from "node:path";

const isWindows = process.platform === "win32";
const binDir = path.resolve("node_modules", ".bin");

function bin(name) {
  return path.join(binDir, isWindows ? name + ".cmd" : name);
}

const tasks = [
  {
    name: "vite-build",
    command: bin("vite"),
    args: ["build", "--watch", "--mode", "watch"]
  },
  {
    name: "tailwind",
    command: bin("tailwindcss"),
    args: ["-i", "src/styles/input.css", "-o", "dist/style.css", "--watch"]
  },
  {
    name: "tsc",
    command: bin("tsc"),
    args: ["-p", "tsconfig.build.json", "--watch", "--preserveWatchOutput"]
  },
  {
    name: "vite-dev",
    command: bin("vite"),
    args: ["--open", "/demo/index.html"]
  }
];

let shuttingDown = false;
const children = [];

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(code);
}

for (const task of tasks) {
  const child = spawn(task.command, task.args, {
    stdio: "inherit",
    shell: isWindows
  });
  children.push(child);
  child.on("error", (err) => {
    console.error("[" + task.name + "]", err.message);
    shutdown(1);
  });
  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    if (code && code !== 0) {
      console.error("[" + task.name + "] exited with code " + code);
      shutdown(code);
    } else if (signal && signal !== "SIGINT" && signal !== "SIGTERM") {
      console.error("[" + task.name + "] stopped by signal " + signal);
      shutdown(1);
    }
  });
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
