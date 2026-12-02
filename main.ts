// LUMEN REEF — Prism Ray Defender: hand-in program (Node 22, stdlib only).
// Copies game/ and screenshots/ beside this file into the output directory
// and writes dossier.json with the vendored make.fun library, so the sealed
// scorer sees exactly the files this repository holds.
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, restated here so a local run refuses anything the
// sealed scorer would refuse (screenshot size/count, game file budget).
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outputDir, dossierCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`LUMEN REEF hand-in written to ${outputDir} (${dossier.length} dossier bytes)`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`Dossier refused: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
