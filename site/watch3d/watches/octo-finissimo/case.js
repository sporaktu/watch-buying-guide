// The mid-case: brushed flanks and steps, polished bevels, risers and mirror facets at the four stepped corners, the lugs
// with their S-curved undersides, the hoods at 12 and 6 with the notches for the bracelet's tabs, and the crown.
// One corner is built and mirrored to the other three. Every corner face is a function of s = |x| + |y| (dims.js).
import * as THREE from '../../vendor/three.module.js';
import { D, topAt, underAt } from './dims.js';
import { Faces, CORNERS, mirror, circle } from './solid.js';

const R2 = Math.SQRT1_2, WALL_R = 18.6;
const HOOD_LOW = 0.95, HOOD_IN = 19.2;   // [R] under its bevel the hood ends at hoodEndY only down to here; below, the case steps back to this |y|
const BLOCKS = 8, BLOCK_HALF = 0.24, BLOCK_LEN = [[20.42, 21.02], [21.14, 21.74]];   // [R] the crown's raised blocks: half their angle, and the two rows

/** The outline of the brushed top, clockwise corners of the first quadrant mirrored round. */
function topOutline() {
  const q = [[D.flankX, D.flankTopY], [D.s0 - D.tabY, D.tabY], [D.tabX, D.tabY], [D.tabX, D.hoodY]];
  const m = (sx, sy, back) => (back ? [...q].reverse() : q).map(([x, y]) => [sx * x, sy * y]);
  return [...m(1, 1), ...m(-1, 1, true), ...m(-1, -1), ...m(1, -1, true)];
}

/** One corner, built at +x +y. P polished faces, B brushed ones. */
function corner(P, B, G) {
  const { flankX: X, lugX: L, lugInX: I, tabX, tabY, s0, s1, s2, s3, topZ, chamferLowZ: cz, lowTopZ: tz, facetLowZ: fz, footZ } = D;
  const at = (s, x, z) => [x, s - x, z], n45 = [R2, R2, 0], along = [-1, 1, 0], up = [0, 0, 1], w = D.edge;
  // polished bevel from the brushed top, and the riser under it
  const bevel = [topZ - cz, topZ - cz, s1 - s0], xT = s0 - tabY, xL = s1 - tabY;
  P.soft([[X, D.flankTopY, topZ], [xT, tabY, topZ], [xL, tabY, cz], [X, D.flankLowY, cz]], bevel, 2.5);
  P.face([at(s1, X, cz), at(s1, L, cz), at(s1, L, 0), at(s1, X, 0)], n45, along);
  P.soft([at(s1, L, cz), at(s1, xL, cz), at(s1, xL, tz), at(s1, L, tz)], n45);
  P.edge([X, D.flankTopY, topZ], [xT, tabY, topZ], up, bevel, w);
  P.edge(at(s1, X, cz), at(s1, xL, cz), bevel, n45, w * 0.7);
  // the lower brushed step
  B.face([at(s1, L, tz), at(s2, L, tz), at(s2, I, tz), [I, tabY, tz], [xL, tabY, tz]], up, along);
  // the big mirror facet of the lug, and the upright face under it
  const facet = [tz - fz, tz - fz, s3 - s2];
  P.soft([at(s2, L, tz), at(s2, I, tz), at(s3, I, fz), at(s3, L, fz)], facet, 3);
  P.soft([at(s3, L, fz), at(s3, I, fz), at(s3, I, footZ), at(s3, L, footZ)], n45);
  P.edge(at(s2, L, tz), at(s2, I, tz), up, facet, w);
  P.edge(at(s3, L, fz), at(s3, I, fz), facet, n45, w);
  // underside of the lug: the S, smooth, then the foot
  const S = Array.from({ length: 25 }, (_, i) => D.u0 + (D.u1 - D.u0) * i / 24), slope = (s) => (underAt(s + 1e-3) - underAt(s - 1e-3)) / 2e-3;
  B.grid(S.map((s, i) => { const k = slope(i === 24 ? D.u1 - 2e-3 : i ? s : s + 2e-3); return [L, I].map(x => ({ p: at(s, x, underAt(s)), n: [k, k, -1], uv: [x * Math.SQRT2, (s - D.u0)] })); }));
  B.face([at(D.u1, L, footZ), at(D.u1, I, footZ), at(s3, I, footZ), at(s3, L, footZ)], [0, 0, -1], along);
  P.edge(at(s3, L, footZ), at(s3, I, footZ), n45, [0, 0, -1], w);
  P.edge(at(D.u1, L, footZ), at(D.u1, I, footZ), [slope(D.u1 - 2e-3), slope(D.u1 - 2e-3), -1], [0, 0, -1], w * 0.6);
  // the lug's polished sides; the inner one is mostly hidden by the end link
  const side = (x, y0) => [[x, y0, tz], at(s2, x, tz), at(s3, x, fz), at(s3, x, footZ), ...[...S].reverse().map(s => at(s, x, underAt(s))), [x, y0, 0]];
  P.face(side(L, s1 - L), [1, 0, 0]); P.face(side(I, tabY), [-1, 0, 0]);
  P.edges([at(s1, L, tz), at(s2, L, tz), at(s3, L, fz), at(s3, L, footZ)], [1, 0, 0], i => [up, facet, n45][i], w);
  P.edges(S.map(s => at(s, L, underAt(s))), [1, 0, 0], i => { const k = slope(Math.min(S[i] + 0.04, D.u1 - 2e-3)); return [k, k, -1]; }, w);
  P.edges([at(s2, I, tz), at(s3, I, fz), at(s3, I, footZ)], [-1, 0, 0], i => [facet, n45][i], w * 0.7);
  // walls of the tab's notch, open downwards and outwards: polished where they stand over the tab, in the gap's shade beside it
  P.face([[tabX, tabY, topZ], [xT, tabY, topZ], [xL, tabY, cz], [xL, tabY, tz], [tabX, tabY, tz]], [0, 1, 0], [1, 0, 0]);
  G.face([[tabX, tabY, tz], [I, tabY, tz], [I, tabY, 0], [tabX, tabY, 0]], [0, 1, 0], [1, 0, 0]);
  const fall = D.hoodY + (topZ - tz) * (D.hoodEndY - D.hoodY) / (topZ - D.hoodEndZ);   // where the hood's slope passes the tab's top
  P.face([[tabX, tabY, topZ], [tabX, D.hoodY, topZ], [tabX, Math.min(fall, D.hoodEndY), Math.max(tz, D.hoodEndZ)], ...(tz < D.hoodEndZ ? [[tabX, D.hoodEndY, tz]] : []), [tabX, tabY, tz]], [1, 0, 0], [0, 1, 0]);
  G.face([[tabX, tabY, tz], ...(tz < D.hoodEndZ ? [] : [[tabX, fall, tz], [tabX, D.hoodEndY, D.hoodEndZ]]), ...(tz < D.hoodEndZ ? [[tabX, D.hoodEndY, tz]] : []), [tabX, D.hoodEndY, HOOD_LOW], [tabX, HOOD_IN, HOOD_LOW], [tabX, HOOD_IN, 0], [tabX, tabY, 0]], [1, 0, 0], [0, 1, 0]);
  P.edge([tabX, tabY, topZ], [xT, tabY, topZ], up, [0, 1, 0], w * 0.7);
  P.edge([tabX, tabY, topZ], [tabX, D.hoodY, topZ], up, [1, 0, 0], w * 0.7);
}

