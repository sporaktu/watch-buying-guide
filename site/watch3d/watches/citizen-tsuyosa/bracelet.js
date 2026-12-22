// The Tsuyosa's bracelet: end links and seventeen links of three half-moons, on the loop band.js solves. The clasp and the two pieces
// that run into it are clasp.js. Not async, and nothing is painted: tools/watch3d-loopcheck.mjs runs it in node with no materials.
import * as THREE from '../../vendor/three.module.js';
import { normals2, insetPoly2, polyGap } from '../../kit/link.js';
import { BAND, DEG, solveBand, moon, outerY, centreY, place } from './band.js';
import { D, underAt, topAt } from './dims.js';
import { mesher, bar, dark, gapBar, openness, turned, lit, shared } from './links.js';
import { addEndLink, CROWN, END } from './endlink.js';

export const BRACELET = BAND;   // the written figures, for the loop check

export const HALF = BAND.centreW / 2, HAIR = 0.09;                // HAIR: the radius of an edge beside the hairline between two rows [R]
export const FLAT = [5, 13];                                         // moon()'s points on the flat wrist side, corner to corner
export const smoothMoon = (y) => moon(y, BAND, { n: 20 });
// [R] pins on the crown side, by link: plain ends, and slotted screws by the clasp (NJ0151-53X_Profile). No picture shows the other
// side: it is left plain.
const PINS = [{ 0: 'pin', 7: 'pin', 8: 'pin' }, { 0: 'pin', 6: 'screw', 7: 'screw' }];

/** A link's own frame on the loop: side 0 the 12 o'clock half, side 1 the 6, half a turn round. */
export const frame = (at, heading, side) => new THREE.Matrix4().makeRotationZ(side * Math.PI)
  .multiply(new THREE.Matrix4().makeTranslation(0, at[0], at[1])).multiply(new THREE.Matrix4().makeRotationX(heading));
/** Dark pieces behind every seam, in the half's own (y, z) plane, so that no daylight shows between rows or links. */
export const GAP_IN = 0.75, GAP_Z = -0.45;                           // where a gap's filler is let into each neighbour: this far from its end, this far under the pins
export function closeRow(K, prev, next, x0, x1, how) {               // prev, next: { at, heading, y } of two neighbours in one row
  gapBar(K, place([[prev.y + BAND.piece - GAP_IN, GAP_Z]], prev.at, prev.heading)[0], place([[next.y + GAP_IN, GAP_Z]], next.at, next.heading)[0], x0, x1, how);
}
export function closeHair(K, P, Q) {                                 // P, Q: placed profiles of two pieces side by side
  const core = shared(insetPoly2(P, 0.16), insetPoly2(Q, 0.16));
  dark(K, core, HALF - 0.2, HALF + 0.26, false); dark(K, core, -HALF - 0.26, -HALF + 0.2, false);
}

export function buildBracelet({ F = {}, report }) {
  const group = new THREE.Group(), L = solveBand(BRACELET);
  report.bracelet = L.summary;
  const warn = (t) => (report.warnings = report.warnings || []).push(`bracelet: ${t}`);
  L.failures.forEach(warn);

  const K = mesher(), outer = smoothMoon(outerY()), centre = smoothMoon(centreY()), nO = normals2(outer), nC = normals2(centre);
  const XL = 10.8, under = [17.5, 18.5, 19.5, 20.5, D.footY1].map(y => [y, underAt(XL, y)]);       // [E] the lug cut through near its flank, where its foot is lowest
  const lug = [...under, [D.lugY, D.tipZ], [D.fallY, topAt(D.fallY)], [17.5, D.topZ]];
  for (const [H, side] of [[L.A, 0], [L.B, 1]]) {
    const O = H.links.map(l => place(outer, l.at, l.heading)), C = H.links.map(l => place(centre, l.at, l.heading));
    const air = [polyGap(O[0], lug), polyGap(C[0], END)];
    if (air[0] < 0.02) warn(`the first link comes within ${air[0].toFixed(3)} of the lug on the ${side ? 6 : 12} side`);
    if (air[1] < 0.12) warn(`the first centre piece comes within ${air[1].toFixed(3)} of the end link on the ${side ? 6 : 12} side`);
    report.bracelet.air = [...(report.bracelet.air || []), ...air.map(v => +v.toFixed(3))];
    K.set(frame([0, 0], 0, side));
    addEndLink(K);
    H.links.forEach((l, k) => {
      const near = (row, first) => [k ? row[k - 1] : first, row[k + 1]].filter(Boolean);
      const lo = lit(openness(O[k], turned(nO, l.heading), near(O, lug)), 0.1);
      const lc = lit(openness(C[k], turned(nC, l.heading), near(C, END)), 0.16);
      const w = (y) => (l.w0 + (l.w1 - l.w0) * y / BAND.pitch) / 2, kind = PINS[side][k], hole = kind ? { y: 0, z: 0, kind } : null;
      K.set(frame(l.at, l.heading, side));
      const row = { top: 'brushedAO', flat: FLAT, shade: lo, crown: 0.015, nTop: 3 }, flank = { r: BAND.edge, out: true }, hid = { r: HAIR }, x = HALF + BAND.hair;
      bar(K, outer, () => x, w, { ...row, a: hid, b: { ...flank, hole: side ? null : hole } });       // the crown is on +x: local +x on the 12 half...
      bar(K, outer, (y) => -w(y), () => -x, { ...row, a: { ...flank, hole: side ? hole : null }, b: hid });   // ...and -x on the 6 half, turned round
      bar(K, centre, () => -HALF, () => HALF, { top: 'polishedAO', under: 'brushedAO', flat: FLAT, shade: lc, crown: CROWN, nTop: 6, a: hid, b: hid });

      K.set(frame([0, 0], 0, side));
      closeHair(K, O[k], C[k]);
      if (k) {
        closeHair(K, O[k], C[k - 1]);
        const gap = (y, ...rest) => closeRow(K, { ...H.links[k - 1], y }, { ...l, y }, ...rest), from = HALF + 0.1, to = l.w0 / 2 - 0.8;
        gap(centreY(), -HALF + 0.05, HALF - 0.05, { mirror: true });
        gap(outerY(), from, to); gap(outerY(), -to, -from);
      } else {
        closeHair(K, O[0], END);
        const tip = [l.at[0] + 0.45 * Math.cos(-70 * DEG), l.at[1] + 0.45 * Math.sin(-70 * DEG)], next = place([[centreY() + GAP_IN, GAP_Z]], l.at, l.heading)[0];
        gapBar(K, tip, next, -HALF + 0.05, HALF - 0.05, { mirror: true });
      }
    });
  }
  for (const m of K.meshes(F, 'links')) group.add(m);
  return { group };
}
