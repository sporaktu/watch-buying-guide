// The steel pieces of the Oris H-link bracelet as geometry, face by face, in a piece's own frame (band.js: y along the
// chain, z outward, x across). bracelet.js and clasp.js are assembled from these.
//
// Every surface is written with its exact normal, so two pieces that meet in one surface (an arm and the crossbar beside
// it) shade as one. Brushed faces carry the grain along the chain: U is the distance along the band in mm / BRUSH_TILE.
// Vertex greys are painted occlusion: the light room does not know that a neighbour stands in the way.
// No canvas here, so node can build it.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';
import { densify, normals2 } from '../../kit/link.js';

const T = BRUSH_TILE;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
/** Grey of a face down a gap: `from` at the mouth, near black `run` mm down. */
export const deep = (d, from = 0.62, to = 0.05, run = 1.3) => mix(from, to, clamp(d / run));

function geometry(pos, nor, uv, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
/** A sheet of ni by nj points. f(i, j) -> [x, y, z, nx, ny, nz, u mm, v mm, grey]. The normals settle the winding. */
export function surf(ni, nj, f) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const q = f(i, j), l = Math.hypot(q[3], q[4], q[5]) || 1;
    pos.push(q[0], q[1], q[2]); nor.push(q[3] / l, q[4] / l, q[5] / l); uv.push(q[6] / T, q[7] / T); col.push(q[8], q[8], q[8]);
  }
  const tri = (a, b, c) => {
    const e = [0, 1, 2].map(k => pos[3 * b + k] - pos[3 * a + k]), h = [0, 1, 2].map(k => pos[3 * c + k] - pos[3 * a + k]);
    const n = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
    const d = [0, 1, 2].reduce((s, k) => s + n[k] * (nor[3 * a + k] + nor[3 * b + k] + nor[3 * c + k]), 0);
    if (Math.hypot(...n) > 1e-12) idx.push(...(d >= 0 ? [a, b, c] : [a, c, b]));
  };
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const a = i * nj + j, b = a + nj; tri(a, b, b + 1); tri(a, b + 1, a + 1);
  }
  return geometry(pos, nor, uv, col, idx);
}
/** A flat face from an outline and holes in two of the axes. put(p) -> [x, y, z]; n its normal; uvOf(p) -> [u, v] mm. */
export function face(outline, holes, put, n, uvOf, grey = 1) {
  const v2 = (P) => P.map(p => new THREE.Vector2(p[0], p[1])), all = [...outline, ...holes.flat()], pos = [], nor = [], uv = [], col = [], idx = [];
  for (const p of all) { const g = typeof grey === 'function' ? grey(p) : grey, u = uvOf(p); pos.push(...put(p)); nor.push(...n); uv.push(u[0] / T, u[1] / T); col.push(g, g, g); }
  const at = (i) => pos.slice(3 * i, 3 * i + 3);
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(outline), holes.map(v2))) {
    const A = at(a), e = at(b).map((v, k) => v - A[k]), h = at(c).map((v, k) => v - A[k]);
    const d = (e[1] * h[2] - e[2] * h[1]) * n[0] + (e[2] * h[0] - e[0] * h[2]) * n[1] + (e[0] * h[1] - e[1] * h[0]) * n[2];
    idx.push(...(d >= 0 ? [a, b, c] : [a, c, b]));
  }
  return geometry(pos, nor, uv, col, idx);
}
/** A plain box of dark steel, for behind the gaps. */
export function darkBox(x0, x1, y0, y1, z0, z1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  return g;
}

/**
 * The side outline of a piece from y = a to b: top(y) with a round of rn / rf where it meets the near and far end
 * faces, a flat inside face at -down with heels of hn / hf. Closed and anticlockwise, with even points and close ones
 * beside each join. Returns { P, N, arc }: points, exact-enough normals, and the grain's run in mm (equal to y at the crown).
 */
