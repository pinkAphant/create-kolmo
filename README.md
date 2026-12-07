# `@pinkaphant/create-kolmo` (`0.9.0`)

Scaffold a playable `@pinkaphant/kolmo@^0.24.2` + `@khr3/core@^0.3.2` + `@pinkaphant/ecctrl@2.0.4-beta.14` 3D physics game with React 19, TypeScript, Vite, and Rapier WASM ([`./bin/create-kolmo.mjs`](./bin/create-kolmo.mjs)) — including 20-byte dyadic vehicle crumple (`VehicleDamageTrait`), BVH barycentric `DecalRingMesh`, 2-stage Voronoi glass fracture, and 3-stage `CLICK-CLACK` door detents.

```bash
npm create @pinkaphant/kolmo@latest my-game -- --template road
cd my-game
npm run dev
```

Pass `--template <name>` to pick any of the 6 templates (`road` is the default; `--template lonedrive` aliases to `longline`). Add `--no-install` (or `--skip-install`) to skip `npm install`.

## Templates

### 1. `road` — Mile High Speedway Driving Game + Live R2 Vault + BoxCar 3D Evolution ([`./templates/road`](./templates/road))

```bash
npm create @pinkaphant/kolmo@latest my-driving-game
```

Default template. Generates a closed `@khr3/roads` Mile High Speedway loop (`<RoadRibbon>`), grades a `576 m` terrain pad, places a cyclotomic `@khr3/c12` `planSettlement` paddock (`<Settlement>` with Rapier revolute-hinged doors), connects live `@khr3/assets` R2 vaults (`@pinkaphant/kolmo/vault`), **BoxCar 3D Evolution + 1-byte `CurveLUT` tuner** (`@pinkaphant/kolmo/cars`), walk-up `[E]` / `[F]` enter/exit `<Actor>` & `<Vehicle>`, `[Tab]` `<ToolgunStudio>` `[1, 1, 1]` SI Asset Gate, UIKit + `@preact/signals-core` `<Hud>`, W3C WebMCP (`navigator.modelContext`), and `.mcp.json` / `npm run mcp` launching the interactive `ui://kolmo/studio.html` MCP App!

- **MCP & WebMCP Architecture**: `kolmo-mcp` runs standalone over stdio (`npm run mcp` / `.mcp.json`), while `/__kolmo_mcp` is local Vite dev middleware (`kolmoMcpBridgePlugin()`, active only when `import.meta.env.DEV` or `enableDevBridge: true`) so static production builds never spam `/__kolmo_mcp`. Browser WebMCP availability (`window.isSecureContext` & `navigator.modelContext.registerTool`) is surfaced on `window.kolmoMcp.diagnostics`.

- **WASD** / **Arrows**: Move or drive · **Shift**: Run / boost · **Space**: Jump · **C**: Brake
- **E** / **F**: Board or exit vehicle · **R**: Flip vehicle upright
- **V**: Toggle FPS / TPS camera · **L**: Toggle vehicle headlights · **N**: Cycle day / dusk / night sky
- **O** or drag-and-drop `.glb`: Auto-rig, spawn, and board any car `.glb` · **T** / right-click: Spawn armed asset

### 2. `tugline` — Gerstner Sea Tugboat & Tow-Line Arcade ([`./templates/tugline`](./templates/tugline))

```bash
npm create @pinkaphant/kolmo@latest my-tugline -- --template tugline
```

90-second Gerstner ocean arcade game powered by `@pinkaphant/kolmo/water` and `@khr3/core` `<PhysicsWorld>`. Pilot a buoyant tugboat towing an 8-float rope line across `Calm`, `Choppy`, or `Rough` seas to lasso drifting cargo crates for up to `×5` combos, complete with headless Rapier hydrostatics tests (`npm test`).

- **W** / **S** or **Up** / **Down**: Ahead / astern · **A** / **D** or **Left** / **Right**: Port / starboard
- **1** / **2** / **3**: Select sea state (menu) · **Enter**: Start round · **Space**: Pause / resume · **R**: Restart round

### 3. `longline` — Endless `+Z` Desert Highway ([`./templates/longline`](./templates/longline))

```bash
npm create @pinkaphant/kolmo@latest my-longline -- --template longline
```

