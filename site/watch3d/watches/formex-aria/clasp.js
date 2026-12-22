// The butterfly clasp, closed. What shows on the wrist's outside: two longer links with a groove across each, FORMEX on
// the one towards 12 and the logo on the one towards 6 [R: the square-on picture has the crown on its right, so 12 is
// down there]. Under them the folded titanium blades: a body of two rails joined by a cross-piece with a push button at
// each side, and an arm to each clasp link folded between the rails. TITANIUM is engraved on the 3 o'clock rail, on the
// face that lies against the links and shows only when the clasp is open. The sliding fine adjustment sits inside the
// clasp links; closed at its shortest, as here, it shows as nothing but the seam.
//
// Blades' frame: t along the wrist (towards 12 positive), x across, h from the links' inner face towards the wrist.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate, gridGeo, lathe, roundPoly, BRUSH_TILE } from '../../kit/geo.js';
import { BAND, linkSide, solveBand } from './band.js';
import { finishMeshes } from './bracelet.js';
import { makeLink, placer } from './link.js';
import { engraved, lines, logoDistance, strokesDistance } from './engrave.js';
import { wordmark } from './logo.js';

// mm. [R] read off the open clasp (13.3 px/mm), the square-on one (22.9 px/mm) and the side-on one (24.4 px/mm); [E] estimate
export const CLASP = {
  word: { cap: 1.36, at: 2.25 }, logo: { at: 2.3 },   // [R] sizes, and the distance of their middles from the seam
  ring: { in: 1.5, r: 0.5, n: -0.25 },                // [R] the pin in each clasp link's side
  gap: 0.1,                                           // [E] the blades lie this far inside the links
  reach: 20.4,                                        // [R] the rails' ends, along the band from the seam
  railOut: [5.75, 7.0], railIn: [2.95, 3.65],         // [R] outer and inner edges at the ends and in the middle
  waist: [4.6, 8.4],                                  // [R] the middle's width runs to 4.6, the ends' starts at 8.4
  thick: [1.6, 2.9], hump: [3.7, 6.4],                // [R] thickness at the ends and in the middle, and where it changes
  arm: { half: 2.8, slot: 1.25, h: [0.12, 1.2], from: 1.7, to: 19.5, slotFrom: 5.0, slotTo: 15.6 },   // [R]
  cross: { half: 5.4, low: 1.24, under: 0.35 },       // [R] length along the band; [E] its underside, and how far below the rails' faces it lies
  button: { half: 3.1, h: [0.4, 2.4], out: 11.1, r: 0.8, bevel: 0.32, at: 0.3 },   // [R]
};

const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/** The line the blades follow: flat under the clasp links, then an arc that stays clear of the links' inner corners. */
function bladePath(L) {
  const FLAT = 7.6, z0 = L.seam[1] + BAND.down + CLASP.gap, inner = [];
  for (let k = BAND.segments - 1; k >= BAND.segments - 5; k--) for (const f of [0, 0.5, 1]) { const v = linkSide(L, k), at = placer(L, k), n = -BAND.down, p = at(0, mix(v.start(n), v.end(n), f), n); inner.push([p[1], p[2]]); }
  const point = (t, c, h = 0) => { const a = Math.max(0, Math.abs(t) - FLAT) * c, m = Math.sign(t), y = c > 1e-9 ? Math.min(Math.abs(t), FLAT) + Math.sin(a) / c : Math.abs(t), z = z0 + (c > 1e-9 ? (1 - Math.cos(a)) / c : 0); return [m * (y - h * Math.sin(a)), z + h * Math.cos(a)]; };
  const clear = (c) => {                              // least distance, along z, from the arc to the links' inner faces
    let best = 1e9, last = null;
    for (let t = 0; t <= CLASP.reach; t += 0.1) {
      const p = point(t, c);
      for (const q of last ? inner : []) if (q[0] > last[0] && q[0] <= p[0]) best = Math.min(best, last[1] + (p[1] - last[1]) * (q[0] - last[0]) / (p[0] - last[0]) - q[1]);
      last = p;
    }
    return best;
  };
  let lo = 0, hi = 0.08;                             // the flattest arc that clears them by the same gap
  for (let i = 0; i < 40; i++) { const c = (lo + hi) / 2; if (clear(c) >= CLASP.gap * 0.7) hi = c; else lo = c; }
  return { point: (t, h) => point(t, hi, h), curve: hi, clearance: clear(hi) };
}

