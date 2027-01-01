#!/usr/bin/env node
// How deep a movement is behind the glass of its case back, measured on the shapes themselves. Plain node, no browser and no graphics card:
// the watch is built as tools/bake/check.mjs builds it, and looked at from straight behind as a height map.
//
//   node tools/movement-depth.mjs <watch id>[@<reference>] ...    the storeys of each movement, in mm under the back's glass
//   node tools/movement-depth.mjs --json <file> <watch id> ...     the same as data
//   node tools/movement-depth.mjs --check [<watch id> ...]         against the sourced heights of tools/movement-heights.json: exits 1 when a
//                                                                  figure is off, the rotor touches what it passes over, or a rotor has no underside.
//                                                                  A watch found good is remembered (in the temporary folder) until one of its files changes.
//
// What is measured, and what each figure is:
//   glass      the case back's glass: its outer and inner face
//   rotor      from the parts named rotor (or weight, oscillating): its face, its plate's thickness and its rim's, from the outer face to the
//              under one, by the radius; how near its axis the thickest part begins
//   gap        between the rotor's underside and the highest thing it passes over, at each radius, all the way round
//   works      everything else that is seen with the rotor taken away: how deep the levels lie, by the share of the window each takes
// Depth counts from the glass's outer face (or the lowest metal where a watch has no glass part), away from the wrist.
import path from 'node:path';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), W = path.join(ROOT, 'site/watch3d');
const PITCH = 0.05, REACH = 18, N = Math.round(2 * REACH / PITCH);     // mm a cell; mm looked at each way from the axis
const ROTOR = /rotor|oscillat|\bweight\b|winding mass/i, FIXED = /bearing core|rotor bearing, still|under the rotor|rotor's (axle|middle)/i;
const GLASS = /crystal|glass|sapphire|window pane/i;

/** The nearest face to the eye behind the watch in each cell (near: least z) and the farthest (far: most z), of a list of meshes. */
function raster(T, meshes, inv) {
  const near = new Float32Array(N * N).fill(Infinity), far = new Float32Array(N * N).fill(-Infinity), v = new T.Vector3(), m = new T.Matrix4(), im = new T.Matrix4();
  for (const o of meshes) {
    const g = o.geometry, p = g.getAttribute('position'), x = g.index, n = x ? x.count : p.count;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      m.multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, im); m.multiply(im); }
      const c = new Float64Array(9);
      for (let t = 0; t + 2 < n; t += 3) {
        for (let j = 0; j < 3; j++) { v.fromBufferAttribute(p, x ? x.getX(t + j) : t + j).applyMatrix4(m); c[3 * j] = (v.x + REACH) / PITCH - 0.5; c[3 * j + 1] = (v.y + REACH) / PITCH - 0.5; c[3 * j + 2] = v.z; }
        for (let e = 0; e < 3; e++) {      // its edges too, so that an upright wall, which has no area from here, counts
          const a = 3 * e, b = 3 * ((e + 1) % 3), n = Math.max(1, Math.ceil(Math.hypot(c[b] - c[a], c[b + 1] - c[a + 1])));
          for (let s = 0; s <= n; s++) { const f = s / n, i = Math.round(c[a] + f * (c[b] - c[a])), l = Math.round(c[a + 1] + f * (c[b + 1] - c[a + 1])); if (i < 0 || l < 0 || i >= N || l >= N) continue; const z = c[a + 2] + f * (c[b + 2] - c[a + 2]), q = l * N + i; if (z < near[q]) near[q] = z; if (z > far[q]) far[q] = z; }
        }
        const d = (c[3] - c[0]) * (c[7] - c[1]) - (c[6] - c[0]) * (c[4] - c[1]); if (Math.abs(d) < 1e-9) continue;
        const x0 = Math.max(0, Math.ceil(Math.min(c[0], c[3], c[6]))), x1 = Math.min(N - 1, Math.floor(Math.max(c[0], c[3], c[6])));
        const y0 = Math.max(0, Math.ceil(Math.min(c[1], c[4], c[7]))), y1 = Math.min(N - 1, Math.floor(Math.max(c[1], c[4], c[7])));
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
          const a = ((i - c[0]) * (c[7] - c[1]) - (c[6] - c[0]) * (j - c[1])) / d, b = ((c[3] - c[0]) * (j - c[1]) - (i - c[0]) * (c[4] - c[1])) / d;
          if (a < -1e-9 || b < -1e-9 || a + b > 1 + 1e-9) continue;
          const z = c[2] + a * (c[5] - c[2]) + b * (c[8] - c[2]), q = j * N + i; if (z < near[q]) near[q] = z; if (z > far[q]) far[q] = z;
        }
      }
    }
  }
  return { near, far };
}
const mid = (list, f = 0.5) => { if (!list.length) return null; const s = Float64Array.from(list).sort(); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
const r3 = (v) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 1000) / 1000);
const radius = (q) => Math.hypot((q % N + 0.5) * PITCH - REACH, (Math.floor(q / N) + 0.5) * PITCH - REACH);

