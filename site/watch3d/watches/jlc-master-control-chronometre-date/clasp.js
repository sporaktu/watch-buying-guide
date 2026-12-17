// The hidden butterfly clasp ("integrated double folding buckle") under the seam of the bracelet, built closed.
//
// Who builds what. This file: the one centre block on the seam (band.js's layout block with seam: true) with the JL
// emblem sunk into it, the pin through the seam, the bridge under it with its catch, the two folding blades with
// their hinge knuckles and pins, the pivots and carriers at the blades' far ends, and the push button on each flank.
// bracelet.js: every other piece of both halves (outer links, prisms, the other centre blocks, plates, screws, end
// pieces), including the outer links and prisms of the head segments that lie over the clasp.
//
// From outside the bracelet's pattern runs on unbroken: only the emblem and the two buttons say where it opens.
// Underneath, in order from the links towards the wrist: the links' undersides with their retention plates; then the
// two blades lying flat, each hinged on the bridge at the middle and pivoting at its far end on a carrier under the
// last articulated joint; the bridge and its catch stand a little prouder still.
//
// ESTIMATED: nobody has a square-on picture of this clasp. The emblem's place and size come from Monochrome's
// picture of the closed clasp (about 4.4 mm across the arms on a 10 mm row); the blades' length (about 10 mm), the
// bridge between them (about 2.6 mm) and the long slit ending in a round hole in each blade from JLC's picture of
// the clasp open. Every thickness, the knuckles, the carriers, the catch and the buttons' size are this file's own
// estimates (CLASP below). The "winter/summer" fine adjustment is left out: no picture shows how it works.
//
// Frame: x across the bracelet, y along it (towards the 12 o'clock half), z out of the bracelet's top, origin on the
// seam's pin. The group turns that over (half a turn about y) so that "out" points away from the wrist, at -z of the
// watch. Loads and builds in node.
import * as THREE from '../../vendor/three.module.js';
import { insetPoly } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, rowsAt, solveBand } from './band.js';
import { emblemOutline } from './emblem.js';
import { LINK, newKit, tri, cap, stack, box, cylX, kitMeshes, blockSolid } from './bracelet.js';

export const CLASP = {
  emblemWidth: 4.4,     // across the emblem's arms
  bridgeHalfX: 5.0,     // the bridge: half its width...
  bridgeHalfY: 1.0,     // ...half its length (its hinge lugs reach on to the hinges)...
  bridgeIn: 1.5,        // ...and from this far below the pin line (inside the links)...
  bridgeOut: 2.75,      // ...to this far below it
  hingeY: 1.55,         // the blades' hinges: this far either side of the seam...
  hingeDepth: 2.3,      // ...this far below the pin line...
  knuckleR: 0.5,
  bladeHalfX: 5.8,
  bladeEnd: 11.45,      // the blades' far ends (their pivots are at pivotY)
  pivotY: 11.5,
  bladeIn: 2.0,         // a blade lies from this far below the pin line...
  bladeOut: 2.55,       // ...to this
  bladeEdge: 0.1,       // its polished edge
  slit: [3.3, 8.4],     // the slit along the middle of a blade, from and to (from the seam)
  slitHalf: 0.3,
  slitHoleR: 0.55,
  buttonHalfY: 0.75,    // a push button on the flank: half its length along the bracelet...
  buttonZ: [-0.8, 0.3], // ...its height on the flank...
  buttonProud: 0.4,     // ...and how far it stands out
};

const BR = (s = 1, g = 'y') => ({ m: 'brushed', s, g });
const PO = (s = 1) => ({ m: 'polished', s });
const HIDDEN = BR(0.05);

/**
 * A plate seen from the wrist side: poly is its outline ([x, y], anticlockwise seen from the bracelet's top), from
 * hIn to hOut below the pin line, with a chamfer ch round its wrist-side edge. holes go right through.
 */
function slab(K, poly, hIn, hOut, ch, face, edge, wall, holes = []) {
  const flip = (r) => r.map(p => [p[0], -p[1]]).reverse();   // turned over about x: still anticlockwise from outside
  const map = (p) => [p[0], -p[1], -p[2]];
  const ring = flip(poly), at = (r, h) => r.map(p => [p[0], p[1], h]);
  const top = at(insetPoly(ring, ch), hOut);
  stack(K, [top, at(ring, hOut - ch), at(ring, hIn)], [edge, wall], holes.length ? null : face, BR(0.35), map);
  if (!holes.length) return;
  const hs = holes.map(flip);
  cap(K, top, true, face, map, hs.map(h => at(h, hOut)));
  for (const h of hs) {
    const A = at(h, hOut).map(map), B = at(h, hIn).map(map);
    for (let i = 0; i < h.length; i++) {
      const j = (i + 1) % h.length;
      tri(K.brushed, B[j], B[i], A[i], 0.4); tri(K.brushed, B[j], A[i], A[j], 0.4);
    }
  }
}

