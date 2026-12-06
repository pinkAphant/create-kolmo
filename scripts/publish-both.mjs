#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repoRoot = path.resolve(import.meta.dirname, "..");
const isWin = process.platform === "win32";
const dryRun = process.argv.includes("--dry-run");

function run(cmd, args, cwd = repoRoot, extraEnv = {}) {
  const res = spawnSync(cmd, args, {
    cwd,
    stdio: "inherit",
    shell: isWin,
    env: { ...process.env, ...extraEnv },
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

console.log("1/3 Running full create-kolmo test & 6-template LIVE npm registry build verification...");
run("npm", ["test"], repoRoot, { CREATE_KOLMO_TEST_REGISTRY: "1" });

const pubArgs = ["publish", "--access", "public", ...(dryRun ? ["--dry-run"] : [])];

console.log("\n2/3 Publishing scoped @pinkaphant/create-kolmo...");
run("npm", pubArgs, repoRoot);

const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), "create-kolmo-unscoped-"));
try {
  for (const item of ["bin", "templates", "LICENSE", "README.md"]) {
    const src = path.join(repoRoot, item);
    if (fs.existsSync(src)) {
      fs.cpSync(src, path.join(stageDir, item), { recursive: true });
    }
  }
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
  pkg.name = "create-kolmo";
  delete pkg.scripts?.["release:both"];
  fs.writeFileSync(path.join(stageDir, "package.json"), JSON.stringify(pkg, null, 2) + "\n");

  console.log(`\n3/3 Publishing unscoped create-kolmo@${pkg.version} from clean temp directory...`);
  run("npm", pubArgs, stageDir);
} finally {
  fs.rmSync(stageDir, { recursive: true, force: true });
}
