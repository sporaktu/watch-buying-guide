// The GM-2110D's bracelet: the two end links, six links from 12 and five from 6, and the clasp link of each side up to the cover's
// edge (clasp.js builds from there). Laid out by band.js, side profiles from kit/knuckle.js. Pictures: research/watch3d/
// gshock-gm2110d-navy.md; WRIST is WEBC's close picture of the wrist side, BACK aBlogtoWatch's of the end links from behind.
//
// Every body is built in its own frame: x across, s along the band from its hinge towards the watch (an end link: from the case),
// z outwards. It is made of three strips: the two OUTER thirds, a side profile swept from the notch's wall to the flank, and the MIDDLE
// third, from the foot of the notch to the tab. On the outer face the thirds are one sheet; on the wrist side a groove
// parts them, as on the watch. All bodies share two meshes (brushed, polished), but each is one connected piece of either, which is how
// the page's wrist view finds the links: bind() ties a body's patches together with triangles that have no area.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';
import { knuckleLink } from '../../kit/knuckle.js';
import { D, LINK } from './dims.js';
import { solveBand, bandWidth, BAND } from './band.js';
import { word, STYLE } from './letters.js';

export const BRACELET = BAND;

// NOT IN DIMS: figures of the links alone, mm.
const C = 0.16;            // [E] the polished chamfer on every edge
const CROWN = 0.25;        // [E] fall of both faces from the middle to the flank
const LIP = 0.4;           // [R] rounding of a body's end (WEBC side)
const NOTCH_R = 0.5;       // [R] the notch's inner corners in plan (HWG)
const AIR = 0.12;          // [E] between the tab and the notch, each side
const STEP = 0.8;          // [R] the middle of a body runs on this far past its thirds before it steps down to the tab (HWG)
const END_STEP = 1.9;      // [R] the same on an end link
const HOLE = { at: [1.35, 3.6], z: -0.4, r: 0.5, deep: 0.8 };   // [R] the end link's two holes in each flank: from the case, from the pin line (WEBC side)
const BAY = { half: 8.3, len: 5.8, roof: 0.45 };   // [R] the bay under an end link for the resin lug (BACK); its roof [E]
const CUT = { x: 1.9, s0: -1.35, s1: 0.35, z: 0.6 };   // [R] the cut in a tab's corner over the spring bar's lever, from the pin (WRIST)
const ARROW = { s: 1.4, tip: 5.55, len: 1.7, half: 0.6, head: 0.75, shaft: 0.2, deep: 0.15 };   // [R] WRIST
const NAME = { s: 7.3, wide: 6.5, cap: 1.05, deep: 0.05 };   // [R] S-1520DV, BACK
const PIN_R = 0.45;        // [E]

const N = BAND.tabW / 2, NT = N - AIR, FOOT = BAND.notch, FR = FOOT - NOTCH_R, R = BAND.r, H = Math.SQRT1_2;
const lin = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Columns of the middle third from its edge to the middle: x and s of the notch's foot on the wall (w) and C further in (t); sin, cos of its corner. */
const HALF = [
  ...[1, 0.97, 0.9, (NT - N + NOTCH_R) / NOTCH_R, 0.62, (NT - C - N + NOTCH_R) / NOTCH_R, 0.22, 0].map(k => {
    const c = Math.sqrt(1 - k * k), x = N - NOTCH_R;
    return { xw: x + NOTCH_R * k, xt: x + (NOTCH_R + C) * k, sw: FR + NOTCH_R * c, st: FR + (NOTCH_R + C) * c, k, c };
  }),
  ...[4.35, 4.2, 4.05, 3.9, 3.75, 3.6, NT - CUT.x, 2, 1, 0].map(x => ({ xw: x, xt: x, sw: FOOT, st: FOOT + C, k: 0, c: 1 })),
];
const COLS = [...HALF, ...HALF.slice(0, -1).reverse().map(q => ({ ...q, xw: -q.xw, xt: -q.xt, k: -q.k }))];
const ACROSS = [0, 0.28, 0.56, 0.78, 1];   // columns of an outer third, from the notch to the flank

/** Collects the triangles of one mesh. */
class Skin {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.i = []; this.first = -1; }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, a, k] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.t, 2], ['color', this.c, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, k));
    g.setIndex(this.i);
    return g;
  }
}

