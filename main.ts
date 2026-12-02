// Verge Racers — Apex Tour: the entrypoint for make.fun's best racing game bounty.
// (Node 22, standard library only.) It hands the game in: it copies this directory's
// game/ folder (plain static files a desktop browser loads offline — game/index.html and
// its ES modules, no library and no network request) and screenshots/ to /output and
// writes /output/dossier.json, the summary the judge reads, with the vendored make.fun
// library. Six cars, four tracks, race and time attack modes, a garage with upgrades
// and paint, rain, snow, dusk and night driving — all original, drawn and tuned here.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// ---- Verge Racers pre-flight: the entry is what it claims to be before it is handed in ----
const GAME_TITLE = 'Verge Racers — Apex Tour';
const VENDOR_SHA256 = 'dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129';

function preflight() {
  const problems = [];
  const indexHtml = join(here, 'game', 'index.html');
  if (!existsSync(indexHtml)) problems.push('game/index.html is missing');
  const vendor = readFileSync(join(here, 'vendor', 'makefun-game.ts'));
  if (createHash('sha256').update(vendor).digest('hex') !== VENDOR_SHA256) {
    problems.push('vendor/makefun-game.ts does not match the kit hash');
  }
  const shots = existsSync(join(here, 'screenshots'))
    ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.'))
    : [];
  if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
  for (const name of shots) {
    if (statSync(join(here, 'screenshots', name)).size > 262144) problems.push(`screenshots/${name} is over 256 KiB`);
  }
  if (problems.length > 0) {
    console.error(`${GAME_TITLE}: pre-flight failed:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`${GAME_TITLE}: pre-flight ok (${shots.length} screenshots, vendor hash matches)`);
}

preflight();

// Clear only the CONTENTS of the output directory (never the directory itself, and
// never anything else): a stale dossier from an earlier build must not survive.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) rmSync(join(out, entry), { recursive: true, force: true });

cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
