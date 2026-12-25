// The Happy Sport's folding clasp, closed: the bracelet runs through it, so that only a fine seam shows at the bottom of the loop.
// Pictures: 278608-3002_05 (its side) and _06 (from outside). On each side of the seam stand two half pebbles with a small round pusher
// mark on the flank [R] and the last centre piece, in steel on the two-tone too [R]. Under them, against the wrist, a curved bow with a
// hinge at each end, 14.9 from the seam [R]; its pins end in balls [R]. A blade runs from each hinge back to the seam, inside the bow,
// and carries the half links; a catch on the bow holds each. The blades, the catches and the bow's inside are [E]: no picture shows the
// clasp open. It is left plain, with no engraving, because none could be read.
// NOT AS THE REAL ONE: the bow lies 1.15 under the links; in the picture it stands 1.9 to 2.4 from them, which would press into the wrist.
import * as THREE from '../../vendor/three.module.js';
import { BAND, DEG, place, solveBand } from './band.js';
import { DARK, POLISHED, SATIN, Skin, carry, centre, finishes, joint, links, outline, pebble, pebbleCols, placer, prism, smooth, turned } from './bracelet-links.js';

const HALF = BAND.centre / 2, X0 = HALF + BAND.rowGap, X1 = BAND.width / 2 + 0.1;      // [R] clasp: the half links stand 0.1 wider than the band
const LOBES = { g: 0.09, r: 0.2, deep: 0.45 };                                          // [R] clasp: the last centre pieces' groove, with rounder shoulders
const SEAM = 0.03, MARK = { back: 0.73, z: -0.45, r: 0.39 };                            // [R] side: the pusher marks, from the seam; towards the wrist
const HINGE = 14.9, BOW = { over: 1.73, under: 2.77, wall: 4.5, block: 4.34, thick: 0.8, floor: 2.3 }, REST = 12.6;   // depths under the line of the pins; [R] HINGE, REST (where the end block begins); [E] the rest

/** The line of the pins as one smooth curve through the seam: u along it from the seam, d how far in towards the wrist. */
function curveOf(S) {
  const up = [...S.pins].reverse(), pts = [...up.slice(0, 7).map(([y, z]) => [-y, z]).reverse(), ...up.slice(0, 7)];
  const c = new THREE.CatmullRomCurve3(pts.map(([y, z]) => new THREE.Vector3(0, y, z)), false, 'centripetal'), n = 600, P = c.getSpacedPoints(n), L = c.getLength();
  return (u, d) => { const f = Math.min(n - 1.001, Math.max(1, (u / L + 0.5) * n)), i = Math.floor(f), a = P[i], b = P[i + 1], k = f - i, w = 12, s = P[Math.max(0, i - w)], e = P[Math.min(n, i + 1 + w)], l = Math.hypot(e.y - s.y, e.z - s.z); return [a.y + (b.y - a.y) * k - (e.z - s.z) / l * d, a.z + (b.z - a.z) * k + (e.y - s.y) / l * d]; };
}
/** A bar along the curve from u0 to u1, between two depths, anticlockwise seen from +x. round: which ends are round. */
function bar(at, u0, u1, over, under, round = [false, false], n = 26) {
  const m = (over + under) / 2, r = (under - over) / 2, pts = [], end = (u, s) => { for (let i = 1; i < 10; i++) { const t = (-90 + 18 * i) * DEG; pts.push(at(u + s * r * Math.cos(t), m + s * r * Math.sin(t))); } };
  for (let i = 0; i <= n; i++) pts.push(at(u0 + (u1 - u0) * i / n, over)); if (round[1]) end(u1, 1);
  for (let i = n; i >= 0; i--) pts.push(at(u0 + (u1 - u0) * i / n, under)); if (round[0]) end(u0, -1);
  return pts;
}
/** That bar as a solid with eased edges from x0 to x1. Its wrist side is brushed, or all of it. */
function beam(K, poly, at, x0, x1, { r = 0.14, all = false } = {}) {
  const cols = pebbleCols(x0, x1, 1, { sag: 0.01, flank: 0, r }).filter((c) => !c.t);
  carry(K, { section: () => poly, cols: () => cols, line: null, side: all ? SATIN : POLISHED, matOf: (n, j) => (all || (n[1] > 0.5 && Math.abs(cols[j].a) < 0.9) ? SATIN : POLISHED) });
}

