#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
let targetArg = "";
let skipInstall = false;
let template = "road";

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--no-install" || a === "--skip-install") {
    skipInstall = true;
  } else if (a === "--template") {
    template = args[++i] || "";
  } else if (a.startsWith("--template=")) {
    template = a.slice("--template=".length);
  } else if (a === "-h" || a === "--help") {
    console.log(
      "Usage: npm create @pinkaphant/kolmo@latest <project-dir> [--template road|longline] [--no-install]\n" +
      "   or: npx @pinkaphant/create-kolmo@latest <project-dir> [--template road|longline] [--no-install]",
    );
    process.exit(0);
  } else if (!a.startsWith("-") && !targetArg) {
    targetArg = a;
  } else {
    console.error(`Error: Unknown argument "${a}".`);
    process.exit(1);
  }
}

if (template !== "road" && template !== "longline") {
  console.error(`Error: Unknown template "${template}". Available templates: road, longline.`);
  process.exit(1);
}

const dirName = targetArg || "kolmo-game";
const root = path.resolve(process.cwd(), dirName);
const pkgName = path
  .basename(root)
  .toLowerCase()
  .replace(/[^a-z0-9._-]+/g, "-")
  .replace(/^-+|-+$/g, "") || "kolmo-game";

if (fs.existsSync(root) && fs.readdirSync(root).length > 0) {
  console.error(`Error: Target directory "${root}" already exists and is not empty.`);
  process.exit(1);
}

