// main.ts — the entry program for "When the Mountain Calls".
//
// It runs on Node 22 with the standard library only, in a sandbox with
// no network: the repository is read-only under /bot and /output is
// writable. It copies game/ and screenshots/ from the repository into
// /output and writes /output/dossier.json with buildDossier from the
// kit's game library (vendor/makefun-game.ts, unchanged).
//
// It never deletes /output itself: the grader mounts it and runs this
// program as an unprivileged user, so removing it would fail the run.
// Both runs write the same bytes: the copy is a plain file copy and
// buildDossier is deterministic over the same directory.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root is the directory this file lives in, whatever
// the working directory is when the grader runs it.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = '/output';

const gameSrc = join(repoRoot, 'game');
const shotsSrc = join(repoRoot, 'screenshots');

if (!existsSync(gameSrc)) throw new Error('main.ts: game/ is missing from the repository');
if (!existsSync(shotsSrc)) throw new Error('main.ts: screenshots/ is missing from the repository');

// /output already exists as the grader's mount; make sure it is there
// and copy the entry in. Files already present from an earlier run
// are overwritten, never removed, so a second run writes the same
// bytes as the first.
mkdirSync(outDir, { recursive: true });
cpSync(gameSrc, join(outDir, 'game'), { recursive: true, force: true });
cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true, force: true });

// Fail loudly if the copy did not land, rather than letting the
// dossier step report a confusing error about a missing index.html.
if (!existsSync(join(outDir, 'game', 'index.html'))) {
  throw new Error('main.ts: game/index.html did not land in /output');
}

// The dossier the gate rebuilds byte for byte from the same inputs.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('wrote /output/dossier.json (' + dossier.length + ' bytes)');
