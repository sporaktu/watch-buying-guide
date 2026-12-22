// The DK36/2's ice-hardened steel bracelet: solid bars with round ends, laid like bricks in three rows and screwed
// together from the sides, and the two end links that fill the space between the lugs. Where each bar lies: band.js.
// Shapes are read off the maker's pictures of this bracelet with the 35 mm clasp (research/watch3d/damasko-dk36-2.md).
// Not async and no canvas: node runs it for the loop check. The tools at the top also make the clasp (clasp.js).
import * as THREE from '../../vendor/three.module.js';
import { merge, BRUSH_TILE } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { checkBand } from '../../kit/knuckle.js';
import { placed, polyGap, smooth } from '../../kit/link.js';
import { BAND, solveBand } from './band.js';
import { D, lugInner, lugLow } from './dims.js';

export const BRACELET = BAND;

// ---------------------------------------------------------------------------------------------------------------
// Tools: a flat outline given a thickness, with rounded or chamfered rims and holes, as one closed piece of metal.

/**
 * An outline with its normals, from corners and ready points, anticlockwise (clockwise for a hole). A corner is
 * { p: [u, v], r, n, g }: rounded by r in n steps, or sharp without r. A ready point is { p, nor, g }. g: its grey.
 * Returns points [u, v, nu, nv, g, mu, mv]; (mu, mv) is the way the outline shrinks at a rim.
 */