function finishProject() {
  console.log(`\nScaffolded Kolmo ${template} project in ${root}`);

  if (!skipInstall) {
    console.log("Installing dependencies with npm...");
    const res = spawnSync("npm", ["install"], { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
    if (res.status !== 0) {
      console.error("\nnpm install exited with an error. Run `npm install` inside the project directory.");
      process.exit(res.status ?? 1);
    }
  }

  console.log(`\nReady! Next steps:\n  cd ${dirName}\n  npm run dev\n`);
}

if (template === "longline") {
  const templateRoot = path.resolve(import.meta.dirname, "../templates/longline");
  fs.cpSync(templateRoot, root, { recursive: true });
  const templatePkgPath = path.join(root, "package.json");
  const templatePkg = JSON.parse(fs.readFileSync(templatePkgPath, "utf8"));
  templatePkg.name = pkgName;
  fs.writeFileSync(templatePkgPath, JSON.stringify(templatePkg, null, 2) + "\n");
  fs.writeFileSync(path.join(root, ".gitignore"), "node_modules/\ndist/\n.DS_Store\n*.local\n");
  finishProject();
  process.exit(0);
}

fs.mkdirSync(path.join(root, "src"), { recursive: true });

const pkgJson = {
  name: pkgName,
  version: "0.1.0",
  private: true,
  type: "module",
  scripts: {
    dev: "vite",
    typecheck: "tsc --noEmit",
    build: "tsc --noEmit && vite build",
    preview: "vite preview",
  },
  dependencies: {
    "@dimforge/rapier3d-compat": "0.19.2",
    "@khr3/c12": "^0.3.12",
    "@khr3/core": "^0.2.15",
    "@khr3/roads": "^0.1.1",
    "@pinkaphant/ecctrl": "2.0.4-beta.6",
    "@pinkaphant/kolmo": "^0.5.6",
    "@react-three/drei": "^10.7.7",
    "@react-three/fiber": "^9.6.1",
    "@react-three/rapier": "^2.2.0",
    koota: "^0.6.6",
    maath: "^0.10.8",
    react: "^19.2.7",
    "react-dom": "^19.2.7",
    three: "^0.184.0",
    zustand: "^5.1.0",
  },
  devDependencies: {
    "@types/react": "^19.2.16",
    "@types/react-dom": "^19.2.3",
    "@types/three": "^0.184.0",
    "@vitejs/plugin-react": "^4.5.2",
    typescript: "^5.8.3",
    vite: "^6.3.5",
  },
};

fs.writeFileSync(path.join(root, "package.json"), JSON.stringify(pkgJson, null, 2) + "\n");

fs.writeFileSync(
  path.join(root, ".gitignore"),
  "node_modules/\ndist/\n.DS_Store\n*.local\n",
);

fs.writeFileSync(
  path.join(root, "tsconfig.json"),
  JSON.stringify(
    {
      compilerOptions: {
        target: "ES2022",
        lib: ["ES2022", "DOM", "DOM.Iterable"],
        module: "ESNext",
        moduleResolution: "bundler",
        jsx: "react-jsx",
        strict: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        skipLibCheck: true,
        isolatedModules: true,
      },
      include: ["src", "vite.config.ts"],
    },
    null,
    2,
  ) + "\n",
);

fs.writeFileSync(
  path.join(root, "vite.config.ts"),
  `import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { KOLMO_SINGLETON_DEDUPE } from "@pinkaphant/kolmo/vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: KOLMO_SINGLETON_DEDUPE,
  },
});
`,
);

fs.writeFileSync(
  path.join(root, "index.html"),
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>${pkgName}</title>
    <style>
      html, body, #root { margin: 0; width: 100%; height: 100%; overflow: hidden; background: #090d16; }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
);

fs.writeFileSync(
  path.join(root, "src", "App.tsx"),
  `import { useMemo, useRef } from "react";
import {
  Game,
  Terrain,
  Actor,
  Vehicle,
  Prop,
  Toolgun,
  Hud,
  type EcctrlHandle,
} from "@pinkaphant/kolmo";
import { growRoad, makeTerrain, sampleRapierHeightfield, frontage } from "@khr3/roads";

const VAULT = "https://khr3.optimuspi.workers.dev/assets";

export default function App() {
  const actorRef = useRef<EcctrlHandle>(null);

  const { heights, startPos, lotPos } = useMemo(() => {
    const road = growRoad(42, {
      length: 600,
      halfWidth: 4.5,
      controlSpacing: 35,
      maxTurn: 0.28,
      maxGrade: 0.06,
      hilliness: 18,
      start: [0, 0, -140],
    });
    const land = makeTerrain(42, road, {
      amplitude: 12,
      noise: { wavelength: 140, octaves: 4, gain: 0.5, lacunarity: 2 },
      maxSlope: 0.55,
      minShoulder: 6,
      verge: 2,
    });
    const heights = sampleRapierHeightfield(land, [-160, 0, -160], 320, 128);
    const s0 = road.at(25).pos;
    const lot = frontage(road, { spacing: 24, setback: 3 })[0];
    return {
      heights,
      startPos: [s0[0], s0[1] + 1.4, s0[2]] as [number, number, number],
      lotPos: lot
        ? ([lot.front[0], lot.groundY, lot.front[2]] as [number, number, number])
        : ([10, 0, 20] as [number, number, number]),
    };
  }, []);

  return (
    <>
      <Game skybox="day">
        <Terrain heights={heights} segments={128} size={[320, 320]} />
        <Vehicle id="r34" src={\`\${VAULT}/cars/nissan_skyline_r34.glb\`} position={startPos} />
        <Prop src={\`\${VAULT}/city/door_hinged_single_900x2100.glb\`} position={lotPos} fixed />
        <Actor ref={actorRef} position={[startPos[0] - 3.2, startPos[1] + 0.8, startPos[2]]} />
        <Toolgun
          src={\`\${VAULT}/weapons/kolmogorov_pistol.glb\`}
          actorRef={actorRef}
          defaultArmedAsset={{
            id: "supra",
            name: "Supra A80",
            src: \`\${VAULT}/cars/toyota_supra_a80.glb\`,
            kind: "vehicle",
          }}
        />
      </Game>
      <Hud />
    </>
  );
}
`,
);

fs.writeFileSync(
  path.join(root, "src", "main.tsx"),
  `import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.js";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
`,
);

finishProject();
