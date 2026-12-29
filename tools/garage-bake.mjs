// node tools/garage-bake.mjs [level...] [--parts | --only <part>] [--rays 1024]: works out the light on the garage's truck on the graphics card, and writes
// site/garage/bronco-raptor/light-<level>.bin for each level (site/garage/baked.js), then parts/<part>-<level>.bin for each part that can be put on
// it (bronco-raptor/parts.js): --parts leaves the truck itself as it is, --only takes one part (or several, with commas). Run it again whenever a shape has changed;
// tools/data.mjs --check fails until that is done (tools/bake/truck-check.mjs). It wants a place in the render queue: watch3d-render 280 node tools/garage-bake.mjs
//
// The rays are cast by a WebGPU compute program in the project's own headless browser (tools/bake/truck.js, with the tree and the card of tools/bake/).
// The same shapes on the same card give the same files.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEVELS } from '../site/garage/baked.js';
import { EXTRAS } from '../site/garage/bronco-raptor/parts.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SITE = path.join(ROOT, 'site'), args = process.argv.slice(2), at = args.indexOf('--rays'), rays = at < 0 ? 1024 : +args.splice(at, 2)[1], from = args.indexOf('--only'), only = from < 0 ? null : args.splice(from, 2)[1].split(','), half = args.indexOf('--parts'), partsOnly = half >= 0 && !!args.splice(half, 1), levels = args.length ? args : Object.keys(LEVELS);
for (const l of levels) if (!LEVELS[l]) { console.error(`no level ${l}; there are ${Object.keys(LEVELS).join(', ')}`); process.exit(1); }
process.env.WATCH3D_FLAGS = '--enable-gpu --enable-unsafe-webgpu --enable-features=Vulkan --use-angle=vulkan --disable-vulkan-surface';
const { withPage } = await import('./watch3d-browser.mjs'), TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' };
const server = createServer(async (q, a) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p === '/bake.html') { a.writeHead(200, { 'content-type': 'text/html' }); a.end('<!doctype html><body></body>'); return; }
  const from = p.startsWith('/bake/') ? path.join(ROOT, 'tools', p) : path.join(SITE, p);
  try { if (!from.startsWith(ROOT + path.sep)) throw new Error('outside'); const b = await readFile(from); a.writeHead(200, { 'content-type': TYPES[path.extname(from)] || 'application/octet-stream' }); a.end(b); } catch { a.writeHead(404); a.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); let bad = '';
try {
  await withPage({ width: 400, height: 300, scale: 1 }, async (page) => {
    await page.goto(`http://127.0.0.1:${server.address().port}/bake.html`); console.log('card: ' + await page.evaluate(`(async () => { globalThis.B = await import('/bake/truck.js'); return B.open(); })()`));
    const at = (l, part) => path.join(SITE, 'garage', 'bronco-raptor', part ? `parts/${part}-${l}.bin` : `light-${l}.bin`), keep = (l, part, r) => { const z = gzipSync(Buffer.from(r.bytes, 'base64'), { level: 9 }); writeFileSync(at(l, part), z); console.log(`${part || 'truck'} ${l}: ${r.triangles} triangles in the way, ${r.corners} corners of ${r.meshes} meshes, ${r.spots} spots, ${(r.rays / 1e9).toFixed(1)} G rays; ${(r.cardMs / 1000).toFixed(1)} s on the card, ${(r.allMs / 1000).toFixed(1)} s in all; ${Math.round(z.length / 1024)} KB; ${JSON.stringify(r.told)}`); };
    for (const l of levels) {
      if (!only && !partsOnly) keep(l, null, await page.evaluate(`B.bake(${JSON.stringify(l)}, ${JSON.stringify({ rays })})`));
      const list = EXTRAS.map(e => e.name).filter(n => !only || only.includes(n)); if (!list.length) throw new Error(`no part ${only}; there are ${EXTRAS.map(e => e.name).join(', ')}`);
      await page.evaluate(`globalThis.BASE = ''`); const base = gunzipSync(readFileSync(at(l))).toString('base64'); for (let i = 0; i < base.length; i += 4e6) await page.evaluate(`globalThis.BASE += ${JSON.stringify(base.slice(i, i + 4e6))}; 0`);
      for (const part of list) keep(l, part, await page.evaluate(`B.bakePart(${JSON.stringify(l)}, ${JSON.stringify(part)}, BASE, ${JSON.stringify({ rays })})`));
    }
  });
} catch (e) { bad = String(e.stack || e); } finally { server.close(); }
if (bad) { console.error(bad); process.exit(1); } process.exit(0);
