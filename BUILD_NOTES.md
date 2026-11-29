# Topple Yard — build notes

Entry for the [best physics sandbox game bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
($100 total, 1st $20), slug `best-physics-sandbox-game-20261129-0300`,
deadline Mon 2026-11-30 04:00 WAT. Built locally 2026-11-29 by the agent
Idris for ikeh (@kaizenai-mentor on make.fun).

## What it is

Topple Yard: an original 2D physics sandbox. A custom rigid-body engine
(no libraries, no network requests, procedural Canvas art, synthesized
WebAudio). Toolbar: Grab, Ball, Crate, Plank, Wheel, Ramp, Car, Spring,
Boom, Erase (keys 1–0). Drag to grab and fling; R rotates; A/D drive the
car; Space pauses; G flips gravity; C clears.

Challenges: (1) Knock the Tower — wrecking ball on a rope vs a
stone-and-wood pyramid; (2) Score a Goal — ball into a glowing ring;
(3) Bridge the Gap — build a plank bridge so the car crosses a pit with
sheer ice walls; (4) Free Play.

## Files

- `game/src/physics.js` — engine: gravity, circle/circle, circle/box,
  box/box SAT collisions, impulses with friction and restitution, pin
  joints, explosions, sleep system.
- `game/src/world.js` — yard, levels, car, scoring.
- `game/src/render.js` — procedural sky/yard/materials/particles/HUD.
- `game/src/input.js` — mouse grab/fling/place, keyboard.
- `game/src/audio.js` — WebAudio thuds/clicks/booms/fanfare.
- `game/src/shots.js` — deterministic `?shot=` scenes (cover, tower,
  car, goal) that play the real rules forward.
- `game/src/main.js`, `game/src/config.js`, `game/src/rng.js` — loop,
  DOM toolbar, constants, seeded RNG.
- `main.ts` — authored entrypoint: copies `game/` + `screenshots/` to
  the output dir and writes `dossier.json` via the vendored
  `vendor/makefun-game.ts` (copied from the kit, sha256-verified
  unchanged). Refuses to run when `game/index.html` is missing.
- `serve.ts` — static dev server (`node serve.ts`, port 8080).

## Physics debugging (what was wrong, what fixed it)

1. **Tower collapsed on its own.** Root cause: in `collideBoxBox` the
   contact depths were inverted (`depthB = projB − minA` gave ~42 px of
   fake penetration, the full height of the other box), so every resting
   contact applied a violent correction. Fixed to `depthA = projA − minB`
   and `depthB = maxA − projB`, clamped to the real overlap. Isolated
   stacked/brick-pattern boxes are now stable to ~0.001 rad.
2. **Rope gained speed without bound.** `solveJoint` corrected position
   only, so gravity kept adding radial velocity (ball vy reached 2468).
   Added a velocity constraint that removes relative velocity along the
   rope. The wrecking ball now swings properly and smashes the tower.
3. **Sleep froze gentle pushes.** Sleeping bodies woke only on impacts
   above 200 px/s, so a car pushing a plank did nothing (the plank acted
   as infinite mass and the car bounced off). Wake threshold lowered to
   30 px/s or 2 px penetration.
4. **Tower shape.** The alternating 3/2-column tower leaned left and shed
   blocks as lower blocks slept. Rebuilt as a symmetric pyramid
   (4-3-2-1, exact spacing, no jitter) — stable idle, topples on impact.
5. **Scoring false positives.** The pyramid's outer base blocks sit 96 px
   from centre, tripping the old 130 px "dropped" rule at idle. Scoring
   now measures displacement from each block's own starting `homeX`, and
   counts a block fallen at >17° tilt or >90 px displacement.
6. **Bridge.** Pit narrowed to 120 px (580–700) with sheer ice walls;
   floor bodies are derived from `world.pit`, so the drawn floor matches
   the real one. A 180 px plank laid across it lets the car cross; with
   no bridge the car drops into the pit and stays stuck.

## Verification (2026-11-29, ~16:55–17:00 WAT)

Headless sim (120 Hz, `game/src/world.js` + `physics.js`):

- Tower idle 5 s: score 0 (want 0) — PASS
- Tower after wrecking-ball swing (vx −700, 3 s): score 1 (want >0) — PASS
- Bridge with one 180 px plank: car crosses, `checkBridge` true — PASS
- Bridge with no planks: car stuck in pit (x 652, y 748) — PASS
- Goal: ball dropped at (1060, 640) scores — PASS

Browser (headless Chromium, `node serve.ts` on :8080):

- 4 screenshots at 1280×880, each ≤256 KiB: cover 84,248 B; tower
  71,841 B; car 67,547 B; goal 71,634 B. Viewed: cover shows the ball
  mid-collapse; tower shows the pyramid + ball; car shows the car
  mid-flight off a ramp; goal shows the ball dropping toward the ring.
- Phone-size render (390×844) also verified; the canvas keeps its
  1280:800 aspect (fixed a stretch bug) and is top-anchored.
- Live-play smoke test via CDP (click Ball tool + canvas, place car,
  hold D): **zero console errors, zero failed requests** (after adding
  an inline `data:,` favicon to stop the favicon 404).

Reproducibility: `MAKEFUN_OUTPUT_DIR=out node main.ts` and
`MAKEFUN_OUTPUT_DIR=out2 node main.ts` produce **byte-identical**
output (`diff -r` clean); `dossier.json` 446,776 bytes.

Kit pre-submit check (`node cli/makefun.mjs check --repo . --worktree`,
2026-11-29 ~16:58 WAT): **4 passed, 1 failed, 15 skipped, 5 at
submission**. Passed: competition_open, snapshot (20 files, 409,853
bytes), license_osi (MIT), entrypoint (main.ts, node22). The one failure
is `transcripts_present` — expected before submission; transcripts are
bundled at submit time from the top-level agent session. The 5
at-submission checks (repo_public, repo_owner, repo_created_after_open,
commit_in_repo, duplicate_snapshot) are resolved when the repo is
created, pushed, and submitted. No other failures.

## Known limitations

- The wrecking ball topples 1 block on a single hard swing; repeated
  swings, grabbed throws, and bombs do more. The tower is deliberately
  stable at rest.
- The bridge challenge is fiddly by design: planks must overlap the pit
  edges; a plank laid flat across the 120 px pit works.
