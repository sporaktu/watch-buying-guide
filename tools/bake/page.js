// The part of tools/bake.mjs that runs in the page: builds a watch as the site does, works out the shade of every part, and hands back
// what is to be written. Nothing here is fetched by the site.
import { versionsOf, buildAt, moment, meshesOf, shapeOf } from './shapes.js';
import { plant } from './tree.js';
import { openCard, cast, castHere, drop, SITE } from './rays.js';
import { cut, lengthen, signOf, placeOf, write, STEPS, FORMAT } from '/watch3d/kit/baked-shape.js';

const LIFT = 0.004;         // mm a ray starts off its face
const POINTS = 8;           // spots about a corner, within SPREAD mm of it: a corner itself often lies inside the part it touches
const SPREAD = 0.12;
const LEAST = 0.12;         // no edge shorter than twice this is cut
const OFF = 0.05;           // an edge is cut where the shade along it is this far from what its ends say
const BAR = 0.06;           // and where that is over enough of its length to be seen: the difference times the length in mm
const ROUNDS = 8, MOST = 30000, ALL = 140000;      // corners added, to one part and to a watch
const NONE = 0xffffffff;

const say = (s) => { globalThis.now = `${Math.round(performance.now())} ${s}`; if (globalThis.loud) fetch('/say', { method: 'POST', body: globalThis.now }).catch(() => {}); };
let T, makeMaterials, renderer, camera, card = null;
export async function begin({ cpu, software }) {
  T = await import('/watch3d/vendor/three.module.js'); ({ makeMaterials } = await import('/watch3d/kit/materials.js'));
  await document.fonts.load('600 40px Jost');
  renderer = new T.WebGLRenderer({ canvas: new OffscreenCanvas(64, 64) }); camera = new T.PerspectiveCamera(); camera.position.set(0, 0, 150);
  if (!cpu) card = await openCard({ software });
  return card ? card.name : 'plain script, no graphics card';
}
export const stats = () => (card ? { rays: card.rays, ms: card.ms, peak: card.peak } : { rays: 0, ms: 0, peak: 0 });

const inWatch = (group) => { const back = new T.Matrix4().copy(group.matrixWorld).invert(); return (o) => new T.Matrix4().multiplyMatrices(back, o.matrixWorld); };

