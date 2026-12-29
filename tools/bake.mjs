#!/usr/bin/env node
// Works out the soft shading of the 3D watches ahead of time: how much of the light of the room reaches each corner of each part. Needs no
// network. docs/watch3d-baked-shading.md says how it works.
//
//   node tools/bake.mjs <watch id> [more ids]     bakes them          node tools/bake.mjs --all     every watch
//   --cpu       in plain script, without the graphics card (slow)      --rays 4096    rays a corner sends (2048)
//   --dry       works it out and writes nothing                        --check        only: are the bakes in the repo of today's shapes?
//   --refresh   rebuilds stale shapes in node and updates their source marks when byte-for-byte identical (no GPU, never touches site/watch3d/)
//   --loud      says what it is at
//   --only KEY  one version, `<reference>|<strap>`; writes nothing
//
// It writes site/watch3d/baked/<id>.json and <id>/*.bin, which the page loads, and tools/bake/shapes/<id>.json, which the check reads.
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { graphOf, checkBakes, refreshMarks, partsAside, printFor } from './bake/check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SITE = path.join(ROOT, 'site'), OUT = path.join(SITE, 'watch3d/baked'), PRINTS = path.join(ROOT, 'tools/bake/shapes');
const FREE = 4096;      // MiB of graphics memory that must be free: the desktop, and at times a language model, use the same card
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' };
const stop = (why) => { console.error(why); process.exit(1); };

const args = process.argv.slice(2), flag = (n) => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true; }, value = (n) => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; };
const cpu = flag('--cpu'), all = flag('--all'), dry = flag('--dry'), loud = flag('--loud'), check = flag('--check'), refresh = flag('--refresh'), rays = Number(value('--rays') || 2048), only = value('--only');
const every = readdirSync(path.join(SITE, 'watch3d/watches')).filter((id) => existsSync(path.join(SITE, 'watch3d/watches', id, 'index.js'))).sort();
const ids = all ? every : args; const odd = ids.find((id) => !every.includes(id));
if (odd) stop(`There is no watch "${odd}" in site/watch3d/watches.`);
if (!(rays >= 64 && rays <= 65536)) stop('--rays takes a number from 64 to 65536.');
if (check) { const bad = []; await checkBakes((m) => bad.push(m), ids.length ? ids : null, { quick: false }); if (bad.length) stop(bad.join('\n')); console.log('The bakes are of today\'s shapes.'); process.exit(0); }
if (refresh) {
  const r = await refreshMarks(ids.length ? ids : null);
  console.log(`Refreshed ${r.refreshed.length} of ${r.stale} stale shape mark${r.stale === 1 ? '' : 's'} (${r.fresh} already current${r.differing.length ? `, ${r.differing.length} differing and left untouched` : ''}).`);
  if (r.differing.length) stop(`Shapes differ (re-bake instead of refreshing):\n${r.differing.map((d) => `  ${d.id}: ${d.why}`).join('\n')}`);
  process.exit(0);
}
if (!ids.length) stop('Which watch? node tools/bake.mjs <watch id>, or --all.');

const card = () => { try { const [name, free, used] = execFileSync('nvidia-smi', ['--query-gpu=name,memory.free,memory.used', '--format=csv,noheader,nounits'], { encoding: 'utf8' }).trim().split('\n')[0].split(', '); return { name, free: Number(free), used: Number(used) }; } catch { return null; } };
/** Graphics memory held by the browser this run started, and by nothing else on the card. */
const mine = () => {
  const above = (pid) => { try { return Number(readFileSync(`/proc/${pid}/stat`, 'utf8').replace(/^.*\) \S+ /s, '').split(' ')[0]); } catch { return 0; } };
  const ours = (pid) => { while (pid > 1) { if (pid === process.pid) return true; pid = above(pid); } return false; };
  try { return execFileSync('nvidia-smi', ['--query-compute-apps=pid,used_memory', '--format=csv,noheader,nounits'], { encoding: 'utf8' }).trim().split('\n').map((l) => l.split(', ').map(Number)).filter(([pid, m]) => m && ours(pid)).reduce((s, [, m]) => s + m, 0); } catch { return 0; }
};
const before = cpu ? null : card();
if (!cpu) {
  if (!before) stop('No NVIDIA card answers (nvidia-smi). Pass --cpu to do it in plain script, which is slow.');
  if (before.free < FREE) stop(`Only ${before.free} MiB of graphics memory is free and this wants ${FREE}. Something else is using the card (a language model?): try again when it is done.`);
}
process.env.WATCH3D_FLAGS = process.env.BAKE_FLAGS || (cpu ? '--enable-gpu' : '--enable-gpu --enable-unsafe-webgpu --enable-features=Vulkan --use-angle=vulkan --disable-vulkan-surface');
const { withPage } = await import('./watch3d-browser.mjs');

