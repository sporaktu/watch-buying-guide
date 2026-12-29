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
import { gunzipSync } from 'node:zlib';
import { FORMAT } from '../../site/watch3d/kit/baked-shape.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), W = path.join(ROOT, 'site/watch3d'), PRINTS = path.join(ROOT, 'tools/bake/shapes'), OUT = path.join(W, 'baked');
const IMPORTS = /\b(?:from|import)\s*\(?\s*(['"`])(\.\.?\/[^'"`]+\.js)\1/g;
// Above this many stale source hashes, a cold check would rebuild a large share of the catalogue; fail fast and ask for --refresh.
export const STALE_LIMIT = 12;

/** A hash of all the scripts a watch is made of, and of the reader of its shapes. */
export function graphOf(id) {
  const seen = new Set(), all = [];
  const walk = (f) => { if (seen.has(f) || !existsSync(f)) return; seen.add(f); const t = readFileSync(f, 'utf8'); all.push([path.relative(ROOT, f), t]); for (const m of t.matchAll(IMPORTS)) walk(path.resolve(path.dirname(f), m[2])); };
  walk(path.join(W, 'watches', id, 'index.js')); walk(path.join(ROOT, 'tools/bake/shapes.js'));
  const h = createHash('sha256'); for (const [n, t] of all.sort((a, b) => (a[0] < b[0] ? -1 : 1))) h.update(`${n}\0${t}\0`);
  return h.digest('hex').slice(0, 16);
}

/** The parts of every version, as plain node builds them: { versions: { key: n }, shapes: [[n of a part, ...]], parts: [{ n: name, c: corners, k: copies, u: what it is for, q: a sum over its
 *  corners, s: its shape where it is, f: its shape alone }] }. The bake's record is made by this too, not by the browser, which rounds otherwise and can trace letters from a picture. */
async function partsOf(id) {
  const { makeRenderer } = await import('./node-page.mjs'), S = await import('./shapes.js'), T = await import(path.join(W, 'vendor/three.module.js')), { makeMaterials } = await import(path.join(W, 'kit/materials.js')), { signOf } = await import(path.join(W, 'kit/baked-shape.js'));
  const camera = new T.PerspectiveCamera(); camera.position.set(0, 0, 150);
  const mod = await import(path.join(W, 'watches', id, 'index.js')), out = { versions: {}, shapes: [], parts: [] }, lines = new Map(), known = new Map();
  for (const v of S.versionsOf(mod.about)) {
    const built = await S.buildAt(mod, v, { makeMaterials, renderer: makeRenderer(), camera, frozen: false }), back = new T.Matrix4().copy(built.group.matrixWorld).invert();
    const mine = S.meshesOf(built.group).map((m) => {
      const g = m.o.geometry, p = { n: m.name, c: m.corners, k: m.copies, u: (m.casts ? 1 : 0) + (m.takes ? 2 : 0), q: signOf(g.getAttribute('position'), null, 0)[3], s: S.shapeOf(m.o, new T.Matrix4().multiplyMatrices(back, m.o.matrixWorld).elements), f: S.shapeOf(m.o, null) }, k = JSON.stringify(p);
      if (!lines.has(k)) { lines.set(k, out.parts.length); out.parts.push(p); } return lines.get(k);
    }).sort((a, b) => a - b), k = mine.join();
    if (!known.has(k)) { known.set(k, out.shapes.length); out.shapes.push(mine); } out.versions[v.key] = known.get(k);
    try { built.dispose?.(); } catch { /* nothing to free here */ }
  }
  return out;
}
/** The same in a thread of its own. */
export const partsAside = (id) => new Promise((done, fail) => {
  const w = new Worker(new URL(import.meta.url), { workerData: { bakes: true }, resourceLimits: { maxOldGenerationSizeMb: 6144 } });
  w.on('message', ({ parts, why }) => { w.terminate(); if (parts) done(parts); else fail(new Error(why)); }); w.on('error', fail); w.postMessage({ id, parts: true });
});
/** The record of a bake, as it is written. moving: the names of the parts that move, whose place says nothing. */
export function printFor(source, format, moving, got) {
  const move = new Set(moving), lines = new Map(), at = got.parts.map(({ s, f, ...p }) => { const l = JSON.stringify(move.has(p.n) ? { ...p, m: 1, s: f } : { ...p, s }); if (!lines.has(l)) lines.set(l, lines.size); return lines.get(l); });
  return `{"source":"${source}",\n"format":${format},\n"versions":${JSON.stringify(got.versions)},\n"shapes":${JSON.stringify(got.shapes.map((s) => s.map((i) => at[i])))},\n"parts":[\n${[...lines.keys()].join(',\n')}\n]}\n`;
}

async function compare(id) {
  const { samePart } = await import('./shapes.js'), was = JSON.parse(readFileSync(path.join(PRINTS, `${id}.json`), 'utf8')), got = await partsOf(id);
  for (const [key, n] of Object.entries(got.versions)) {
    if (was.versions[key] === undefined) return `the version ${key} is new`;
    const left = was.shapes[was.versions[key]].map((i) => was.parts[i]), list = got.shapes[n].map((i) => got.parts[i]);
    if (list.length !== left.length) return `${key}: ${list.length} parts, where there were ${left.length}`;
    for (const m of list) {
      const k = left.findIndex((p) => p.n === m.n && p.k === m.k && p.u === m.u && samePart(p, p.m ? { ...m, s: m.f } : m));
      if (k < 0) return `${key}: the part "${m.n}" has another shape or place`;
      left.splice(k, 1);
    }
  }
  return '';
}

/** Tells bad() of each watch whose bake is not of its shapes. ids: null for all that have one. quick: a watch whose files are as they were is taken as good. */
export async function checkBakes(bad, ids = null, { quick = true } = {}) {
  const have = existsSync(OUT) ? readdirSync(OUT).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [];
  // What was found good on this PC is remembered, so that a change of a color costs its watch's build once.
  const notes = path.join(tmpdir(), `watch3d-bakes-${process.getuid?.() ?? ''}.json`); let good = {}; try { good = JSON.parse(readFileSync(notes, 'utf8')); } catch { /* none yet */ }
  const again = [], stale = [], again2 = (id) => `Its baked shading is out of date: node tools/bake.mjs ${id}`; let checked = 0;
  for (const id of have) {
    if (ids && !ids.includes(id)) continue;
    checked++;
    if (!existsSync(path.join(W, 'watches', id, 'index.js'))) { bad(`site/watch3d/baked/${id}.json is of a watch that is gone: remove it, its folder and tools/bake/shapes/${id}.json`); continue; }
    const index = JSON.parse(readFileSync(path.join(OUT, `${id}.json`), 'utf8')), lost = [...new Set(index.shapes.flat())].filter((f) => !existsSync(path.join(OUT, id, `${f}.bin`)));
    if (lost.length || !existsSync(path.join(PRINTS, `${id}.json`))) { bad(`${id}: files of its baked shading are missing. ${again2(id)}`); continue; }
    if (index.format !== FORMAT) { bad(`${id}: its baked shading is written as an older kit/baked-shape.js had it. ${again2(id)}`); continue; }
    const torn = readdirSync(path.join(OUT, id)).find((f) => { try { return `${createHash('sha256').update(gunzipSync(readFileSync(path.join(OUT, id, f)))).digest('hex').slice(0, 12)}.bin` !== f; } catch { return true; } });
    if (torn) { bad(`${id}: ${torn} of its baked shading is damaged. ${again2(id)}`); continue; }
    const print = readFileSync(path.join(PRINTS, `${id}.json`), 'utf8'), source = /"source":"(\w+)"/.exec(print)[1], graph = graphOf(id), key = createHash('sha256').update(print + graph).digest('hex').slice(0, 20);
    if (source !== graph) stale.push(id);
    if (quick && (source === graph || good[id] === key)) continue;
    again.push([id, key]);
  }
  if (quick && stale.length > STALE_LIMIT) {
    bad(`tools/bake/shapes/: ${stale.length} of ${checked} watches have stale source marks (limit ${STALE_LIMIT}), which would force a cold rebuild. Refresh unchanged marks with: node tools/bake.mjs --refresh`);
    return;
  }
  if (again.length) console.log(`bake check: rebuilding ${again.length} of ${checked} watch shape${again.length === 1 ? '' : 's'}${quick && stale.length !== again.length ? ` (${stale.length} stale)` : ''}`);
  else if (quick && stale.length) console.log(`bake check: 0 rebuilt (${stale.length} of ${checked} stale, served from cache)`);
  if (!again.length) return;
  const limit = Number(process.env.BAKE_WORKERS) || Math.min(8, availableParallelism() - 1);
  const some = Math.min(again.length, Math.max(1, limit)); let next = 0;
  await Promise.all(Array.from({ length: some }, () => new Promise((done) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { bakes: true }, resourceLimits: { maxOldGenerationSizeMb: 6144 } }); let mine = null;
    const more = () => { mine = again[next++]; if (mine) w.postMessage({ id: mine[0] }); else { w.terminate(); done(); } };
    w.on('message', ({ why }) => { if (why) bad(`${mine[0]}: ${why}. ${again2(mine[0])}`); else good[mine[0]] = mine[1]; more(); });
    w.on('error', (e) => { bad(`${mine[0]}: could not be built to look at its shapes: ${e.message}`); done(); });
    more();
  })));
  try { mkdirSync(path.dirname(notes), { recursive: true }); writeFileSync(notes, JSON.stringify(good)); } catch { /* it is only remembered */ }
}

