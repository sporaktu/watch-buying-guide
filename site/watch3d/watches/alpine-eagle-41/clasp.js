// The clasp: the last link of each half, meeting at the seam under one long cap cut with CHOPARD, and the folded clasp
// inside: two blasted arms with a polished bow lying in them, the housing over the middle and a pusher at each flank.
// The links' fit and the folded outlines were read off Chopard's side picture (c-chopard-05.jpg, 34.4 px a mm, from the pin
// line at the seam); the pushers' plan off f-chopard-06.jpg (49.5 px a mm). No picture shows the inside face on, so the
// widths of the arms, bow and housing are [E] and they carry no engraving.
import * as THREE from '../../vendor/three.module.js';
import { merge, insetPoly } from '../../kit/geo.js';
import { solveBand, blockProfile, place, bandWidth } from './band.js';
import { mesher, flat, walls } from './solids.js';
import { addBlock, addCap, capFlat, bowed, ends, CAP_TOP } from './links.js';
import { placer } from './bracelet.js';
import { wordmark } from './logo.js';

const LIFT = 0.25;                 // the folded parts stand this much further in than on the picture, clear of the links
// Outlines of one side as [y, height over the pin line at the seam], from the middle out to the pivot [R].
const ARM_LOW = [[4, 1.72], [5, 1.75], [7, 2.0], [9, 2.45], [11, 3.0], [13, 3.7], [15, 4.6], [16, 5.05], [17.15, 5.72]];
const ARM_TOP = [[17.1, 7.47], [16, 6.95], [15, 6.35], [13, 5.35], [11, 4.6], [9, 4.15], [7, 3.85], [5, 3.65], [4, 3.6]];
const BOW_TOP = [[0, 4.55], [2, 4.55], [5, 4.6], [7, 4.7], [9, 4.92], [11, 5.4], [13, 6.2], [15, 7.2], [16.25, 8.1]];
const SLOT = [[5, 4.15, 0.02], [7, 4.24, 0.1], [9, 4.5, 0.13], [11, 5.0, 0.13], [13, 5.75, 0.13], [14.5, 6.6, 0.1], [15.4, 7.1, 0.02]];   // the dark slot along the bow's edge
const PIVOT = [17.08, 6.6], PIVOT_R = 0.72;
const HOUSING = [3.95, 3.25, 4.55], COVER = [4.12, 4.5, 4.97];                    // half length, bottom, top [R]
const PUSH = { half: 4.45, flat: 2.95, out: 1.28, z0: 1.45 - LIFT, z1: 3.15 };    // [R] 06 and 05
const W = { arm: 4.9, bow: 4.3, housing: 5.2 };                                   // half widths [E]
const CAP_H = 1.27, TEXT_AT = 0.2, CUT = 0.07, LINE = 0.045;   // [R] CHOPARD: letter height, its middle towards 12; depth and the dark outline's width [E]

/** A smooth line through points, n steps a span. */
const curve = (p, n = 6) => {
  const at = (i) => p[Math.min(p.length - 1, Math.max(0, i))], out = [];
  for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < n; j++) {
    const t = j / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  return [...out, p[p.length - 1]];
};
const round = (c, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; });
const mirror = (p) => p.map(([a, ...b]) => [-a, ...b]).reverse();
/** A box outline with its corners rounded by r. */
const box = (a0, b0, a1, b1, r) => [...round([a1 - r, b1 - r], r, 0, 90, 5), ...round([a0 + r, b1 - r], r, 90, 180, 5), ...round([a0 + r, b0 + r], r, 180, 270, 5), ...round([a1 - r, b0 + r], r, 270, 360, 5)];

/**
 * A plate cut to an anticlockwise outline [a, b] and h0 to h1 thick, its long edges rounded by e. at(a, b, h) places it.
 * side, face: materials of the edge and of the two faces; holes are pockets `deep` in both faces, dark inside.
 */
