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
    assert.equal(pkg.dependencies["@pinkaphant/ecctrl"], "2.0.4-beta.6");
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


test("copies the complete Longline game when --template longline is requested", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "create-kolmo-longline-test-"));
  const target = path.join(tmp, "anonymous-sea-game");
  try {
    const res = spawnSync(process.execPath, [binPath, target, "--template", "longline", "--no-install"], { encoding: "utf8" });
    assert.equal(res.status, 0, res.stderr);
    const pkg = JSON.parse(fs.readFileSync(path.join(target, "package.json"), "utf8"));
    assert.equal(pkg.name, "anonymous-sea-game");
    assert.equal(pkg.dependencies["@pinkaphant/kolmo"], "^0.10.0");
    assert.equal(pkg.dependencies["@khr3/roads"], undefined);
    const app = fs.readFileSync(path.join(target, "src/App.tsx"), "utf8");
    assert.match(app, /Longline needs WebGL/);
    assert.ok(fs.existsSync(path.join(target, "src/game/simulation.ts")));
    assert.ok(fs.existsSync(path.join(target, "src/components/Ocean.tsx")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("rejects unknown templates instead of silently generating the road demo", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "create-kolmo-unknown-test-"));
  const target = path.join(tmp, "not-created");
  try {
    const res = spawnSync(process.execPath, [binPath, target, "--template", "unknown", "--no-install"], { encoding: "utf8" });
    assert.equal(res.status, 1);
    assert.match(res.stderr, /Unknown template/);
    assert.equal(fs.existsSync(target), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
