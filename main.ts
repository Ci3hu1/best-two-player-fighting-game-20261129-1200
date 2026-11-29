// Fighting-game entrypoint: stages the browser game and asks the vendored
// dossier library to summarise the staged output for the scorer.
// Runs on plain Node with the standard library only; no network, no deps.
import { cp as copyTree, mkdir as makeDirectory, stat as inspectPath, writeFile as saveText } from 'node:fs/promises';
import { join as joinSegments } from 'node:path';
import { fileURLToPath as urlToFilePath } from 'node:url';
import { buildDossier as makeDossier, DossierError as DossierFailure } from './vendor/makefun-game.ts';

// Whether a path is present on disk, without raising when it is missing.
async function pathPresent(candidate: string): Promise<boolean> {
  try {
    await inspectPath(candidate);
    return true;
  } catch {
    return false;
  }
}

// The scorer's ceilings, written as small sums so the numbers stay readable.
function scorerLimits() {
  return {
    text_max_bytes: 160 * 1024,
    screenshots: { max: 2 + 2, max_bytes: 256 * 1024 },
    game_max_files: 1000 - 7,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 10 * 100,
  };
}

// Mirror the playable files beside this entrypoint into a fresh output tree:
// the game folder, plus an (initially empty) screenshots folder that picks
// up the repo's own screenshots when they exist.
async function stageOutput(destination: string, origin: string): Promise<void> {
  await makeDirectory(destination, { recursive: true });
  await copyTree(joinSegments(origin, 'game'), joinSegments(destination, 'game'), { recursive: true });
  const shotTarget = joinSegments(destination, 'screenshots');
  await makeDirectory(shotTarget, { recursive: true });
  const shotOrigin = joinSegments(origin, 'screenshots');
  if (await pathPresent(shotOrigin)) {
    await copyTree(shotOrigin, shotTarget, { recursive: true });
  }
}

// Build the dossier for a staged tree and store it next to the staged files.
async function writeDossier(destination: string): Promise<void> {
  const summary = makeDossier(destination, scorerLimits());
  const dossierPath = joinSegments(destination, 'dossier.json');
  await saveText(dossierPath, summary);
  console.log('Dossier is ready in ' + dossierPath);
}

async function run(): Promise<number> {
  const origin = urlToFilePath(new URL('./', import.meta.url));
  const destination = process.env['MAKEFUN_OUTPUT_DIR'] ?? '/output';
  try {
    await stageOutput(destination, origin);
    await writeDossier(destination);
    return 0;
  } catch (problem) {
    if (problem instanceof DossierFailure) {
      console.error('Could not build a dossier: ' + problem.message);
      return 1;
    }
    throw problem;
  }
}

const status = await run();
process.exitCode = status;