const server = createServer(async (q, a) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p === '/bake.html') { a.writeHead(200, { 'content-type': 'text/html' }); a.end('<!doctype html><link rel="stylesheet" href="/style.css"><body></body>'); return; }
  if (p === '/say') { let t = ''; for await (const c of q) t += c; console.log('  ', t); a.end(); return; }
  const from = p.startsWith('/bake/') ? path.join(ROOT, 'tools', p) : path.join(SITE, p);
  try { if (!from.startsWith(ROOT + path.sep)) throw new Error('outside'); const b = await readFile(from); a.writeHead(200, { 'content-type': TYPES[path.extname(from)] || 'application/octet-stream' }); a.end(b); } catch { a.writeHead(404); a.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}`, began = performance.now(), failed = []; let peak = 0, bytes = 0, sum = 0, cast = { rays: 0, ms: 0 };
const watch = before && setInterval(() => { peak = Math.max(peak, mine()); }, 500);

function put(id, r, source, parts) {
  const dir = path.join(OUT, id); let size = 0; const files = r.files.map((f) => { const raw = Buffer.from(f.bytes, 'base64'), z = gzipSync(raw, { level: 9 }); size += z.length; return { name: createHash('sha256').update(raw).digest('hex').slice(0, 12), of: f.of, z }; });
  const most = Math.max(...Array.from({ length: r.shapes }, (_, n) => files.filter((f) => f.of.includes(n)).reduce((s, f) => s + f.z.length, 0)));
  if (!dry && !only) {
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); mkdirSync(PRINTS, { recursive: true });
    for (const f of files) writeFileSync(path.join(dir, `${f.name}.bin`), f.z);
    writeFileSync(path.join(OUT, `${id}.json`), `${JSON.stringify({ format: r.format, versions: r.versions, shapes: Array.from({ length: r.shapes }, (_, n) => files.filter((f) => f.of.includes(n)).map((f) => f.name)) })}\n`);
    writeFileSync(path.join(PRINTS, `${id}.json`), printFor(source, r.format, r.moving, parts));      // for the check
  }
  return { size, most, count: files.length };
}

try {
  await withPage({ width: 800, height: 600, scale: 1 }, async (page) => {
    // A page is good for a few watches: three.js keeps some of what it was given.
    let name = '', n = 0, i = 0; const source = new Map();
    for (const id of ids) {
      // (and keeps the scripts it began with: a watch that is edited meanwhile must not pass for baked)
      if (n++ % 8 === 0) { source.clear(); for (const k of ids.slice(i, i + 8)) source.set(k, graphOf(k)); await page.goto(`${url}/bake.html`); name = await page.evaluate(`(async () => { globalThis.loud = ${loud}; ${process.env.BAR ? `globalThis.BAR = ${+process.env.BAR};` : ''} globalThis.B = await import('/bake/page.js'); return B.begin(${JSON.stringify({ cpu })}); })()`); if (n === 1) console.log(cpu ? name : `Casting on: ${name} (nvidia-smi: ${before.name}, ${before.free} MiB free)`); if (!cpu && !/nvidia/i.test(name)) throw new Error(`WebGPU answered with "${name}", which is not the NVIDIA card. Pass --cpu to do without.`); cast = { rays: 0, ms: 0 }; }
      const t = performance.now(); i++;
      try {
        const parts = dry || only ? null : partsAside(id); if (parts) parts.catch(() => {});
        const r = await page.evaluate(`B.bakeAndPack(${JSON.stringify(id)}, ${JSON.stringify({ rays, only })})`), known = await parts; if (graphOf(id) !== source.get(id)) throw new Error('its files were changed while it was being baked: run it again');
        const s = put(id, r, source.get(id), known), R = r.stats.rays - cast.rays, ms = r.stats.ms - cast.ms; cast = r.stats; bytes += s.size; sum += R;
        console.log(`${id}: ${Object.keys(r.versions).length} versions, ${r.shapes} shapes, ${Math.round(r.corners / 1000)}K corners + ${Math.round(r.added / 1000)}K added, ${Math.round(s.most / 1024)} KB for a visitor (${Math.round(s.size / 1024)} KB in ${s.count} files), ${((performance.now() - t) / 1000).toFixed(1)} s (build ${(r.times.build / 1000).toFixed(1)}, plan ${(r.times.plan / 1000).toFixed(1)}, shade ${(r.times.rays / 1000).toFixed(1)})${ms ? `, ${(R / 1e9).toFixed(2)} G rays at ${(R / ms / 1e6).toFixed(2)} G a second` : ''}${r.notes.length ? `; ${r.notes.join('; ')}` : ''}`);
      } catch (e) { failed.push(id); console.log(`${id}: FAILED: ${String(e.message || e).split('\n').slice(0, 3).join(' ')}`); if (/gave up|crash|closed/i.test(e.message)) n = 0; }
    }
  });
} finally { if (watch) clearInterval(watch); server.close(); }
const took = (performance.now() - began) / 1000;
console.log(`${ids.length - failed.length} of ${ids.length} in ${took < 120 ? `${took.toFixed(0)} s` : `${(took / 60).toFixed(1)} min`}, ${(bytes / 1048576).toFixed(1)} MB${cpu ? '' : `, ${(sum / 1e9).toFixed(1)} G rays; at most ${peak} MiB of graphics memory`}.${dry || only ? ' Nothing was written.' : ''}`);
if (failed.length) stop(`Failed: ${failed.join(', ')}`);
process.exit(0);