/** Which parts move, and how, found by trying: other hours and days, and every part that can be pressed. */
function movement(built, list) {
  const at = inWatch(built.group), n = list.length, was = list.map((m) => at(m.o)), still = list.map((m) => shapeOf(m.o, was[list.indexOf(m)].elements));
  const sum = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += ((i % 101) + 1) * a[i]; return s; };
  // What else of a shape a watch may write anew as it runs (a hand lit by its own rule, a display's segments): a cut copy would not follow.
  const rest = (g) => [...['normal', 'color', 'uv'].map((k) => (g.getAttribute(k) ? sum(g.getAttribute(k).array) : 0)), g.index ? sum(g.index.array) : 0, g.drawRange.start, g.drawRange.count], first = list.map((m) => rest(m.o.geometry));
  const drawn = list.map((m) => [m.o.geometry, sum(m.o.geometry.getAttribute('position').array), m.copies ? sum(m.o.instanceMatrix.array) : 0, m.copies]);
  const moves = list.map(() => ({ moves: false, stays: true, tips: false, changes: false, rewrites: false, trail: [] }));
  const look = () => {
    built.group.updateMatrixWorld(true);
    for (let k = 0; k < n; k++) {
      const { o } = list[k], r = moves[k], g = o.geometry; if (r.changes) continue;
      if (g !== drawn[k][0] || Math.abs(sum(g.getAttribute('position').array) - drawn[k][1]) > 1e-2 || (drawn[k][3] && (o.count !== drawn[k][3] || Math.abs(sum(o.instanceMatrix.array) - drawn[k][2]) > 1e-2))) { r.changes = true; continue; }
      if (!r.rewrites && rest(g).some((v, i) => v !== first[k][i] && !(Math.abs(v - first[k][i]) < 1e-3))) r.rewrites = true;
      const now = at(o), d = new T.Matrix4().copy(was[k]).invert().premultiply(now), e = d.elements;
      r.trail.push(e.map((v) => Math.round(v * 200) / 200 + 0).join());
      if (now.elements.every((v, i) => Math.abs(v - was[k].elements[i]) < 1e-3)) continue;
      r.moves = true; if (e[10] < 0.98) r.tips = true;      // turned out of the plane of the dial
      // A ring that turns in its own place, or a button that gives a little, is still where it was as far as its shade goes. A hand is not.
      const s = shapeOf(o, now.elements), z = still[k], wide = Math.max(z[4], z[5], z[6], 1e-6);
      if (Math.hypot(s[1] - z[1], s[2] - z[2], s[3] - z[3]) > 0.8 || [4, 5, 6, 7, 8, 9].some((i) => Math.abs(s[i] - z[i]) > 0.06 * wide + 0.02)) r.stays = false;
    }
  };
  const tick = (d, dt) => { try { built.tick(d, dt, camera); } catch { /* the stage would stop; what moved so far is known */ } };
  const t0 = moment().getTime();
  for (const ms of [37, 113, 171, 290, 433, 719, 1387]) { tick(new Date(t0 + ms), 0.07); look(); }      // odd fractions of a second: a balance is back at its middle at every whole one
  for (const [h, dt] of [[0, 0.3], [2.313, 0.2], [5.71, 1], [9.4, 1], [14.27, 0.5], [31.6 * 24, 1], [100.13 * 24, 1]]) { tick(new Date(t0 + h * 3600e3), dt); look(); }
  for (const p of built.press || []) for (let turn = 0; turn < 2; turn++) {
    try { p.down(); } catch { continue; }
    for (const dt of [0.05, 0.15, 0.3]) { tick(new Date(t0 + 1000), dt); look(); }
    try { if (p.up) p.up(); } catch { /* as above */ }
    for (const dt of [0.1, 0.4, 1, 2]) { tick(new Date(t0 + 3000), dt); look(); }
  }
  return moves;
}

/** Every version of a watch, those of one shape together. Returns what tools/bake.mjs writes. */
export async function bake(id, { rays = 2048, only = null, check = false } = {}) {
  const mod = await import(`/watch3d/watches/${id}/index.js`), out = { id, versions: {}, parts: [], notes: new Set(), moving: new Set(), times: { build: 0, plan: 0, rays: 0 }, shapes: 0, corners: 0, added: 0, triangles: 0 };
  const made = new Map(), known = new Map();
  for (const v of versionsOf(mod.about)) {
    if (only && v.key !== only) continue;
    let t = performance.now(); const built = await buildAt(mod, v, { makeMaterials, renderer, camera, frozen: false });
    const list = meshesOf(built.group), at = inWatch(built.group);
    for (const m of list) { m.place = at(m.o).elements.slice(); m.sign = signOf(m.o.geometry.getAttribute('position'), m.o.geometry.index, m.copies); }
    const same = list.map((m) => [m.name, m.sign.join(), placeOf(m.place), m.casts, m.takes].join('|')).sort().join('\n');
    out.times.build += performance.now() - t;
    if (!known.has(same)) {
      t = performance.now(); say(`${v.key}: built, ${list.length} parts`); const { scene, takers } = prepare(built, list); say(`planned: ${scene.count} triangles, ${takers.length} parts to shade`); out.times.plan += performance.now() - t;
      t = performance.now(); const done = await shade(scene, takers, rays, out); out.times.rays += performance.now() - t;
      drop(scene);
      const mine = [], twice = new Map();
      for (const p of done) {
        const bytes = write([p]); let h = `${p.name}|${bytes.length}|`; const d = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)); for (const b of d.subarray(0, 12)) h += b.toString(16).padStart(2, '0');
        { const k = (twice.get(h) || 0) + 1; twice.set(h, k); h += `#${k}`; }      // two alike on one watch are two
        if (!made.has(h)) { made.set(h, out.parts.length); out.parts.push({ name: p.name, sign: p.sign, place: p.place, rounds: p.rounds, from: p.from, shade: p.shade }); }
        mine.push(made.get(h));
      }
      known.set(same, { parts: mine }); for (const m of list) if (m.move.moves || m.move.changes) out.moving.add(m.name);
      out.shapes++; out.corners = Math.max(out.corners, list.reduce((s, m) => s + m.corners, 0)); out.triangles = Math.max(out.triangles, scene.count);
      if (check) out.check = { list, scene };
    }
    out.versions[v.key] = known.get(same);
    try { built.dispose?.(); } catch { /* gone all the same */ }
    built.group.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { for (const x of Object.values(m)) if (x && x.isTexture) x.dispose(); m.dispose(); } });
  }
  out.notes = [...out.notes]; out.moving = [...out.moving].sort();
  return out;
}

