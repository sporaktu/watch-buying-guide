// A watch taken apart: one set of parts, shown three ways.
//   exploded   the whole watch, its parts drawn off along its own axis (the winding stem sideways), from together (0) to wholly apart (1)
//   movement   the movement by itself, both sides, its rotor hanging or held (kit/rotor.js)
//   table      every part flat on a table, sorted by the kits the maker sells them in
// A watch's own apart.js says what its parts are; this lays them out, moves them and says which one is under a pointer. It knows nothing of
// the page: kit/apart-page.js has the slider, the names and the pointer.
//
// An item is one line of the list: { n, name, kit, far, along, late, pieces, flat }
//   far, along   how far it goes when all is apart, and which way: 'front', 'back', 'stem' or 'still'. late: along the stem, but only at the end
//   pieces       where each of it is when the watch is together: { at: Matrix4, solids: [[geometry, material, Matrix4?]...] } for what is drawn
//                with others of its material, or { at, object, own? } for an object with meshes of its own (own: its box, if that is not its shape's).
//                live: an object of the watch whose turn is followed (a hand). away: { p, q } where it stands once it has left sideways, and then
//                bend(k): told how far it has (a strap, which straightens), with ownFlat its box when it is straight
//   flat         how it lies on the table: { over: true } upside down, { turn: degrees }, { q: Quaternion } any other way
// Parts that wear the same material are drawn together (a BatchedMesh), so the hundred pieces of a movement cost a dozen draw calls.
import * as THREE from '../vendor/three.module.js';
import { solidsOf, placeOf } from './solids.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), Z = V(0, 0, 1), X = V(1, 0, 0);
const ease = (t) => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const FLIGHT = 1.1;                                // s, from one way of showing them to another
const SIDE = 0.16;                                 // the part of the way in which what leaves sideways does so, before the case can lift off

/** The maker's list as items. dress(part, slot, way): the material of a face, or [material above z, material below, z]. own: { number: { object, own } } for what
 *  the watch has a shape of its own for. pause(): awaited after each part, so that the page is not held up. */
