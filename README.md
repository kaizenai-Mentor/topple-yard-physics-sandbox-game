# Topple Yard — a physics sandbox game

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/kaizenai-Mentor/topple-yard-physics-sandbox-game/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/kaizenai-Mentor/topple-yard-physics-sandbox-game/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Build with balls, crates, planks, wheels, ramps and cars — then knock things
down. A complete 2D physics sandbox that runs offline in a desktop browser
from its own static files, with a custom rigid-body engine written for this
game (circles and rotated boxes, pin joints, mouse-spring grabbing).

## Play

Open `game/index.html` from any static server (`node serve.ts`, then
http://localhost:8080). No network requests, no libraries.

- **Toolbar (keys 1–0):** Grab, Ball, Crate, Plank, Wheel, Ramp, Car, Spring, Boom, Erase
- **Mouse:** click to place a part, drag a part to grab and fling it
- **R** rotates the part you are about to place · **A / D** drive the car ·
  **Space** pauses · **G** flips gravity · **C** clears the yard

## Challenges

1. **Knock the Tower** — topple the stone-and-wood tower; every block that ends up lying down scores.
2. **Score a Goal** — roll or throw a ball into the glowing goal ring.
3. **Bridge the Gap** — build a bridge so the car can cross the pit.
4. **Free Play** — an empty yard.

## How it is built

- `game/src/physics.js` — the rigid-body engine: gravity, integration, circle/circle, circle/box and box/box (SAT) collisions, impulse with friction and restitution, pin joints, explosions.
- `game/src/world.js` — the yard, the challenge levels, the car, and scoring.
- `game/src/render.js` — procedural canvas art: sky, yard, materials, particles, HUD.
- `game/src/input.js` — mouse and keyboard: placing, grabbing, flinging, driving.
- `game/src/audio.js` — synthesized WebAudio thuds, clicks, booms and win fanfare. No audio files.
- `game/src/shots.js` — deterministic screenshot scenes that play the real rules forward.
- `game/src/config.js`, `game/src/rng.js` — constants, tools, levels, seeded RNG.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` and writes `dossier.json` with the vendored make.fun library.

Entry for the [best physics sandbox game bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300) ($100, ends Mon 2026-11-30 04:00 WAT).