const v3 = () => [0, 0, 0];
function prepare(built, list) {
  // The triangles first: finding out what moves leaves the watch in another state.
  for (const m of list) {
    const { o } = m, g = o.geometry, p = g.getAttribute('position'), x = g.index, n = x ? x.count : p.count, start = g.drawRange.start, end = Math.min(n, g.drawRange.start + g.drawRange.count);
    const both = [].concat(o.material).some((q) => q.side === 2), pos = new Float32Array(3 * p.count); for (let i = 0; i < p.count; i++) { pos[3 * i] = p.getX(i); pos[3 * i + 1] = p.getY(i); pos[3 * i + 2] = p.getZ(i); }
    const ind = new Uint32Array(n); for (let i = 0; i < n; i++) ind[i] = x ? x.getX(i) : i;
    m.pos = pos; m.ind = ind; m.both = both;
    m.at = []; const place = new T.Matrix4().fromArray(m.place), one = new T.Matrix4();
    if (m.copies) for (let i = 0; i < m.copies; i++) { o.getMatrixAt(i, one); m.at.push(new T.Matrix4().multiplyMatrices(place, one).elements.slice()); } else m.at.push(m.place);
    if (m.casts) {
      let keep = null;
      if (Array.isArray(o.material) && g.groups.length) { keep = new Uint8Array(n); for (const q of g.groups) if (m.mask[q.materialIndex]) keep.fill(1, q.start, Math.min(n, q.start + q.count)); }
      const t = []; for (const e of m.at) for (let i = start; i + 2 < end; i += 3) {
        if (keep && !keep[i]) continue;
        for (let k = 0; k < 3; k++) { const j = 3 * ind[i + k], X = pos[j], Y = pos[j + 1], Z = pos[j + 2]; t.push(e[0] * X + e[4] * Y + e[8] * Z + e[12], e[1] * X + e[5] * Y + e[9] * Z + e[13], e[2] * X + e[6] * Y + e[10] * Z + e[14]); }
      }
      m.tris = t; m.mirrored = det(m.at[0]) < 0;
    }
  }
  const moves = movement(built, list); list.forEach((m, k) => { m.move = moves[k]; });
  // Trees: all that stays where it is; then one for each set of parts that move as one, for the shade they give each other.
  const flags = [], blocks = [];
  const grow = (members) => {
    let n = 0; for (const m of members) n += m.tris.length / 9; if (!n) return -1;
    const all = new Float32Array(9 * n), info = new Uint8Array(n); let k = 0;
    for (const m of members) { all.set(m.tris, 9 * k); info.fill((m.both ? 1 : 0) + (m.mirrored ? 2 : 0), k, k += m.tris.length / 9); }
    blocks.push({ all, info, tree: plant(all) }); return blocks.length - 1;
  };
  const stays = list.filter((m) => m.casts && !m.move.changes && (!m.move.moves || m.move.stays)); grow(stays);
  const sets = new Map(); for (const m of list) if (m.casts && m.move.moves && !m.move.stays && !m.move.changes) { const k = m.move.trail.join(';'); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(m); }
  for (const s of sets.values()) { const b = grow(s); for (const m of s) m.own = b; }
  for (const m of list) if (m.own === undefined && m.move.moves && !m.move.stays) { const s = sets.get(m.move.trail.join(';')); if (s) m.own = s[0].own; }
  let nn = 0, nt = 0; for (const b of blocks) { b.node = nn; b.tri = nt; nn += b.tree.nodes.length / 8; nt += b.info.length; }
  const nodes = new Float32Array(8 * nn), whole = new Uint32Array(nodes.buffer), tris = new Float32Array(12 * nt);
  for (const b of blocks) {
    nodes.set(b.tree.nodes, 8 * b.node);
    for (let i = b.node; i < b.node + b.tree.nodes.length / 8; i++) whole[8 * i + 3] += whole[8 * i + 7] ? b.tri : b.node;
    b.tree.order.forEach((from, i) => {
      const a = 9 * from, o = 12 * (b.tri + i), f = b.info[from], q = b.all; let e1 = [q[a + 3] - q[a], q[a + 4] - q[a + 1], q[a + 5] - q[a + 2]], e2 = [q[a + 6] - q[a], q[a + 7] - q[a + 1], q[a + 8] - q[a + 2]];
      if (f & 2) [e1, e2] = [e2, e1];
      tris[o] = q[a]; tris[o + 1] = q[a + 1]; tris[o + 2] = q[a + 2]; tris[o + 3] = f & 1; tris.set(e1, o + 4); tris.set(e2, o + 8);
    });
    b.deep = b.tree.depth;
  }
  const deep = Math.max(...blocks.map((b) => b.deep), 0); if (deep > 38) throw new Error(`the tree is ${deep} deep, more than the card's stack holds`);
  // A part that turns over (a case that flips) is shaded by what turns with it only: what it lies in is behind it at one time and before it at another.
  const takers = list.filter((m) => m.takes && !m.move.changes && m.o.geometry.getAttribute('normal'));
  for (const m of takers) m.root = m.own === undefined ? 0 : blocks[m.own].node;
  return { scene: { nodes, tris, count: nt }, takers };
}
const det = (e) => e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]);
const STILL = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const far = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1e6, 0, 0, 1]);

