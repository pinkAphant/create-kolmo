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

The default road template includes a road heightfield, vehicle, on-foot controller, and toolgun. **WASD** moves, **Shift** runs, **F** boards, and **Space** jumps.

Add `--no-install` to either command to skip dependency installation.