/** The hood's outer end at 12 (and mirrored, at 6). */
function hood(P) {
  const x = D.tabX, out = [0, 1, 0], b = [0, D.topZ - D.hoodEndZ, D.hoodEndY - D.hoodY], bar = (y0, z0, y1, z1, n) => P.soft([[-x, y0, z0], [x, y0, z0], [x, y1, z1], [-x, y1, z1]], n);
  bar(D.hoodY, D.topZ, D.hoodEndY, D.hoodEndZ, b);
  bar(D.hoodEndY, D.hoodEndZ, D.hoodEndY, HOOD_LOW, out);
  bar(D.hoodEndY, HOOD_LOW, HOOD_IN, HOOD_LOW, [0, 0, -1]);
  bar(HOOD_IN, HOOD_LOW, HOOD_IN, 0, out);
  P.edge([-x, D.hoodY, D.topZ], [x, D.hoodY, D.topZ], [0, 0, 1], b, D.edge);
  P.edge([-x, D.hoodEndY, D.hoodEndZ], [x, D.hoodEndY, D.hoodEndZ], b, out, D.edge);
}

/** A flank at 3 or 9: brushed upright, its upper corners clipped by the bevels. */
function flank(P, B, sx) {
  const X = sx * D.flankX, a = D.flankTopY, b = D.flankLowY, n = [sx, 0, 0], up = [0, 0, 1];
  const loop = [[X, -b, 0], [X, b, 0], [X, b, D.chamferLowZ], [X, a, D.topZ], [X, -a, D.topZ], [X, -b, D.chamferLowZ]];
  B.face(loop, n, up);
  P.edge([X, -a, D.topZ], [X, a, D.topZ], up, n, D.edge);
  P.edge([X, -b, 0], [X, b, 0], [0, 0, -1], n, D.edge);
  for (const s of [1, -1]) {
    P.edge([X, s * a, D.topZ], [X, s * b, D.chamferLowZ], n, [sx * 0.6, s * 0.6, 0.6], D.edge);
    P.edge([X, s * b, D.chamferLowZ], [X, s * b, 0], n, [sx * R2, s * R2, 0], 0.13);
  }
}

