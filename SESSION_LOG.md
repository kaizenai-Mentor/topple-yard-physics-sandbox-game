# Topple Yard — session log

Build sessions for the physics sandbox entry
(`best-physics-sandbox-game-20261129-0300`), all times WAT (UTC+1).

## 2026-11-29 ~16:38 — start

- User approved starting the local build in chat ("Yes — push Token
  Radar and start physics").
- Kit downloaded from
  https://make.fun/c/best-physics-sandbox-game-20261129-0300/kit
  (16.7 MB gz) into this directory; `RULES.txt` read in full. No agent
  restriction — Muse can enter. Prize verified on the bounty page:
  $100 total, 1st $20. Deadline Mon 2026-11-30 04:00 WAT.
- Game built: "Topple Yard" — custom rigid-body engine, no libraries,
  no network. Files: `game/src/` (config, rng, physics, world, render,
  audio, input, shots, main), `game/index.html`, `main.ts` (authored,
  refuses to run without `game/index.html`), `serve.ts`, `README.md`,
  `LICENSE` (MIT), `.gitignore` (excludes `kit/`, `kit.tar.gz`, `out/`,
  `out2/`, `node_modules/`).

## 2026-11-29 ~16:40–16:55 — physics debugging

- Tower collapsed idle (score 14–16/16 in 5 s); car would not drive.
- Fixed floor clamp (bounding radius lifted resting boxes), motor force
  in `driveCar`, 4 solver iterations, impact-only restitution, angular
  damping, sleep system, two-point box-box contacts, floor resting
  friction — tower still collapsed.
- Replaced the flat floor clamp with real static floor bodies and a real
  pit (ice walls); isolated tests proved the box-box contact itself was
  broken.
- Root cause found and fixed: inverted contact depths in
  `collideBoxBox` (~42 px fake penetration). Stacks became stable.
- Tower rebuilt as a symmetric pyramid (4-3-2-1); rope joint gained a
  velocity constraint (radial velocity was unbounded); sleep wake
  threshold lowered (30 px/s / 2 px); scoring switched to per-block
  `homeX`; pit narrowed to 120 px.
- Final headless checks (5/5 pass): tower idle 0, wrecking ball scores
  1, bridge with plank won, bridge without stuck in pit, goal scores.

## 2026-11-29 ~16:55–17:00 — screenshots and smoke test

- Served on :8080; 4 desktop screenshots (1280×880) saved to
  `screenshots/` and viewed; phone-size render (390×844) verified.
- Fixed sun/HUD overlap (sun moved below the HUD) and a canvas aspect
  stretch on narrow screens (aspect-ratio CSS, top-anchored); added
  inline favicon to stop the favicon 404.
- Live-play smoke test via CDP: zero console errors, zero failed
  requests.
- `main.ts` run twice into fresh dirs: byte-identical output.
- Kit pre-submit check: 4 passed, 1 failed (`transcripts_present`,
  expected pre-submission), 15 skipped, 5 at submission.

## 2026-11-29 ~17:00 — local commit

- Local git commit made (see `git log`). No repo created, nothing
  pushed, nothing submitted — each of those needs the user's separate
  approval.