export function outline(list) {
  const N = list.length, out = [];
  const way = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return l < 1e-9 ? null : [x / l, y / l, l]; };
  for (let i = 0; i < N; i++) {
    const c = list[i], g = c.g ?? 1, p = c.p;
    if (c.nor) { out.push([p[0], p[1], c.nor[0], c.nor[1], g, c.nor[0], c.nor[1]]); continue; }
    let a = null, b = null;
    for (let k = 1; k < N && !a; k++) a = way(list[(i + N - k) % N].p, p);
    for (let k = 1; k < N && !b; k++) b = way(p, list[(i + k) % N].p);
    const na = [a[1], -a[0]], nb = [b[1], -b[0]], turn = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);
    if (!c.r || Math.abs(turn) < 1e-3) {
      const k = 1 / Math.max(0.3, 1 + na[0] * nb[0] + na[1] * nb[1]), m = [(na[0] + nb[0]) * k, (na[1] + nb[1]) * k];
      out.push([p[0], p[1], ...na, g, ...m], [p[0], p[1], ...nb, g, ...m]); continue;
    }
    const t = Math.tan(Math.abs(turn) / 2), d = Math.min(c.r * t, a[2] * 0.49, b[2] * 0.49), r = d / t, s = Math.sign(turn), n = c.n ?? 4;
    const o = [p[0] - a[0] * d - na[0] * r * s, p[1] - a[1] * d - na[1] * r * s], t0 = Math.atan2(na[1], na[0]);
    for (let k = 0; k <= n; k++) { const q = t0 + turn * k / n, x = Math.cos(q), y = Math.sin(q); out.push([o[0] + x * r * s, o[1] + y * r * s, x, y, g, x, y]); }
  }
  return out;
}
/** An outline from a plain closed line of points: sharp where it turns by more than `limit` degrees, smooth elsewhere. */
export function traced(poly, limit = 30, g = 1) {
  const n = poly.length, dir = poly.map((p, i) => { const q = poly[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }), cos = Math.cos(limit * Math.PI / 180);
  return poly.flatMap((p, i) => {
    const a = dir[(i + n - 1) % n], b = dir[i], c = a[0] * b[0] + a[1] * b[1], k = 1 / Math.max(0.3, 1 + c), m = [(a[0] + b[0]) * k, (a[1] + b[1]) * k], l = Math.hypot(...m) || 1;
    return c > cos ? [[...p, m[0] / l, m[1] / l, g, ...m]] : [[...p, ...a, g, ...m], [...p, ...b, g, ...m]];
  });
}
/** Points along the straight runs of an outline, no further apart than `max`: for a piece that is bent afterwards. */
export function cut(out, max) {
  return out.flatMap((p, i) => { const q = out[(i + 1) % out.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / max); return Array.from({ length: Math.max(1, n) }, (_, k) => p.map((v, j) => v + (q[j] - v) * k / Math.max(1, n))); });
}
/** A circle as an outline, or as a hole in one. */
export function circle(u, v, r, n = 28, hole = false) {
  return Array.from({ length: n }, (_, k) => { const a = (hole ? -1 : 1) * 2 * Math.PI * k / n, x = Math.cos(a), y = Math.sin(a), s = hole ? -1 : 1; return [u + r * x, v + r * y, s * x, s * y, 1, s * x, s * y]; });
}

/**
 * The piece: outline (u, v) stood from w0 to w1. The outline may be a function of w that always gives as many points.
 * e0, e1: rim radius at either end, in n0, n1 steps (0 steps: one flat chamfer). ws: more places along w. holes: outlines,
 * clockwise, that go right through; pits: openings in the face at w1 only, whose walls are another piece's. cap0, cap1:
 * whether that end is closed, g0, g1 its grey. open: the outline is a strip, not a ring. grey(point, col): shade of the
 * skin. leave(p, q, c, d): true for a field of the skin that another piece fills. to(u, v, w) stands it in space and
 * must keep the hand.
 */
export function prism(out, { w0, w1, ws = [], e0 = 0, e1 = 0, n0 = 3, n1 = 3, holes = [], pits = [], cap0 = true, cap1 = true, g0 = 1, g1 = 1, open = false, grey = (p) => p[4], leave = null, off = 0, to = (u, v, w) => [w, u, v] }) {
  const at = typeof out === 'function' ? out : () => out, cols = [], H = Math.SQRT1_2;
  const rim = (w, e, n, s) => {                    // from the end's face to the skin
    if (!e) return [{ w, d: 0, c: 1, s: 0 }];
    if (!n) return [{ w, d: e, c: H, s: s * H }, { w: w - s * e, d: 0, c: H, s: s * H }, { w: w - s * e, d: 0, c: 1, s: 0 }];
    return Array.from({ length: n + 1 }, (_, k) => { const a = Math.PI / 2 * (1 - k / n); return { w: w - s * e * (1 - Math.sin(a)), d: e * (1 - Math.cos(a)), c: Math.cos(a), s: s * Math.sin(a) }; });
  };
  cols.push(...rim(w0, e0, n0, -1), ...ws.map(w => ({ w, d: 0, c: 1, s: 0 })), ...rim(w1, e1, n1, 1).reverse());
  const pos = [], nor = [], uv = [], col = [], idx = [];
  const put = (u, v, w, n, U, V, g) => { pos.push(...to(u, v, w)); nor.push(...to(...n)); uv.push(U / BRUSH_TILE, V / BRUSH_TILE); col.push(g, g, g); return pos.length / 3 - 1; };
  for (const f of [at, ...holes.map(h => () => h)]) {
    const base = pos.length / 3, m = cols.length, ring = f(w0); let rows = 0;
    cols.forEach((c, j) => {
      const P = f(c.w), n = P.length, R = open ? n : n + 1; let U = off; rows = R;
      for (let i = 0; i < R; i++) {
        const p = P[i % n]; if (i) { const q = P[i - 1]; U += Math.hypot(p[0] - q[0], p[1] - q[1]); }
        const k = (base + i * m + j), g = grey(p, c); const x = to(p[0] - p[5] * c.d, p[1] - p[6] * c.d, c.w), y = to(p[2] * c.c, p[3] * c.c, c.s);
        for (let q = 0; q < 3; q++) { pos[k * 3 + q] = x[q]; nor[k * 3 + q] = y[q]; col[k * 3 + q] = g; }
        uv[k * 2] = U / BRUSH_TILE; uv[k * 2 + 1] = c.w / BRUSH_TILE;
      }
    });
    const same = (a, b) => Math.abs(pos[a * 3] - pos[b * 3]) + Math.abs(pos[a * 3 + 1] - pos[b * 3 + 1]) + Math.abs(pos[a * 3 + 2] - pos[b * 3 + 2]) < 1e-9;
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < m - 1; j++) {
      if (leave && leave(ring[i], ring[(i + 1) % ring.length], cols[j], cols[j + 1])) continue;
      const a = base + i * m + j, b = a + m, c = b + 1, d = a + 1;
      if (!same(a, b) && !same(a, d) && !same(b, d)) idx.push(a, b, d); else if (!same(a, b) && !same(b, c) && !same(a, c)) { idx.push(a, b, c); continue; }
      if (!same(b, c) && !same(c, d) && !same(b, d)) idx.push(b, c, d);
    }
  }
  const cap = (w, e, up, g, more) => {
    const rings = [at(w), ...holes, ...more].map((P, k) => (k > holes.length ? P.map(p => [p[0], p[1], 0, 0, 1, 0, 0]) : P)).map(P => P.map(p => new THREE.Vector2(p[0] - p[5] * e, p[1] - p[6] * e)).filter((p, i, A) => p.distanceTo(A[(i + 1) % A.length]) > 1e-7)), all = rings.flat();
    const ids = all.map(p => put(p.x, p.y, w, [0, 0, up], p.x + off, p.y, g));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1))) {
      const A = all[a], B = all[b], C = all[c], s = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
      if (s * up > 0) idx.push(ids[a], ids[b], ids[c]); else idx.push(ids[a], ids[c], ids[b]);
    }
  };
  if (cap0) cap(w0, e0, -1, g0, []);
  if (cap1) cap(w1, e1, 1, g1, pits);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

