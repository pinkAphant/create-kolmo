import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

const binPath = path.resolve(import.meta.dirname, "../bin/create-kolmo.mjs");

test("scaffolds a complete Kolmo Vite + React 19 + TypeScript project with KOLMO_SINGLETON_DEDUPE", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "create-kolmo-test-"));
  const target = path.join(tmp, "my-road-game");
  try {
    const res = spawnSync(process.execPath, [binPath, target, "--no-install"], { encoding: "utf8" });
    assert.equal(res.status, 0, res.stderr);

    const pkg = JSON.parse(fs.readFileSync(path.join(target, "package.json"), "utf8"));
    assert.equal(pkg.name, "my-road-game");
    assert.equal(pkg.dependencies["@dimforge/rapier3d-compat"], "0.19.2");
    assert.equal(pkg.dependencies["@pinkaphant/ecctrl"], "2.0.4-beta.5");
    assert.ok(pkg.dependencies["@pinkaphant/kolmo"]);
    assert.ok(pkg.dependencies["@khr3/core"]);
    assert.ok(pkg.dependencies["@khr3/roads"]);
    assert.ok(pkg.dependencies["@khr3/c12"]);

    const viteCfg = fs.readFileSync(path.join(target, "vite.config.ts"), "utf8");
    assert.ok(viteCfg.includes("KOLMO_SINGLETON_DEDUPE"));
    assert.ok(fs.existsSync(path.join(target, "src/App.tsx")));
    assert.ok(fs.existsSync(path.join(target, "src/main.tsx")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