async function shade(scene, takers, rays, out) {
  // in an order of their own, since some come as they are fetched: the last cuts a watch may have go to the first that ask
  const order = (m) => [m.name, m.sign.join(), placeOf(m.place)].join('|'), jobs = takers.map((m) => [order(m), m]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([, m]) => new Part(m)), run = async (sites, total) => (card ? cast(card, scene, sites, STILL, total) : castHere(scene, sites, STILL, total));
  const ask = async (list, each) => {      // list: [part, function that puts its sites]; all parts in one go
    const S = new Sites(); for (const [p, put] of list) { p.first = S.n; put(S); p.last = S.n; }
    return run(S.done(), each);
  };
  let told = await ask(jobs.map((p) => [p, (S) => p.corners(S, 0, rays)]), rays); for (const p of jobs) p.learn(told, 0);
  let added = 0;
  for (let round = 0; round < ROUNDS; round++) {
    const open = jobs.filter((p) => p.cuts && !p.done && p.edges()); if (!open.length) break;
    say(`round ${round}: ${open.length} parts, ${open.reduce((s, p) => s + p.list.length, 0)} edges`); told = await ask(open.map((p) => [p, (S) => p.along(S, rays >> 2)]), rays >> 2);
    // The bar is the same for every part and version, so that a part which many versions wear comes out the same in each and is kept once.
    const grown = []; open.forEach((p) => { const n = p.choose(p.wanted(told), Math.min(MOST - p.added, ALL - added)); if (n) { added += n; grown.push(p); } else p.done = true; });
    if (!grown.length) break;
    told = await ask(grown.map((p) => [p, (S) => p.corners(S, p.was, rays)]), rays); for (const p of grown) p.learn(told, p.was);
  }
  const full = jobs.filter((p) => p.full); for (const p of full) (out.full = out.full || new Set()).add(p.m.name);
  if (full.some((p) => p.added < MOST * 0.98)) out.notes.add('reached the most corners a watch may be given');
  out.added = Math.max(out.added, added);
  return jobs.map((p) => p.result()).filter(Boolean);
}