/** A bar along the path: x from x0(t) to x1(t), h from h0(t) to h1(t), its wrist-side edges bevelled and polished. */
function bar(out, path, { x0, x1, h0, h1, from, to, n = 48, bevel = 0.22, both = false }) {
  const T = (j, m) => mix(from, to, j / (m - 1)), f = (v) => (typeof v === 'function' ? v : () => v), X0 = f(x0), X1 = f(x1), H0 = f(h0), H1 = f(h1);
  const face = (list, a, b, flip, m = n) => list.push(gridGeo(2, m, (i, j, q) => { const t = T(j, m), [x, h] = (i ? b : a)(t), p = path.point(t, h); q[0] = x; q[1] = p[0]; q[2] = p[1]; }, (i, j, q) => { const t = T(j, m), [x, h] = (i ? b : a)(t); q[0] = t / BRUSH_TILE; q[1] = (x + h) / BRUSH_TILE; }, { flip }));
  const c = bevel, d = both ? bevel : 0;
  const A = (t) => [X0(t), H0(t) + d], B = (t) => [X0(t), H1(t) - c], C = (t) => [X0(t) + c, H1(t)], D = (t) => [X1(t) - c, H1(t)], E = (t) => [X1(t), H1(t) - c], F = (t) => [X1(t), H0(t) + d], G = (t) => [X1(t) - d, H0(t)], I = (t) => [X0(t) + d, H0(t)];
  face(out.ti, B, A, true); face(out.pol, B, C, false); face(out.ti, C, D, false); face(out.pol, D, E, false); face(out.ti, E, F, false); face(out.ti, G, I, false);
  if (both) { face(out.pol, F, G, false); face(out.pol, I, A, false); }
  for (const [t, flip] of [[from, true], [to, false]]) {
    const P = [I, G, F, E, D, C, B, A].map(q => q(t)), mid = P.reduce((s, p) => [s[0] + p[0] / 8, s[1] + p[1] / 8], [0, 0]);
    out.ti.push(gridGeo(8, 2, (i, j, q) => { const c2 = j ? P[i] : mid, p = path.point(t, c2[1]); q[0] = c2[0]; q[1] = p[0]; q[2] = p[1]; }, (i, j, q) => { const c2 = j ? P[i % 8] : mid; q[0] = c2[0] / BRUSH_TILE; q[1] = c2[1] / BRUSH_TILE; }, { closedI: true, flip }));
  }
}