/** Moves every point of a piece by fn([x, y, z]) -> [x, y, z], and turns its normals with it. fn must keep the hand. */
export function mapped(g, fn) {
  const P = g.attributes.position, N = g.attributes.normal, h = 1e-3;
  for (let i = 0; i < P.count; i++) {
    const p = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)];
    const J = [0, 1, 2].map(k => { const a = [...p], b = [...p]; a[k] -= h; b[k] += h; const A = fn(a), B = fn(b); return B.map((v, q) => (v - A[q]) / (2 * h)); });
    const x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], c = [x(J[1], J[2]), x(J[2], J[0]), x(J[0], J[1])];
    const m = [0, 1, 2].map(q => c[0][q] * n[0] + c[1][q] * n[1] + c[2][q] * n[2]), l = Math.hypot(...m) || 1;
    P.setXYZ(i, ...fn(p)); N.setXYZ(i, m[0] / l, m[1] / l, m[2] / l);
  }
  return g;
}
/** The other hand of a piece, across x = 0. */
export function mirrored(g) {
  const o = g.clone(), P = o.attributes.position, N = o.attributes.normal, I = o.index;
  for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); }
  for (let i = 0; i < I.count; i += 3) { const t = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, t); }
  return o;
}

/**
 * A screw's head with its six-lobed socket, seen on the +x side of a piece with its middle at (u, v), its face at x = w.
 * Returns { head, socket, ring }: ring is the dark wall and floor of the hole it sits in, `gap` wider than the head,
 * whose rim stands at x = w + sunk.
 */
