#!/usr/bin/env node
// The rotor the reader can turn, park out of the way or take off (site/watch3d/kit/rotor.js), looked at in every watch that has one.
// Plain node, no browser: the watches are built as tools/bake/check.mjs builds them.
//
//   node tools/movement-rotor.mjs [<watch id>[@<reference>] ...]    what the rotor covers, where it covers least, and what lies under it
//   node tools/movement-rotor.mjs --check [<watch id> ...]          fails unless, for each rotor behind a glass back,
//     1. it can be held: it stands where it is put, and left alone it is where it was before (so the pictures do not change);
//     2. `clear`, the turn at which it is parked, covers about as little of the balance, the escapement and the train as any turn can;
//     3. with `bare`, the movement under it is finished: no holes in it where the rotor was, and no part left hanging.
//   Movements that do not offer `bare` yet are listed, and do not fail. A watch found good is not built again until its files change.
import path from 'node:path';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), W = path.join(ROOT, 'site/watch3d');
const PITCH = 0.1, REACH = 18, N = Math.round(2 * REACH / PITCH), TAU = 2 * Math.PI;
// What is worth seeing, and by how much: all there is within the balance's own circle and the escapement, then wheels and jewels. Plain bridges
// count for next to nothing. The names are the parts' and their groups'.
const WORTH = [[10, /hairspring|escape|pallet|fork\b|anchor/i], [3, /wheel|train|winder|winding|pinion|ruby|jewel|stone/i]], PLAIN = 0.1;
const BAND = /strap|bracelet|band\b|buckle|clasp|link/i, DARK = /dark|shadow|dusk|void|black/i;

/** The nearest face to the eye behind the watch in each cell, and which mesh it is of. */
function raster(T, meshes, inv) {
  const near = new Float32Array(N * N).fill(Infinity), who = new Int32Array(N * N).fill(-1), v = new T.Vector3(), m = new T.Matrix4(), im = new T.Matrix4(), c = new Float64Array(9);
  meshes.forEach((o, id) => {
    const p = o.geometry.getAttribute('position'), x = o.geometry.index, n = x ? x.count : p.count;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      m.multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, im); m.multiply(im); }
      for (let t = 0; t + 2 < n; t += 3) {
        for (let j = 0; j < 3; j++) { v.fromBufferAttribute(p, x ? x.getX(t + j) : t + j).applyMatrix4(m); c[3 * j] = (v.x + REACH) / PITCH - 0.5; c[3 * j + 1] = (v.y + REACH) / PITCH - 0.5; c[3 * j + 2] = v.z; }
        const d = (c[3] - c[0]) * (c[7] - c[1]) - (c[6] - c[0]) * (c[4] - c[1]); if (Math.abs(d) < 1e-9) continue;
        const x0 = Math.max(0, Math.ceil(Math.min(c[0], c[3], c[6]))), x1 = Math.min(N - 1, Math.floor(Math.max(c[0], c[3], c[6])));
        const y0 = Math.max(0, Math.ceil(Math.min(c[1], c[4], c[7]))), y1 = Math.min(N - 1, Math.floor(Math.max(c[1], c[4], c[7])));
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
          const a = ((i - c[0]) * (c[7] - c[1]) - (c[6] - c[0]) * (j - c[1])) / d, b = ((c[3] - c[0]) * (j - c[1]) - (i - c[0]) * (c[4] - c[1])) / d;
          if (a < -1e-9 || b < -1e-9 || a + b > 1 + 1e-9) continue;
          const z = c[2] + a * (c[5] - c[2]) + b * (c[8] - c[2]), q = j * N + i; if (z < near[q]) { near[q] = z; who[q] = id; }
        }
      }
    }
  });
  return { near, who };
}

