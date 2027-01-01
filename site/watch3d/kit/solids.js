// Shapes from a list of parts (calibres/): every part a few closed solids, written as outlines and heights instead of triangles.
//
// What a part's `is` holds, lengths in whole thousandths of a millimetre, turns in thousandths of a degree:
//   { k: 'solid', m, b, z, r, w, f }   flat bodies. z: the heights at which anything changes. r: outlines, [x, y, then steps dx, dy, ...], the metal on
//        their left seen from above. w: walls, four numbers each: from height i, to height j, outline, bevels (1 and 4: all or half of b at the top,
//        2 and 8: at the bottom). f: faces, [height i, 1 up or -1 down, [outline, holes...]]. An outline's number ~n is outline n walked the other way.
//   { k: 'gear', m, n, t, a, c, z, h }  n teeth, t: one tooth as [r, thousandths of the pitch, ...], a: its turn, c: its middle, z: [from, to], h: holes, f: 1 when its teeth have a finish of their own ('main teeth')
//   { k: 'lathe', m, c, p, a? }         turned about its middle c: the section as [r, z, ...], anticlockwise. a: [from, to], when it is only a part of a turn (a rotor's rim)
//   { k: 'saw', m, n, r, z, d, a, e }   a ring with n slanting teeth of depth d on its lower or upper (e) end
//   { k: 'spring', m, w, z, p }         a strip w wide on edge along the line p
// m is the slot for its material. What comes back is sorted by it and by the way a surface faces: 'main top', 'main under', 'main edge', 'ruby top'...,
// so that a finish can go on the face it is on. Coordinates on the picture (uv) are millimetres in the part, as kit/finishes.js wants them.
import * as THREE from '../vendor/three.module.js';

const TAU = Math.PI * 2, SAG = 0.005;            // mm between a round edge and its chords
const CREASE = Math.cos(33 * Math.PI / 180);     // edges that turn by less are drawn round
const H = Math.SQRT1_2;

class Bag {
  constructor() { this.P = []; this.N = []; this.I = []; }
  v(x, y, z, a, b, c) { this.P.push(x, y, z); this.N.push(a, b, c); return this.P.length / 3 - 1; }
  /** four corners, anticlockwise seen from outside */
  q(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
}

/** An outline as written, in mm. back: the other way round. */
export function ringOf(steps, back = false) {
  const out = []; let x = 0, y = 0;
  for (let i = 0; i < steps.length; i += 2) { x += steps[i]; y += steps[i + 1]; out.push([x / 1000, y / 1000]); }
  return back ? [out[0], ...out.slice(1).reverse()] : out;
}
/** The unit vectors of an outline's edges. */
const along = (R) => R.map((p, i) => { const q = R[(i + 1) % R.length], x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
/** The outline drawn in by b, to its left. */
function drawnIn(R, D, b) {
  return R.map((p, i) => { const d = D[i], e = D[(i + R.length - 1) % R.length], k = b / (1 + d[0] * e[0] + d[1] * e[1]); return [p[0] - (d[1] + e[1]) * k, p[1] + (d[0] + e[0]) * k]; });
}

/** One band of wall between two outlines with the same corners. lean: how much of its normal points up (or down). */
function band(bag, D, low, z0, high, z1, lean) {
  const n = D.length, flat = Math.sqrt(1 - lean * lean);
  const round = D.map((d, i) => { const e = D[(i + n - 1) % n]; return d[0] * e[0] + d[1] * e[1] > CREASE; });   // is the corner at the start of this edge round?
  const post = (k, x, y) => { const l = Math.hypot(x, y) || 1, a = x / l * flat, b = y / l * flat; return [bag.v(low[k][0], low[k][1], z0, a, b, lean), bag.v(high[k][0], high[k][1], z1, a, b, lean)]; };
  const at = (k) => { const d = D[k], e = D[(k + n - 1) % n]; return post(k, d[1] + e[1], -d[0] - e[0]); };
  const first = round[0] ? at(0) : null; let last = first;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = round[i] ? last : post(i, D[i][1], -D[i][0]), b = round[j] ? (j ? at(j) : first) : post(j, D[i][1], -D[i][0]);
    bag.q(a[0], b[0], b[1], a[1]); last = b;
  }
}

/** A flat face: its outline and holes, cut into triangles. Returns how much of its area was lost on the way, in square mm (nothing, unless the cutting went wrong). */
function face(bag, rings, z, up) {
  const V = rings.map((R) => R.map(([x, y]) => new THREE.Vector2(x, y))), all = V.flat();
  const area = (R) => R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p.x * q.y - q.x * p.y; }, 0) / 2;
  const first = all.map((p) => bag.v(p.x, p.y, z, 0, 0, up))[0]; let sum = 0;
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) {
    const A = all[a], B = all[b], C = all[c], s = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y); sum += Math.abs(s) / 2;
    if (s * up > 0) bag.I.push(first + a, first + b, first + c); else bag.I.push(first + a, first + c, first + b);
  }
  return V.reduce((s, R) => s + area(R), 0) - sum;
}