class Sites {
  constructor() { this.n = 0; this.f = new Float32Array(SITE * 4096); this.w = new Uint32Array(this.f.buffer); }
  put(at, face, up, seed, start, count, step, own) {
    if (!(Math.hypot(...up) > 1e-3)) up = face;      // no way of facing there (two that cancel out), and a ray without a direction never ends
    if (![...at, ...face].every(Number.isFinite)) { at = [1e5, 0, 0]; face = up = [0, 0, 1]; }      // out in the open
    if ((this.n + 1) * SITE > this.f.length) { const f = new Float32Array(2 * this.f.length); f.set(this.f); this.f = f; this.w = new Uint32Array(f.buffer); }
    const o = SITE * this.n++, { f, w } = this; for (let c = 0; c < 3; c++) { f[o + c] = at[c] + face[c] * LIFT; f[o + 4 + c] = face[c]; f[o + 8 + c] = up[c]; }
    w[o + 3] = seed; w[o + 7] = start; w[o + 11] = count; w[o + 12] = own; w[o + 13] = NONE; w[o + 14] = step; w[o + 15] = 0;
  }
  done() { return this.f.buffer.slice(0, 4 * SITE * this.n); }
}

/** A part whose shade is being worked out. Its corners are gathered into spots (the same place and the same way of facing), which is what is asked for. */
class Part {
  constructor(m) {
    const g = m.o.geometry, nor = g.getAttribute('normal'), n = m.corners; this.m = m; this.index = m.ind; this.n = n; this.added = 0; this.rounds = []; this.from = []; this.was = 0; this.done = false;
    this.pos = m.pos; this.nor = new Float32Array(3 * n); for (let i = 0; i < n; i++) { this.nor[3 * i] = nor.getX(i); this.nor[3 * i + 1] = nor.getY(i); this.nor[3 * i + 2] = nor.getZ(i); }
    const u = m.o.userData || {};      // these must keep the corners they have (kit/coil.js, kit/wrist-twice.js), and so must one shown in pieces
    this.cuts = !(m.move.rewrites || u.coil || u.straight || m.copies || g.groups.length || Object.keys(g.morphAttributes).length || g.drawRange.start || g.drawRange.count !== Infinity || Object.values(g.attributes).some((a) => a.isInterleavedBufferAttribute));
    // of many copies, a few speak for all
    const k = m.at.length, some = k > 6 ? Array.from({ length: 6 }, (_, i) => Math.floor((i + 0.5) * k / 6)) : m.at.map((_, i) => i);
    this.at = some.map((i) => { const e = m.at[i], s = det(e) < 0 ? -1 : 1, q = new T.Matrix3().setFromMatrix4(new T.Matrix4().fromArray(e)).invert().transpose().elements; return { e, s, q }; });
    this.value = new Float32Array(n).fill(NaN); this.weld(0);
  }
  /** Gives each corner from `from` on its spot. */
  weld(from) {
    if (!from) { this.spots = new Map(); this.spot = []; this.spotAt = []; this.places = new Map(); this.place = []; }
    const { pos, nor } = this, N = pos.length / 3;
    for (let i = from; i < N; i++) {
      const x = Math.round(pos[3 * i] * 2000), y = Math.round(pos[3 * i + 1] * 2000), z = Math.round(pos[3 * i + 2] * 2000), l = Math.hypot(nor[3 * i], nor[3 * i + 1], nor[3 * i + 2]) || 1, pk = `${x},${y},${z}`;
      let p = this.places.get(pk); if (p === undefined) { p = this.places.size; this.places.set(pk, p); } this.place[i] = p;
      const k = `${p}/${Math.round(nor[3 * i] / l * 40)},${Math.round(nor[3 * i + 1] / l * 40)},${Math.round(nor[3 * i + 2] / l * 40)}`;
      let s = this.spots.get(k); if (s === undefined) { s = this.spots.size; this.spots.set(k, s); this.spotAt[s] = i; } this.spot[i] = s;
    }
  }
  world(a, i, p) { const { e } = a; const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2]; return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; }
  facing(a, i) { const { q } = a, n = this.nor, x = n[3 * i], y = n[3 * i + 1], z = n[3 * i + 2]; return [q[0] * x + q[3] * y + q[6] * z, q[1] * x + q[4] * y + q[7] * z, q[2] * x + q[5] * y + q[8] * z]; }
  /** Asks for the spots of the corners from `from` on. */
  corners(S, from, rays) {
    const want = new Map(), { index, spot, m } = this; for (let i = from; i < this.n; i++) if (!want.has(spot[i])) want.set(spot[i], []);
    for (let t = 0; t + 2 < index.length; t += 3) for (let k = 0; k < 3; k++) { const l = want.get(spot[index[t + k]]); if (l && l.length < 12) l.push(t + k); }
    this.asked = []; const own = m.root, each = rays / POINTS;
    for (const [s, sides] of want) {
      const first = S.n; if (sides.length) for (const a of this.at) for (let j = 0, k = 0; j < POINTS; j++, k++) {
        const c = sides[k % sides.length], t = c - c % 3, i0 = index[c], i1 = index[t + (c + 1) % 3], i2 = index[t + (c + 2) % 3], A = this.world(a, i0, this.pos), B = this.world(a, i1, this.pos), C = this.world(a, i2, this.pos);
        const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], f = cross(u, v), l = Math.hypot(...f); if (!(l > 1e-9)) continue;
        const up = this.facing(a, i0), turn = f[0] * up[0] + f[1] * up[1] + f[2] * up[2] < 0 ? -1 : 1, face = f.map((q) => turn * q / l);
        const lu = Math.hypot(...u), lv = Math.hypot(...v), round = (j + 0.5) / POINTS, g = [0.3 + 0.4 * ((j * 0.618) % 1), 0], r = 0.35 + 0.65 * round; g[1] = 1 - g[0];
        const fu = g[0] * r * Math.min(0.4, SPREAD / lu), fv = g[1] * r * Math.min(0.4, SPREAD / lv);
        S.put([A[0] + fu * u[0] + fv * v[0], A[1] + fu * u[1] + fv * v[1], A[2] + fu * u[2] + fv * v[2]], face, up, seedOf(this.spotAt[s]), j, each, POINTS, own);
      }
      this.asked.push(s, first, S.n);
    }
  }
  learn(told, from) {
    this.by = this.by || new Float32Array(0); const by = new Float32Array(this.spots.size).fill(NaN); by.set(this.by); this.by = by;
    for (let q = 0; q < this.asked.length; q += 3) { let kept = 0, all = 0; for (let i = this.asked[q + 1]; i < this.asked[q + 2]; i++) { const o = 4 * i; if (told[o + 1] && told[o + 2] < 0.45 * told[o + 1]) { kept += told[o]; all += told[o + 1]; } } by[this.asked[q]] = all ? kept / all : NaN; }
    const v = new Float32Array(this.n); v.set(this.value.subarray(0, from)); for (let i = from; i < this.n; i++) v[i] = by[this.spot[i]]; this.value = v; this.fill();
  }
  /** A corner buried in another part takes the shade of those next to it, or its dark would run out over what can be seen. */
  fill() {
    const { index } = this, v = this.filled = this.value.slice(); let holes = false; for (let i = 0; i < v.length && !holes; i++) holes = v[i] !== v[i]; if (!holes) return;
    for (let pass = 0; pass < 12; pass++) {
      const sum = new Float64Array(this.places.size), n = new Uint32Array(this.places.size); let left = 0;
      for (let t = 0; t + 2 < index.length; t += 3) { const a = index[t], b = index[t + 1], c = index[t + 2]; for (const [i, j, k] of [[a, b, c], [b, c, a], [c, a, b]]) if (v[i] !== v[i]) for (const o of [j, k]) if (v[o] === v[o]) { sum[this.place[i]] += v[o]; n[this.place[i]]++; } }
      for (let i = 0; i < v.length; i++) if (v[i] !== v[i]) { const p = this.place[i]; if (n[p]) v[i] = sum[p] / n[p]; else left++; }
      if (!left) break;
    }
    for (let i = 0; i < v.length; i++) if (v[i] !== v[i]) v[i] = 1;      // all of it is buried
  }
  /** The edges long enough to be cut, each once by its two places. */
  edges() {
    const { index, place } = this, a = this.at[0], KEY = 0x4000000, seen = new Map(), P = this.pos; this.list = []; this.seen = seen;
    for (let t = 0; t + 2 < index.length; t += 3) for (let k = 0; k < 3; k++) {
      const i = index[t + k], j = index[t + (k + 1) % 3], p = place[i], q = place[j]; if (p === q) continue;
      const key = p < q ? p * KEY + q : q * KEY + p, had = seen.get(key); if (had) { had.sides.push(t + k); continue; }
      const A = this.world(a, i, P), B = this.world(a, j, P), long = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); if (long < 2 * LEAST) { seen.set(key, { sides: [] }); continue; }
      const e = { sides: [t + k], long, off: 0 }; seen.set(key, e); if (!(this.tried && this.tried.has(key))) this.list.push(e); e.key = key;
    }
    this.tried = this.tried || new Set(); return this.list.length;
  }
  along(S, rays) {
    const a = this.at[0], { index } = this;
    for (const e of this.list) {
      const c = e.sides[0], t = c - c % 3, i = index[c], j = index[t + (c + 1) % 3], k = index[t + (c + 2) % 3], A = this.world(a, i, this.pos), B = this.world(a, j, this.pos), C = this.world(a, k, this.pos); e.first = S.n; e.ends = [i, j];
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], f = cross(u, v), l = Math.hypot(...f); if (!(l > 1e-9)) continue;
      const n0 = this.facing(a, i), n1 = this.facing(a, j), turn = f[0] * n0[0] + f[1] * n0[1] + f[2] * n0[2] < 0 ? -1 : 1, face = f.map((q) => turn * q / l), inn = Math.min(0.2, 0.05 / Math.hypot(...v));
      for (const w of [0.25, 0.5, 0.75]) S.put([0, 1, 2].map((c2) => A[c2] + w * u[c2] + inn * (v[c2] - w * u[c2])), face, [0, 1, 2].map((c2) => n0[c2] * (1 - w) + n1[c2] * w), seedOf(i + j), 0, rays, 1, this.m.root);
    }
  }
  /** The edges whose shade is not what their ends say, the worst first. */
  wanted(told) {
    const v = this.filled, want = [];
    for (const e of this.list) {
      let off = 0; if (e.first !== undefined) [0.25, 0.5, 0.75].forEach((w, k) => { const o = 4 * (e.first + k); if (told[o + 1] && told[o + 2] < 0.45 * told[o + 1]) off = Math.max(off, Math.abs(told[o] / told[o + 1] - (v[e.ends[0]] * (1 - w) + v[e.ends[1]] * w))); });
      if (off > OFF && off * e.long > (globalThis.BAR ?? BAR)) { e.off = off * Math.min(e.long, 6); want.push(e); } else this.tried.add(e.key);
    }
    return want.sort((x, y) => y.off - x.off || x.sides[0] - y.sides[0]);
  }
  /** Cuts them, and with each the other long edges of its triangles: cut alone, side by side spokes end at different lengths and show as streaks. Returns how many corners that added. */
  choose(want, most) {
    const with_ = new Set(want); for (const e of want) for (const c of e.sides) {
      const t = c - c % 3, l = [0, 1, 2].map((k) => { const p = this.place[this.index[t + k]], q = this.place[this.index[t + (k + 1) % 3]]; return p === q ? null : this.seen.get(p < q ? p * 0x4000000 + q : q * 0x4000000 + p); }), top = Math.max(...l.map((x) => (x && x.long) || 0));
      for (const x of l) if (x && x.long && x.long > 0.6 * top) with_.add(x);
    }
    want = [...with_];
    const marks = [], KEY = 0x4000000;
    for (const e of want) { const mine = new Map(); for (const c of e.sides) { const t = c - c % 3, i = this.index[c], j = this.index[t + (c + 1) % 3], k = Math.min(i, j) * KEY + Math.max(i, j); if (!mine.has(k)) mine.set(k, c); } if (marks.length + mine.size > most) { this.full = true; break; } marks.push(...mine.values()); }
    if (!marks.length) return 0;
    marks.sort((x, y) => x - y); const { index, from } = cut(this.index, this.n, marks);
    this.index = index; this.pos = lengthen(this.pos, 3, from); this.nor = lengthen(this.nor, 3, from); this.rounds.push(marks); this.from.push(from); this.was = this.n; this.n += marks.length; this.added += marks.length; this.weld(this.was); return marks.length;
  }
  result() {
    const shade = new Uint8Array(this.n); let most = 0; for (let i = 0; i < this.n; i++) { shade[i] = Math.round(Math.min(1, Math.max(0, this.filled[i])) * STEPS); most = Math.max(most, shade[i]); }
    if (most < 2) return null;      // open to the light all over: shown as it is
    const { m } = this; return { name: m.name, sign: m.sign, place: m.move.moves ? undefined : placeOf(m.place), rounds: this.rounds, from: this.from, shade };
  }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const seedOf = (i) => { let h = Math.imul(i + 1, 0x9E3779B1); h ^= h >>> 15; h = Math.imul(h, 0x85EBCA6B); return (h ^ (h >>> 13)) >>> 0; };

