// Topple Yard — the make.fun entry program (Node 22, standard library only).
// The game is game/: plain static files a desktop browser loads offline
// (index.html and its ES modules, no library, no network request). This
// program hands it in: it copies game/ and screenshots/ from beside this
// file to /output and writes /output/dossier.json, the summary the judge
// reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// This file refuses to run when game/index.html is missing, so a broken
// entry fails loudly here instead of silently handing in nothing.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const indexHtml = join(here, 'game', 'index.html');
if (!existsSync(indexHtml)) {
  console.error(`Topple Yard: refusing to hand in — ${indexHtml} is missing.`);
  process.exitCode = 1;
} else {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }

  // The scorer's own caps (reference/gate.json): only text_max_bytes shapes
  // the bytes; the others refuse an entry the scorer would refuse.
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log('Topple Yard handed in: game/, screenshots/ and dossier.json written to', out);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Topple Yard: dossier refused — ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
