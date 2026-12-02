# `@pinkaphant/create-kolmo`

Scaffold a playable Kolmo game with React, TypeScript, Vite, and Rapier ([`./bin/create-kolmo.mjs`](./bin/create-kolmo.mjs)).

## Longline, the tugboat ([`./templates/longline`](./templates/longline))

```bash
npm create @pinkaphant/kolmo@latest my-longline-game -- --template longline
cd my-longline-game
npm run dev
```

Longline is the water demo: sea, boat, tow line, crates, radar, HUD. **WASD** or the arrow keys steer the boat. It stays that game.

## Lonedrive ([`./templates/lonedrive`](./templates/lonedrive))

```bash
npm create @pinkaphant/kolmo@latest my-drive -- --template lonedrive
```

A long seeded road and one car. Respectful spoof of The Long Drive. Not the tugboat.

## Dust ([`./templates/dust`](./templates/dust))

```bash
npm create @pinkaphant/kolmo@latest my-dust -- --template dust
```

An island, a body, and a scrap car. Facepunch Rust in spirit. **WASD** walks. **E** or **F** boards.

## Road and vehicle sandbox ([`./templates/road`](./templates/road))

```bash
npx @pinkaphant/create-kolmo@latest my-road-game
cd my-road-game
npm run dev
```

The default road template generates a seeded `@khr3/roads` continuous spline (`<RoadRibbon>`), grades a `384 m` terrain pad, places a cyclotomic `@khr3/c12` `planSettlement` village (`<Settlement>` with Rapier revolute-hinged doors), and mounts a vehicle, on-foot controller, toolgun, HUD, `<Radar>`, and `<Game dropSpawn>` zero-UI `.glb` drop-to-drive. **WASD** moves, **Shift** runs, **Space** jumps, **C** brakes, **E** or **F** boards, **R** uprights, **O** cycles sky lighting, and **T** or right-click spawns from the toolgun.

Add `--no-install` (or `--skip-install`) to either command to skip dependency installation.