export async function look(id, ref = null) {
  const { makeRenderer } = await import('./bake/node-page.mjs'), S = await import('./bake/shapes.js'), T = await import(path.join(W, 'vendor/three.module.js'));
  const { makeMaterials } = await import(path.join(W, 'kit/materials.js')), { rotorOf } = await import(path.join(W, 'kit/rotor.js'));
  const mod = await import(path.join(W, 'watches', id, 'index.js')), all = S.versionsOf(mod.about), v = ref ? all.find((x) => x.model && x.model.ref === ref) : all[0];
  if (!v) throw new Error(`${id} has no reference ${ref}`);
  const camera = new T.PerspectiveCamera(); camera.position.set(0, 0, -150); camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(true);
  const built = await S.buildAt(mod, v, { makeMaterials, renderer: makeRenderer(), camera, frozen: true }), out = { id, ref: v.key, faults: [] }, bad = (w) => out.faults.push(w);
  const names = (o) => { const n = []; for (let q = o; q && q !== built.group; q = q.parent) n.push(q.name || ''); return n; };
  let named = null; built.group.traverse((o) => { if (!named && !o.isMesh && /^rotor$/i.test(o.name)) named = o; });
  const hold = rotorOf(built.group);
  if (!hold) { if (named) bad('its rotor cannot be held: give it to rotorSwing() or holdRotor()'); return { ...out, none: true }; }
  const date = new Date('2026-12-30T10:09:36'), tick = (dt) => { built.tick(date, dt, camera); built.group.updateMatrixWorld(true); }, rotor = hold.rotor, clear = hold.clear;
  // 1. it stands where it is put, and goes back
  tick(0); const rest = rotor.rotation.z;
  hold.hold(rest + 1, true); tick(0); if (Math.abs(rotor.rotation.z - rest - 1) > 1e-6) bad(`held a radian on, it stands at ${(rotor.rotation.z - rest).toFixed(3)}`);
  hold.hold(rest, true); tick(0); hold.free(); tick(0); if (Math.abs(rotor.rotation.z - rest) > 1e-9) bad('let go with the time frozen, it is not where it was');
  // 2. what it covers at each turn
  const inv = new T.Matrix4().copy(rotor.parent.matrixWorld).invert(), flip = new T.Vector3(0, 0, 1).transformDirection(rotor.parent.matrixWorld).z > 0 ? inv : new T.Matrix4().makeScale(1, 1, -1).multiply(inv);   // z grows away from the eye
  const list = S.meshesOf(built.group).filter((m) => m.casts && !names(m.o).some((n) => BAND.test(n)));
  const mine = list.filter((m) => { for (let q = m.o; q; q = q.parent) if (q === rotor) return true; return false; }).map((m) => m.o), rest_ = list.filter((m) => !mine.includes(m.o)).map((m) => m.o);
  const R = raster(T, mine, flip), O = raster(T, rest_, flip), at = [rotor.position.x, rotor.position.y], cell = (x, y) => { const i = Math.floor((x + REACH) / PITCH), j = Math.floor((y + REACH) / PITCH); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
  const worth = rest_.map((o) => { const n = names(o).slice(0, 3).join(' '); return (WORTH.find(([, re]) => re.test(n)) || [PLAIN])[0]; }), turned = rotor.rotation.z;
  // the balance's own circle: what lies over it, its bridge and its jewel, is looked at with it
  let reach = 0; const pts = [], box = new T.Box3(), wheelAt = rest_.filter((o) => names(o).some((n) => /^(movement: )?balance( wheel| rim)?$|^glide wheel$|^wheel (cool|polished)$/i.test(n))).map((o) => { box.makeEmpty(); const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); return box.copy(g.boundingBox).applyMatrix4(new T.Matrix4().multiplyMatrices(flip, o.matrixWorld)).clone(); });
  box.makeEmpty(); for (const b of wheelAt) box.union(b);
  const mid = [(box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2], r2 = wheelAt.length ? ((box.max.x - box.min.x) / 2) ** 2 : 0, balance = wheelAt.length && Math.sqrt(r2) < 8 ? r2 : 0;
  out.balance = balance ? { at: mid.map((v) => +v.toFixed(2)), r: +Math.sqrt(balance).toFixed(2) } : null;
  for (let q = 0; q < N * N; q++) if (R.near[q] < Infinity) reach = Math.max(reach, Math.hypot((q % N + 0.5) * PITCH - REACH - at[0], (Math.floor(q / N) + 0.5) * PITCH - REACH - at[1]));
  for (let q = 0; q < N * N; q++) { const x = (q % N + 0.5) * PITCH - REACH - at[0], y = (Math.floor(q / N) + 0.5) * PITCH - REACH - at[1]; if (Math.hypot(x, y) < reach && O.who[q] >= 0) pts.push([x, y, (x + at[0] - mid[0]) ** 2 + (y + at[1] - mid[1]) ** 2 < balance ? 10 : worth[O.who[q]], q]); }
  const cover = (deg) => { const t = turned - deg * TAU / 360, c = Math.cos(t), s = Math.sin(t); let sum = 0; for (const [x, y, w] of pts) { const q = cell(x * c - y * s + at[0], x * s + y * c + at[1]); if (q >= 0 && R.near[q] < Infinity) sum += w; } return sum * PITCH * PITCH; };
  const all_ = Array.from({ length: 180 }, (_, k) => cover(2 * k)), least = Math.min(...all_), most = Math.max(...all_), near_ = least + 0.02 * (most - least);
  // the middle of the widest run of turns that are about as good as the best
  let best = [0, 0]; for (let k = 0; k < 180; k++) if (all_[k] <= near_ && all_[(k + 179) % 180] > near_) { let n = 0; while (n < 180 && all_[(k + n) % 180] <= near_) n++; if (n > best[1]) best = [k, n]; }
  out.rotor = { rest: Math.round(rest * 360 / TAU), radius: +reach.toFixed(2), best: (2 * best[0] + best[1] - 1) % 360, least: +least.toFixed(1), most: +most.toFixed(1), atRest: +cover(rest * 360 / TAU).toFixed(1) };
  if (clear === null) bad(`it has no turn to be parked at: clear would be ${out.rotor.best} degrees`);
  else {
    out.rotor.clear = ((Math.round(clear * 360 / TAU) % 360) + 360) % 360; out.rotor.atClear = +cover(clear * 360 / TAU).toFixed(1);
    if (most - least > 1 && out.rotor.atClear > least + 0.08 * (most - least)) bad(`parked at ${out.rotor.clear} degrees it covers ${out.rotor.atClear}, and at ${out.rotor.best} only ${out.rotor.least} (square mm, the balance and escapement counted ten times)`);
  }
  // 3. what is under it
  hold.hide(true);
  const shown = rest_.filter((o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }), B = raster(T, shown, flip), parts = new Set(); let holes = 0, dark = 0, lowest = -Infinity;
  for (const [, , , q] of pts) if (B.who[q] >= 0) lowest = Math.max(lowest, B.near[q]);
  for (const [, , , q] of pts) { const o = B.who[q] < 0 ? null : shown[B.who[q]]; if (!o) holes++; else if (DARK.test(o.name) || DARK.test(o.material.name || '')) dark++; else parts.add(o.name); }
  hold.hide(false); let back = true; rotor.traverse((o) => { back = back && o.visible; }); if (!back) bad('put back, part of it stays away');
  out.under = { parts: parts.size, holes: +(100 * holes / pts.length).toFixed(1), dark: +(100 * dark / pts.length).toFixed(1), offered: hold.hides };
  if (hold.hides && (parts.size < 4 || holes > 0.005 * pts.length || dark > 0.25 * pts.length)) bad(`with the rotor off, ${parts.size} parts show under it, ${out.under.holes} percent holes and ${out.under.dark} percent plain dark`);
  try { built.dispose?.(); } catch { /* nothing to free here */ }
  return out;
}

if (!isMainThread && workerData && workerData.rotor) parentPort.on('message', async ([id, ref]) => { try { parentPort.postMessage(await look(id, ref)); } catch (e) { parentPort.postMessage({ id, ref, faults: [`could not be built: ${String(e && e.stack || e).slice(0, 400)}`] }); } });
async function lookAll(wanted, at) {
  const out = new Array(wanted.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(at, wanted.length) }, async () => {
    while (next < wanted.length) { const k = next++, w = new Worker(new URL(import.meta.url), { workerData: { rotor: true }, resourceLimits: { maxOldGenerationSizeMb: 4096 }, stdout: true });
      out[k] = await new Promise((done) => { w.on('message', done); w.on('error', (e) => done({ id: wanted[k][0], faults: [e.message] })); w.postMessage(wanted[k]); }); await w.terminate(); }
  }));
  return out;
}