export async function measure(id, ref = null) {
  const { makeRenderer } = await import('./bake/node-page.mjs'), S = await import('./bake/shapes.js'), T = await import(path.join(W, 'vendor/three.module.js')), { makeMaterials } = await import(path.join(W, 'kit/materials.js'));
  const camera = new T.PerspectiveCamera(); camera.position.set(0, 0, -150);
  const mod = await import(path.join(W, 'watches', id, 'index.js')), all = S.versionsOf(mod.about), v = ref ? all.find((x) => x.model && x.model.ref === ref) : all[0];
  if (!v) throw new Error(`${id} has no reference ${ref}: ${all.map((x) => x.key).join(' ')}`);
  const built = await S.buildAt(mod, v, { makeMaterials, renderer: makeRenderer(), camera, frozen: true }), inv = new T.Matrix4().copy(built.group.matrixWorld).invert();
  // the head only: a strap or a bracelet in its loop passes behind the back
  const list = S.meshesOf(built.group), up = (o) => { const n = []; for (let q = o; q && q !== built.group; q = q.parent) n.push(q.name || ''); return n; }, box = new T.Box3(), one = new T.Box3();
  const band = /strap|bracelet|band|buckle|clasp|link/i, head = list.filter((m) => m.casts && !up(m.o).some((n) => band.test(n)));
  const spun = (o) => up(o).some((n) => ROTOR.test(n)) && !up(o).some((n) => FIXED.test(n));
  // the glass over the movement: clear, near the lowest point of the head, and flat enough to be the back's
  const panes = list.filter((m) => !m.casts && up(m.o).some((n) => GLASS.test(n)) && !up(m.o).some((n) => band.test(n))).map((m) => { box.setFromObject(m.o); return { name: m.name, z0: box.min.z, z1: box.max.z, r: Math.max(box.max.x, -box.min.x) }; }).filter((p) => p.z1 < 2.5 && p.r > 4).sort((a, b) => a.z0 - b.z0);
  const rotor = head.filter((m) => spun(m.o)), rest = head.filter((m) => !spun(m.o));
  const R = raster(T, rotor.map((m) => m.o), inv), O = raster(T, rest.map((m) => m.o), inv);
  let lowest = Infinity; for (const z of O.near) if (z < lowest) lowest = z;
  const pane = panes[0] || null, r0 = pane ? pane.r : null, glass = pane ? pane.z0 : lowest;
  // what is seen: inside the opening of the metal before the glass, which may run on under it
  let open = r0 ?? 12.4; if (pane) { const n = new Int32Array(200), cut = new Int32Array(200); for (let q = 0; q < N * N; q++) { const b = Math.floor(radius(q) / 0.1); if (b < 200) { n[b]++; if (O.near[q] < pane.z0 - 0.02) cut[b]++; } } const b = n.findIndex((k, i) => i > 40 && k && cut[i] > k / 2); if (b > 0) open = Math.min(open, b * 0.1); }
  const window_ = open - 0.4, out = { id, ref: v.key, glass: pane ? { name: pane.name, outer: r3(pane.z0), inner: r3(pane.z1), radius: r3(pane.r) } : null, lowest: r3(lowest), panes: panes.length };
  let dialZ = Infinity; for (let q = 0; q < N * N; q++) if (radius(q) < 6 && O.far[q] > -Infinity) dialZ = Math.min(dialZ, O.far[q]);
  // the rotor, by the radius from its own axis: a micro-rotor turns beside the middle of the watch, so the place of the group that turns is taken
  const axis = [0, 0]; { let g = null; for (let q = rotor[0] && rotor[0].o; q && q !== built.group; q = q.parent) if (ROTOR.test(q.name || '') && !q.isMesh) g = q; if (g) { const p = new T.Vector3().setFromMatrixPosition(g.matrixWorld).applyMatrix4(inv); axis[0] = p.x; axis[1] = p.y; } }
  const turn = (q) => Math.hypot((q % N + 0.5) * PITCH - REACH - axis[0], (Math.floor(q / N) + 0.5) * PITCH - REACH - axis[1]);
  let edge = 0, top = Infinity; for (let q = 0; q < N * N; q++) if (R.near[q] < Infinity) { edge = Math.max(edge, turn(q)); top = Math.min(top, R.near[q]); }
  if (rotor.length && edge > 2) {
    const bins = Math.ceil(edge / 0.25), thick = Array.from({ length: bins }, () => []), face = Array.from({ length: bins }, () => []), FINE = 0.08, rings = Math.ceil(edge / FINE) + 1, under = new Float64Array(rings).fill(-Infinity), over = new Float64Array(rings).fill(Infinity);   // the air is taken in finer rings: a weight may begin 0.15 mm outside a bridge's edge
    for (let q = 0; q < N * N; q++) { const r = turn(q), b = Math.floor(r / 0.25), f = Math.floor(r / FINE); if (b >= bins) continue;
      if (R.near[q] < Infinity) { thick[b].push(R.far[q] - R.near[q]); face[b].push(R.near[q]); under[f] = Math.max(under[f], R.far[q]); } if (r < edge - 0.06 && O.near[q] < over[f] && O.near[q] > top + 0.02) over[f] = O.near[q]; }      // the back's own ring stands before the rotor, not under it
    // a rotor drawn without its underside is only as thick as its walls say: cells with one face alone are left out
    const solid = (list) => list.filter((t) => t > 0.02), band_ = (a, b) => { const t = []; for (let k = Math.floor(a * bins); k < Math.min(bins, Math.ceil(b * bins)); k++) t.push(...solid(thick[k])); return r3(mid(t, 0.9)); };   // the most it comes to: a bevel's cells say less
    const cells = thick.flat(), closed = solid(cells).length / cells.length;
    const airAt = (k) => { let g = Infinity; for (let f = 0; f < rings; f++) if (Math.floor((f + 0.5) * FINE / 0.25) === k && over[f] < Infinity && under[f] > -Infinity) g = Math.min(g, over[f] - under[f]); return g; };
    const profile = []; for (let k = 0; k < bins; k++) if (thick[k].length) profile.push([r3((k + 0.5) * 0.25), r3(mid(face[k]) - glass), r3(mid(solid(thick[k]), 0.9)), r3(airAt(k))]);
    const gaps = profile.filter(([r]) => r > 0.32 * edge).map((p) => p[3]).filter((g) => g != null);
    out.rotor = { axis: axis.map(r3), radius: r3(edge), face: r3(top - glass), plate: band_(0.4, 0.7), rim: band_(0.9, 0.98), gap: r3(Math.min(...gaps)), gapMid: r3(mid(gaps)), thickest: r3(Math.max(...profile.map((p) => p[2] ?? 0))), underside: closed > 0.5, parts: [...new Set(rotor.map((m) => m.name))].slice(0, 12), profile };
  }
  // the works without the rotor
  const d = []; for (let q = 0; q < N * N; q++) if (radius(q) < window_ && O.near[q] < Infinity) d.push(O.near[q] - glass);
  const steps = new Map(); for (const z of d) { const k = Math.round(z / 0.05); steps.set(k, (steps.get(k) || 0) + 1); }
  out.works = { nearest: r3(mid(d, 0.01)), p10: r3(mid(d, 0.1)), median: r3(mid(d)), p90: r3(mid(d, 0.9)), deepest: r3(mid(d, 0.99)), spread: r3(mid(d, 0.9) - mid(d, 0.1)),
    levels: [...steps].filter(([, n]) => n > d.length * 0.03).sort((a, b) => a[0] - b[0]).map(([k, n]) => [r3(k * 0.05), Math.round(100 * n / d.length)]) };
  const moves = rest.concat(rotor); out.shadows = { cast: moves.filter((m) => m.o.castShadow && !band.test(m.name)).length };
  out.warnings = (built.report && built.report.warnings || []).slice(0, 4);
  try { built.dispose?.(); } catch { /* nothing to free here */ }
  return out;
}