/** One body in its frame. Vertices are [x, s, z, nx, ns, nz]; triangles are turned to face the way their normals do. */
class Body {
  constructor(skins, { at, h, turn, u, v }) {
    this.skins = skins; this.at = at; this.cos = Math.cos(h); this.sin = Math.sin(h); this.turn = turn ? -1 : 1; this.u = u; this.v = v;
    for (const k of Object.values(skins)) k.first = -1;
  }
  put(mat, list, tris, grey, side) {
    const K = this.skins[mat], o = K.p.length / 3, { cos, sin, turn: t } = this;
    for (const [x, s, z, nx, ns, nz] of list) {
      K.p.push(t * x, t * (this.at[0] + s * cos - z * sin), this.at[1] + s * sin + z * cos);
      K.n.push(t * nx, t * (ns * cos - nz * sin), ns * sin + nz * cos);
      K.t.push((this.u + s) / BRUSH_TILE, (this.v + (side ? z : x)) / BRUSH_TILE);
      K.c.push(grey, grey, grey);
    }
    for (const [a, b, c] of tris) {
      const A = list[a], B = list[b], Q = list[c], e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [Q[0] - A[0], Q[1] - A[1], Q[2] - A[2]];
      const w = dot([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], [A[3] + B[3] + Q[3], A[4] + B[4] + Q[4], A[5] + B[5] + Q[5]]);
      if (Math.abs(w) > 1e-12) K.i.push(o + a, o + (w > 0 ? b : c), o + (w > 0 ? c : b));
    }
    if (K.first < 0) K.first = o; else K.i.push(K.first, o, o);   // bind(): no area, one piece
  }
  /** A sheet from rows of vertices; skip(i, j) leaves a cell open. */
  grid(mat, rows, { grey = 1, side = false, skip = null } = {}) {
    const w = rows[0].length, tris = [];
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) {
      if (skip && skip(i, j)) continue;
      const a = i * w + j; tris.push([a, a + 1, a + w + 1], [a, a + w + 1, a + w]);
    }
    this.put(mat, rows.flat(), tris, grey, side);
  }
  /** Flat facets between two lines of [x, s, z], each facing away from the point or along the direction `way` gives for its middle. */
  facets(mat, A, B, way, grey = 1) {
    for (let i = 0; i + 1 < A.length; i++) {
      const q = [A[i], A[i + 1], B[i + 1], B[i]], e = [0, 1, 2].map(k => q[2][k] - q[0][k]), f = [0, 1, 2].map(k => q[3][k] - q[1][k]);
      let n = unit([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]);
      if (dot(n, way([0, 1, 2].map(k => (q[0][k] + q[1][k] + q[2][k] + q[3][k]) / 4))) < 0) n = n.map(v => -v);
      this.put(mat, q.map(p => [...p, ...n]), [[0, 1, 2], [0, 2, 3]], grey, false);
    }
  }
  /** A filled outline with holes, each point lifted to a vertex by at(a, b). */
  fill(mat, outline, holes, at, { grey = 1, side = false } = {}) {
    const tris = THREE.ShapeUtils.triangulateShape(outline.map(p => new THREE.Vector2(...p)), holes.map(h => h.map(p => new THREE.Vector2(...p))));
    this.put(mat, [outline, ...holes].flat().map(p => at(...p)), tris, grey, side);
  }
  /** A round bar across the band. */
  bar(x0, x1, s, z, r, grey) {
    const a = lin(0, 2 * Math.PI, 14), ring = (x) => a.map(t => [x, s + r * Math.cos(t), z + r * Math.sin(t), 0, Math.cos(t), Math.sin(t)]);
    this.grid('polished', [ring(x0), ring(x1)], { grey });
    for (const [x, n] of [[x0, -1], [x1, 1]]) this.fill('polished', a.slice(1).map(t => [s + r * Math.cos(t), z + r * Math.sin(t)]), [], (p, q) => [x, p, q, n, 0, 0], { grey });
  }
  box(x0, x1, s0, s1, z0, z1, grey) {
    const f = (a, b, c, d, n) => this.grid('polished', [[[...a, ...n], [...b, ...n]], [[...d, ...n], [...c, ...n]]], { grey });
    for (const [x, n] of [[x0, -1], [x1, 1]]) f([x, s0, z0], [x, s1, z0], [x, s1, z1], [x, s0, z1], [n, 0, 0]);
    for (const [s, n] of [[s0, -1], [s1, 1]]) f([x0, s, z0], [x1, s, z0], [x1, s, z1], [x0, s, z1], [0, n, 0]);
    for (const [z, n] of [[z0, -1], [z1, 1]]) f([x0, s0, z], [x1, s0, z], [x1, s1, z], [x0, s1, z], [0, 0, n]);
  }
}