export function outline(top, { a, b, rn = 0.3, rf = 0.3, down = 1.2, hn = 1.0, hf = 1.0, step = 0.45 }) {
  const Q = [], q = (cy, cz, R, a0, a1, m) => { if (R < 1e-6) { Q.push([cy, cz]); return; } for (let i = 0; i <= m; i++) { const t = (a0 + (a1 - a0) * i / m) * Math.PI / 180; Q.push([cy + R * Math.cos(t), cz + R * Math.sin(t)]); } };
  q(a + hn, -down + hn, hn, 180, 270, 7);
  q(b - hf, -down + hf, hf, -90, 0, 7);
  // over the top, from the far end to the near one
  const roll = (y) => { const f = rf - (b - y), n = rn - (y - a), e = Math.max(0, f, n), r = f > n ? rf : rn; return e > 0 ? r - Math.sqrt(Math.max(0, r * r - e * e)) : 0; };
  const cos = [0, 0.03, 0.1, 0.2, 0.34, 0.5, 0.68, 0.86, 1];
  const ys = [...cos.map(t => b - rf * t), ...span(b - rf, a + rn, Math.max(4, Math.round((b - a - rf - rn) / step))).slice(1, -1), ...cos.map(t => a + rn * t).reverse()];
  for (const y of ys) Q.push([y, top(y) - roll(y)]);
  const P = densify(Q, 0.9, 0.04, 0.5), N = normals2(P), n = P.length;
  let ic = 0;
  P.forEach((p, i) => { if (N[i][1] > 0.5 && Math.abs(p[0] - (a + b) / 2) < Math.abs(P[ic][0] - (a + b) / 2) || N[ic][1] < 0.5) ic = i; });
  const len = [0];
  for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(P[i % n][0] - P[i - 1][0], P[i % n][1] - P[i - 1][1]));
  const arc = len.map(l => P[ic][0] - (l - len[ic]));
  return { P, N, arc, a, b, top, down };
}
/** Greys for an outline: open on top, dark down the end faces, a little less light on the wrist side. */
export const greys = ({ P, N, top, a, b }, { from = 0.7, run = 1.2, under = 0.8, near = true, far = true } = {}) => P.map(([y, z], i) => {
  if (N[i][1] < -0.6) return under;
  const side = Math.abs(N[i][0]);
  if (side < 0.45 || (N[i][0] < 0 ? !near : !far)) return 1;
  return mix(1, deep(top(clamp(y, a, b)) - z, from, 0.05, run), clamp((side - 0.45) / 0.4));
});

/**
 * An outline pushed across from xa to xb. ea, eb: the round of its two long edges, 0 for none. Returns the skin alone;
 * xa and xb may be functions of y.
 */
export function skin(O, xa, xb, { ea = 0, eb = 0, g = null, u0 = 0, m = 3 }) {
  const f = (x) => (typeof x === 'function' ? x : () => x), A = f(xa), B = f(xb), n = O.P.length, cols = [], G = g || greys(O);
  for (let j = 0; ea && j < m; j++) cols.push([-1, Math.PI / 2 * (1 - j / m)]);
  cols.push([-1, 0], [1, 0]);
  for (let j = 1; eb && j <= m; j++) cols.push([1, Math.PI / 2 * j / m]);
  return surf(n + 1, cols.length, (i, j) => {
    const [s, t] = cols[j], e = s < 0 ? ea : eb, [y, z] = O.P[i % n], [ny, nz] = O.N[i % n], d = e * (1 - Math.cos(t)), yy = y - ny * d, c = Math.cos(t);
    const x = (s < 0 ? A(yy) : B(yy)) - s * e * (1 - Math.sin(t));
    return [x, yy, z - nz * d, s * Math.sin(t), ny * c, nz * c, u0 + O.arc[i], x, G[i % n]];
  });
}
/** The flat side of a piece at x = X(y) (straight in y), inset by the edge's round, with bored holes [y, z, r] and openings of
 * any outline (cuts). s: which way it looks. */