const MAKE = {
  solid(s, to) {
    const z = s.z.map((v) => v / 1000), b = s.b / 1000, half = Math.floor(s.b / 2) / 1000, plain = new Map(), ring = (r) => { if (!plain.has(r)) { const R = ringOf(s.r[r < 0 ? ~r : r], r < 0); plain.set(r, { R, D: along(R) }); } return plain.get(r); };
    const drawn = new Map(); let lost = 0;
    for (let i = 0; i < s.w.length; i += 4) {
      const [lo, hi, r, bits] = s.w.slice(i, i + 4), { R, D } = ring(r), edge = to('edge');
      const t = bits & 1 ? b : bits & 4 ? half : 0, u = bits & 2 ? b : bits & 8 ? half : 0;
      const T = t ? drawnIn(R, D, t) : R, U = u ? drawnIn(R, D, u) : R;
      if (u) { drawn.set(`-1 ${lo} ${r}`, U); band(edge, D, U, z[lo], R, z[lo] + u, -H); }
      band(edge, D, R, z[lo] + u, R, z[hi] - t, 0);
      if (t) { drawn.set(`1 ${hi} ${r}`, T); band(edge, D, R, z[hi] - t, T, z[hi], H); }
    }
    for (const [i, up, rings] of s.f) lost += Math.abs(face(to(up > 0 ? 'top' : 'under'), rings.map((r) => drawn.get(`${up} ${i} ${r}`) || ring(r).R), z[i], up));
    return lost;
  },
  gear(s, to) {
    const R = [], [cx, cy] = s.c.map((v) => v / 1000), a0 = s.a / 1000 / 360 * TAU;
    for (let i = 0; i < s.n; i++) for (let k = 0; k < s.t.length; k += 2) { const a = a0 + TAU * (i + s.t[k + 1] / 1000 - 0.5) / s.n, r = s.t[k] / 1000; R.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    const rings = [R, ...s.h.map((h) => ringOf(h))], [z0, z1] = s.z.map((v) => v / 1000);
    for (const r of rings) band(to(s.f && r === R ? 'teeth' : 'edge'), along(r), r, z0, r, z1, 0);
    return Math.abs(face(to('top'), rings, z1, 1)) + Math.abs(face(to('under'), rings, z0, -1));
  },
  lathe(s, to) {
    const p = [], [cx, cy] = s.c.map((v) => v / 1000); for (let i = 0; i < s.p.length; i += 2) p.push([s.p[i] / 1000, s.p[i + 1] / 1000]);
    const n = p.length, most = Math.max(...p.map((q) => q[0])), D = along(p);
    const [a0, a1] = s.a ? s.a.map((v) => v / 360000 * TAU) : [0, TAU], full = Math.min(128, Math.max(12, 4 * Math.ceil(TAU / (2 * Math.acos(Math.max(0, 1 - SAG / most))) / 4))), segs = s.a ? Math.ceil(full * (a1 - a0) / TAU) : full;
    const C = [], S = []; for (let j = 0; j <= segs; j++) { const a = s.a ? a0 + (a1 - a0) * j / segs : TAU * (j % segs) / segs; C.push(Math.cos(a)); S.push(Math.sin(a)); }
    const on = (k) => p[(k + n) % n][0] < 1e-6;
    const lean = (k, e) => {      // the normal in the section at corner k, for the edge e that ends or starts there
      const d = D[e], o = D[e === k ? (k + n - 1) % n : k]; if (on(k) || d[0] * o[0] + d[1] * o[1] < CREASE) return [d[1], -d[0]];
      const x = d[1] + o[1], y = -d[0] - o[0], l = Math.hypot(x, y); return [x / l, y / l];
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n; if (on(i) && on(j)) continue;
      const bag = to(-D[i][0] > 0.7 ? 'top' : -D[i][0] < -0.7 ? 'under' : 'edge'), a = lean(i, i), b = lean(j, i); let was = null;
      for (let k = 0; k <= segs; k++) {
        const now = [[p[i], a], [p[j], b]].map(([q, m]) => bag.v(cx + q[0] * C[k], cy + q[0] * S[k], q[1], m[0] * C[k], m[0] * S[k], m[1]));
        if (was) { if (!on(i)) bag.I.push(was[0], now[0], now[1]); if (!on(j)) bag.I.push(was[0], now[1], was[1]); }
        was = now;
      }
    }
    if (s.a) for (const [k, way] of [[0, 1], [segs, -1]]) {      // its two ends
      const bag = to('edge'), at = p.map(([r, z]) => bag.v(cx + r * C[k], cy + r * S[k], z, way * S[k], -way * C[k], 0));
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(p.map(([r, z]) => new THREE.Vector2(r, z)), [])) bag.I.push(at[a], ...(way > 0 ? [at[b], at[c]] : [at[c], at[b]]));
    }
    return 0;
  },
  saw(s, to) {
    const [r0, r1] = s.r.map((v) => v / 1000), [z0, z1] = s.z.map((v) => v / 1000), d = s.d / 1000, a0 = s.a / 1000 / 360 * TAU, steps = 3, N = s.n * steps;
    const up = s.e ? 1 : -1, flat = s.e ? z0 : z1, tip = s.e ? z1 : z0, root = tip - up * d, edge = to('edge'), end = to(s.e ? 'top' : 'under'), other = to(s.e ? 'under' : 'top');
    const at = (r, k) => { const a = a0 + TAU * k / N; return [r * Math.cos(a), r * Math.sin(a)]; };
    // a quadrilateral of four places, flat, its normal by its corners
    const quad = (bag, A, B, C, E) => { const n = new THREE.Vector3().subVectors(C, A).cross(new THREE.Vector3().subVectors(E, B)).normalize(); bag.q(...[A, B, C, E].map((v) => bag.v(v.x, v.y, v.z, n.x, n.y, n.z))); };
    const way = (bag, A, B, C, E) => (up > 0 ? quad(bag, A, B, C, E) : quad(bag, E, C, B, A));
    const V = (r, k, z) => new THREE.Vector3(...at(r, k), z), high = (k) => root + (tip - root) * k / steps;
    for (let i = 0; i < s.n; i++) {
      for (let k = 0; k < steps; k++) {
        const a = i * steps + k, b = a + 1, h = high(k), g = high(k + 1);
        way(end, V(r0, a, h), V(r1, a, h), V(r1, b, g), V(r0, b, g)); way(other, V(r0, b, flat), V(r1, b, flat), V(r1, a, flat), V(r0, a, flat));
        way(edge, V(r1, a, flat), V(r1, b, flat), V(r1, b, g), V(r1, a, h)); way(edge, V(r0, b, flat), V(r0, a, flat), V(r0, a, h), V(r0, b, g));
      }
      { const a = (i + 1) * steps; way(edge, V(r1, a, root), V(r0, a, root), V(r0, a, tip), V(r1, a, tip)); }
    }
    return 0;
  },
  spring(s, to) {
    const L = ringOf(s.p), n = L.length, w = s.w / 2000, [z0, z1] = s.z.map((v) => v / 1000), bag = to('edge'), turn = [];
    const side = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; });
    const row = (i) => { const [x, y] = L[i], [a, b] = side[i], t = i / (n - 1), put = (k, z, u, v, c) => { turn.push(t); return bag.v(x + k * a * w, y + k * b * w, z, u, v, c); };
      return [put(1, z0, a, b, 0), put(1, z1, a, b, 0), put(1, z1, 0, 0, 1), put(-1, z1, 0, 0, 1), put(-1, z1, -a, -b, 0), put(-1, z0, -a, -b, 0), put(-1, z0, 0, 0, -1), put(1, z0, 0, 0, -1)]; };
    let was = row(0); bag.q(was[5], was[0], was[1], was[4]);
    for (let i = 1; i < n; i++) { const now = row(i); for (let k = 0; k < 8; k += 2) bag.q(was[k], now[k], now[k + 1], was[k + 1]); was = now; }
    bag.q(was[0], was[5], was[4], was[1]); bag.turn = turn;       // how far along it a corner is: the inner end goes with the balance, the outer stays
    return 0;
  },
};