/** A point of a side profile with its outward normal, on the curve f; way is 1 on the outer face, -1 on the wrist side. */
const on = (f, s, way) => { const m = (f(s + 1e-4) - f(s - 1e-4)) / 2e-4, l = Math.hypot(1, m); return { s, z: f(s), ns: -way * m / l, nz: way / l }; };
/** Points turning from a point's normal to the direction (1, 0), with radius r. */
const roll = (q, r, n) => { const o = [q.s - q.ns * r, q.z - q.nz * r], a = Math.atan2(q.nz, q.ns); return lin(a, 0, n).map(t => ({ s: o[0] + r * Math.cos(t), z: o[1] + r * Math.sin(t), ns: Math.cos(t), nz: Math.sin(t) })); };
/** The rounded end of the curve f at s = end, from where it leaves f. */
const lip = (f, end, way) => {
  const c = on(f, end, way), t = LIP * Math.tan(Math.acos(c.ns) / 2);   // the corner turns from the curve's normal to (1, 0)
  return roll({ ...c, s: end - t * Math.abs(c.nz), z: c.z + t * way * c.ns }, LIP, 5);
};

/**
 * One body. kind: 'link', 'end' (no notch: it begins at the case) or 'clasp' (no tab: it ends at len, with a stub into the cover).
 *   len      to the next hinge, or to the clasp link's end;  bendA, bendB  the turns at its two hinges (a clasp link's second is at the cover's edge)
 *   w0, w1   half widths at s = 0 and at len;  arrow  engraved on its wrist side
 */
