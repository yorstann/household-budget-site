// main.ts — hands "Anggaran Rumah Tangga" in (Node 22, standard library
// only). The site is this directory's app/ folder: plain static files a
// browser opens at app/index.html (ES modules, CSS, no build step, no
// network request), its content held in its own files. This program copies
// app/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. Leave vendor/makefun-frontend.ts as it is: the scorer
// requires dossier.json to be byte for byte what its own copy writes.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Inside it /output is a mount, so the program clears what is inside the
// output directory instead of removing the directory itself (removing a
// mount point fails with EBUSY and the graded run exits 1).
//
// The program also refuses to hand in a broken entry: it checks the
// screenshots against the gate's limits first, then rebuilds the dossier
// from the copied output and requires the two builds to be byte-identical
// before it writes anything.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
if (out === '/' || out === '' || out === here) {
  fail(`refusing unsafe output directory: ${out}`);
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more than
// 4 screenshots or one over 256 KiB; more than 993 files and directories in
// app/ or 16 MiB of app files: app/ counts beside /output's own 1000-entry
// cap, its screenshots/ and dossier.json).
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function fail(message) {
  throw new Error(`main.ts: ${message}`);
}

function checkShots(dir) {
  if (!existsSync(dir)) fail('screenshots/ is missing');
  const names = readdirSync(dir)
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (names.length < 3 || names.length > 4) {
    fail(`expected 3 or 4 screenshots, found ${names.length}`);
  }
  for (const name of names) {
    if (!/^[A-Za-z0-9._-]+$/.test(name)) fail(`bad screenshot name: ${name}`);
    const file = join(dir, name);
    const stats = statSync(file);
    if (!stats.isFile()) fail(`screenshot is not a regular file: ${name}`);
    if (stats.size > 262144) fail(`screenshot over 256 KiB: ${name} (${stats.size} bytes)`);
    if (!/\.(png|jpe?g)$/i.test(name)) fail(`screenshot is not PNG or JPEG: ${name}`);
  }
  return names;
}

function countAppFiles(dir) {
  let files = 0;
  let bytes = 0;
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const file = join(d, name);
      const stats = statSync(file);
      if (stats.isDirectory()) {
        files += 1;
        walk(file);
      } else if (stats.isFile()) {
        files += 1;
        bytes += stats.size;
      } else {
        fail(`app/ holds a non-file, non-directory entry: ${file}`);
      }
    }
  };
  walk(dir);
  return { files, bytes };
}

function main() {
  const appDir = join(here, 'app');
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(join(appDir, 'index.html'))) fail('app/index.html is missing');

  const shotNames = checkShots(shotsDir);
  const appStats = countAppFiles(appDir);
  if (appStats.files > 993) fail(`app/ holds ${appStats.files} files, over the 993 cap`);
  if (appStats.bytes > 16777216) fail(`app/ is ${appStats.bytes} bytes, over the 16 MiB cap`);

  // /output is a mount in the grader's container, so the directory itself
  // cannot be removed — clear only what is inside it, then copy in fresh.
  mkdirSync(out, { recursive: true });
  for (const name of readdirSync(out)) {
    rmSync(join(out, name), { recursive: true, force: true });
  }
  cpSync(appDir, join(out, 'app'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

  // Build the dossier twice from the copied output and require identical
  // bytes: the grader runs this program twice and compares, so a
  // non-deterministic build must fail here, not there.
  const first = buildDossier(out, DOSSIER_CAPS);
  const second = buildDossier(out, DOSSIER_CAPS);
  if (Buffer.compare(Buffer.from(first), Buffer.from(second)) !== 0) {
    fail('dossier build is not deterministic');
  }
  writeFileSync(join(out, 'dossier.json'), first);

  // Self-check: the written dossier must parse, name this site's files,
  // and stay inside the dossier byte cap the gate enforces.
  const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
  if (typeof dossier.text !== 'string' || dossier.text.length === 0) {
    fail('dossier.json has no text');
  }
  if (Buffer.byteLength(dossier.text, 'utf8') > DOSSIER_CAPS.text_max_bytes) {
    fail('dossier text is over the 163,840 byte cap');
  }
  if (!Array.isArray(dossier.images) || dossier.images.length !== shotNames.length) {
    fail('dossier.json does not carry the screenshots');
  }
  if (dossier.schema !== 'makefun/dossier/v1' || dossier.cover !== 0) {
    fail('dossier.json has an unexpected schema or cover');
  }
  const totals = dossier.text.split('\n').find((line) => line.startsWith('Totals:')) ?? 'Totals: (not found)';

  console.log(
    `Anggaran Rumah Tangga handed in: app/ ${appStats.files} files, ${appStats.bytes} bytes; ` +
      `screenshots ${shotNames.join(', ')}; dossier.json ${first.length} bytes.\n${totals}`,
  );
}

main();