export function buildClasp({ metals, model, F, report } = {}) {
  const S = solveBand(), group = new THREE.Group(), mats = finishes(metals, model, F), at = curveOf(S), last = S.centre[BAND.segments - 1]; group.name = 'clasp';
  // the half links at the seam, square there; their edges tighten towards it
  const half = new Skin(), poly = outline(BAND.head - SEAM, BAND.endOuter, { cut: 0 }), tight = (end) => (_, [y]) => 1 - 0.7 * smooth(end - 0.4, end - 0.05, y);
  for (const s of [1, -1]) {
    pebble(half, poly, [0, BAND.head - SEAM, 0.02], X0, X1, s, { lean: (y) => 3 * DEG * (1 - Math.min(1, Math.max(0, y / BAND.head))), soft: tight(BAND.head - SEAM) });     // [R] their far ends lean 3 degrees
    turned(half, DARK, [[MARK.r + 0.035, -0.1], [MARK.r + 0.03, 0.004], [MARK.r - 0.01, 0.004]], s * X1, BAND.head - MARK.back, MARK.z, s);
    turned(half, POLISHED, [[MARK.r - 0.005, -0.05], [MARK.r - 0.015, 0.006], [0.2, 0.012], [0.001, 0.014]], s * X1, BAND.head - MARK.back, MARK.z, s);
  }
  prism(half, DARK, [[-0.2, -0.8], [BAND.head - SEAM - 0.1, -0.8], [BAND.head - SEAM - 0.1, 0.9], [-0.2, 0.9]], -X1 + 0.5, X1 - 0.5);                                                 // behind the seam and between the rows
  prism(half, DARK, [[BAND.head - 0.4, -1.35], [BAND.head, -1.35], [BAND.head, 1.4], [BAND.head - 0.4, 1.4]], -X1 + 0.12, X1 - 0.12);
  links(group, half, mats, [0, 1].map((h) => placer(S.head.A, S.head.heading, h)), 'clasp, half links');
  // the last centre piece, from the last link's pin to the seam
  const [y0, z0] = last.A, len = Math.hypot(y0, S.seam[1] - z0), way = Math.atan2(S.seam[1] - z0, -y0), off = way + Math.PI, mid = new Skin(), end = len - SEAM, m = outline(end, BAND.endCentre, { cut: -off });
  centre(mid, () => m, [0, end - 1.2, 0.02], HALF, { ...LOBES, soft: tight(end), seam: end });
  joint(mid, BAND.linkB, -X1 + 0.4, X1 - 0.4, { turn: last.heading - way });
  links(group, mid, mats, [0, 1].map((h) => placer(last.A, way, h)), 'clasp, centre pieces');
  // the bow: two rails and a floor, and at each end a block that holds the hinge pin
  const K = new Skin(), pin = (BOW.over + BOW.under) / 2, rail = bar(at, -REST, REST, BOW.over, BOW.under, [false, false], 40);
  beam(K, bar(at, -HINGE + 0.8, HINGE - 0.8, BOW.floor, BOW.under - 0.15, [false, false], 40), at, -BOW.wall + 0.4, BOW.wall - 0.4);
  for (const s of [1, -1]) beam(K, rail, at, ...(s > 0 ? [BOW.wall - BOW.thick, BOW.wall] : [-BOW.wall, -BOW.wall + BOW.thick]));
  for (const e of [1, -1]) {
    const [py, pz] = at(e * HINGE, pin), block = bar(at, ...(e > 0 ? [REST - 0.4, HINGE] : [-HINGE, -REST + 0.4]), BOW.over + 0.02, BOW.under - 0.01, [e < 0, e > 0], 6);
    for (const s of [1, -1]) {
      beam(K, block, at, ...(s > 0 ? [BOW.block - 0.7, BOW.block] : [-BOW.block, -BOW.block + 0.7]), { r: 0.1, all: true });
      turned(K, DARK, [[0.4, 0.004], [0.001, 0.004]], s * BOW.block, py, pz, s);
      turned(K, POLISHED, Array.from({ length: 9 }, (_, i) => { const t = i / 8 * 90 * DEG; return [0.33 * Math.cos(t) + 1e-4, 0.2 * Math.sin(t)]; }), s * BOW.block, py, pz, s);   // the pin's ball
    }
    // the blade: its knuckle on the pin, itself in the bow, and the foot that carries the half links
    const to = (u) => (e > 0 ? [Math.min(...u), Math.max(...u)] : [-Math.max(...u), -Math.min(...u)]), x = BOW.wall - BOW.thick - 0.1;
    beam(K, bar(at, ...to([1.5, HINGE]), 1.76, 2.24, [e < 0, e > 0], 30), at, -x, x, { r: 0.08 });
    beam(K, bar(at, ...to([1.5, 2.9]), 1.1, 2.1, [false, false], 4), at, -2.4, 2.4, { r: 0.08 });
    // the catch: a hook on the bow's floor, through a slot in the foot
    for (const s of [1, -1]) prism(K, SATIN, bar(at, ...to([0.35, 0.75]), 1.75, 2.4, [false, false], 2), s * 1.6 - 0.5, s * 1.6 + 0.5);
  }
  const { g, used } = K.build(); const bow = new THREE.Mesh(g, used.map((k) => mats[k])); bow.name = 'clasp, bow and blades'; group.add(bow);
  // the bow may not run into the links above it
  const under = [...S.outer.slice(-3).map((l) => place(outline(BAND.linkA, BAND.endOuter), l.A, l.heading)), ...S.centre.slice(-3).map((l) => place(outline(BAND.linkB, BAND.endCentre), l.A, l.heading))].flat(), top = Array.from({ length: 121 }, (_, i) => at(i / 120 * HINGE, BOW.over));
  let air = 9; for (const [y, z] of under) if (y >= 0 && y < 14) { let k = 0; while (k < 119 && top[k + 1][0] < y) k++; const [a, b] = [top[k], top[k + 1]]; air = Math.min(air, a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0] || 1) - z); }
  if (report) { report.clasp = { air: +air.toFixed(3) }; if (!(air > 0.01)) (report.warnings ||= []).push(`clasp: the bow comes within ${air.toFixed(3)} of the links`); }
  return { group };
}
export default { buildClasp };
