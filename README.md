# `@pinkaphant/create-kolmo`

Scaffold a playable Kolmo game with React, TypeScript, Vite, and Rapier.

## Longline, the tugboat

```bash
npm create @pinkaphant/kolmo@latest my-longline-game -- --template longline
cd my-longline-game
npm run dev
```

Longline is the water demo: sea, boat, tow line, crates, radar, HUD. **WASD** or the arrow keys steer the boat. It stays that game.

## Lonedrive

```bash
npm create @pinkaphant/kolmo@latest my-drive -- --template lonedrive
```

A long seeded road and one car. Respectful spoof of The Long Drive. Not the tugboat.

## Dust

```bash
npm create @pinkaphant/kolmo@latest my-dust -- --template dust
```

An island, a body, and a scrap car. Facepunch Rust in spirit. **WASD** walks. **E** or **F** boards.

## Road and vehicle sandbox

```bash
npx @pinkaphant/create-kolmo@latest my-road-game
cd my-road-game
npm run dev
```

The default road template generates a seeded `@khr3/roads` continuous spline (`<RoadRibbon>`), grades a `384 m` terrain pad, places a cyclotomic `@khr3/c12` `planSettlement` village (`<Settlement>` with Rapier revolute-hinged doors), and mounts a vehicle, on-foot controller, toolgun, HUD, and `<Radar>`. **WASD** moves, **Shift** runs, **E** or **F** boards, **R** uprights, **T** or right-click spawns from the toolgun, and **Space** jumps.

Add `--no-install` (or `--skip-install`) to either command to skip dependency installation.