/** Rebuilds each watch whose source mark is stale and refreshes its mark in tools/bake/shapes/ only when the rebuilt shape record matches byte for byte. */
export async function refreshMarks(ids = null) {
  const have = existsSync(OUT) ? readdirSync(OUT).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort() : [];
  const todo = [], refreshed = [], differing = []; let fresh = 0;
  for (const id of have) {
    if (ids && !ids.includes(id)) continue;
    const printPath = path.join(PRINTS, `${id}.json`);
    if (!existsSync(path.join(W, 'watches', id, 'index.js')) || !existsSync(printPath)) continue;
    const storedText = readFileSync(printPath, 'utf8'), source = /"source":"(\w+)"/.exec(storedText)?.[1], graph = graphOf(id);
    if (source === graph) { fresh++; continue; }
    todo.push({ id, printPath, storedText, graph });
  }
  if (!todo.length) return { fresh, stale: 0, refreshed, differing };
  const limit = Number(process.env.BAKE_WORKERS) || Math.min(8, availableParallelism() - 1);
  const some = Math.min(todo.length, Math.max(1, limit)); let next = 0;
  await Promise.all(Array.from({ length: some }, () => new Promise((done) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { bakes: true }, resourceLimits: { maxOldGenerationSizeMb: 6144 } }); let mine = null;
    const more = () => { mine = todo[next++]; if (mine) w.postMessage({ id: mine.id, parts: true }); else { w.terminate(); done(); } };
    w.on('message', ({ parts, why }) => {
      if (!parts) { differing.push({ id: mine.id, why: why || 'failed to rebuild' }); more(); return; }
      const was = JSON.parse(mine.storedText), moving = [...new Set(was.parts.filter((p) => p.m === 1).map((p) => p.n))];
      if (printFor(was.source, was.format, moving, parts) === mine.storedText) {
        writeFileSync(mine.printPath, printFor(mine.graph, was.format, moving, parts));
        refreshed.push(mine.id);
      } else {
        differing.push({ id: mine.id, why: 'rebuilt shape record is not byte-for-byte identical to stored file' });
      }
      more();
    });
    w.on('error', (e) => { differing.push({ id: mine.id, why: e.message }); done(); });
    more();
  })));
  refreshed.sort(); differing.sort((a, b) => a.id.localeCompare(b.id));
  return { fresh, stale: todo.length, refreshed, differing };
}

if (!isMainThread && workerData?.bakes) parentPort.on('message', async ({ id, parts }) => { let why; try { if (parts) { parentPort.postMessage({ parts: await partsOf(id) }); return; } why = await compare(id); } catch (e) { why = `could not be built to look at its shapes (${e.message})`; } parentPort.postMessage({ why }); });
