import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

const repoRoot = path.resolve(import.meta.dirname, "..");
const binPath = path.resolve(repoRoot, "bin/create-kolmo.mjs");
const templatesRoot = path.resolve(repoRoot, "templates");

const CANONICAL_TEMPLATES = ["road", "tugline", "longline", "dust", "demolition", "evolution"];

function collectSourceFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|css|html)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

test("ships the exact 6 canonical template directories and no stale lonedrive directory", () => {
  const dirs = fs
    .readdirSync(templatesRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  assert.deepEqual(dirs, [...CANONICAL_TEMPLATES].sort());
  assert.equal(fs.existsSync(path.join(templatesRoot, "lonedrive")), false);
  assert.equal(fs.existsSync(path.join(repoRoot, ".pack")), false);
});

test("enforces shared dependency baseline, strict tsconfig, KOLMO_SINGLETON_DEDUPE, and OKLCH index.html across all 6 templates", () => {
  for (const name of CANONICAL_TEMPLATES) {
    const dir = path.join(templatesRoot, name);
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));

    assert.equal(pkg.dependencies["@pinkaphant/kolmo"], "^0.24.2", `${name}: @pinkaphant/kolmo`);
    assert.equal(pkg.dependencies["@khr3/core"], "^0.3.2", `${name}: @khr3/core`);
    assert.equal(pkg.dependencies["@pinkaphant/ecctrl"], "2.0.4-beta.14", `${name}: @pinkaphant/ecctrl`);
    assert.equal(pkg.dependencies["@dimforge/rapier3d-compat"], "0.19.2", `${name}: @dimforge/rapier3d-compat`);
    assert.match(pkg.dependencies["three"], /^\^?0\.184\.0$/, `${name}: three`);
    assert.equal(pkg.scripts.mcp, "kolmo-mcp", `${name}: mcp script`);
    assert.ok(fs.existsSync(path.join(dir, ".mcp.json")), `${name}: .mcp.json`);
    assert.equal(pkg.devDependencies["typescript"], "^5.8.3", `${name}: typescript`);
    if (pkg.devDependencies["@types/node"]) {
      assert.doesNotMatch(pkg.devDependencies["@types/node"], /^\^26/, `${name}: bogus @types/node`);
    }

    const viteCfg = fs.readFileSync(path.join(dir, "vite.config.ts"), "utf8");
    assert.match(viteCfg, /import\s+\{\s*KOLMO_SINGLETON_DEDUPE,\s*kolmoMcpBridgePlugin\s*\}\s+from\s+"@pinkaphant\/kolmo\/vite"/, `${name}: vite dedupe import`);
    assert.match(viteCfg, /kolmoMcpBridgePlugin\(\)/, `${name}: vite mcp bridge plugin`);
    assert.match(viteCfg, /dedupe:\s*KOLMO_SINGLETON_DEDUPE/, `${name}: vite dedupe usage`);

    const tsconfig = JSON.parse(fs.readFileSync(path.join(dir, "tsconfig.json"), "utf8"));
    assert.equal(tsconfig.compilerOptions.strict, true, `${name}: tsconfig strict`);
    assert.equal(tsconfig.compilerOptions.noEmit, true, `${name}: tsconfig noEmit`);

    const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
    assert.match(html, /oklch\(13\.5%\s+0\.007\s+265\)/, `${name}: OKLCH canvas background`);
    assert.match(html, /Space\+Grotesk/, `${name}: Space Grotesk font`);
    assert.match(html, /IBM\+Plex\+Mono/, `${name}: IBM Plex Mono font`);
    assert.match(html, /tabular-nums/, `${name}: tabular-nums`);
    assert.doesNotMatch(html, /#000000|#b9dbea/i, `${name}: no flash background`);
  }
});