export function screwAt(u, v, w, { r = SCREW.r, lobe = SCREW.lobe, gap = SCREW.gap, sunk = SCREW.sunk, turn = 0, tall = 0.3, deep = tall, soft = 0.06 } = {}) {
  const n = 42, torx = Array.from({ length: n }, (_, k) => { const a = -2 * Math.PI * k / n, q = lobe * (0.86 + 0.14 * Math.cos(6 * (a + turn))); return [u + q * Math.cos(a), v + q * Math.sin(a)]; });
  const hole = traced(torx, 60), floor = traced(torx.slice().reverse(), 60);
  const head = prism(circle(u, v, r), { w0: w - tall, w1: w, e1: soft, n1: 1, holes: [hole], cap0: false });
  const socket = prism(floor, { w0: w - deep - 0.02, w1: w - deep + 0.04, cap0: false, grey: () => 0.2, g1: 0.2 });
  const ring = gap ? merge([prism(circle(u, v, r + gap, 28, true), { w0: w - tall, w1: w + sunk, cap0: false, cap1: false }), prism(circle(u, v, r + gap), { w0: w - tall - 0.05, w1: w - tall })]) : null;
  return { head, socket, ring };
}

/** Stand a piece built along +Y with its outer face +Z on the band: at (y, z), heading h, on the 12 or 6 o'clock half. */
export function place(g, at, h, side) {
  g.rotateX(h); g.translate(0, at[0], at[1]);
  if (side) g.rotateZ(Math.PI);
  return g;
}
export const meshOf = (list, m, name) => { const o = new THREE.Mesh(merge(list), m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };
export const triangles = (o) => { let t = 0; o.traverse(m => { if (m.isMesh) t += m.geometry.index.count / 3; }); return Math.round(t); };

// ---------------------------------------------------------------------------------------------------------------
// The bars

const T = BAND.thickness / 2, W = BAND.width / 2, C = BAND.rowCentre / 2;
const CROWN = 0.03;                    // [E] the flats are all but flat: this much lower at their ends
const EDGE = 0.2, HAIR = 0.12;         // [R] c-top: soft edge of the bracelet's sides; the edge beside a hairline
// NOT IN DIMS: how far a bar reaches past its pins (band.js: 1.975). c-top shows a hairline between two bars of a row; this
// leaves 0.08 on the straight and 0.1 in the bends. The round ends' middles lie ROUND past the pins, the screws with them:
// 4.78 from screw to screw, 4.9 on the picture.
export const REST = 2.06, ROUND = REST - (T - CROWN);
// [R] c-top, straightened: with its dark ring a screw is 0.265 of a link's length across, 2.23 on 8.4
export const SCREW = { r: 1.03, gap: 0.085, sunk: 0.03, lobe: 0.64 };

/** A bar's side profile: two flats joined by half rounds, `span` from pin to pin. */
export function barProfile(span, { nArc = 14, nTop = 4 } = {}) {
  const h = span / 2 + ROUND, r = T - CROWN, tip = Math.atan(2 * CROWN / h), out = [];
  for (const s of [1, -1]) {           // s = 1: the wrist side from -h to h and the round at h; then the same turned half round
    for (let k = 0; k <= nTop; k++) { const y = -h + 2 * h * k / nTop, m = 2 * CROWN * y / h / h, l = Math.hypot(1, m); out.push([s * y, -s * (T - CROWN * (y / h) ** 2), s * m / l, -s / l]); }
    for (let k = 1; k < nArc; k++) { const a = -Math.PI / 2 + tip + (Math.PI - 2 * tip) * k / nArc, x = Math.cos(a), n = Math.sin(a); out.push([s * (h + r * x), s * r * n, s * x, s * n]); }
  }
  return out.map(p => [...p, 1, p[2], p[3]]);
}
/** Shade of a bar's skin: its round ends look into the gap to the next bar. */
const inGap = (p) => 1 - 0.7 * smooth((Math.abs(p[2]) - 0.5) / 0.5);

/** One bar from x = xa to xb. outside: its +x side is the bracelet's own edge and holds the screws. */
function bar(span, xa, xb, outside) {
  const y = span / 2 + ROUND, r = SCREW.r + SCREW.gap;
  const grey = (p, c) => inGap(p) * (c.s < 0 || !outside ? 1 - 0.65 * c.s * c.s : 1);
  return prism(barProfile(span), { w0: xa, w1: xb, e0: HAIR, n0: 2, e1: outside ? EDGE : HAIR, n1: outside ? 4 : 2, g0: 0.32, g1: outside ? 1 : 0.32, grey, pits: outside ? [circle(-y, 0, r, 28, true), circle(y, 0, r, 28, true)] : [] });
}
/** Something dark along a bar's pins, below their line and in from the sides: it closes the hairlines and the gap in the other row. */
const filler = (span) => prism(outline([[-span / 2, -0.5], [span / 2, -0.5], [span / 2, -0.05], [-span / 2, -0.05]].map(p => ({ p }))), { w0: -W + 0.7, w1: W - 0.7 });

// ---------------------------------------------------------------------------------------------------------------
// The end links, in the 12 o'clock half's axes: y out from the watch, z up

const RC = D.flankR + 0.03;            // the case's flank and a hair
const caseY = (x, r = RC) => Math.sqrt(r * r - x * x);
const SPLIT = C + 0.09;                // half the middle field; the groove beside it is 0.09 wide
const [PY, PZ] = BAND.pin0, H0 = BAND.heading0 * Math.PI / 180;
// The tongue's round end, on the end link's own heading: it stops a gap short of the first centre bar, which reaches REST
// back from the second pin, so less far past the first pin than a bar does [R] c-bk1: about 1.35.
const REACH = BAND.first - REST - 0.1 - T, NOSE = [PY + REACH * Math.cos(H0), PZ + REACH * Math.sin(H0)];
/** Height of the middle field: the lugs' top edge, then in one sweep to the tongue's round end. */
const LEAVE = 20.2, NOSE_TOP = [NOSE[0] - T * Math.sin(H0), NOSE[1] + T * Math.cos(H0)];
function middleTop(y) {
  if (y <= LEAVE) return lugInner(y);
  const h = NOSE_TOP[0] - LEAVE, t = Math.min(1, (y - LEAVE) / h), a = lugInner(LEAVE), m0 = (lugInner(LEAVE) - lugInner(LEAVE - 0.02)) / 0.02, m1 = Math.tan(H0), t2 = t * t, t3 = t2 * t;
  return a * (2 * t3 - 3 * t2 + 1) + m0 * h * (t3 - 2 * t2 + t) + NOSE_TOP[1] * (3 * t2 - 2 * t3) + m1 * h * (t3 - t2);
}
// The shoulders end square to the first bars, a gap short of them, near the lugs' tips. END(z): the y of that face.
const FACE = -48 * Math.PI / 180;      // between the end link's heading and the first bar's
const END = (z, back = 0) => PY + (-(REST + 0.12 + back) - (z - PZ) * Math.sin(FACE)) / Math.cos(FACE);
const under = (y) => Math.min(-0.12, lugLow(y) + 0.12);     // the wrist side, just inside the lugs' lower edge
const cross = (f, a, b, back) => { for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (END(f(m), back) > m) a = m; else b = m; } return (a + b) / 2; };
const SHOULDER = cross(lugInner, 23, 24.3), HEEL = cross(under, 20, 24, 0.03);