function slab(K, outline, h0, h1, e, at, side, face, { holes = [], deep = 0.25, grain = 1 } = {}) {
  const n = outline.length, nor = outline.map((_, i) => { const p = outline[(i + n - 1) % n], q = outline[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
  const inset = (d) => outline.map(([a, b], i) => [a - nor[i][0] * d, b - nor[i][1] * d]);
  const O = at(0, 0, 0), dir = (a, b, h) => at(a, b, h).map((v, i) => v - O[i]);
  const levels = [[e, 0], [0.3 * e, 0.3 * e], [0, e]];                               // [inset, distance in from the face]
  const ring = (d, h) => { const r = inset(d); return [...r, r[0]].map(([a, b]) => at(a, b, h)); };
  const L = [...levels.map(([d, t]) => [d, h0 + t, -1]), ...levels.slice().reverse().map(([d, t]) => [d, h1 - t, 1])];
  for (let k = 0; k < L.length - 1; k++) {
    const tilt = k < 1 ? -2 : k < 2 ? -0.5 : k === 2 ? 0 : k < 4 ? 0.5 : 2;
    K.strip(side, ring(L[k][0], L[k][1]), ring(L[k + 1][0], L[k + 1][1]), (m, i) => dir(nor[i % n][0] + nor[(i + 1) % n][0], nor[i % n][1] + nor[(i + 1) % n][1], 2 * tilt));
  }
  for (const [h, s] of [[h0, -1], [h1, 1]]) {
    K.poly(face, inset(e).map(([a, b]) => at(a, b, h)), dir(0, 0, s), grain, holes.map(r => r.map(([a, b]) => at(a, b, h))));
    for (const r of holes) {
      const c = [...r, r[0]];
      K.poly('shadow', r.map(([a, b]) => at(a, b, h - s * deep)), dir(0, 0, s));
      K.strip('shadow', c.map(([a, b]) => at(a, b, h)), c.map(([a, b]) => at(a, b, h - s * deep)), (m, i) => { const p = c[i], q = c[i + 1]; return dir(p[1] - q[1], q[0] - p[0], 0); });
    }
  }
}

export async function buildClasp({ F, report }) {
  const group = new THREE.Group(), L = solveBand(), l = L.head, K = mesher(), Z = L.seam[1] + LIFT;
  const add = (g, mat, name) => { const m = new THREE.Mesh(g, mat); m.name = name; group.add(m); return m; };

  // --- the two links and the long cap (on the 12 o'clock half, over both) ---
  for (const side of [0, 1]) { K.set(placer(l.A, l.heading, side), [0.31 + side * 0.4, 0.17]); addBlock(K, l); }
  const M = placer(l.A, l.heading, 0), y0 = ends(l)[0], y1 = 2 * l.a - y0;
  K.set(M); addCap(K, y0, y1, { top: false });
  // CHOPARD reads from the 6 side to the 12 side, the letters' tops towards the crown.
  const turned = (r) => r.map(([a, b]) => [b, l.a - TEXT_AT - a]);
  const mark = wordmark(CAP_H).map(c => ({ outer: turned(c.outer), holes: c.holes.map(turned) }));
  const [fx0, fy0, fx1, fy1] = capFlat(y0, y1), H = CAP_TOP;
  const top = merge([flat([[fx0, fy0], [fx1, fy0], [fx1, fy1], [fx0, fy1]], mark.map(c => c.outer), H), ...mark.flatMap(c => c.holes.map(h => flat(h.slice().reverse(), [], H)))]);
  // The floor is grey and grained, with a dark line where it meets the walls, as Chopard's picture shows.
  const ccw = (r) => (r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? r : r.slice().reverse());
  const inner = mark.map(c => ({ outer: insetPoly(ccw(c.outer), LINE), holes: c.holes.map(h => insetPoly(ccw(h), -LINE)) }));
  const floor = merge(inner.map(c => flat(c.outer, c.holes, H - CUT)));
  const cut = merge([...mark.map((c, i) => flat(ccw(c.outer), [inner[i].outer], H - CUT)), ...mark.flatMap((c, i) => c.holes.map((h, j) => flat(inner[i].holes[j], [h], H - CUT))), walls(mark.map(c => c.outer), H - CUT, H, true), walls(mark.flatMap(c => c.holes), H - CUT, H, false)]);
  add(bowed(top, (fy0 + fy1) / 2, fx1, (fy1 - fy0) / 2, 2.2, 5).applyMatrix4(M), F.bright, 'clasp cap top');   // [E] 5 degrees: its curve shows on the campaign's picture
  add(floor.applyMatrix4(M), F.engraveFloor, 'clasp engraving');
  add(cut.applyMatrix4(M), F.engrave, 'clasp engraving line');

  // --- the folded clasp ---
  const X = (a, b, h) => [h, a, Z + b];                                              // side outlines: (y, height) with the thickness across
  K.set(new THREE.Matrix4(), [0.6, 0.3]);
  const low = curve(ARM_LOW), high = curve(ARM_TOP);
  const arm = [...low, ...round([17.08, 6.6], 0.9, -80, 82, 12), ...high];
  for (const o of [arm, mirror(arm)]) slab(K, o, -W.arm, W.arm, 0.32, X, 'blasted', 'blasted');
  const bowHalf = [...curve(BOW_TOP).slice(1).reverse()], end = round([16.95, 7.45], 0.83, -60, 62, 10);
  const under = high.map(([a, b]) => [a, b - 0.05]), side = [...under.slice().reverse(), ...end, ...bowHalf];   // from the middle out along the arm, round the end and back
  const slotTop = curve(SLOT, 4), slot = [...slotTop.map(([a, b, t]) => [a, b - t / 1]), ...slotTop.slice().reverse().map(([a, b, t]) => [a, b + t / 1])];
  slab(K, [...side, [0, BOW_TOP[0][1]], ...mirror(side)], -W.bow, W.bow, 0.12, X, 'bright', 'bright', { holes: [slot, mirror(slot)] });
  for (const s of [1, -1]) slab(K, round([s * PIVOT[0], PIVOT[1]], PIVOT_R, 0, 360, 28).slice(0, -1), -W.arm - 0.12, W.arm + 0.12, 0.1, X, 'satin', 'satin');
  slab(K, box(-HOUSING[0], HOUSING[1], HOUSING[0], HOUSING[2], 0.1), -W.housing, W.housing, 0.1, X, 'bright', 'brushed');
  slab(K, box(-COVER[0], COVER[1], COVER[0], COVER[2], 0.2), -W.housing - 0.15, W.housing + 0.15, 0.12, X, 'bright', 'bright');
  slab(K, box(-3.6, 1.2, 3.6, 3.4, 0.1), -W.arm, W.arm, 0.05, X, 'blasted', 'blasted');   // the arms' inner ends, pinned to the two links

  // --- the pushers: bars that run in under the links and stand out of the flanks ---
  const flank = bandWidth(l.sB) / 2, P = PUSH, x1 = flank + P.out, slope = P.half - P.flat;
  const bar = [[W.arm - 0.3, -P.half], [x1 - slope, -P.half], [x1, -P.flat], [x1, P.flat], [x1 - slope, P.half], [W.arm - 0.3, P.half]];
  for (const o of [bar, mirror(bar)]) slab(K, o, P.z0, P.z1, 0.22, (a, b, h) => [a, b, Z + h], 'bright', 'brushed', { grain: 1 });

  for (const [name, g] of Object.entries(K.geometries())) add(g, F[name], `clasp ${name}`);

  // The arms must lie clear of the links' wrist side, right round to the pivots.
  const faces = [...L.links, l].map(k => place(blockProfile(k), k.A, k.heading)), zAt = (y) => Math.max(...faces.flatMap(p => p.map((a, i) => { const b = p[(i + 1) % p.length], t = (y - a[0]) / (b[0] - a[0] || 1e-9); return t >= 0 && t <= 1 ? Math.min(-38, a[1] + t * (b[1] - a[1])) : -99; })));
  const gap = Math.min(...low.filter(([a]) => a > P.half).map(([a, b]) => Z + b - zAt(a)));
  if (gap < 0.02) (report.warnings = report.warnings || []).push(`clasp: an arm runs ${(-gap).toFixed(2)} into the links`);
  report.clasp = { armClear: +gap.toFixed(2) };
  return { group };
}
