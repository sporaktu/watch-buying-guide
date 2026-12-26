// Whether the baked shading in the repo is of the shapes the watches have now. Plain node, no browser: tools/data.mjs runs it, in the pull
// request's checks too.
//
// Each bake keeps a hash of the files its watch is made of. While they are the same, so are the shapes, and that is all there is to do. When one
// has changed (often only a colour), the watch is built here, without a page (node-page.mjs), and its parts are compared with those of the bake.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), W = path.join(ROOT, 'site/watch3d'), PRINTS = path.join(ROOT, 'tools/bake/shapes'), OUT = path.join(W, 'baked');
const IMPORTS = /\b(?:from|import)\s*\(?\s*(['"`])(\.\.?\/[^'"`]+\.js)\1/g;

/** A hash of all the scripts a watch is made of, and of the reader of its shapes. */
export function graphOf(id) {
  const seen = new Set(), all = [];
  const walk = (f) => { if (seen.has(f) || !existsSync(f)) return; seen.add(f); const t = readFileSync(f, 'utf8'); all.push([path.relative(ROOT, f), t]); for (const m of t.matchAll(IMPORTS)) walk(path.resolve(path.dirname(f), m[2])); };
  walk(path.join(W, 'watches', id, 'index.js')); walk(path.join(ROOT, 'tools/bake/shapes.js'));
  const h = createHash('sha256'); for (const [n, t] of all.sort((a, b) => (a[0] < b[0] ? -1 : 1))) h.update(`${n}\0${t}\0`);
  return h.digest('hex').slice(0, 16);
}

async function compare(id) {
  const { makeRenderer } = await import('./node-page.mjs'), S = await import('./shapes.js'), T = await import(path.join(W, 'vendor/three.module.js')), { makeMaterials } = await import(path.join(W, 'kit/materials.js'));
  const camera = new T.PerspectiveCamera(); camera.position.set(0, 0, 150);
  const was = JSON.parse(readFileSync(path.join(PRINTS, `${id}.json`), 'utf8')), mod = await import(path.join(W, 'watches', id, 'index.js')), now = S.versionsOf(mod.about);
  for (const v of now) {
    const n = was.versions[v.key]; if (n === undefined) return `the version ${v.key} is new`;
    const built = await S.buildAt(mod, v, { makeMaterials, renderer: makeRenderer(), camera, frozen: false }), list = S.meshesOf(built.group), left = was.shapes[n].map((i) => was.parts[i]);
    if (list.length !== left.length) return `${v.key}: ${list.length} parts, where there were ${left.length}`;
    const back = new T.Matrix4().copy(built.group.matrixWorld).invert();
    for (const m of list) {
      const place = new T.Matrix4().multiplyMatrices(back, m.o.matrixWorld).elements, use = (m.casts ? 1 : 0) + (m.takes ? 2 : 0), mine = [null, null];
      const k = left.findIndex((p) => p.n === m.name && p.k === m.copies && p.u === use && Math.abs(p.c - m.corners) <= Math.max(12, 0.01 * p.c) && S.sameShape(p.s, mine[p.m] || (mine[p.m] = S.shapeOf(m.o, p.m ? null : place))));
      if (k < 0) return `${v.key}: the part "${m.name}" has another shape or place`;
      left.splice(k, 1);
    }
    try { built.dispose?.(); } catch { /* nothing to free here */ }
  }
  return '';
}

/** Tells bad() of each watch whose bake is not of its shapes. ids: null for all that have one. quick: a watch whose files are as they were is taken as good. */
export async function checkBakes(bad, ids = null, { quick = true } = {}) {
  const have = existsSync(OUT) ? readdirSync(OUT).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [];
  // What was found good on this PC is remembered, so that a change of a color costs its watch's build once.
  const notes = path.join(tmpdir(), `watch3d-bakes-${process.getuid?.() ?? ''}.json`); let good = {}; try { good = JSON.parse(readFileSync(notes, 'utf8')); } catch { /* none yet */ }
  const again = [], again2 = (id) => `Its baked shading is out of date: node tools/bake.mjs ${id}`;
  for (const id of have) {
    if (ids && !ids.includes(id)) continue;
    if (!existsSync(path.join(W, 'watches', id, 'index.js'))) { bad(`site/watch3d/baked/${id}.json is of a watch that is gone: remove it, its folder and tools/bake/shapes/${id}.json`); continue; }
    const index = JSON.parse(readFileSync(path.join(OUT, `${id}.json`), 'utf8')), lost = [...new Set(index.shapes.flat())].filter((f) => !existsSync(path.join(OUT, id, `${f}.bin`)));
    if (lost.length || !existsSync(path.join(PRINTS, `${id}.json`))) { bad(`${id}: files of its baked shading are missing. ${again2(id)}`); continue; }
    const print = readFileSync(path.join(PRINTS, `${id}.json`), 'utf8'), source = /"source":"(\w+)"/.exec(print)[1], graph = graphOf(id), key = createHash('sha256').update(print + graph).digest('hex').slice(0, 20);
    if (quick && (source === graph || good[id] === key)) continue;
    again.push([id, key]);
  }
  if (!again.length) return;
  const some = Math.min(again.length, Math.max(1, Math.min(8, availableParallelism() - 1))); let next = 0;
  await Promise.all(Array.from({ length: some }, () => new Promise((done) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { bakes: true }, resourceLimits: { maxOldGenerationSizeMb: 6144 } }); let mine = null;
    const more = () => { mine = again[next++]; if (mine) w.postMessage(mine[0]); else { w.terminate(); done(); } };
    w.on('message', ({ why }) => { if (why) bad(`${mine[0]}: ${why}. ${again2(mine[0])}`); else good[mine[0]] = mine[1]; more(); });
    w.on('error', (e) => { bad(`${mine[0]}: could not be built to look at its shapes: ${e.message}`); done(); });
    more();
  })));
  try { mkdirSync(path.dirname(notes), { recursive: true }); writeFileSync(notes, JSON.stringify(good)); } catch { /* it is only remembered */ }
}

if (!isMainThread && workerData?.bakes) parentPort.on('message', async (id) => { let why; try { why = await compare(id); } catch (e) { why = `could not be built to look at its shapes (${e.message})`; } parentPort.postMessage({ why }); });
