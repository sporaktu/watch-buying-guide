// Makes the photos the page serves from the originals in photos/: WebP copies at the widths the page shows them, and
// site/photos.js, which tells the page what was made. The originals are JPEGs and are not served.
//
//   node tools/photos.mjs [--force]
//
// Needs libvips's command-line tool, vips, on PATH (Arch: pacman -S libvips; Debian: apt install libvips-tools).
// Nothing is installed with npm, and the site itself depends on nothing new: the copies are committed.
//
// For each photos/<name>.jpg it writes site/img/<name>.webp at the original's own width, and site/img/<name>-<width>w.webp
// at the smaller width below when the original is at least 1.3 times as wide (a copy barely smaller would save little).
// Photos are never enlarged. The page falls back to <name>.webp alone when photos.js is missing.
//   b-*   a brand's photo in the list (shown 96 to 120 pixels wide, 330 to 490 on very wide screens): 300 and the original
//   m-*   a main model line's photo (shown 200 to 240 pixels, 330 to 490 on very wide screens): 400 and the original
//   other a pick's photo on its card (about 350 to 450 pixels): 480 and the original
// For each photos/full/<name>.jpg, the larger copy the inspector loads, it writes site/img/full/<name>.webp at the same size.
// A copy newer than its original is left alone unless --force is given; a copy whose original has gone is deleted.
//
// site/photos.js holds PHOTOS, each photo's widths, and FULL, the width of each larger copy. app.js and map.js read
// both through photoAttrs() and openLens() in app.js. Quality is WebP 80 for the page's copies and 82 for the larger
// ones, which are looked at close up; both are sRGB with the metadata dropped.

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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

  let gone = 0;
  for (const dir of [OUT, path.join(OUT, 'full')]) {
    for (const f of readdirSync(dir)) {
      const file = path.join(dir, f);
      if (f.endsWith('.webp') && !want.has(file)) { unlinkSync(file); gone++; }
    }
  }
  const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  writeFileSync(path.join(repo, 'site', 'photos.js'),
    '// Made by tools/photos.mjs from the originals in photos/; run it again after adding or changing a photo, rather than editing this.\n' +
    '// PHOTOS: each photo by name, and the widths of its WebP copies in img/, narrowest first: the last is the original\'s\n' +
    '// width, img/<name>.webp, and any before it are img/<name>-<width>w.webp.\n' +
    '// FULL: the photos that also have a larger copy for the inspector (img/full/<name>.webp), with its width.\n' +
    `const PHOTOS = ${JSON.stringify(sorted(PHOTOS))};\nconst FULL = ${JSON.stringify(sorted(FULL))};\n`);

  const bytes = (dir, re) => readdirSync(dir).filter((f) => re.test(f)).reduce((s, f) => s + statSync(path.join(dir, f)).size, 0);
  const mb = (n) => (n / 1048576).toFixed(1) + ' MB';
  console.log(`${names.length} photos, ${fulls.length} larger copies; made ${made} files, deleted ${gone}`);
  console.log(`originals: ${mb(bytes(SRC, /\.jpg$/))} + ${mb(bytes(path.join(SRC, 'full'), /\.jpg$/))} larger`);
  console.log(`served:    ${mb(bytes(OUT, /\.webp$/))} + ${mb(bytes(path.join(OUT, 'full'), /\.webp$/))} larger`);
}

main().catch((e) => { console.error('FAILED: ' + (e.stderr || e.message || e)); process.exit(1); });