/** The folded blades and the buttons: { ti, ao, pol, gap }. */
function blades(L) {
  const C = CLASP, path = bladePath(L), out = { ti: [], ao: [], pol: [], gap: [] };
  const w = (t) => ease((C.waist[1] - Math.abs(t)) / (C.waist[1] - C.waist[0])), u = (t) => ease((C.hump[1] - Math.abs(t)) / (C.hump[1] - C.hump[0]));
  const xo = (t) => mix(C.railOut[0], C.railOut[1], w(t)), xi = (t) => mix(C.railIn[0], C.railIn[1], w(t));
  const thick = (t) => mix(C.thick[0], C.thick[1], u(t)) - 0.8 * (1 - Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(t) - C.reach + 0.8) / 0.8) ** 2)));
  const low = (t) => 0.5 * (1 - Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(t) - C.reach + 0.6) / 0.6) ** 2)));
  for (const m of [1, -1]) bar(out, path, m > 0 ? { x0: xi, x1: xo, h0: low, h1: thick, from: -C.reach, to: C.reach, n: 121 } : { x0: (t) => -xo(t), x1: (t) => -xi(t), h0: low, h1: thick, from: -C.reach, to: C.reach, n: 121 });
  // the cross-piece between the rails, and the arms with their long slots
  bar(out, path, { x0: (t) => -xi(t) - 0.3, x1: (t) => xi(t) + 0.3, h0: C.cross.low, h1: (t) => thick(t) - C.cross.under, from: -C.cross.half, to: C.cross.half, n: 25, bevel: 0.1 });
  const a = C.arm;
  for (const m of [1, -1]) {
    const run = (p, q) => (m > 0 ? { from: p, to: q } : { from: -q, to: -p });
    for (const s of [1, -1]) bar(out, path, { x0: s > 0 ? a.slot : -a.half, x1: s > 0 ? a.half : -a.slot, h0: a.h[0], h1: a.h[1], ...run(a.from, a.to), n: 36, bevel: 0.1 });
    for (const [p, q] of [[a.from, a.slotFrom], [a.slotTo, a.to]]) bar(out, path, { x0: -a.slot - 0.1, x1: a.slot + 0.1, h0: a.h[0], h1: a.h[1] - 0.001, ...run(p, q), n: 8, bevel: 0.002 });
    // the rivet that joins the arm to the rails: a small polished dome on each flank
    for (const s of [1, -1]) {
      const p = path.point(m * (C.reach - 0.85), 0.72), g = lathe([[[0.5, 0], [0.47, 0.1], [0.36, 0.19], [0.2, 0.24], [0.001, 0.25]]], { segs: 24 });
      out.pol.push(g.rotateY(s * Math.PI / 2).translate(s * (C.railOut[0] - 0.02), p[0], p[1]));
    }
  }
  // the push buttons
  const b = C.button;
  for (const s of [1, -1]) {
    const o = roundPoly([[-b.half, -1], [b.half, -1], [b.half, 1], [-b.half, 1]].map(([x, y]) => [x, y * (b.h[1] - b.h[0]) / 2]), b.r, 8), g = bevelPlate(o, 0, b.out - 6.6, b.bevel);
    g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    // plate x to the band's length, plate y to the wrist, plate z outward
    const z = path.point(0, (b.h[0] + b.h[1]) / 2)[1], M = s > 0 ? new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)) : new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0));
    out.pol.push(g.applyMatrix4(M.setPosition(s * 6.6, b.at, z)));
  }
  // TITANIUM on the 3 o'clock rail, on the face against the links: it reads towards 12, its feet towards the middle
  const cap = 0.9, T = {
    T: [0.8, [[[0, 1], [0.72, 1]], [[0.36, 1], [0.36, 0]]]], I: [0.22, [[[0.03, 0], [0.03, 1]]]], A: [0.88, [[[0, 0], [0.38, 1], [0.76, 0]], [[0.14, 0.33], [0.62, 0.33]]]],
    N: [0.86, [[[0, 0], [0, 1], [0.66, 0], [0.66, 1]]]], U: [0.86, [[[0, 1], [0, 0.25], [0.1, 0.07], [0.33, 0], [0.56, 0.07], [0.66, 0.25], [0.66, 1]]]], M: [0.86, [[[0, 0], [0, 1], [0.4, 0.3], [0.8, 1], [0.8, 0]]]],
  };
  const strokes = []; let x = 0;
  for (const ch of 'TITANIUM') { for (const s of T[ch][1]) strokes.push(s.map(p => [(x + p[0]) * cap, (p[1] - 0.5) * cap])); x += T[ch][0] + 0.28; }
  const long = (x - 0.34) * cap, k = 7.15 / long, word = strokes.map(s => s.map(p => [(p[0] - long / 2) * k, p[1]])), mid = 5.3;
  out.ao.push(engraved({ xs: lines(-4, -3.7, 3.7, 4, 0.05, 0.3), ys: lines(-1.2, -0.55, 0.55, 1.2, 0.05, 0.3), dist: strokesDistance(word, 0.13), depth: 0.06, slope: 0.05, tone: 1.25,
    place: (t, y, h, q) => { const p = path.point(t, -0.015 - h); q[0] = mid + y; q[1] = p[0]; q[2] = p[1]; }, uv: (t, y) => [t / BRUSH_TILE, y / BRUSH_TILE], flip: false }));
  return { out, path };
}

/** The pin in a clasp link's side, near the seam: a small disc in a dark ring, both sides. */
function pinRings(L, k) {
  const C = CLASP.ring, at = placer(L, k), c = at(0, BAND.head - C.in, C.n), out = { ti: [], gap: [] };
  for (const s of [1, -1]) {
    const pose = (g) => g.rotateY(s * Math.PI / 2).translate(s * BAND.half[k], c[1], c[2]);
    out.gap.push(pose(lathe([[[C.r, 0.02], [C.r - 0.14, 0.02]]], { segs: 32 })));
    out.ti.push(pose(lathe([[[C.r - 0.14, 0.02], [C.r - 0.18, 0.05], [0.001, 0.05]]], { segs: 32 })));
  }
  return out;
}

export async function buildClasp({ F, report }) {
  const { L } = solveBand(), k = BAND.segments, group = new THREE.Group(), w = wordmark(CLASP.word.cap);
  const word = { dist: strokesDistance(w.strokes, w.stroke), at: CLASP.word.at, halfX: w.width / 2 + 0.15, halfY: CLASP.word.cap / 2 + 0.12, step: 0.036 };
  const logo = { dist: logoDistance('fine'), at: CLASP.logo.at, halfX: 1.85, halfY: 1.6, step: 0.042 };
  for (const [name, turn, engrave] of [['clasp 12', 0, word], ['clasp 6', Math.PI, logo]]) {
    const half = new THREE.Group(); half.name = name; half.rotation.z = turn;
    half.add(...finishMeshes([makeLink(L, k, { seam: true, engrave }), pinRings(L, k)], F, name));
    group.add(half);
  }
  const { out, path } = blades(L);
  group.add(...finishMeshes([out], F, 'blades'));
  if (report) {
    report.clasp = { bladeCurveRadius: +(1 / path.curve).toFixed(1), bladeClearance: +path.clearance.toFixed(3) };
    if (path.clearance < CLASP.gap * 0.6) (report.warnings = report.warnings || []).push('clasp: the blades touch the links');
  }
  return { group };
}