/** Ready points of a top line z = f(y) from y = b down to y = a, with their normals. */
const topLine = (f, b, a, n) => Array.from({ length: n + 1 }, (_, k) => { const y = b + (a - b) * k / n, m = (f(y + 1e-3) - f(y - 1e-3)) / 2e-3, l = Math.hypot(1, m); return { p: [y, f(y)], nor: [-m / l, 1 / l] }; });

function endLink() {
  const parts = [], LOWER = -0.4, xs = (a, b, n) => Array.from({ length: n - 1 }, (_, k) => a + (b - a) * (k + 1) / n);
  // the middle field and its tongue
  const nose = Array.from({ length: 15 }, (_, k) => { const a = H0 - Math.PI / 2 + Math.PI * k / 14, c = Math.cos(a), n = Math.sin(a); return { p: [NOSE[0] + T * c, NOSE[1] + T * n], nor: [c, n], g: 1 - 0.7 * smooth((Math.abs(c * Math.cos(H0) + n * Math.sin(H0)) - 0.5) / 0.5) }; });
  const back = (d) => [nose[0].p[0] - d * Math.cos(H0), nose[0].p[1] - d * Math.sin(H0)];
  const middle = (x) => { const y = caseY(x); return outline([{ p: [y, LOWER] }, { p: [21.4, LOWER] }, { p: back(3) }, ...nose, ...topLine(middleTop, NOSE_TOP[0] - 0.3, y + 0.4, 22), { p: [y, middleTop(y)], r: 0.14, n: 2 }]); };
  const side = (p, c) => p[4] * (1 - 0.6 * c.s * c.s);
  parts.push(prism(middle, { w0: -C, w1: C, ws: xs(-C, C, 6), e0: HAIR, e1: HAIR, n0: 2, n1: 2, g0: 0.32, g1: 0.32, grey: side }));
  // the two shoulders, level with the lugs beside them
  const shoulder = (x) => { const y = caseY(x); return outline([{ p: [y, LOWER] }, { p: [END(LOWER), LOWER], g: 0.35 }, { p: [SHOULDER, lugInner(SHOULDER)], r: 0.22, n: 4, g: 0.8 }, ...topLine(lugInner, SHOULDER - 0.2, y + 0.4, 26), { p: [y, lugInner(y)], r: 0.14, n: 2 }]); };
  const right = prism(shoulder, { w0: SPLIT, w1: W, ws: xs(SPLIT, W, 6), e0: HAIR, e1: 0.06, n0: 2, n1: 2, g0: 0.32, g1: 0.5, grey: (p, c) => side(p, c.s > 0 ? { s: 0 } : c) });
  parts.push(right, mirrored(right));
  // under them one body right across, which reaches in under the flank, with the two slots for the spring bar's tool
  const SLOT = { y: 20.95, half: 1.0, in: 7.3, deep: 0.85 };      // [R] c-bk1, from the outer edge of the shoulders
  const body = (x) => {
    const a = Math.abs(x), y0 = caseY(x, D.ringR + 0.08), y1 = caseY(x), open = a > SLOT.in - 1e-6, h = open ? (a >= SLOT.in + SLOT.half ? SLOT.half : Math.sqrt(Math.max(0, SLOT.half ** 2 - (SLOT.in + SLOT.half - a) ** 2))) : 0, d = open ? SLOT.deep : 0;
    const s0 = SLOT.y - h, s1 = SLOT.y + h;
    return outline([{ p: [y0, under(y0)], r: 0.05, n: 2 }, { p: [s0, under(s0)] }, { p: [s0, under(s0) + d], g: 0.4 }, { p: [s1, under(s1) + d], g: 0.4 }, { p: [s1, under(s1)] }, { p: [HEEL, under(HEEL)], r: 0.25, n: 3 }, { p: [END(0.1, 0.03), 0.1], g: 0.35 }, { p: [y1, 0.1] }, { p: [y1, -0.03] }, { p: [y0, -0.03] }]);
  };
  const half = [0, 1.5, 3, 4.5, 6, 7.29, 7.3, 7.34, 7.45, 7.65, 7.95, 8.3, 8.8, 9.4];
  parts.push(prism(body, { w0: -W + 0.02, w1: W - 0.02, ws: [...half.slice(1).reverse().map(x => -x), ...half], g0: 0.5, g1: 0.5 }));
  return parts;
}
/** Dark between the shoulders and the first bars, and under the grooves of the three fields. */
function endFill() {
  // it ends inside the first bar, short of the pit of its first screw
  const a = [22.9, -0.25], b = [(22.9 + PY) / 2, (PZ - 0.25) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * 0.4, (b[0] - a[0]) / l * 0.4];
  const bridge = outline([[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0] * 0.1, b[1] + n[1] * 0.1], [a[0] + n[0] * 0.1, a[1] + n[1] * 0.1]].map(p => ({ p })));
  const y0 = 20.2, floor = outline([{ p: [y0, -0.2] }, { p: [23.3, -0.2] }, ...Array.from({ length: 9 }, (_, k) => { const y = 23.3 - (23.3 - y0) * k / 8; return { p: [y, lugInner(y) - 0.5] }; })]);
  return [prism(bridge, { w0: -W + 0.02, w1: W - 0.02 }), prism(floor, { w0: -SPLIT - 0.3, w1: SPLIT + 0.3 })];
}