/** The crown: a polished body with a groove round its middle, eight pairs of raised blocks, and the black insert. */
function crown(P, K, G) {
  const at = [0, 0, D.crownZ], [x0, x1] = [D.crownX0, D.crownX1], r = D.crownBodyR, t = (rows, f = P, o = {}) => f.turned(rows, 96, { axis: 'x', at, ...o });
  t([[1.25, D.flankX - 0.1, 1, 0], [1.25, x0, 1, 0]], G);                                                       // the tube, in shade
  t([[0.6, x0, 0, -1], [r - 0.22, x0, 0, -1]]);
  t([[r - 0.22, x0, 0.4, -0.92], [r, x0 + 0.2, 0.92, -0.4]]);
  t([[r, x0 + 0.2, 1, 0], [r, 21.03, 1, 0]]); t([[r, 21.03, 0.7, 0.7], [r - 0.07, 21.08, 1, 0], [r, 21.13, 0.7, -0.7]]); t([[r, 21.13, 1, 0], [r, x1 - 0.22, 1, 0]]);
  t([[r, x1 - 0.22, 0.9, 0.42], [r - 0.12, x1 - 0.06, 0.7, 0.7], [r - 0.28, x1, 0.3, 0.95]]);
  t([[r - 0.28, x1, 0, 1], [D.crownStoneR + 0.2, x1, 0, 1]]);
  t([[D.crownStoneR + 0.2, x1, -0.5, 0.86], [D.crownStoneR + 0.06, x1 - 0.12, -0.5, 0.86]], G);
  // the insert, barely domed, with a soft shoulder
  const R = D.crownStoneR, X = D.crownStoneX;
  t([[R + 0.06, x1 - 0.12, 1, 0], [R + 0.03, X - 0.2, 1, 0.05], [R, X - 0.12, 0.92, 0.38], [R - 0.06, X - 0.06, 0.6, 0.8], [R - 0.16, X - 0.03, 0.15, 0.99], [R * 0.5, X - 0.008, 0.03, 1], [0, X, 0, 1]], K);
  // raised blocks: a flat-topped pad with polished sloping sides
  const h = D.crownR, low = r - 0.02, in1 = 0.075, pt = (a, x, rr) => [x, rr * Math.cos(a), D.crownZ + rr * Math.sin(a)];
  for (let i = 0; i < BLOCKS; i++) for (const [a, b] of BLOCK_LEN) {
    const m = (i + 0.5) * 2 * Math.PI / BLOCKS, da = BLOCK_HALF, dt = da - in1 / r, N = 5;
    const ang = (k, d) => m - d + 2 * d * k / N, rad = (q) => [0, Math.cos(q), Math.sin(q)];
    P.grid(Array.from({ length: N + 1 }, (_, k) => [a + in1, b - in1].map(x => ({ p: pt(ang(k, dt), x, h), n: rad(ang(k, dt)) }))));
    for (const [x, xi, s] of [[a, a + in1, -1], [b, b - in1, 1]]) P.grid(Array.from({ length: N + 1 }, (_, k) => { const n = rad(ang(k, dt)); n[0] = s * 2.6; return [{ p: pt(ang(k, dt), xi, h), n }, { p: pt(ang(k, da), x, low), n }]; }));
    for (const s of [-1, 1]) { const q = m + s * da, o = rad(q + s * 1.2); P.face([pt(m + s * dt, a + in1, h), pt(m + s * dt, b - in1, h), pt(q, b, low), pt(q, a, low)], o, [1, 0, 0]); }
  }
}

export function buildCase({ F }) {
  const g = new THREE.Group(), P = new Faces(), B = new Faces(), K = new Faces(), G = new Faces();
  for (const [sx, sy] of CORNERS) { const m = mirror(sx, sy); P.place(m); B.place(m); G.place(m); corner(P, B, G); }
  for (const sy of [1, -1]) { P.place(mirror(1, sy)); hood(P); }
  P.place(null); B.place(null); G.place(null);
  flank(P, B, 1); flank(P, B, -1);
  B.plate(D.topZ, false, WALL_R, topOutline());
  G.turned([[WALL_R, 0, -1, 0], [WALL_R, D.topZ, -1, 0]], 96);   // the plain wall round the movement
  crown(P, K, G);
  g.add(B.mesh(F.brushed, 'case brushed'), P.mesh(F.polished, 'case polished'), G.mesh(F.shadow, 'case shade'), K.mesh(F.ceramic, 'crown insert'));
  return { group: g };
}
