#!/usr/bin/env node
// Makes the flat dials' stills: for each face with a 3D watch, the watch's own dial as watch3d/flat.js bakes it
// (base and hands), packed into one picture, site/watch3d/stills/<watch>.webp, and site/watch3d/stills/data.js, which
// says where each hand's picture is and how it turns with the time. The page shows a still the moment a face comes up
// (site/watch3d/stills/still.js), and the baked model replaces it when ready: the same pictures, so the change is
// hard to see.
//
//   node tools/flat-stills.mjs http://127.0.0.1:8812/site/ [size] [only=<watch>,<watch>]
//
// size: the stills' width in device pixels (default 800: the flat dial's 400 CSS pixels at a device scale of 2).
// only: makes the stills of these watches and keeps the others' as they are in data.js.
// Make them again when a watch's dial or hands change. WATCH3D_RENDERER=software (SwiftShader) is the safe choice:
// a busy graphics card can drop a texture from a bake without saying so. Needs python3 with Pillow for the WebP.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withPage, run, UsageError } from './watch3d-browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'site/watch3d/stills');
const TAU = 2 * Math.PI;
// How a hand can turn: radians a second (negative is clockwise, seen from the front).
const RATES = [0, 60, 3600, 43200, 86400].flatMap(p => (p ? [-TAU / p, TAU / p] : [0]));
// When the hands are posed to learn how each turns: seconds after the bake's time.
const AFTER = [1, 7, 61, 13 * 60 + 5, 3 * 3600 + 7 * 60, 11 * 3600, 19 * 3600 + 30];

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const inv = m => { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };

/** The rate (radians a second, about the hand's own pivot) that poses the hand as the watch did at every sample. */
function rateOf(m0, poses) {
  const back = inv(m0);
  const turns = poses.map((m, j) => {
    const r = mul(back, m);   // the turn since the bake, in the hand's own frame: a rotation about its pivot
    if (Math.hypot(r[4], r[5]) > 0.02 || Math.abs(r[0] * r[3] - r[1] * r[2] - 1) > 0.01) return null;
    return { t: AFTER[j], a: Math.atan2(r[1], r[0]) };
  });
  if (turns.some(x => !x)) return null;   // it moves some other way: no still can follow it
  let best = null;
  for (const rate of RATES) {
    const err = Math.max(...turns.map(({ t, a }) => Math.abs(wrap(a - rate * t))));
    if (!best || err < best.err) best = { rate, err };
  }
  return best.err < 0.03 ? best.rate : null;
}

run(async () => {
  const args = process.argv.slice(2), onlyArg = args.find(a => a.startsWith('only='));
  const [base, sizeArg] = args.filter(a => a !== onlyArg), only = onlyArg && onlyArg.slice(5).split(',').filter(Boolean);
  if (!base) throw new UsageError('usage: node tools/flat-stills.mjs <site address, e.g. http://127.0.0.1:8812/site/> [size] [only=<watch>,<watch>]');
  const size = Number(sizeArg || 800);
  if (!(size >= 200 && size <= 2400)) throw new UsageError('size must be 200 to 2400');
  mkdirSync(OUT, { recursive: true });
  const data = {}, file = path.join(OUT, 'data.js');
  const had = only ? JSON.parse(readFileSync(file, 'utf8').match(/window\.WBMStillData = (.*);\s*$/)[1]) : {};
  await withPage({ width: 1200, height: 900, scale: 1 }, async (page) => {
    await page.goto(new URL('?gl=0', base).href);
    const ids = await page.evaluate(`new Promise(r => { const t = setInterval(() => { if (window.WBMWatchIds) { clearInterval(t); r(window.WBMWatchIds); } }, 50); })`);
    const unknown = (only || []).filter(id => !Object.values(ids).includes(id));
    if (unknown.length) throw new UsageError(`no watch with a flat dial is called ${unknown.join(', ')}`);
    for (const [face, id] of Object.entries(ids)) {
      if (only && !only.includes(id)) { if (had[face]) data[face] = had[face]; continue; }
      const got = await page.evaluate(`(async () => {
        const m = await import('./watch3d/flat.js');
        const f = await m.open(${JSON.stringify(id)});
        try {
          const d0 = new Date(2026, 10, 26, 10, 8, 30);
          if (!f.bake(${size}, d0)) throw new Error('the bake failed: GL error ' + f.error);
          const s = f.snapshot(${JSON.stringify(AFTER)}.map(t => new Date(d0.getTime() + t * 1000)));
          // one picture: the base, then the hands in rows under it
          let x = 0, y = s.size, row = 0;
          const at = s.sprites.map(p => {
            if (x + p.pic.width > s.size) { x = 0; y += row + 2; row = 0; }
            const a = [x, y]; x += p.pic.width + 2; row = Math.max(row, p.pic.height); return a;
          });
          const c = document.createElement('canvas'); c.width = s.size; c.height = y + row;
          const g = c.getContext('2d');
          g.drawImage(s.base, 0, 0);
          s.sprites.forEach((p, i) => g.drawImage(p.pic, at[i][0], at[i][1]));
          return { png: c.toDataURL('image/png'), size: s.size, k: s.k, t0: d0.getTime(), tz0: d0.getTimezoneOffset(),
            sprites: s.sprites.map((p, i) => ({ at: at[i], w: p.pic.width, h: p.pic.height, x: p.x, y: p.y, seconds: p.seconds, m0: p.m0, shown: p.shown, poses: s.poses.map(q => q[i]) })) };
        } finally { f.dispose(); }
      })()`);
      const png = path.join(OUT, `${id}.png`), webp = path.join(OUT, `${id}.webp`);
      writeFileSync(png, Buffer.from(got.png.split(',')[1], 'base64'));
      execFileSync('python3', ['-I', '-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], "WEBP", quality=90, alpha_quality=100, method=6)', png, webp]);
      execFileSync('rm', [png]);
      const sprites = got.sprites.map((p, i) => {
        const rate = rateOf(p.m0, p.poses);
        if (rate === null) throw new Error(`${id}: hand ${i} does not turn at a steady rate about its pivot`);
        const r = v => Math.round(v * 1e6) / 1e6;
        return { at: p.at, w: p.w, h: p.h, x: p.x, y: p.y, m0: p.m0.map(r), rate, utc: Math.abs(Math.abs(rate) - TAU / 86400) < 1e-9 ? 1 : 0, seconds: p.seconds ? 1 : 0, ...(p.shown ? { show: [p.shown.of, p.shown.on] } : {}) };
      });
      data[face] = { src: `watch3d/stills/${id}.webp`, size: got.size, k: got.k, t0: got.t0, tz0: got.tz0, sprites };
      console.log(`${id}: ${sprites.length} hands, rates ${sprites.map(s => s.rate ? (TAU / Math.abs(s.rate)).toFixed(0) + 's' : 'still').join(' ')}`);
    }
    const errors = page.messages.filter(m => /error/i.test(m.type || m.level || '') || /error/i.test(String(m.text || m)));
    if (errors.length) console.log('page messages:', JSON.stringify(errors));
  });
  writeFileSync(file, `// Made by tools/flat-stills.mjs; do not edit. Each face with a 3D watch: its still (base, then each hand) and how
// each hand turns (rate: radians a second about its pivot, from the pose m0 it was baked in at t0; utc: by UTC time).
window.WBMStillData = ${JSON.stringify(data)};\n`);
  return 0;
});
