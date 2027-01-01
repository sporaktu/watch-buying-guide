// Makes the photos the page serves from the originals in photos/: WebP copies at the widths the page shows them, and
// site/data/photos.json, which tells the page what was made. The originals are JPEGs and are not served.
//
//   node tools/photos.mjs [--force]
//
// Needs libvips's command-line tool, vips, on PATH (Arch: pacman -S libvips; Debian: apt install libvips-tools).
// Nothing is installed with npm, and the site itself depends on nothing new: the copies are committed.
//
// For each photos/<name>.jpg it writes site/img/<name>.webp at the original's own width, and site/img/<name>-<width>w.webp
// at the smaller width below when the original is at least 1.3 times as wide (a copy barely smaller would save little).
// Photos are never enlarged.
//   b-*   a brand's photo in the list (shown 96 to 120 pixels wide, 330 to 490 on very wide screens): 300 and the original
//   m-*   a main model line's photo (shown 200 to 240 pixels, 330 to 490 on very wide screens): 400 and the original
//   other a pick's photo on its card (about 350 to 450 pixels): 480 and the original
// For each photos/full/<name>.jpg, the larger copy the inspector loads, it writes site/img/full/<name>.webp at the same size.
// A copy newer than its original is left alone unless --force is given; a copy whose original has gone is deleted.
//
// site/data/photos.json holds "photos", each photo's widths, and "full", the width of each larger copy. The page reads
// both through site/js/photo.js. Afterwards it runs tools/data.mjs, which checks every photo the data names exists. Quality is WebP 80 for the page's copies and 82 for the larger
// ones, which are looked at close up; both are sRGB with the metadata dropped.

import { execFile } from 'node:child_process';
import { readFileSync, existsSync, mkdirSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from './data.mjs';
import { promisify } from 'node:util';

const run = promisify(execFile);
const repo = path.join(import.meta.dirname, '..');
const SRC = path.join(repo, 'photos'), OUT = path.join(repo, 'site', 'img');
const force = process.argv.includes('--force');
const env = { ...process.env, VIPS_WARNING: '0' };

const widthsFor = (name) => (name.startsWith('b-') ? [300] : name.startsWith('m-') ? [400] : [480]);

async function width(file) {
  const { stdout } = await run('vipsheader', ['-f', 'width', file], { env });
  return +stdout.trim();
}
const fresh = (out, src) => !force && existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs;
// vips thumbnail colour-manages to sRGB, keeps the shape when only a width is given, and never enlarges with --size down.
const make = (src, out, w, q) => run('vips', ['thumbnail', src, `${out}[Q=${q},effort=6,keep=none]`, String(w), '--size', 'down'], { env });

async function pool(jobs, n = Math.max(2, os.availableParallelism() - 1)) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < jobs.length) await jobs[i++](); }));
}

async function main() {
  if (!existsSync(SRC)) throw new Error(`no ${SRC}`);
  mkdirSync(path.join(OUT, 'full'), { recursive: true });
  const names = readdirSync(SRC).filter((f) => f.endsWith('.jpg')).map((f) => f.slice(0, -4)).sort();
  const fulls = existsSync(path.join(SRC, 'full')) ? readdirSync(path.join(SRC, 'full')).filter((f) => f.endsWith('.jpg')).map((f) => f.slice(0, -4)).sort() : [];
  const PHOTOS = {}, FULL = {}, want = new Set(), jobs = [];
  let made = 0;
  await pool(names.map((name) => async () => {
    const src = path.join(SRC, name + '.jpg'), w0 = await width(src);
    const ws = [...widthsFor(name).filter((w) => w * 1.3 <= w0), w0];
    PHOTOS[name] = ws;
    for (const w of ws) {
      const out = path.join(OUT, w === w0 ? `${name}.webp` : `${name}-${w}w.webp`); want.add(out);
      if (!fresh(out, src)) jobs.push(async () => { await make(src, out, w, 80); made++; });
    }
  }));
  await pool(fulls.map((name) => async () => {
    const src = path.join(SRC, 'full', name + '.jpg'), w0 = await width(src);
    FULL[name] = w0;
    const out = path.join(OUT, 'full', name + '.webp'); want.add(out);
    if (!fresh(out, src)) jobs.push(async () => { await make(src, out, w0, 82); made++; });
  }));
  await pool(jobs);

  // The Side projects pictures live here too, and are tools/project-picture.mjs's (data/projects.json names them).
  for (const { picture } of JSON.parse(readFileSync(path.join(repo, 'site', 'data', 'projects.json'), 'utf8')).projects) {
    for (const f of [`${picture}.webp`, `${picture}-800w.webp`]) want.add(path.join(OUT, f));
  }

  let gone = 0;
  for (const dir of [OUT, path.join(OUT, 'full')]) {
    for (const f of readdirSync(dir)) {
      const file = path.join(dir, f);
      if (f.endsWith('.webp') && !want.has(file)) { unlinkSync(file); gone++; }
    }
  }
  const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  // One photo to a line: "photos" lists each photo's WebP copies in img/ by width, narrowest first (the last is the
  // original's width, img/<name>.webp; any before it are img/<name>-<width>w.webp); "full" the width of each larger copy.
  const block = (o) => '{\n' + Object.entries(sorted(o)).map(([k, v]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n }';
  writeFileSync(path.join(repo, 'site', 'data', 'photos.json'), `{\n "photos": ${block(PHOTOS)},\n "full": ${block(FULL)}\n}\n`);

  const bytes = (dir, re) => readdirSync(dir).filter((f) => re.test(f)).reduce((s, f) => s + statSync(path.join(dir, f)).size, 0);
  const mb = (n) => (n / 1048576).toFixed(1) + ' MB';
  console.log(`${names.length} photos, ${fulls.length} larger copies; made ${made} files, deleted ${gone}`);
  console.log(`originals: ${mb(bytes(SRC, /\.jpg$/))} + ${mb(bytes(path.join(SRC, 'full'), /\.jpg$/))} larger`);
  console.log(`served:    ${mb(bytes(OUT, /\.webp$/))} + ${mb(bytes(path.join(OUT, 'full'), /\.webp$/))} larger`);
  await build();
}

main().catch((e) => { console.error('FAILED: ' + (e.stderr || e.message || e)); process.exit(1); });