Procedural infinite `+Z` desert highway inspired by *The Long Drive*. Streams `288 m` `@khr3/roads` highway spline and terrain chunks around the player's integer `Z` sector with bounded 9-chunk LRU eviction, places periodic roadside gas stations and swap vehicles, and tracks distance on a `tabular-nums` top odometer (`000.0 km`).

- **WASD** / **Arrows**: Walk or drive · **Shift**: Sprint / boost · **C** / **Space**: Brake
- **E** / **F**: Board or exit vehicle · **R**: Flip upright · **V**: FPS / TPS · **L**: Headlights · **N**: Sky · **O** / drop `.glb`: Import car

### 4. `dust` — Coastal Island, Buoyant Scrap Car & C12 Outpost ([`./templates/dust`](./templates/dust))

```bash
npm create @pinkaphant/kolmo@latest my-dust -- --template dust
```

Coastal island survival sandbox mounting `@pinkaphant/kolmo`'s `<Water>` Gerstner sea, a compact `@khr3/c12` coastal outpost (`<Settlement>`) + fuel depot registered in `<Radar>`, buoyant salvage props, and a surface-tangent (`computeSurfaceSpawnPose`) buoyant scrap hatchback.

- **WASD** / **Arrows**: Walk or drive · **E** / **F**: Board or exit · **V**: FPS / TPS · **L**: Headlights · **N**: Sky · **T** / right-click: Toolgun spawn

### 5. `demolition` — Full-Contact KHR Destructible Demolition Derby ([`./templates/demolition`](./templates/demolition))

```bash
npm create @pinkaphant/kolmo@latest my-derby -- --template demolition
```

`128 m` sunken concave derby bowl with central spine mound and outer rim pit, powered by `@pinkaphant/kolmo/cars` (`compileKolmogorovCarBundle`, `DERBY_PANEL_ROLES`, `stepDerbyAutopilot`, `computeDerbyFitness`). Drive a boardable 4-byte KHR car with `6DOF` rocket boosters against 5 deterministic AI rivals as collision impulses unlatch, swing, and shear `KHR_physics_rigid_bodies` doors, hoods, gates, and bumpers into physical arena debris.

- **WASD** / **Arrows**: Drive · **Shift**: Fire `6DOF` boosters · **C** / **Space**: Brake · **E** / **F**: Exit or board any car
- **V**: FPS / TPS · **L**: Headlights · **N**: Sky · **R**: Upright (or **New Bout** button in top telemetry bar)

### 6. `evolution` — 4-Byte `uint32` BoxCar3D KHR Evolution Gauntlet ([`./templates/evolution`](./templates/evolution))

```bash
npm create @pinkaphant/kolmo@latest my-evolution -- --template evolution
```

Real-time 3D evolutionary car breeder on `@pinkaphant/kolmo/cars` (`createInitialPopulation`, `breedNextGeneration`, `computeGauntletFitness`, `exportKolmogorovCarGlb`). Races 8 simultaneous full-contact `<KhrVehicle>` genomes up a seeded `@khr3/roads` climb/mogul/jump gauntlet at `1x`/`2x`/`4x` physics speed, with live `0xXXXXXXXX` standings, hex gene injection, and one-click Khronos `.glb` export.

- **Click** any row in the standings dock to lock the `maath/easing` chase camera onto that genome
- **Space**: Pause / resume · **1** / **2** / **4**: Set simulation speed · **Inject Hex**: Splice custom `0xXXXXXXXX` gene · **Export .GLB**: Download selected KHR vehicle

## Releasing (`@pinkaphant/create-kolmo` + `create-kolmo`)

Publish `@khr3/core` and `@pinkaphant/kolmo` first, sync `./templates/` with `../Kolmo/templates/`, bump `"version"` in `package.json`, then run:

```bash
npm run release:both
git add -A && git commit -m "feat(templates): Kolmo vX.Y.Z (vA.B.C)" && git tag vA.B.C && git push origin main --tags
```

`npm run release:both` ([`./scripts/publish-both.mjs`](./scripts/publish-both.mjs)) runs the full 6-template `npm test` + `tsc --noEmit` + `vite build` suite, publishes `@pinkaphant/create-kolmo`, and publishes unscoped `create-kolmo` (`npx create-kolmo@latest` / `npm create kolmo@latest`) from an isolated temp directory without mutating `package.json`.