function body(B, { kind, len, bendA, bendB, w0, w1, arrow }) {
  const link = kind === 'link', end = kind === 'end', clasp = kind === 'clasp';
  const { top, under: low } = knuckleLink({ pitch: len, r: R, gap: BAND.gap, bendA, bendB });
  const past = len - R * Math.sin(bendB / 2), last = on(low, past, -1);
  const under = (s) => (s <= past ? low(s) : last.z - (s - past) * last.ns / last.nz);   // past the round: on along its tangent
  const sE = clasp ? len : len - R - BAND.gap, a = bendA / 2, half = (s) => w0 + (w1 - w0) * s / len;
  const fall = (x, s) => CROWN * (x / half(s)) ** 2;
  /** The profile's point q carried out to x, crowned; flat leaves the outer face uncrowned (the tab's). */
  const skin = (q, x, { flat = false, lean = 0 } = {}) => {
    if (flat && q.nz > 0) return [x, q.s, q.z, 0, q.ns, q.nz];
    return [x, q.s, q.z - q.nz * fall(x, q.s), ...unit([q.nz * q.nz * 2 * CROWN * x / half(q.s) ** 2 - lean * q.ns, q.ns, q.nz])];
  };
  const inset = (q) => q.in || [q.s - q.ns * C, q.z - q.nz * C];
  /** The chamfer along a profile, from x - C (on the skin) out to x (C down). */
  const chamfer = (qs, x, o = {}) => {
    const g = Math.sign(o.face || 1), X = (q) => (typeof x === 'function' ? x(q.s) : x);
    B.grid('polished', qs.map(q => { const v = X(q), i = inset(q), d = o.flat && q.nz > 0 ? 0 : q.nz * fall(v, q.s), n = [g * H, q.ns * H, q.nz * H]; return [[v - g * C, q.s, q.z - d, ...n], [v, i[0], i[1] - d, ...n]]; }), { grey: o.grey ?? 1 });
  };

  // --- the side profile, each list from the watch towards the clasp
  const tip = lip(top, sE, 1), toe = lip(under, sE, -1), s0 = end ? C : -R * Math.sin(a), f0 = end ? C : FR;
  const tops = [...(end ? [] : lin(s0, FR, 4).slice(0, -1)), ...lin(f0, tip[0].s, 9).slice(0, -1)].map(s => on(top, s, 1)).concat(tip[0]);
  const unders = (end ? [C, BAY.len, NAME.s - 1, NAME.s + 1] : [R * Math.sin(a), 0.6, 1.2, FR, 2.3, ...lin(2.3, toe[0].s, 7).slice(1, -1)]).map(s => on(under, s, -1)).concat(toe[0]);
  const round = lin(0, 180, 18).map(d => { const t = Math.PI / 2 + a + d * Math.PI / 180; return { s: R * Math.cos(t), z: R * Math.sin(t), ns: Math.cos(t), nz: Math.sin(t) }; });
  // a hinge's round is brushed with the faces for its first 30 degrees, then polished
  const nose = end ? [] : [['brushed', round.slice(0, 4)], ['polished', round.slice(3, 16)], ['brushed', round.slice(15)]];
  const face = [{ ...tip[5] }, { ...toe[5] }], IN = 0.6;   // IN: grey of the walls inside a joint
  const front = { top: [{ s: C, z: R, ns: -H, nz: H, in: [C, R - C] }, { s: 0, z: R - C, ns: -H, nz: H, in: [C, R - C] }], wall: [{ s: 0, z: R - C, ns: -1, nz: 0 }, { s: 0, z: C - R, ns: -1, nz: 0 }], low: [{ s: 0, z: C - R, ns: -H, nz: -H, in: [C, C - R] }, { s: C, z: -R, ns: -H, nz: -H, in: [C, C - R] }] };

  // --- the outer thirds
  for (const g of [1, -1]) {
    const from = N + C, cols = (s, x0 = from) => ACROSS.map(t => g * (x0 + (half(s) - C - x0) * t)), sweep = (mat, qs, o = {}) => B.grid(mat, qs.map(q => cols(q.s, o.x0).map(x => skin(q, x))), o);
    sweep('brushed', tops);
    sweep('polished', tip); sweep('polished', face, { grey: IN });
    for (const [mat, qs] of nose) sweep(mat, qs);
    const mark = arrow && g < 0;
    if (!end) sweep('brushed', unders, { skip: mark ? (i, j) => i >= 1 && i < 4 && j < 2 : null });
    if (mark) {
      const at = (i, j) => [cols(unders[i].s)[j], unders[i].s], { s, tip: t, len: l, half: w, head: h, shaft: b } = ARROW;
      engrave([at(1, 0), at(1, 1), at(1, 2), at(2, 2), at(3, 2), at(4, 2), at(4, 1), at(4, 0), at(3, 0), at(2, 0)],
        [{ outer: [[-t, s], [-t - h, s + w], [-t - h, s + b], [-t - l, s + b], [-t - l, s - b], [-t - h, s - b], [-t - h, s - w]], holes: [] }], ARROW.deep, 'polished', 0.4);
    }
    sweep('polished', toe, { x0: end ? NT : from });
    if (end) {
      sweep('polished', front.top);
      B.grid('brushed', unders.slice(1).map(q => [N, 6.7, BAY.half].map(x => skin(q, g * x))));
      for (const [mat, qs] of [['brushed', unders], ['polished', front.wall], ['polished', front.low]]) sweep(mat, qs, { x0: BAY.half });
      B.box(...(g > 0 ? [8.6, 12.2] : [-12.2, -8.6]), -0.6, 0.1, -1.2, 1.3, 0.3);   // hidden, into the case's end
    }
    // the flank: flat, inside the chamfer that runs all round it
    const runs = [tops, tip, face, toe, unders, ...nose.map(q => q[1]), ...(end ? Object.values(front) : [])];
    for (const qs of runs) chamfer(qs, (s) => g * half(s), { face: g });
    const chain = [...tops, ...tip.slice(1), ...toe.slice().reverse(), ...unders.slice(0, -1).reverse(), ...round.slice(1, end ? 1 : -1).reverse()];
    const rim = chain.map(q => { const i = inset(q); return [i[0], i[1] - q.nz * fall(half(q.s), q.s)]; }), out = unit([g, -(w1 - w0) / len, 0]);
    const ring = (s, r) => lin(0, 2 * Math.PI, 20).slice(1).map(t => [s + r * Math.cos(t), HOLE.z + r * Math.sin(t)]);
    B.fill('brushed', rim, end ? HOLE.at.map(s => ring(s, HOLE.r)) : [], (s, z) => [g * half(s), s, z, ...out], { side: true });
    if (end) for (const s of HOLE.at) {
      const x = g * half(s), t = lin(0, 2 * Math.PI, 20), wall = (r, dx, q) => t.map(v => [(q ? g * half(s + r * Math.cos(v)) : x) - g * dx, s + r * Math.cos(v), HOLE.z + r * Math.sin(v), 0, -Math.cos(v), -Math.sin(v)]);
      B.grid('polished', [wall(HOLE.r, 0, true), wall(HOLE.r, HOLE.deep)], { grey: 0.12 });
      B.fill('polished', ring(s, HOLE.r), [], (p, q) => [x - g * HOLE.deep, p, q, g, 0, 0], { grey: 0.3 });   // the end of the spring bar
    }
    if (end) continue;
    // the horn's inner wall and its edge; on a link the edge runs on as this side of the groove
    const near = (q) => q.s <= FR + 1e-6, horn = [tops.filter(near), unders.filter(near)];
    for (const qs of [horn[0], ...nose.map(q => q[1]), ...(link ? [unders, toe] : [horn[1]])]) chamfer(qs, g * N, { face: -g });
    const wall = [...horn[0], ...horn[1].slice().reverse(), ...round.slice(1, -1).reverse()].map(q => { const i = inset(q); return [i[0], i[1] - q.nz * fall(N, q.s)]; });
    B.fill('polished', wall, [], (s, z) => [g * N, s, z, -g, 0, 0], { grey: IN });
  }

  // --- the middle third: its outer face, and on the clasp link its wrist side too
  const ext = clasp ? 0 : end ? END_STEP : STEP, tabTop = BAND.tabR, rise = (x) => { const t = Math.min(1, Math.max(0, (NT - Math.abs(x)) / 1.3)); return ext * t * t * (3 - 2 * t); };
  const lean = (x) => (rise(x + 1e-4) - rise(x - 1e-4)) / 2e-4;
  const sheet = (way, seam) => {
    const f = way > 0 ? top : under, base = (way > 0 ? tops : unders).filter(q => q.s >= f0 - 1e-6), first = (way > 0 ? tip : toe)[0];
    const cols = seam ? COLS.flatMap(q => (q.xw === 0 ? [{ ...q, xt: seam }, { ...q, xt: -seam }] : [q])) : COLS;
    const tips = cols.map(q => (rise(q.xt) ? lip(f, sE + rise(q.xt), way) : way > 0 ? tip : toe));
    const rows = base.map(b => cols.map((q, j) => {
      const from = end ? C : q.st, k = (b.s - f0) / (first.s - f0);
      return skin(k > 1 - 1e-9 ? tips[j][0] : on(f, from + (tips[j][0].s - from) * k, way), q.xt);
    }));
    const mid = cols.findIndex(q => q.xt === seam);
    B.grid('brushed', rows, { skip: seam ? (i, j) => j === mid : null });
    B.grid('polished', tip.map((_, i) => cols.map((q, j) => skin(tips[j][i], q.xt, { lean: lean(q.xt) }))));
    if (!end) B.grid('polished', [0, 1].map(i => cols.map(q => { const s = i ? q.sw : q.st, x = i ? (q.xw === 0 ? q.xt : q.xw) : q.xt; return [x, s, f(s) - way * (fall(x, s) + i * C), -q.k * H, -q.c * H, way * H]; })));
    if (seam) {   // the join of the folded sheet, along the clasp link's middle
      const floor = rows.map(r => [0, r[mid][1], r[mid][2] + 0.1]);
      for (const k of [mid, mid + 1]) B.facets('polished', rows.map(r => r[k].slice(0, 3)), floor, () => [k === mid ? -1 : 1, 0, -1], 0.2);
      for (const i of [0, rows.length - 1]) B.facets('polished', [rows[i][mid].slice(0, 3), rows[i][mid + 1].slice(0, 3)], [floor[i], floor[i]], () => [0, i ? -1 : 1, 0], 0.2);
    }
    return tips;
  };
  const tips = sheet(1, 0);
  if (clasp) {
    sheet(-1, 0.07);
    B.grid('polished', [tip[5], toe[5]].map(q => [N + C, -N - C].map(x => skin(q, x))), { grey: IN });
    B.box(-9.2, 9.2, len - 0.3, len + 0.35 + 1.5, -1, 1, 0.4);   // hidden, into the clasp's cover
  }
  if (!end) B.grid('polished', [1, -1].map(way => COLS.map(q => [q.xw, q.sw, (way > 0 ? top : under)(q.sw) - way * (fall(q.xw, q.sw) + C), -q.k, -q.c, 0])), { grey: IN });
  if (end) {
    B.grid('polished', front.top.map(q => COLS.map(c => skin(q, c.xt))));
    B.grid('polished', [R - C, BAY.roof].map(z => [BAY.half, -BAY.half].map(x => [x, 0, z, 0, -1, 0])));
    B.box(-8.6, 8.6, -0.6, 0.1, BAY.roof + 0.05, 1.3, 0.3);
  }
  if (clasp) return;

  // --- the step down to the tab, and the body's end beside the tab
  B.grid('polished', [0, 1].map(i => COLS.map((q, j) => { const e = tips[j][5]; return [q.xt, e.s, i ? tabTop - 0.15 : e.z, ...unit([-lean(q.xt), 1, 0])]; })), { grey: 0.85 });
  for (const g of [1, -1]) for (const [x, z0, z1] of [[N + C, tabTop - 0.15, toe[5].z], ...(link ? [[N, toe[5].z, under(sE) + C]] : [])]) B.grid('polished', [z0, z1].map(z => [g * (NT - 0.2), g * x].map(v => [v, sE, z, 0, 1, 0])), { grey: IN });

  // --- the middle's wrist side, flush out to the tab's end
  const mids = COLS.filter(q => Math.abs(q.xw) <= NT - C + 1e-9), corner = on(under, len + 0.55 + last.ns * 0.6, -1), zu = (x, s) => under(s) + fall(x, s);
  const foot = (q) => FR + Math.sqrt((NOTCH_R + C) ** 2 - Math.max(0, Math.abs(q.xw) - N + NOTCH_R) ** 2);
  const c0 = len + CUT.s0, c1 = len + CUT.s1, along = [...(end ? [BAY.len, NAME.s - 1, NAME.s + 1, toe[0].s] : lin(3.3, c0, 5).slice(0, -1)), c0, len - 0.5, c1, corner.s];
  const rows = along.map(s => mids.map(q => skin(on(under, s, -1), q.xw)));
  if (link) rows.unshift(mids.map(q => skin(on(under, foot(q), -1), q.xw)));
  const S = (i) => rows[i][0][1], inCut = (i, j) => S(i + 1) > c0 + 0.01 && S(i) < c1 - 0.01 && rows[i][j][0] < CUT.x - NT + 0.01 && rows[i][j + 1][0] < CUT.x - NT + 0.01;
  const inName = (i, j) => end && i === 1 && Math.abs(rows[i][j][0] + rows[i][j + 1][0]) / 2 < 3.9;
  B.grid('brushed', rows, { skip: (i, j) => inCut(i, j) || inName(i, j) });
  if (end) {
    const wide = mids.map(q => q.xw).filter(x => Math.abs(x) < 3.91), cap = NAME.cap;
    const text = word('S-1520DV', { ...STYLE.small, cap, fit: NAME.wide }).map(({ outer, holes }) => ({ outer: outer.map(([x, y]) => [x, NAME.s - y]), holes: holes.map(h => h.map(([x, y]) => [x, NAME.s - y])) }));
    engrave([...wide.map(x => [x, NAME.s - 1]), ...wide.slice().reverse().map(x => [x, NAME.s + 1])], text, NAME.deep, 'etched');
    for (const g of [1, -1]) B.grid('brushed', along.slice(0, 4).map(s => [NT - C, N].map(x => skin(on(under, s, -1), g * x))));
    // the bay for the resin lug: edge, walls, roof
    const b = BAY.half, rim = [[-b, C], [-b, BAY.len], [b, BAY.len], [b, C]], inner = [[C - b, C], [C - b, BAY.len - C], [b - C, BAY.len - C], [b - C, C]];
    const A = rim.map(([x, s]) => [x, s, zu(x, s)]), I = inner.map(([x, s], i) => [x, s, A[i][2] + C]), way = (m) => [-m[0] * 3, 2 - m[1], 0];
    B.facets('polished', A, I, (m) => [...way(m).slice(0, 2), -3]); B.facets('polished', I.map((p, i) => (i % 3 ? p : [p[0], 0, p[2]])), inner.map(([x, s], i) => [x, i % 3 ? s : 0, BAY.roof]), way, 0.25);
    B.grid('polished', [0, BAY.len - C].map(s => [C - b, b - C].map(x => [x, s, BAY.roof, 0, 0, -1])), { grey: 0.2 });
  }
  if (link) B.grid('polished', [0, 1].map(i => mids.map(q => { const s = i ? q.sw : foot(q); return [q.xw, s, zu(q.xw, s) + i * C, -q.k * H, -q.c * H, -H]; })));

  // --- the tab: polished on top and round its end; its edges; its sides
  const bend = roll(corner, 0.6, 6), nub = lin(0, Math.PI / 2, 10).map(t => ({ s: len + tabTop * Math.cos(t), z: tabTop * Math.sin(t), ns: Math.cos(t), nz: Math.sin(t) })), back = { s: sE - 0.1, z: tabTop, ns: 0, nz: 1 };
  const tab = [...bend, ...nub, back];
  B.grid('polished', tab.map(q => mids.map(c => skin(q, c.xw, { flat: true }))));
  const edge = NT - C, gate = HALF.find(q => Math.abs(q.xw - edge) < 1e-9), wallAt = HALF.find(q => Math.abs(q.xw - NT) < 1e-9);
  for (const g of [1, -1]) {
    const low2 = along.filter(s => !end || s >= toe[0].s - 1e-9), pts = low2.map(s => on(under, s, -1)), n = [g * H, 0, -H];
    const strip = (qs) => chamfer(qs, g * NT, { face: g, flat: true });
    if (g > 0) strip(pts); else { strip(pts.filter(q => q.s <= c0 + 1e-9)); strip(pts.filter(q => q.s >= c1 - 1e-9)); }
    strip(tab);
    if (link) {
      const s1 = foot(gate), A = [g * edge, s1, zu(edge, s1), ...n], K = [g * NT, wallAt.sw, zu(NT, wallAt.sw) + C, ...n], Z = [g * edge, gate.sw, zu(edge, gate.sw) + C, ...n];
      const p = on(under, along[0], -1);
      B.grid('polished', [[A, K], [[g * edge, p.s, zu(edge, p.s), ...n], [g * NT, p.s, zu(NT, p.s) + C, ...n]]]);
      B.put('polished', [A, K, Z], [[0, 1, 2]], 1, false);
      B.grid('polished', [[wallAt.sw, FR], ...[...along.filter(s => s < sE), sE].map(s => [s, s])].map(ss => [NT, N].map((x, i) => [g * x, ss[i], zu(x, ss[i]) + C, 0, 0, -1])), { grey: 0.45 });
    }
    const dn = fall(NT, len), flank = [];
    for (const q of [on(under, sE - 0.6, -1), ...[c0, c1].map(s => on(under, s, -1)), ...bend, ...nub, { ...back, s: sE - 0.6 }]) {
      const i = inset(q), p = [i[0], i[1] - (q.nz < 0 ? q.nz * dn : 0)];
      if (g < 0 && q.s === c1) flank.push([c1, CUT.z], p); else if (g < 0 && q.s === c0) flank.push(p, [c0, CUT.z]); else flank.push(p);
    }
    const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-5;
    B.fill('polished', flank.filter((p, i) => !i || !same(p, flank[i - 1])), [], (s, z) => [g * NT, s, z, g, 0, 0], { grey: IN });
  }
  // the cut over the spring bar's lever, and the bar: out of the tab's sides into the horns
  const x1 = CUT.x - NT, k = 0.12, rim = [[-NT, c0], [x1, c0], [x1, c1], [-NT, c1]], inner = [[-NT, c0 + k], [x1 - k, c0 + k], [x1 - k, c1 - k], [-NT, c1 - k]];
  const A = rim.map(([x, s]) => [x, s, zu(x, s)]), I = inner.map(([x, s], i) => [x, s, A[i][2] + k]), way = (m) => [-NT - 1 - m[0], (c0 + c1) / 2 - m[1], 0];
  B.facets('polished', A, I, (m) => [...way(m).slice(0, 2).map(v => v * 0.5), -1]); B.facets('polished', I, inner.map(([x, s]) => [x, s, CUT.z]), way, IN);
  B.grid('polished', inner.slice(0, 2).map(([x]) => [c0 + k, c1 - k].map(s => [x, s, CUT.z, 0, 0, -1])), { grey: 0.3 });
  B.bar(NT - 0.3, N + 0.6, len, 0, PIN_R, 0.7); B.bar(-N - 0.6, x1, len, 0, PIN_R, 0.7);
  B.bar(-4.3, -3.9, len, 0, 0.57, 0.9);

  /** Cuts outlines [{ outer, holes }] into a patch of the wrist side: the patch round them, walls, floor. */
  function engrave(patch, shapes, deep, floor, grey = 1) {
    const at = (d) => (x, s) => { const v = skin(on(under, s, -1), x); v[2] += d; return v; };
    B.fill('brushed', patch, shapes.map(q => q.outer), at(0));
    for (const { outer, holes } of shapes) {
      B.fill(floor, outer, holes, at(deep), { grey });
      for (const h of holes) B.fill('brushed', h, [], at(0));
      for (const [loop, inward] of [[outer, 1], ...holes.map(h => [h, -1])]) {
        const area = loop.reduce((v, p, i) => { const q = loop[(i + 1) % loop.length]; return v + p[0] * q[1] - q[0] * p[1]; }, 0), g = Math.sign(area) * inward, ring = [...loop, loop[0]];
        for (let i = 0; i < loop.length; i++) { const [p, q] = [ring[i], ring[i + 1]]; B.facets('polished', [p, q].map(v => at(0)(...v).slice(0, 3)), [p, q].map(v => at(deep)(...v).slice(0, 3)), () => [-(q[1] - p[1]) * g, (q[0] - p[0]) * g, 0], 0.7); }
      }
    }
  }
}

