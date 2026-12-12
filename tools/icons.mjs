#!/usr/bin/env node
// Makes the app icons in site/icons/ from site/favicon.svg, with libvips's `vips` command:
//   icon-192.png, icon-512.png   the watch on a clear ground, for "any" use
//   maskable-512.png             the watch smaller, on the page's ground colour to the edges, for launchers that crop
//                                icons to a circle or rounded square (the watch stays inside the middle 80%)
//   apple-touch-icon.png         180 pixels on the ground colour, for iOS, which turns a clear ground black
// Run it again after changing favicon.svg: node tools/icons.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SVG = path.join(ROOT, 'site', 'favicon.svg'), OUT = path.join(ROOT, 'site', 'icons');
const GROUND = '231 231 226'; // --ground in style.css, #e7e7e2
const VIEW = 64; // favicon.svg's viewBox

const tmp = mkdtempSync(path.join(os.tmpdir(), 'icons-'));
const vips = (...args) => execFileSync('vips', args, { env: { ...process.env, VIPS_WARNING: '0' }, stdio: ['ignore', 'ignore', 'pipe'] }); // libvips's warnings about optional modules are noise; a failure throws with its message

// The watch drawn `glyph` pixels across, centred on a `size` square; on the ground colour when `ground`.
function icon(name, size, glyph, ground) {
  const g = path.join(tmp, name + '-g.v'), e = path.join(tmp, name + '-e.v'), off = String(Math.round((size - glyph) / 2));
  vips('svgload', SVG, g, '--scale', String(glyph / VIEW));
  vips('embed', g, e, off, off, String(size), String(size), '--extend', 'background', '--background', '0 0 0 0');
  const out = path.join(OUT, name + '.png');
  if (ground) vips('flatten', e, out, '--background', GROUND);
  else vips('pngsave', e, out);
  console.log(`site/icons/${name}.png  ${size}×${size}`);
}

try {
  mkdirSync(OUT, { recursive: true });
  icon('icon-192', 192, 192, false);
  icon('icon-512', 512, 512, false);
  icon('maskable-512', 512, 336, true);
  icon('apple-touch-icon', 180, 148, true);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
