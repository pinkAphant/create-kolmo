import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

const binPath = path.resolve(import.meta.dirname, "../bin/create-kolmo.mjs");

test("scaffolds the default road Vite + React 19 + TypeScript project with KOLMO_SINGLETON_DEDUPE", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "create-kolmo-road-"));
  const target = path.join(tmp, "my-road-game");
  try {
    const res = spawnSync(process.execPath, [binPath, target, "--no-install"], { encoding: "utf8" });
    assert.equal(res.status, 0, res.stderr);

    const pkg = JSON.parse(fs.readFileSync(path.join(target, "package.json"), "utf8"));
    assert.equal(pkg.name, "my-road-game");
    assert.equal(pkg.dependencies["@dimforge/rapier3d-compat"], "0.19.2");
    assert.equal(pkg.dependencies["@pinkaphant/ecctrl"], "2.0.4-beta.9");
    assert.equal(pkg.dependencies["@pinkaphant/kolmo"], "^0.14.0");
    assert.ok(pkg.dependencies["@react-three/drei"]);
    assert.ok(pkg.dependencies["@khr3/core"]);
    assert.equal(pkg.dependencies["@khr3/roads"], "^0.1.2");
    assert.equal(pkg.dependencies["@khr3/c12"], "^0.4.0");
    assert.ok(pkg.dependencies["koota"]);

    const viteCfg = fs.readFileSync(path.join(target, "vite.config.ts"), "utf8");
    assert.ok(viteCfg.includes("KOLMO_SINGLETON_DEDUPE"));
    const app = fs.readFileSync(path.join(target, "src/App.tsx"), "utf8");
    assert.match(app, /size=\{\[384, 384\]\}/);
    assert.match(app, /<RoadRibbon/);
    assert.match(app, /<Settlement/);
    assert.match(app, /planSettlement/);
    assert.match(app, /<Radar/);
    assert.ok(fs.existsSync(path.join(target, "src/main.tsx")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("copies the complete Longline game when --template longline is requested", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "create-kolmo-longline-"));
  const target = path.join(tmp, "anonymous-sea-game");
  try {
    const res = spawnSync(process.execPath, [binPath, target, "--template", "longline", "--no-install"], { encoding: "utf8" });
    assert.equal(res.status, 0, res.stderr);
    const pkg = JSON.parse(fs.readFileSync(path.join(target, "package.json"), "utf8"));
    assert.equal(pkg.name, "anonymous-sea-game");
    assert.equal(pkg.dependencies["@pinkaphant/kolmo"], "^0.14.0");
    assert.equal(pkg.dependencies["@pinkaphant/ecctrl"], "2.0.4-beta.9");
    assert.equal(pkg.dependencies["@khr3/roads"], undefined);
    const app = fs.readFileSync(path.join(target, "src/App.tsx"), "utf8");
    assert.match(app, /Longline needs WebGL/);
    assert.ok(fs.existsSync(path.join(target, "src/game/simulation.ts")));
    assert.ok(fs.existsSync(path.join(target, "src/game/physics.test.ts")));
    assert.ok(fs.existsSync(path.join(target, "src/components/Ocean.tsx")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("scaffolds lonedrive with streamed 8 km road sectors and @react-three/drei", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "create-kolmo-lonedrive-"));
  const target = path.join(tmp, "my-lonedrive");
  try {
    const res = spawnSync(process.execPath, [binPath, target, "--template=lonedrive", "--no-install"], { encoding: "utf8" });
    assert.equal(res.status, 0, res.stderr);
    const pkg = JSON.parse(fs.readFileSync(path.join(target, "package.json"), "utf8"));
    assert.equal(pkg.name, "my-lonedrive");
    assert.ok(pkg.dependencies["@react-three/drei"]);
    assert.ok(pkg.dependencies["@khr3/roads"]);
    const app = fs.readFileSync(path.join(target, "src/App.tsx"), "utf8");
    assert.match(app, /StreamedHighwayTerrain/);
    assert.match(app, /<RoadRibbon/);
    assert.match(app, /<Radar/);
    assert.match(app, /const CHUNK_SIZE = 288;/);
    assert.match(app, /const CHUNK_SEGMENTS = 96;/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("scaffolds dust with island sea, outpost props, and @react-three/drei", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "create-kolmo-dust-"));
  const target = path.join(tmp, "my-dust");
  try {
    const res = spawnSync(process.execPath, [binPath, target, "--template", "dust", "--no-install"], { encoding: "utf8" });
    assert.equal(res.status, 0, res.stderr);
    const pkg = JSON.parse(fs.readFileSync(path.join(target, "package.json"), "utf8"));
    assert.equal(pkg.name, "my-dust");
    assert.ok(pkg.dependencies["@react-three/drei"]);
    const app = fs.readFileSync(path.join(target, "src/App.tsx"), "utf8");
    assert.match(app, /IslandSea/);
    assert.match(app, /const SEA_SIZE = 576;/);
    assert.match(app, /size=\{\[384, 384\]\}/);
    assert.match(app, /gas-canopy-roof\.glb/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("rejects unknown templates and non-empty directories", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "create-kolmo-unknown-"));
  const target = path.join(tmp, "not-created");
  const nonEmpty = path.join(tmp, "occupied");
  fs.mkdirSync(nonEmpty);
  fs.writeFileSync(path.join(nonEmpty, "keep.txt"), "hi");
  try {
    const res = spawnSync(process.execPath, [binPath, target, "--template", "unknown", "--no-install"], { encoding: "utf8" });
    assert.equal(res.status, 1);
    assert.match(res.stderr, /Unknown template/);
    assert.equal(fs.existsSync(target), false);

    const res2 = spawnSync(process.execPath, [binPath, nonEmpty, "--no-install"], { encoding: "utf8" });
    assert.equal(res2.status, 1);
    assert.match(res2.stderr, /already exists and is not empty/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