// ---------------------------------------------------------------------------------------------------------------

/** Checks on the bars as they lie: neighbours in a row, the end links, and how smooth the two rows' tops run. */
function checkBars(L) {
  const bad = [], out = { failures: bad, room: Infinity }, poly = (b) => placed(barProfile(b.span).map(p => [p[0], p[1]]), b.mid, b.heading);
  for (const H of L.halves) {
    const name = H.side ? "6 o'clock" : "12 o'clock", P = H.bars.map(poly);
    for (let i = 2; i < P.length; i++) { const g = polyGap(P[i - 2], P[i]); out.room = Math.min(out.room, g); if (g < 0.05) bad.push(`${name}: bars ${i - 2} and ${i} of one row are ${g.toFixed(2)} apart`); }
    // the kit's measure of a smooth band, from pin 1 on, where the pins are evenly spaced
    const S = { pins: H.pins.slice(1), heading: H.heading.slice(1), headHeading: H.end, opts: { pitch: BAND.span } };
    const r = checkBand(S, { outer: P.filter((_, i) => i % 2 === 0), centre: P.filter((_, i) => i % 2), thickness: BAND.thickness, turn0: -H.turns[1] });
    out[H.side ? 'six' : 'twelve'] = { ripple: r.ripple, step: r.step, mismatch: r.mismatch };
    for (const f of r.failures) bad.push(`${name}: ${f}`);
  }
  return out;
}