export function flank(O, X, s, e, { u0 = 0, holes = [], cuts = [], grey = 1 } = {}) {
  const P = O.P.map(([y, z], i) => [y - O.N[i][0] * e, z - O.N[i][1] * e]), k = (X(O.b) - X(O.a)) / (O.b - O.a), l = Math.hypot(1, k);
  const H = [...cuts, ...holes.map(([y, z, r]) => Array.from({ length: 28 }, (_, i) => [y + r * Math.cos(-2 * Math.PI * i / 28), z + r * Math.sin(-2 * Math.PI * i / 28)]))];
  return face(P, H, ([y, z]) => [s * X(y), y, z], [s / l, -k / l, 0], ([y, z]) => [u0 + y, z + 40], grey);
}
/** What stands in a bore in a flank: its dark wall and floor, and the pin's end sunk in it, with a screw's slot if asked. */
export function pin(X, s, [y0, z0, r], out, { sink = 0.14, slot = false, turn = 0.5 } = {}) {
  const x = X(y0), n = 28, c = (i) => Math.cos(2 * Math.PI * i / n), q = (i) => Math.sin(2 * Math.PI * i / n), at = (R, d, i) => [s * (x - d), y0 + R * c(i), z0 + R * q(i)];
  out.dark.push(surf(2, n + 1, (k, i) => [...at(r, k ? 0.34 : -0.004, i), 0, -c(i), -q(i), 0, 0, 1]), surf(2, n + 1, (k, i) => [...at(k ? r : 0.01, 0.34, i), s, 0, 0, 0, 0, 1]));
  const R = r - 0.07, rows = [[R, 0.34, 1, 0], [R, sink + 0.05, 1, 0], [R - 0.05, sink, 0.5, 1], [0.01, sink - 0.03, 0, 1]];
  (out.small || out.polished).push(surf(rows.length, n + 1, (k, i) => { const [a, d, side, up] = rows[k]; return [...at(a, d, i), s * up, c(i) * side, q(i) * side, 0, 0, k < 2 ? 0.25 : 0.75]; }));
  if (slot) {
    const w = 0.07, L = R - 0.06, cs = Math.cos(turn), sn = Math.sin(turn);
    out.dark.push(surf(2, 2, (i, j) => { const u = (i ? 1 : -1) * L, v = (j ? 1 : -1) * w; return [s * (x - sink + 0.035), y0 + u * cs - v * sn, z0 + u * sn + v * cs, s, 0, 0, 0, 0, 1]; }));
  }
}
/** A wall down from the top at x = X, seen across a gap: from y0 to y1, `depth` deep, looking along s. */
export function innerWall(top, X, s, y0, y1, u0, { depth = 1.7, from = 0.5 } = {}) {
  const ys = span(y0, y1, 10), ds = [0, 0.1, 0.35, 0.8, depth];
  return surf(ys.length, ds.length, (i, j) => [X, ys[i], top(ys[i]) - ds[j], s, 0, 0, u0 + ys[i], 50 + ds[j], deep(ds[j], from, 0.03, 1.0)]);
}

/**
 * An H-link: two arms from outline O, joined by a crossbar over y = bar[0]..bar[1], with openings at one or both ends.
 * half(y): half the link's width. open: half the openings' width. holes: sunk pins in both flanks, [y, z, r, slot].
 */
export function hLink({ O, half, open, bar, holes = [], cuts = [], u0 = 0, edge = 0.1, out, g, wallFrom = 0.5, nearWall = true, farWall = true, sides = [1, -1] }) {
  const { top } = O;
  for (const s of sides) {
    const sk = s > 0 ? skin(O, open, half, { eb: edge, g, u0 }) : skin(O, (y) => -half(y), -open, { ea: edge, g, u0 });
    out.brushed.push(sk, flank(O, half, s, edge, { u0, holes, cuts }));
    for (const h of holes) pin(half, s, h, out, { slot: !!h[3], turn: 0.6 + h[0] * 2.1 + s });
    if (nearWall && bar[0] > O.a + 0.3) out.brushed.push(innerWall((y) => top(y) - (y - O.a < 0.25 ? 0.25 - (y - O.a) : 0), s * open, -s, O.a + 0.02, bar[0], u0, { from: wallFrom }));
    if (farWall && bar[1] < O.b - 0.3) out.brushed.push(innerWall((y) => top(y) - (O.b - y < 0.25 ? 0.25 - (O.b - y) : 0), s * open, -s, bar[1], O.b - 0.02, u0, { from: wallFrom }));
  }
  const nearEnd = bar[0] <= O.a + 0.3, farEnd = bar[1] >= O.b - 0.3;
  const C = outline(top, { a: nearEnd ? O.a : bar[0], b: farEnd ? O.b : bar[1], rn: 0.1, rf: 0.1, hn: 0.25, hf: 0.25, down: O.down, step: 0.45 });
  out.brushed.push(skin(C, -open - 0.03, open + 0.03, { u0, g: greys(C, { from: 0.55, run: 0.9 }) }));
}

