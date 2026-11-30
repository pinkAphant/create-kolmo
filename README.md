# `@pinkaphant/create-kolmo`

Scaffold a playable Kolmo game with React, TypeScript, Vite, and Rapier.

## Nautical towing game

```bash
npx @pinkaphant/create-kolmo@latest my-longline-game --template longline
cd my-longline-game
npm run dev
```

Longline includes the complete deterministic sea simulation, boat controls, tow line, collectible crates, radar, camera modes, and HUD. **WASD** or the **arrow keys** steer the boat.

## Road and vehicle sandbox

```bash
npx @pinkaphant/create-kolmo@latest my-road-game
cd my-road-game
npm run dev
```

The default road template includes a road heightfield, vehicle, on-foot controller, and toolgun. **WASD** moves, **Shift** runs, **F** boards, and **Space** jumps.

Add `--no-install` to either command to skip dependency installation.