export function buildBracelet({ F, report }) {
  const { L, failures, summary } = solveBand(), group = new THREE.Group(); group.name = 'bracelet';
  if (report) report.bracelet = summary;
  if (L) { summary.band = checkBars(L); failures.push(...summary.band.failures); }
  reportLoop(report, 'bracelet', failures);
  if (!L) return { group };
  const bars = [], ends = [], heads = [], sockets = [], dark = [], made = new Map();
  const once = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key); };
  for (const { side, bars: list } of L.halves) {
    ends.push(...once('end', endLink).map(g => place(g.clone(), [0, 0], 0, side)));
    dark.push(...once('fill', endFill).map(g => place(g.clone(), [0, 0], 0, side)));
    for (const b of list) {
      const set = (g) => place(g.clone(), b.mid, b.heading, side), grain = (g) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + b.s * 0.37); return g; };
      dark.push(set(once(`dark${b.span}`, () => filler(b.span))));
      if (b.row === 'centre') { bars.push(grain(set(once(`centre${b.span}`, () => bar(b.span, -C, C, false))))); continue; }
      const right = once(`outer${b.span}`, () => bar(b.span, W - BAND.rowOuter, W, true)), left = once(`left${b.span}`, () => mirrored(right));
      bars.push(grain(set(right)), grain(set(left)));
      for (const s of [-1, 1]) {
        const k = once(`screw${b.span}${s}`, () => screwAt(s * (b.span / 2 + ROUND), 0, W - SCREW.sunk, { turn: s }));
        for (const [g, to] of [[k.head, heads], [k.socket, sockets], [k.ring, dark]]) to.push(set(g), set(mirrored(g)));
      }
    }
  }
  const f = F || {};
  group.add(meshOf(bars, f.blastAO, 'bracelet bars'), meshOf(ends, f.blastAO, 'end links'), meshOf(heads, f.screw, 'bracelet screws'), meshOf(sockets, f.blastAO, 'bracelet sockets'), meshOf(dark, f.seam, 'bracelet joints'));
  summary.triangles = triangles(group);
  return { group };
}