export async function itemsOf(parts, { frame, dress, own = {}, flat = {}, pause }) {
  const out = [];
  for (const p of parts) {
    const solids = [], mine = own[p.n], made = mine ? { shapes: {}, lost: 0 } : solidsOf(p);
    for (const [key, g] of Object.entries(made.shapes)) {
      const [slot, way] = key.split(' '), m = dress(p, slot, way);
      if (!Array.isArray(m)) { solids.push([g, m]); continue; }
      const [hi, lo, z] = m, [a, b] = splitAt(g, z); if (a) solids.push([a, hi]); if (b) solids.push([b, lo]);
    }
    out.push({
      n: p.n, name: p.name, kit: p.kit, far: p.far / 1000, along: p.side > 1 ? 'stem' : p.side > 0 ? 'front' : p.side < 0 ? 'back' : 'still', step: p.step, calibre: true, lost: made.lost,
      pieces: p.at.map((at) => ({ at: new THREE.Matrix4().multiplyMatrices(frame, placeOf(at, p.axis)), ...(mine || { solids }) })), flat: flat[p.n] || {},
    });
    if (pause) await pause();
  }
  return out;
}
/** A material for the parts of a BatchedMesh: a finish's grain and a movement's shade (kit/finishes.js, kit/movement-shade.js) turn with each part. more(shader): what else goes in. */
export function batched(m, more = null) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, renderer) => {
    was.call(m, s, renderer); if (more) more(s);
    s.vertexShader = s.vertexShader.replaceAll('normalMatrix * vec3(', 'normalMatrix * PARTS_TURN vec3(')
      .replace('vec4 mvAt = vec4( transformed, 1.0 );', 'vec4 mvAt = PARTS_PLACE vec4( transformed, 1.0 );')
      .replace('#include <common>', '#include <common>\n#ifdef USE_BATCHING\n#define PARTS_TURN mat3( batchingMatrix ) *\n#define PARTS_PLACE batchingMatrix *\n#else\n#define PARTS_TURN\n#define PARTS_PLACE\n#endif');
  };
  m.customProgramCacheKey = () => `${key}-parts${more ? 's' : ''}`;
  return m;
}
/** A shape in two: its faces at or above z, and the rest. */
function splitAt(g, z) {
  const P = g.getAttribute('position').array, I = g.index.array, up = [], down = [];
  for (let i = 0; i < I.length; i += 3) (Math.min(P[3 * I[i] + 2], P[3 * I[i + 1] + 2], P[3 * I[i + 2] + 2]) >= z ? up : down).push(I[i], I[i + 1], I[i + 2]);
  return [up, down].map((l) => (l.length ? keep(g, l) : null));
}
/** The corners a list of triangles uses, as a shape of its own. */
export function keep(g, list) {
  const to = new Map(), idx = list.map((i) => { if (!to.has(i)) to.set(i, to.size); return to.get(i); }), out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    const n = a.itemSize, b = new a.array.constructor(to.size * n); for (const [from, k] of to) for (let j = 0; j < n; j++) b[k * n + j] = a.array[from * n + j];
    out.setAttribute(name, new THREE.BufferAttribute(b, n, a.normalized));
  }
  return out.setIndex(new THREE.BufferAttribute(to.size > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
}

// ------------------------------------------------------------------------------------------- the table

const GAP = 2.6, NOTE = 2.3, LEAST = 4.4, BETWEEN = 6;     // mm: between parts, under each for its name, the least width a part is given, between kits

/** Lays boxes out. blocks: [[{ w, h, item }...]...], a kit each. Returns { w, h, at: Map(item -> [x, y]) }, the middle of each, the whole about the origin. aspect: width over height wanted.
 *  A first kit far higher than the others (a strap) stands at the left of all of them, if that makes the whole smaller. */
export function spread(blocks, aspect) {
  const all = rowsOf(blocks, aspect); if (blocks.length < 3) return all;
  const one = rowsOf(blocks.slice(0, 1), aspect); let best = all, need = Math.max(all.w / aspect, all.h);
  for (let a = aspect * 0.3; a < aspect * 1.6; a *= 1.06) {
    const rest = rowsOf(blocks.slice(1), a), w = one.w + 2 * BETWEEN + rest.w, h = Math.max(one.h, rest.h), n = Math.max(w / aspect, h); if (n > need - 0.01) continue;
    need = n; best = { w, h, at: new Map([...[...one.at].map(([i, [x, y]]) => [i, [x - (w - one.w) / 2, y]]), ...[...rest.at].map(([i, [x, y]]) => [i, [x + (w - rest.w) / 2, y]])]) };
  }
  return best;
}
function rowsOf(blocks, aspect) {
  // a kit: its widest part, and beside it the others in columns no higher than that
  const kits = blocks.map((list) => {
    const l = list.map((b) => ({ ...b, w: Math.max(LEAST, b.w), h: b.h + NOTE })), tall = Math.max(...l.map((b) => b.h)), at = []; let x = 0, i = 0;
    while (i < l.length) {
      let j = i, h = 0, w = 0; while (j < l.length && (j === i || h + GAP + l[j].h <= tall + 0.01)) { h += (j > i ? GAP : 0) + l[j].h; w = Math.max(w, l[j].w); j++; }
      let y = h / 2; for (; i < j; i++) { at.push([l[i].item, x + w / 2, y - (l[i].h - NOTE) / 2]); y -= l[i].h + GAP; }
      x += w + GAP;
    }
    return { w: x - GAP, h: tall, at };
  });
  const rowsFor = (W) => { const rows = []; let row = null; for (const k of kits) { if (!row || row.w + BETWEEN + k.w > W) rows.push(row = { w: -BETWEEN, h: 0, kits: [] }); row.w += BETWEEN + k.w; row.h = Math.max(row.h, k.h); row.kits.push(k); } return rows; };
  const size = (rows) => [Math.max(...rows.map((r) => r.w)), rows.reduce((s, r) => s + r.h + BETWEEN, -BETWEEN)];
  let best = null; const widest = Math.max(...kits.map((k) => k.w));
  for (let W = widest; W < 420; W += 2) { const rows = rowsFor(W), [w, h] = size(rows), need = Math.max(w / aspect, h); if (!best || need < best.need - 0.01) best = { need, rows, w, h }; }
  const at = new Map(); let y = best.h / 2;
  for (const r of best.rows) {
    const air = r.kits.length > 1 ? Math.min(BETWEEN * 2.2, (best.w - r.w) / (r.kits.length - 1)) : 0; let x = -(r.w + air * (r.kits.length - 1)) / 2;
    for (const k of r.kits) { for (const [item, a, b] of k.at) at.set(item, [x + a, y - r.h / 2 + b]); x += k.w + BETWEEN + air; }
    y -= r.h + BETWEEN;
  }
  return { w: best.w, h: best.h, at };
}
/** Pieces of one item side by side: columns and rows nearest to a square, and where each goes. */
function clump(n, w, h) { const c = Math.min(n, Math.ceil(Math.sqrt(n * (h + 0.9) / (w + 0.9)))), r = Math.ceil(n / c); return { w: c * (w + 0.9) - 0.9, h: r * (h + 0.9) - 0.9, at: (i) => [((i % c) - (c - 1) / 2) * (w + 0.9), ((r - 1) / 2 - Math.floor(i / c)) * (h + 0.9)] }; }

// ------------------------------------------------------------------------------------------- the whole

/** items: what the watch is made of. kits: the order of the kits on the table, each a list of item numbers or names. tick(date, dt, camera, state): what moves in it. */
export function makeApart({ items, kits, name = 'parts', tick = null, rotor = null }) {
  const root = new THREE.Group(); root.name = name;
  const pieces = [], box = new THREE.Box3(), m = new THREE.Matrix4();
  // ---- the pieces, and the meshes they are drawn by
  const wears = new Map();
  for (const item of items) for (const [i, p] of item.pieces.entries()) {
    const node = new THREE.Object3D(), own = new THREE.Box3(), home = { p: V(0, 0, 0), q: new THREE.Quaternion(), s: V(1, 1, 1) };
    p.at.decompose(home.p, home.q, home.s);
    for (const [g, , local] of p.solids || []) { if (!g.boundingBox) g.computeBoundingBox(); own.union(local ? box.copy(g.boundingBox).applyMatrix4(local) : g.boundingBox); }
    if (p.object) { node.add(p.object); root.add(node); if (p.own) own.copy(p.own); else { p.object.updateWorldMatrix(false, true); p.object.traverse((o) => { if (o.isMesh) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); own.union(box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } }); } }
    const it = { item, i, node, own, ownFlat: p.ownFlat || own, home, away: p.away || null, bend: p.bend || null, bent: 0, live: p.live || null, object: p.object || null, draws: [], solids: p.solids || [], shown: true, off: false, turn: null, table: { p: V(0, 0, 0), q: new THREE.Quaternion() }, from: { p: V(0, 0, 0), q: new THREE.Quaternion(), bent: 0 } };
    pieces.push(it);
    for (const [g, mat, local] of it.solids) { if (!wears.has(mat)) wears.set(mat, []); wears.get(mat).push([it, g, local]); }
  }
  for (const [mat, list] of wears) {
    const shapes = new Map(); let corners = 0, index = 0;
    for (const [, g] of list) if (!shapes.has(g)) { shapes.set(g, 0); corners += g.getAttribute('position').count; index += g.index.count; }
    const b = new THREE.BatchedMesh(list.length, corners, index, mat); b.name = `${name}: ${mat.name || mat.uuid.slice(0, 4)}`; b.frustumCulled = b.perObjectFrustumCulled = b.sortObjects = false; b.receiveShadow = true;
    for (const g of shapes.keys()) shapes.set(g, b.addGeometry(g));
    for (const [it, g, local] of list) it.draws.push([b, b.addInstance(shapes.get(g)), local || null]);
    root.add(b);
  }
  const batches = root.children.filter((o) => o.isBatchedMesh);

  // ---- where everything is, for each way of showing it
  const reach = { front: 0, back: 0, stem: 0, still: 0 }; for (const i of items) reach[i.along] = Math.max(reach[i.along], i.far);
  const DIR = { front: V(0, 0, 1), back: V(0, 0, -1), stem: V(1, 0, 0), still: V(0, 0, 0) };
  /** How far along its way a part is when the watch is apart by a: the last ones on leave first, and each starts when the one over it has room. */
  const gone = (item, a) => {
    if (item.along === 'stem') return item.far * ease(item.late ? clamp((a - 1 + SIDE) / SIDE) : clamp(a / SIDE));
    const t = clamp((a - SIDE * 0.6) / (1 - SIDE * 0.6));
    return item.far ? Math.max(0, item.far - (1 - t) * reach[item.along]) : 0;
  };
  const state = { way: 'exploded', amount: 0, flight: null, sized: null };
  const q1 = new THREE.Quaternion(), p1 = V(0, 0, 0), OVER = new THREE.Quaternion().setFromAxisAngle(X, Math.PI);
  function goal(it, p, q) {
    const { item } = it;
    if (it.live) { it.live.updateMatrix(); q1.setFromRotationMatrix(it.live.matrix); }
    if (state.way === 'table') { p.copy(it.table.p); q.copy(it.table.q); return; }
    p.copy(it.home.p); q.copy(it.live ? q1 : it.home.q);
    if (state.way !== 'exploded') return;
    if (it.away) { const k = ease(clamp(state.amount / SIDE)); p.lerp(it.away.p, k); q.slerp(it.away.q, k); } else p.addScaledVector(DIR[item.along], gone(item, state.amount));
  }
  const byName = new Map(items.map((i) => [i.n || i.name, i]));
  const shows = (it) => !it.off && (state.way !== 'movement' || !!it.item.calibre);
  function pose(dt = 0) {
    const f = state.flight; if (f) { f.t = dt ? Math.min(1, f.t + dt / FLIGHT) : f.t; }
    for (const it of pieces) {
      const on = shows(it);
      if (on !== it.shown) { it.shown = on; it.node.visible = on; for (const [b, id] of it.draws) b.setVisibleAt(id, on); }
      if (!on) continue;
      goal(it, p1, it.node.quaternion);
      if (f && f.t < 1) { const k = ease(f.t); q1.copy(it.node.quaternion); it.node.quaternion.slerpQuaternions(it.from.q, q1, k); it.node.position.lerpVectors(it.from.p, p1, k); it.node.position.z += Math.sin(Math.PI * k) * f.lift; } else it.node.position.copy(p1);
      if (it.turn) it.node.quaternion.multiply(it.turn);          // its own motion: a balance that swings
      if (it.bend) { const k = state.way === 'table' ? 1 : state.way === 'exploded' ? ease(clamp(state.amount / SIDE)) : 0; it.bend(it.bent = f && f.t < 1 ? it.from.bent + (k - it.from.bent) * ease(f.t) : k); }
      it.node.updateMatrix(); it.node.matrixWorldNeedsUpdate = true;
      for (const [b, id, local] of it.draws) b.setMatrixAt(id, local ? m.multiplyMatrices(it.node.matrix, local) : it.node.matrix);
    }
    if (f && f.t >= 1) state.flight = null;
  }
  /** Lays the table for a window of this shape. */
  function lay(aspect) {
    const of = new Map(); for (const it of pieces) { if (!of.has(it.item)) of.set(it.item, []); of.get(it.item).push(it); }
    const boxes = new Map();
    for (const [item, list] of of) for (const it of list) {
      const { over, turn = 0, q: way } = item.flat || {}, q = it.table.q.identity();
      if (way) q.copy(way); if (over) q.premultiply(OVER); if (turn) q.premultiply(q1.setFromAxisAngle(Z, turn * Math.PI / 180));
      const b = it.ownFlat.clone().applyMatrix4(m.makeRotationFromQuaternion(q)); boxes.set(it, b);
    }
    const blocks = kits.map((list) => list.map((n) => { const item = byName.get(n), l = of.get(item), b = boxes.get(l[0]), c = clump(l.length, b.max.x - b.min.x, b.max.y - b.min.y); item.clump = c; return { item, w: c.w, h: c.h }; }));
    const s = spread(blocks, aspect);
    for (const [item, list] of of) { const at = s.at.get(item); if (!at) continue; for (const it of list) { const b = boxes.get(it), [x, y] = item.clump.at(it.i); it.table.p.set(at[0] + x - (b.min.x + b.max.x) / 2, at[1] + y - (b.min.y + b.max.y) / 2, -b.min.z); } item.note = V(at[0], at[1] - item.clump.h / 2 - NOTE / 2, 0); item.room = Math.max(item.clump.w + GAP, LEAST); }
    state.sized = { aspect, w: s.w, h: s.h }; return state.sized;
  }
  /** The box of a piece where it is now, in the watch's frame. */
  const part = (it) => box.copy(it.bent > 0.5 ? it.ownFlat : it.own).applyMatrix4(it.node.matrix);
  /** The corners of the boxes of all that shows, in the watch's frame, for the camera to fit. */
  function corners() { const out = []; for (const it of pieces) { if (!it.shown) continue; part(it); for (let k = 0; k < 8; k++) out.push(V(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z)); } return out; }
  /** A view from `dir`, `up` uppermost, in which every corner has its place in a window of this shape: { dir, dist, target, up }. */
  function fitTo(list, dir, up, aspect, { fov = 26, fill = 0.9 } = {}) {
    const d = V(...dir).normalize(), r = V(...up).cross(d).normalize(), u = d.clone().cross(r), th = Math.tan(fov * Math.PI / 360) * fill, tw = th * aspect, t = V(0, 0, 0); let dist = 0;
    for (let k = 0; k < 12; k++) {     // the middle of what is seen, then the distance, over again: near things look larger
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; dist = 0;
      for (const c of list) { p1.copy(c).sub(t); const z = p1.dot(d), x = p1.dot(r), y = p1.dot(u); dist = Math.max(dist, z + Math.abs(x) / tw, z + Math.abs(y) / th); }
      for (const c of list) { p1.copy(c).sub(t); const z = dist - p1.dot(d), x = p1.dot(r) / z, y = p1.dot(u) / z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      t.addScaledVector(r, (x0 + x1) / 2 * dist).addScaledVector(u, (y0 + y1) / 2 * dist);
    }
    return { dir: d.toArray(), dist, target: t.toArray(), up: [...up] };
  }

  // ---- which part is where the reader points
  const stub = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), met = [], at = V(0, 0, 0);
  /** The piece a ray (THREE.Raycaster) meets first, or null: { it, point, distance }. */
  function pick(ray) {
    const near = []; root.updateWorldMatrix(true, false);
    for (const it of pieces) {
      if (!it.shown) continue;
      part(it).applyMatrix4(root.matrixWorld); const hit = box.containsPoint(ray.ray.origin) ? at.copy(ray.ray.origin) : ray.ray.intersectBox(box, at);
      if (hit) near.push([hit.distanceTo(ray.ray.origin), it]);
    }
    near.sort((a, b) => a[0] - b[0]); let best = null;
    for (const [d, it] of near) {
      if (best && d > best.distance) break;
      if (it.object) { met.length = 0; ray.intersectObject(it.object, true, met); for (const h of met) if (!best || h.distance < best.distance - (h.object.material.transparent ? -0.01 : 0)) best = { it, point: h.point.clone(), distance: h.distance, clear: !!h.object.material.transparent }; }
      for (const [g, mat, local] of it.solids) {
        stub.geometry = g; stub.matrixWorld.multiplyMatrices(root.matrixWorld, it.node.matrix); if (local) stub.matrixWorld.multiply(local);
        met.length = 0; stub.raycast(ray, met); for (const h of met) if (!best || h.distance < best.distance - (mat.transparent ? -0.01 : 0)) best = { it, point: h.point.clone(), distance: h.distance };
      }
    }
    return best;
  }
  // ---- the part that is named, lit over
  const lit = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: 0xff8a3c, transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }); lit.name = `${name}, named`; lit.visible = false; root.add(lit);
  let named = null;
  function mark(it) {
    if (named === it) return false;
    named = it; lit.clear(); lit.visible = !!it; if (!it) return true;
    for (const other of pieces) if (other.item === it.item) { const n = new THREE.Group(); n.matrixAutoUpdate = false; n.userData.it = other;
      if (other.object) other.object.traverse((m) => { if (!m.isMesh) return; const o = new THREE.Mesh(m.geometry, glow); o.matrixAutoUpdate = false; o.userData.as = m; o.renderOrder = 5; if (m.morphTargetInfluences) o.morphTargetInfluences = m.morphTargetInfluences; n.add(o); });
      for (const [g, , local] of other.solids) { const o = new THREE.Mesh(g, glow); o.matrixAutoUpdate = false; if (local) o.matrix.copy(local); o.renderOrder = 5; n.add(o); } lit.add(n); }
    return true;
  }

  const api = {
    root, items, pieces, batches, state, rotor, lay, pick, mark, corners, fitTo, boxOf: (it) => part(it).clone(), byName,
    get named() { return named; },
    /** How far the watch is taken apart, 0 to 1. */
    setAmount(a) { state.amount = clamp(a); },
    /** Another way of showing the parts; from where they are now, or at once. */
    setWay(way, atOnce = false) {
      for (const it of pieces) { it.from.p.copy(it.node.position); it.from.q.copy(it.node.quaternion); it.from.bent = it.bent; }
      state.flight = atOnce || way === state.way ? null : { t: 0, lift: way === 'table' || state.way === 'table' ? 24 : 0 }; state.way = way; mark(null);
      for (const b of batches) b.castShadow = way === 'table';
    },
    tick(date, dt, camera) { if (tick) tick(date, dt, camera, api); pose(dt); if (named) for (const n of lit.children) { const { node, object } = n.userData.it; n.matrix.copy(node.matrix); n.matrixWorldNeedsUpdate = true; if (object) for (const o of n.children) if (o.userData.as) { node.updateWorldMatrix(true, true); o.matrix.copy(node.matrixWorld).invert().multiply(o.userData.as.matrixWorld); } } },
    dispose() { for (const b of batches) b.dispose(); const seen = new Set(); for (const it of pieces) for (const [g] of it.solids) if (!seen.has(g)) { seen.add(g); g.dispose(); } glow.dispose(); stub.material.dispose(); root.removeFromParent(); },
  };
  pose();
  return api;
}