export function buildBracelet({ M, F, report }) {
  const S = solveBand(), group = new THREE.Group();
  if (report) {
    report.bracelet = S.summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...S.failures.map(f => `bracelet: ${f}`));
  }
  const skins = { brushed: new Skin(), polished: new Skin(), etched: new Skin() }, reach = D.endLinkBody + R + BAND.gap, p = BAND.pitch;
  for (const [side, turn, out, edge] of [[S.s12, false, BAND.out12, BAND.edge12], [S.s6, true, BAND.out6, BAND.edge6]]) {
    const at = (k, u) => ({ turn, u, v: 2.3 * k });   // the brushing runs on along the band; each link has scratches of its own
    const bend = side.turns.map(Math.abs), wide = (s) => bandWidth(s) / 2, last = side.N;
    body(new Body(skins, { at: LINK.line, h: D.linkHeading, ...at(0, -reach) }), { kind: 'end', len: reach, bendA: 0, bendB: bend[0], w0: D.lugHalf - 0.05, w1: wide(-1.65) });
    for (let k = 0; k < last; k++) body(new Body(skins, { at: side.pins[k], h: side.heading[k], ...at(k + 1, k * p) }), { kind: 'link', len: p, bendA: bend[k], bendB: bend[k + 1], w0: wide(k * p), w1: wide((k + 1) * p), arrow: k >= 2 });
    body(new Body(skins, { at: side.pins[last], h: side.last, ...at(last + 1, last * p) }), { kind: 'clasp', len: out - 0.35, bendA: bend[last], bendB: edge, w0: wide(last * p), w1: wide(last * p) });
  }
  // The etched floor of S-1520DV: frosted, lighter than the brushed steel round it.
  const etched = new THREE.MeshStandardMaterial({ color: 0xd9dbdc, metalness: 0.5, roughness: 0.6 });
  for (const [name, material] of [['brushed', F && F.brushed], ['polished', F && F.edgeAO], ['etched', etched]]) {
    const m = new THREE.Mesh(skins[name].geometry(), material || undefined);
    m.name = `links, ${name}`;
    group.add(m);
  }
  return { group, dispose() { etched.dispose(); group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } };
}