/** The shapes of a part: { 'slot way': geometry }. lost: what the cutting of its faces left out, in square mm; the check looks at it. */
export function solidsOf(part) {
  const bags = new Map(); let lost = 0;
  for (const s of part.is) lost += MAKE[s.k](s, (way) => { const k = `${s.m} ${way}`; if (!bags.has(k)) bags.set(k, new Bag()); return bags.get(k); });
  const out = {}; for (const [k, b] of bags) out[k] = geometryOf(b);
  return { shapes: out, lost };
}
function geometryOf(b) {
  const g = new THREE.BufferGeometry(), n = b.P.length / 3, uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uv[2 * i] = b.P[3 * i]; uv[2 * i + 1] = b.P[3 * i + 1]; }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (b.turn) g.setAttribute('finTurn', new THREE.BufferAttribute(new Float32Array(b.turn), 1));
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(b.I) : new Uint16Array(b.I), 1));
  return g;
}
/** Where a part's piece sits in the movement. */
export function placeOf(at, axis, into = new THREE.Matrix4()) {
  into.makeRotationZ(at[3] / 1000 / 180 * Math.PI);
  if (axis === 'x') into.premultiply(new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));   // its own z along the stem, toward the crown
  return into.setPosition(at[0] / 1000, at[1] / 1000, at[2] / 1000);
}