const turned = (poly) => poly.map(p => [-p[0], -p[1]]);   // half a turn about the seam: the other blade

export async function buildClasp({ M, F = {}, renderer = null, frozen = false, report = null } = {}) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const failures = [];
  let solved = null;
  try { solved = solveBand(); } catch (e) { failures.push(String((e && e.message) || e)); }
  if (report) report.clasp = { estimated: true, failures };
  if (!solved) { reportLoop(report, 'clasp', failures); return { group }; }
  const B = BAND, C = CLASP, { layout } = solved;
  const seam = layout.blocks.find(b => b.seam);
  if (!seam) { failures.push('the layout has no block on the seam'); reportLoop(report, 'clasp', failures); return { group }; }

  // --- checks ---
  if (Math.abs(seam.pin[0]) > 0.01) failures.push(`the seam is ${seam.pin[0].toFixed(3)} mm off the centre line`);
  const heads = layout.segments.filter(s => s.head);
  if (heads.some(s => Math.abs(s.heading + Math.PI) > 1e-6)) failures.push('the links over the clasp do not lie level');
  if (heads.length * B.pitch < C.pivotY + C.knuckleR - 0.3) failures.push('the blades are longer than the level part of the bracelet');
  const under = B.thicknessDown + LINK.plateProud + 0.07;   // the retention plates and their screw heads
  if (C.bladeIn < under + 0.05) failures.push('the blades lie inside the retention plates');
  if (C.hingeDepth - C.knuckleR < under - 0.1) failures.push('the hinge knuckles lie inside the links');
  const flank = seam.w / 2;
  if (C.bladeHalfX > flank - 0.5) failures.push('the blades are as wide as the bracelet');

  const K = newKit();
  // --- the seam's centre block, with the emblem sunk into its top, and the pin through the seam ---
  blockSolid(K, B, emblemOutline(C.emblemWidth));
  cylX(K.brushed, -flank + 0.45, flank - 0.45, 0, 0, LINK.pinR, 0.22, 12);
  const c = B.rowCentre / 2;
  box(K, -c + 0.5, c - 0.5, -B.blockLen / 2 + 0.3, B.blockLen / 2 - 0.3, -0.3, 0.3, HIDDEN);

  // --- the bridge under the seam: a body, a hinge lug towards each blade, a wing out to each button, the catch ---
  const rectP = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  slab(K, rectP(-C.bridgeHalfX, C.bridgeHalfX, -C.bridgeHalfY, C.bridgeHalfY), C.bridgeIn, C.bridgeOut, 0.12, BR(1, 'x'), PO(), BR(0.8, 'x'));
  slab(K, rectP(-1.2, 1.2, -0.38, 0.38), C.bridgeOut - 0.05, C.bridgeOut + 0.22, 0.08, PO(), PO(), PO(0.8));   // the catch
  for (const s of [-1, 1]) {
    slab(K, rectP(-2.0, 2.0, s > 0 ? C.bridgeHalfY - 0.05 : -C.hingeY, s > 0 ? C.hingeY : -C.bridgeHalfY + 0.05), C.bridgeIn, C.hingeDepth + 0.3, 0.06, BR(1, 'x'), PO(), BR(0.8, 'x'));
    slab(K, rectP(s > 0 ? C.bridgeHalfX - 0.1 : -flank + 0.1, s > 0 ? flank - 0.1 : -C.bridgeHalfX + 0.1, -0.6, 0.6), C.bridgeIn, 2.3, 0.06, BR(0.9, 'x'), PO(), BR(0.7, 'x'));
    box(K, Math.min(s * (flank - 0.9), s * (flank - 0.05)), Math.max(s * (flank - 0.9), s * (flank - 0.05)), -0.5, 0.5, -1.6, 0.1, HIDDEN);   // the button's stem
  }

  // --- the two blades ---
  const hx = C.bladeHalfX, y0 = C.hingeY + 0.05, y1 = C.bladeEnd;
  const blade = [[-hx, y0], [-2.15, y0], [-2.15, 2.25], [2.15, 2.25], [2.15, y0], [hx, y0],
    [hx, y1], [2.95, y1], [2.95, 10.75], [-2.95, 10.75], [-2.95, y1], [-hx, y1]];
  const key = [[-C.slitHalf, C.slit[0]], [C.slitHalf, C.slit[0]]];   // the slit and the round hole at its far end
  const a0 = Math.asin(C.slitHalf / C.slitHoleR), N = 14;
  for (let i = 0; i <= N; i++) { const t = -Math.PI / 2 + a0 + (2 * Math.PI - 2 * a0) * i / N; key.push([C.slitHoleR * Math.cos(t), C.slit[1] + C.slitHoleR * Math.sin(t)]); }
  for (const s of [1, -1]) {
    const o = s > 0 ? (p) => p : turned;
    slab(K, o(blade), C.bladeIn, C.bladeOut, C.bladeEdge, BR(1), PO(), PO(0.85), [o(key)]);
    // hinge on the bridge: the blade's two knuckles, the bridge's one, and the pin through them
    const yh = s * C.hingeY, yp = s * C.pivotY, z = -C.hingeDepth, r = C.knuckleR;
    cylX(K.brushed, -hx + 0.1, -2.2, yh, z, r, 1); cylX(K.brushed, 2.2, hx - 0.1, yh, z, r, 1);
    cylX(K.brushed, -2.0, 2.0, yh, z, r, 0.92);
    cylX(K.brushed, -hx - 0.05, hx + 0.05, yh, z, 0.24, 0.3, 10);
    cylX(K.polished, -hx - 0.12, hx + 0.12, yh, z, 0.2, 1, 10);
    // far pivot, on a carrier that comes down from the links at the last articulated joint
    cylX(K.brushed, -hx + 0.1, -3.0, yp, z, r, 1); cylX(K.brushed, 3.0, hx - 0.1, yp, z, r, 1);
    cylX(K.brushed, -2.8, 2.8, yp, z, r, 0.92);
    cylX(K.brushed, -hx - 0.05, hx + 0.05, yp, z, 0.24, 0.3, 10);
    cylX(K.polished, -hx - 0.12, hx + 0.12, yp, z, 0.2, 1, 10);
    slab(K, rectP(-2.8, 2.8, Math.min(s * 11.0, s * 12.3), Math.max(s * 11.0, s * 12.3)), B.thicknessDown - 0.3, C.hingeDepth, 0.06, BR(1, 'x'), PO(), BR(0.8, 'x'));
  }

  // --- a push button on each flank, at the seam ---
  const bz0 = C.buttonZ[0], bz1 = C.buttonZ[1], bh = (bz1 - bz0) / 2, bl = C.buttonHalfY, btn = [];
  for (let i = 0; i <= 8; i++) { const t = -Math.PI / 2 + Math.PI * i / 8; btn.push([bl - bh + bh * Math.cos(t), bh * Math.sin(t)]); }
  for (let i = 0; i <= 8; i++) { const t = Math.PI / 2 + Math.PI * i / 8; btn.push([-bl + bh + bh * Math.cos(t), bh * Math.sin(t)]); }
  const zc = (bz0 + bz1) / 2, at = (r, h) => r.map(p => [p[0], p[1], h]);
  for (const s of [1, -1]) {
    const map = s > 0 ? (p) => [flank + p[2], p[0], zc + p[1]] : (p) => [-flank - p[2], -p[0], zc + p[1]];
    stack(K, [at(insetPoly(btn, 0.12), C.buttonProud), at(btn, C.buttonProud - 0.12), at(btn, -0.1)], [PO(), PO(0.8)], BR(1), null, map);
  }

  for (const m of kitMeshes(K, M, 'clasp')) group.add(m);
  // out of the bracelet's top is away from the wrist here: -z of the watch
  group.position.set(0, seam.pin[0], seam.pin[1]);
  group.rotation.y = Math.PI;
  const triangles = (K.brushed.p.length + K.polished.p.length) / 9;
  if (report) Object.assign(report.clasp, { seam: seam.pin, triangles, drawCalls: group.children.length, standsBelowLinks: +(C.bridgeOut + 0.22 - B.thicknessDown).toFixed(2), winterSummerStep: 'left out: no picture shows it' });
  reportLoop(report, 'clasp', failures);
  return { group };
}