if (!isMainThread && workerData && workerData.depth) parentPort.on('message', async ([id, ref]) => { try { parentPort.postMessage({ got: await measure(id, ref) }); } catch (e) { parentPort.postMessage({ got: { id, ref, error: String(e && e.stack || e).slice(0, 600) } }); } });
/** The same in a thread of its own, as many at once as asked. */
export async function measureAll(wanted, at = 4) {
  const out = new Array(wanted.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(at, wanted.length) }, async () => {
    while (next < wanted.length) { const k = next++, w = new Worker(new URL(import.meta.url), { workerData: { depth: true }, resourceLimits: { maxOldGenerationSizeMb: 4096 }, stdout: true });
      out[k] = await new Promise((done) => { w.on('message', (m) => done(m.got)); w.on('error', (e) => done({ id: wanted[k][0], error: e.message })); w.postMessage(wanted[k]); }); await w.terminate(); }
  }));
  return out;
}

/** What is wrong with a measured movement beside its sourced heights: one line each. */
export function faults(got, want) {
  if (got.error) return [`could not be measured: ${got.error}`];
  const out = [], at = (name) => name.split('.').reduce((o, k) => (o == null ? o : o[k]), got);
  for (const [name, [value, give, mark]] of Object.entries(want.figures)) { const v = at(name);
    if (v == null) out.push(`${name} is not there: ${value} wanted (${mark})`); else if (Math.abs(v - value) > give + 1e-9) out.push(`${name} is ${v}, not ${value} +/- ${give} (${mark})`); }
  // `passes`: the radii in which the rotor passes over the works, where a wheel under it has teeth in another wheel's
  const air = got.rotor && (want.passes ? Math.min(...got.rotor.profile.filter(([r, , , g]) => g != null && r >= want.passes[0] && r <= want.passes[1]).map((p) => p[3])) : got.rotor.gap);
  if (got.rotor && !(air > 0)) out.push(`the rotor goes ${-air} mm into what it passes over`);
  if (got.rotor && !got.rotor.underside) out.push('the rotor has no underside');
  return out;
}
async function check(ids) {
  const file = path.join(ROOT, 'tools/movement-heights.json'), want = JSON.parse(readFileSync(file, 'utf8')).movements, { graphOf } = await import('./bake/check.mjs');
  const lost = ids.filter((id) => !want[id.split('@')[0]] && !want[id]); if (lost.length) { console.error(`no sourced heights for ${lost.join(', ')} in tools/movement-heights.json`); return 1; }
  const notes = path.join(tmpdir(), `watch3d-movements-${process.getuid?.() ?? ''}.json`), tool = readFileSync(fileURLToPath(import.meta.url), 'utf8');
  let good = {}; try { good = JSON.parse(readFileSync(notes, 'utf8')); } catch { /* none yet */ }
  const keyOf = (k) => createHash('sha256').update(tool + JSON.stringify(want[k]) + graphOf(k.split('@')[0])).digest('hex').slice(0, 20);
  const all = Object.keys(want).filter((k) => !ids.length || ids.includes(k) || ids.includes(k.split('@')[0])), todo = all.filter((k) => ids.length || good[k] !== keyOf(k));
  const got = await measureAll(todo.map((k) => k.split('@')), Number(process.env.WORKERS || process.env.BAKE_WORKERS) || 4); let bad = 0;
  todo.forEach((k, i) => { const f = faults(got[i], want[k]); if (f.length) { bad++; console.error(`${k} (${want[k].calibre}):\n  ${f.join('\n  ')}`); delete good[k]; } else good[k] = keyOf(k); });
  try { mkdirSync(path.dirname(notes), { recursive: true }); writeFileSync(notes, JSON.stringify(good)); } catch { /* it is only remembered */ }
  console.log(`movement heights: ${all.length - bad} of ${all.length} as sourced${todo.length < all.length ? ` (${all.length - todo.length} unchanged since they were last measured)` : ''}`);
  return bad ? 1 : 0;
}

