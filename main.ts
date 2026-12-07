// Night Strikers — the entry program (Node 22, standard library only).
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with buildDossier from the kit's
// vendor/makefun-game.ts. The grader runs this twice, from cwd / with a
// read-only repository, and both runs must write the same bytes.
//
// The output directory itself is never removed: on the grader it is a
// mount point, and deleting it fails. Only the entries inside it are
// cleared before the fresh copy lands.

import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync,
  writeFileSync, chmodSync,
} from 'node:fs';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_DIR = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearOutputContents(dir) {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(source, target) {
  cpSync(source, target, { recursive: true, dereference: true });
}

function normaliseModes(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const info = statSync(path);
    if (info.isDirectory()) {
      chmodSync(path, 0o755);
      normaliseModes(path);
    } else {
      chmodSync(path, 0o644);
    }
  }
}

function main() {
  const gameDir = join(REPO_DIR, 'game');
  const screenshotsDir = join(REPO_DIR, 'screenshots');
  if (!existsSync(gameDir)) throw new Error(`game/ not found in ${REPO_DIR}`);
  if (!existsSync(screenshotsDir)) throw new Error(`screenshots/ not found in ${REPO_DIR}`);

  clearOutputContents(OUTPUT_DIR);
  copyTree(gameDir, join(OUTPUT_DIR, 'game'));
  copyTree(screenshotsDir, join(OUTPUT_DIR, 'screenshots'));

  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);

  normaliseModes(OUTPUT_DIR);
  chmodSync(join(OUTPUT_DIR, 'dossier.json'), 0o644);
}

main();