if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2), check = argv[0] === '--check'; if (check) argv.shift();
  if (argv.some((a) => a.startsWith('-'))) { console.error('usage: node tools/movement-rotor.mjs [--check] [<watch id>[@<reference>] ...]'); process.exit(2); }
  const { graphOf } = await import('./bake/check.mjs'), uses = (id) => { const seen = new Set(), walk = (f) => { if (seen.has(f) || !existsSync(f)) return false; seen.add(f); const t = readFileSync(f, 'utf8'); if (!f.includes('/kit/') && /rotorSwing\(|holdRotor\(/.test(t)) return true; return [...t.matchAll(/\b(?:from|import)\s*\(?\s*(['"`])(\.\.?\/[^'"`]+\.js)\1/g)].some((m) => walk(path.resolve(path.dirname(f), m[2]))); }; return walk(path.join(W, 'watches', id, 'index.js')); };
  // the versions whose movement is another one
  const MORE = { 'gs-birch': ['SLGB009', 'SLGH031'], 'anordain-model-1-porcelain': ['G101', 'A1'], 'cape-cod-41': ['W408196WW00'], 'serpenti-tubogas': ['103903'] };   // the two last are not behind glass in the version they open with
  const ids = argv.length ? argv.map((a) => a.split('@')) : readdirSync(path.join(W, 'watches')).filter((id) => existsSync(path.join(W, 'watches', id, 'index.js')) && uses(id)).flatMap((id) => (MORE[id] || [null]).map((r) => [id, r]));
  const file = path.join(tmpdir(), `watch3d-rotors-${process.getuid?.() ?? ''}.json`), me = readFileSync(fileURLToPath(import.meta.url), 'utf8'); let good = {}; if (check) try { good = JSON.parse(readFileSync(file, 'utf8')); } catch { /* none yet */ }
  const key = ([id]) => createHash('sha256').update(me + graphOf(id)).digest('hex').slice(0, 20), name = ([id, ref]) => id + (ref ? `@${ref}` : '');
  const todo = ids.filter((a) => !(check && good[name(a)] && good[name(a)].key === key(a))), got = await lookAll(todo, Number(process.env.WORKERS || process.env.BAKE_WORKERS) || 4);
  let failed = 0;
  got.forEach((g, k) => {
    if (g.faults.length) { failed++; for (const f of g.faults) console.log(`FAIL ${name(todo[k])}: ${f}`); } else good[name(todo[k])] = { key: key(todo[k]), bare: !g.none && g.under.offered, none: !!g.none };
    if (!check && g.rotor) console.log(`${name(todo[k])}: rotor r ${g.rotor.radius}, at rest ${g.rotor.rest}; ${g.balance ? `balance r ${g.balance.r} at ${g.balance.at}` : 'no balance shows, so its wheels and jewels count'}; covers ${g.rotor.least} to ${g.rotor.most}, at rest ${g.rotor.atRest}; best parked at ${g.rotor.best}${g.rotor.clear === undefined ? '' : ` (clear ${g.rotor.clear}: ${g.rotor.atClear})`}; under it ${g.under.parts} parts, ${g.under.holes}% holes, ${g.under.dark}% dark${g.under.offered ? ', can be taken off' : ''}`);
  });
  if (check) {
    try { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(good)); } catch { /* it is only remembered */ }
    const fine = ids.filter((a) => good[name(a)] && good[name(a)].key === key(a) && !good[name(a)].none), not = fine.filter((a) => !good[name(a)].bare);
    console.log(`rotors: ${fine.length} can be turned and parked, ${fine.length - not.length} of them taken off${not.length ? `; not finished underneath yet: ${not.map(name).join(', ')}` : ''} (${todo.length} looked at now)`);
    process.exit(failed ? 1 : 0);
  }
}