/** What bake() gave, made ready to be written: parts that the same versions wear go in one file, so that a change of version fetches only what is new. */
export function pack(out) {
  const shapes = []; const nth = new Map(), versions = {};
  for (const [key, v] of Object.entries(out.versions)) { if (!nth.has(v)) { nth.set(v, shapes.length); shapes.push(v); } versions[key] = nth.get(v); }
  const by = new Map(); out.parts.forEach((p, i) => { const k = shapes.map((s, n) => (s.parts.includes(i) ? n : '')).filter((x) => x !== '').join(); if (!by.has(k)) by.set(k, []); by.get(k).push(p); });
  const files = [...by].map(([k, parts]) => ({ of: k.split(',').map(Number), bytes: write(parts) }));
  return { format: FORMAT, versions, shapes: shapes.length, moving: out.moving, files, parts: out.parts.length };
}
const text = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
export async function bakeAndPack(id, how) {
  const out = await bake(id, how), p = pack(out);
  return { ...p, files: p.files.map((f) => ({ of: f.of, bytes: text(f.bytes) })), notes: out.full ? [...out.notes, `parts not cut as finely as they asked: ${[...out.full].slice(0, 3).join(', ')}${out.full.size > 3 ? ` and ${out.full.size - 3} more` : ''}`] : out.notes, times: out.times, corners: out.corners, triangles: out.triangles, added: out.added, stats: stats() };
}