/**
 * A polished centre plate in its own frame, from s = from to `to`, `half` wide each side: a nearly flat mirror top with
 * fine rounded edges, clipped corners at its far end, and a block under it that reaches down between the crossbars.
 * facet: [length, drop, list] a satin slope at its near end. block: [from, to, down] or null.
 */
export function plate({ top, from, to, half, thick, out, clip = 0.34, clipNear = 0, r = 0.12, e = 0.08, facet = null, block = null, u0 = 0, sideFrom = 0.75 }) {
  const X = (y) => half - Math.max(0, clip - (to - y)) - Math.max(0, clipNear - (y - from));
  const fall = (y) => (facet && y < from + facet[0] ? facet[1] * (from + facet[0] - y) / facet[0] : 0), t = (y) => top(y) - fall(y);
  const zu = Math.min(top(from), top(to)) - thick;
  const O = outline(t, { a: from, b: to, rn: facet ? 0.06 : r, rf: r, down: -zu, hn: 0.05, hf: 0.05, step: 0.5 });
  const g = greys(O, { from: 0.6, run: 0.9, under: 0.5 });
  if (!facet) out.polished.push(skin(O, (y) => -X(y), X, { ea: e, eb: e, g, u0, m: 2 }));
  else {
    // the facet is flat and satin: cut the same solid there and give the two faces their own normals
    const yf = from + facet[0], sl = facet[1] / facet[0];
    const M1 = outline(top, { a: yf, b: to, rn: 0.0001, rf: r, down: -zu, hn: 0.05, hf: 0.05, step: 0.5 });
    out.polished.push(skin(M1, (y) => -X(y), X, { ea: e, eb: e, g: greys(M1, { from: 0.6, run: 0.9, under: 0.5 }), u0, m: 2 }));
    const ys = [from, yf], zf = (y) => top(yf) - (yf - y) * sl;
    (facet[2] || out.brushed).push(surf(2, 2, (i, j) => [(j ? 1 : -1) * half, ys[i], zf(ys[i]), 0, -sl, 1, (j ? 1 : -1) * half, 60 + ys[i], 1]));   // its grain runs across
    out.polished.push(surf(2, 3, (i, j) => [(i ? 1 : -1) * half, from, mix(zf(from), zu, j / 2), 0, -1, 0, 0, 0, deep((zf(from) - zu) * j / 2, 0.4, 0.04, 0.8)]));
  }
  for (const s of [1, -1]) {
    const ys = [...(facet ? span(from, from + facet[0], 2).slice(0, -1) : []), ...span(facet ? from + facet[0] : from + 0.05, to - clip, 8), to - clip + 0.02, to - 0.05], ds = [e, 0.3, 0.7, 1.1, thick];
    out.polished.push(surf(ys.length, ds.length, (i, j) => { const y = ys[i], c = y > to - clip + 0.01; return [s * X(y), y, t(y) - Math.min(ds[j], t(y) - zu), s, c ? 1 : 0, 0, 0, 0, deep(ds[j], sideFrom, 0.05, 1.3)]; }));
  }
  if (block) {
    const B = outline(() => zu + 0.1, { a: block[0], b: block[1], rn: 0.01, rf: 0.01, down: block[2], hn: 0.3, hf: 0.3, step: 2 });
    const w = half - 0.1;
    out.brushed.push(skin(B, -w, w, { ea: 0.15, eb: 0.15, u0, g: B.N.map(n => (n[1] < -0.3 ? 0.85 : 0.15)) }));
    for (const s of [1, -1]) out.brushed.push(flank(B, () => w, s, 0.15, { u0, grey: 0.15 }));
  }
}