test("anti-slop source audit: zero setState in useFrame, zero banned gradients/rounded-2xl/clamp/emoji chrome", () => {
  const bannedPatterns = [
    { re: /rounded-2xl/, label: "rounded-2xl" },
    { re: /bg-gradient-to-/, label: "Tailwind gradient class" },
    { re: /from-(?:purple|indigo|violet|fuchsia|pink)-/, label: "banned purple/pink gradient token" },
    { re: /background-clip:\s*text/, label: "gradient-clipped text" },
    { re: /font-size:\s*clamp\(|fontSize:\s*["'`]clamp\(/, label: "fluid clamp() header in workbench UI" },
    { re: /🔇|🔊/, label: "emoji speaker button" },
  ];

  for (const name of CANONICAL_TEMPLATES) {
    const files = collectSourceFiles(path.join(templatesRoot, name));
    for (const file of files) {
      const src = fs.readFileSync(file, "utf8");
      for (const { re, label } of bannedPatterns) {
        assert.doesNotMatch(src, re, `${name} (${path.basename(file)}): ${label}`);
      }

      if (/\.(ts|tsx)$/.test(file)) {
        // Collect React state setter identifiers (`const [foo, setFoo] = useState(...)`)
        const setters = [];
        for (const m of src.matchAll(/const\s+\[\s*\w+\s*,\s*(\w+)\s*\]\s*=\s*(?:React\.)?useState\b/g)) {
          setters.push(m[1]);
        }
        // Inspect every `useFrame(` callback body up to its matching closing `)`
        let searchFrom = 0;
        while (true) {
          const idx = src.indexOf("useFrame(", searchFrom);
          if (idx < 0) break;
          let depth = 0;
          let end = idx + "useFrame(".length;
          let started = true;
          depth = 1;
          while (end < src.length && depth > 0) {
            const ch = src[end++];
            if (ch === "(") depth++;
            else if (ch === ")") depth--;
          }
          if (started) {
            const body = src.slice(idx, end);
            for (const setter of setters) {
              assert.equal(
                new RegExp(`\\b${setter}\\s*\\(`).test(body),
                false,
                `${name} (${path.basename(file)}): React state setter "${setter}" called inside useFrame`,
              );
            }
            assert.doesNotMatch(body, /\bsetState\s*\(/, `${name} (${path.basename(file)}): setState inside useFrame`);
          }
          searchFrom = end;
        }
      }
    }
  }
});

test("scaffolds road, tugline, longline (+ lonedrive alias), dust, demolition, and evolution cleanly", () => {
  const listRes = spawnSync(process.execPath, [binPath, "--list"], { encoding: "utf8" });
  assert.equal(listRes.status, 0, listRes.stderr);
  assert.deepEqual(listRes.stdout.trim().split(/\r?\n/).sort(), [...CANONICAL_TEMPLATES].sort());

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "create-kolmo-cli-"));
  try {
    for (const tpl of [...CANONICAL_TEMPLATES, "lonedrive"]) {
      const target = path.join(tmp, `app-${tpl}`);
      const args =
        tpl === "road"
          ? [binPath, target, "--no-install"]
          : tpl === "tugline"
            ? [binPath, target, "-t", tpl, "--no-install"]
            : [binPath, target, `--template=${tpl}`, "--no-install"];
      const res = spawnSync(process.execPath, args, { encoding: "utf8" });
      assert.equal(res.status, 0, `${tpl}: ${res.stderr}`);
      const pkg = JSON.parse(fs.readFileSync(path.join(target, "package.json"), "utf8"));
      assert.equal(pkg.name, `app-${tpl}`);
      assert.equal(pkg.dependencies["@pinkaphant/kolmo"], "^0.24.2");
      assert.equal(pkg.dependencies["@khr3/core"], "^0.3.2");
    }

    // Verify lonedrive maps identically to longline
    const longApp = fs.readFileSync(path.join(tmp, "app-longline/src/App.tsx"), "utf8");
    const loneApp = fs.readFileSync(path.join(tmp, "app-lonedrive/src/App.tsx"), "utf8");
    assert.equal(loneApp, longApp);
    assert.ok(fs.existsSync(path.join(tmp, "app-longline/src/highway.ts")));

    // Verify template-specific structural invariants
    const roadApp = fs.readFileSync(path.join(tmp, "app-road/src/App.tsx"), "utf8");
    assert.match(roadApp, /<Game\s+skybox="day"\s+dropSpawn>/);
    assert.match(roadApp, /computeSplineSpawnPose/);
    assert.match(roadApp, /createAssetVault/);
    assert.match(roadApp, /runBoxCarTournament/);
    assert.ok(fs.existsSync(path.join(tmp, "app-road/.mcp.json")));

    const dustApp = fs.readFileSync(path.join(tmp, "app-dust/src/App.tsx"), "utf8");
    assert.match(dustApp, /<Water\s+size=\{\[576,\s*576\]\}/);
    assert.doesNotMatch(dustApp, /IslandSea|SEA_VERT|SEA_FRAG/);
    assert.match(dustApp, /computeSurfaceSpawnPose/);
    assert.match(dustApp, /<Settlement/);

    const tugStore = fs.readFileSync(path.join(tmp, "app-tugline/src/game/store.ts"), "utf8");
    assert.match(tugStore, /kolmo-tugline:best:\$\{sea\}/);
    const tugScene = fs.readFileSync(path.join(tmp, "app-tugline/src/components/Scene.tsx"), "utf8");
    assert.match(tugScene, /<PhysicsWorld/);

    const demoApp = fs.readFileSync(path.join(tmp, "app-demolition/src/App.tsx"), "utf8");
    assert.match(demoApp, /compileKolmogorovCarBundle/);
    assert.match(demoApp, /stepDerbyAutopilot/);
    assert.match(demoApp, /applyImpactImpulse/);

    const evoApp = fs.readFileSync(path.join(tmp, "app-evolution/src/App.tsx"), "utf8");
    assert.match(evoApp, /breedNextGeneration/);
    assert.match(evoApp, /exportKolmogorovCarGlb/);
    assert.match(evoApp, /damp3/);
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

test("installs live dependencies in a shared temp workspace, passes tugline unit tests, and passes tsc --noEmit + vite build across all 6 templates", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "create-kolmo-build-"));
  const isWin = process.platform === "win32";
  try {
    // Scaffold all 6 templates into child workspaces under one root package.json so npm hoists shared deps once
    for (const tpl of CANONICAL_TEMPLATES) {
      const target = path.join(tmp, tpl);
      const res = spawnSync(process.execPath, [binPath, target, "--template", tpl, "--no-install"], { encoding: "utf8" });
      assert.equal(res.status, 0, `scaffold ${tpl}: ${res.stderr}`);
    }

    const forceRegistry = process.env.CREATE_KOLMO_TEST_REGISTRY === "1";
    const localKolmoPkg = path.resolve(repoRoot, "../Kolmo");
    const hasLocalKolmo = !forceRegistry && fs.existsSync(path.join(localKolmoPkg, "dist/index.js"));
    const localKhr3Pkg = path.resolve(repoRoot, "../khr3");
    const hasLocalKhr3 = !forceRegistry && fs.existsSync(path.join(localKhr3Pkg, "dist/index.js"));
    const packTarball = (pkgDir, destDir) => {
      const packRes = spawnSync("npm", ["pack", "--silent", "--pack-destination", destDir], {
        cwd: pkgDir,
        encoding: "utf8",
        shell: isWin,
        timeout: 60_000,
      });
      assert.equal(packRes.status, 0, `npm pack failed in ${pkgDir}:\n${packRes.stderr}`);
      const filename = packRes.stdout.trim().split(/\r?\n/).pop();
      return path.join(destDir, filename);
    };
    const packsDir = path.join(tmp, ".local-packs");
    fs.mkdirSync(packsDir, { recursive: true });
    const kolmoTgz = hasLocalKolmo ? packTarball(localKolmoPkg, packsDir) : null;
    const khr3Tgz = hasLocalKhr3 ? packTarball(localKhr3Pkg, packsDir) : null;
    if (kolmoTgz || khr3Tgz) {
      for (const tpl of CANONICAL_TEMPLATES) {
        const pkgPath = path.join(tmp, tpl, "package.json");
        const tplPkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
        if (kolmoTgz) tplPkg.dependencies["@pinkaphant/kolmo"] = `file:${kolmoTgz}`;
        if (khr3Tgz) tplPkg.dependencies["@khr3/core"] = `file:${khr3Tgz}`;
        fs.writeFileSync(pkgPath, JSON.stringify(tplPkg, null, 2) + "\n");
      }
    }
    const rootPkg = {
      name: "create-kolmo-verify-workspace",
      private: true,
      workspaces: CANONICAL_TEMPLATES,
      overrides: {
        "@dimforge/rapier3d-compat": "0.19.2",
        "@pinkaphant/ecctrl": "2.0.4-beta.14",
        three: "0.184.0",
        ...(khr3Tgz ? { "@khr3/core": `file:${khr3Tgz}` } : {}),
      },
    };
    fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify(rootPkg, null, 2) + "\n");

    const installRes = spawnSync("npm", ["install", "--prefer-online", "--no-audit", "--no-fund"], {
      cwd: tmp,
      encoding: "utf8",
      shell: isWin,
      timeout: 240_000,
    });
    assert.equal(installRes.status, 0, `npm install failed:\n${installRes.stdout}\n${installRes.stderr}`);

    // Run tugline's headless Rapier hydrostatics & game rules unit tests
    const tugTestRes = spawnSync("npm", ["test"], {
      cwd: path.join(tmp, "tugline"),
      encoding: "utf8",
      shell: isWin,
      timeout: 120_000,
    });
    assert.equal(tugTestRes.status, 0, `tugline npm test failed:\n${tugTestRes.stdout}\n${tugTestRes.stderr}`);

    // Run `npm run build` (`tsc --noEmit && vite build`) across all 6 templates
    for (const tpl of CANONICAL_TEMPLATES) {
      const tplDir = path.join(tmp, tpl);
      const buildRes = spawnSync("npm", ["run", "build"], {
        cwd: tplDir,
        encoding: "utf8",
        shell: isWin,
        timeout: 120_000,
      });
      assert.equal(buildRes.status, 0, `${tpl} build failed:\n${buildRes.stdout}\n${buildRes.stderr}`);
      assert.ok(fs.existsSync(path.join(tplDir, "dist/index.html")), `${tpl} dist/index.html missing`);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