if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--check') process.exit(await check(process.argv.slice(3)));
  const argv = process.argv.slice(2), j = argv.indexOf('--json'), file = j >= 0 ? argv.splice(j, 2)[1] : null;
  if (!argv.length) { console.error('usage: node tools/movement-depth.mjs [--json <file>] <watch id>[@<reference>] ...'); process.exit(2); }
  const got = await measureAll(argv.map((a) => a.split('@')), Number(process.env.WORKERS) || 4);
  if (file) writeFileSync(file, JSON.stringify(got, null, 1));
  for (const g of got) {
    if (g.error) { console.log(`${g.id}: ${g.error}`); continue; }
    const w = g.works, r = g.rotor;
    console.log(`${g.id} ${g.ref}\n  glass ${g.glass ? `${g.glass.outer} to ${g.glass.inner} (r ${g.glass.radius}, ${g.glass.name})` : 'none found'}\n  rotor ${r ? `r ${r.radius}, face ${r.face} under the glass, plate ${r.plate} thick, rim ${r.rim}, gap ${r.gap} (middle ${r.gapMid})${r.underside ? '' : ', no underside'}` : 'none'}\n  works ${w.p10} to ${w.p90} under the glass (spread ${w.spread}, deepest ${w.deepest}): ${w.levels.map(([z, n]) => `${z}:${n}%`).join(' ')}`);
  }
}
