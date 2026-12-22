// The folding clasp, closed, level under the wrist: two blocks that meet at the seam, the AP badge across it, a pusher on
// each side, and folded inside them the frame (a centre plate with two curved rails each way) with a blade between each
// pair of rails, hinged at the rails' ends. Shapes: links.js. Letters: ap-letters.js. Runs in node.
//
// Two frames. Outside (blocks, badge): x as the watch's, y towards 6 o'clock, z away from the wrist, so the badge is drawn
// upright and reads from outside with its tops towards 6. Inside (frame, blades, pushers): x, y as the watch's, z up from
// the seam's own height towards the case back.
import * as THREE from '../../vendor/three.module.js';
import { placed, polyGap } from '../../kit/link.js';
import { roundPoly } from '../../kit/geo.js';
import { D } from './dims.js';
import { BAND, bandThick, bandBevel, solveBand } from './band.js';
import { LINK, notchesAt, notchFloors } from './bracelet.js';
import { MONOGRAM, WORDMARK, WORDMARK_W } from './ap-letters.js';
import { Pieces, bare, darkBox, laid, lerp, meshes, pinEnd, plate, plateProfile, pushed, rod, slab, walls } from './links.js';

// [R] read off press/steel-bracelet-links-timeandtide-1.jpg (outside, 63.6 px/mm), press/steel-bracelet-side-monochrome-1.jpg
// (side) and ap/steel-bracelet-laid-clasp-ap-1.jpg (inside); [E] estimate.
export const CLASP = {
  seam: 0.12,                    // [R] half the slit between the blocks
  badgeX: 8.9, badgeY: 8.0,      // [R]
  badgeUp: 0.28, badgeBevel: 0.38, badgeDrop: 0.36, badgeAir: 0.1, // [E] height over the blocks; [R] bevel, dark line
  letters: 6.05, cut: 0.22,      // [R] height of the AP; [E] its depth
  arcZ: 32.33, arcR: 30.2,       // [R] the rails' middle line: its centre above the seam, its radius
  hingeY: 16.9, rail: 1.17,      // [R] hinge pins 33.8 apart; half the rails' thickness
  railX0: 4.75, railX1: 7.4,     // [R] the rails, across
  bladeX: 4.6, bladeIn: -0.3, bladeOut: 0.8, // [R] the blades between them; their faces, from the middle line (1.1 thick)
  plateY: 3.65, plateZ0: 1.17, plateZ1: 4.4, // [R] the centre plate
  slotL: 5.5, slotW: 1.5,        // [R]
  pushY: 3.6, pushZ0: 0.65, pushZ1: 2.95, pushX0: 7.92, pushX1: 9.4, // [R]
  sand: 1.5,                     // [R] grain of the sunk letters 0.04, that many times finer than the case's 0.06
  nameW: 9.6, nameY: 9.55,       // [R] AUDEMARS PIGUET on the blade: length, and where its middle is
};
const C = CLASP;

/** A point on a curve about the rails' centre, `out` further out than their middle line, at y. */
const onArc = (y, out) => { const r = C.arcR + out; return [y, C.arcZ - Math.sqrt(r * r - y * y)]; };
const steps = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(lerp(a, b, i / n)));

/** The rails' side view on the +y side, as runs for pushed(): underside, round end, wrist side with its rise to the plate. */
function railRuns() {
  const a = Math.asin(C.hingeY / C.arcR), [hy, hz] = onArc(C.hingeY, 0), y0 = C.plateY - 0.3;
  const under = steps(Math.asin(y0 / (C.arcR + C.rail)), a, 28, t => [(C.arcR + C.rail) * Math.sin(t), C.arcZ - (C.arcR + C.rail) * Math.cos(t)]);
  const end = steps(a - Math.PI / 2, a + Math.PI / 2, 14, t => [hy + C.rail * Math.cos(t), hz + C.rail * Math.sin(t)]);
  const top = steps(a, Math.asin(y0 / (C.arcR - C.rail)), 36, t => {
    const y = (C.arcR - C.rail) * Math.sin(t), z = C.arcZ - (C.arcR - C.rail) * Math.cos(t), q = Math.min(1, Math.max(0, (6 - y) / (6 - y0)));
    return [y, lerp(z, C.plateZ1 - 0.15, q * q * (3 - 2 * q))];
  });
  return [under, end, top, [top[top.length - 1], under[0]]];
}

function blocks(K, L) {
  const len = BAND.head, s = BAND.segments * BAND.pitch, h = bandThick(s) / 2, half = () => BAND.widthClasp / 2;
  const badge = { x: 0, w: C.badgeX + 2 * C.badgeAir, depth: C.badgeY / 2 + C.badgeAir, arc: 0 };
  for (const side of [1, -1]) {
    K.at = laid(L.headHeading, L.pins[BAND.segments], side);
    // pin ends as on the side photograph: by the seam on both blocks, and at the outer end of the 6 o'clock one
    const pins = [{ y: len - C.seam - LINK.pinIn, r: LINK.pinR, slot: 0.9 * side }];
    if (side < 0) pins.push({ y: BAND.slit / 2 + LINK.pinIn, r: LINK.pinR, slot: 2.2 });
    plate(K, {
      yA: BAND.slit / 2, yB: len - C.seam, h, rA: LINK.roundLug, rB: LINK.roundFar, ri: LINK.roundIn, half,
      bevel: bandBevel(s), drop: BAND.bevelDrop, length: len, s, off: side > 0 ? 2.3 : 6.1,
      notchA: notchesAt(BAND.segments), notchB: [badge], pins,
    });
    notchFloors(K, notchesAt(BAND.segments), 0, 1);
  }
  return h;
}

/** A flat list x, y, x, y ... of ap-letters.js as points, scaled. */
const loopOf = (l, k, dy) => Array.from({ length: l.length / 2 }, (_, i) => [l[2 * i] * k, l[2 * i + 1] * k + dy]);

function badge(K, seamZ, h) {
  K.at = laid(-Math.PI, [0, seamZ]);
  const x = C.badgeX / 2, y = C.badgeY / 2, top = h + C.badgeUp, uv = p => [p[1] + 4, p[0] + 3];
  const outline = roundPoly([[-x, -y], [x, -y], [x, y], [-x, y]], 0, 1);
  const face = slab(K, { outline, z0: -h + 0.06, edge: [[0, top - C.badgeDrop], [C.badgeBevel, top]], bin: null, under: 'brushed', uv });
  // the face is what the letters leave of it; their islands stand at its height; the ground is matt
  const at = (z) => p => [p[0], p[1], z];
  for (const shape of MONOGRAM) {
    const [out, ...isles] = shape.map(l => loopOf(l, C.letters, -C.letters / 2));
    K.face('brushed', face.map(at(top)), [0, 0, 1], uv, { holes: [out.map(at(top))] });
    for (const i of isles) { K.face('brushed', i.map(at(top)), [0, 0, 1], uv); walls(K, i, top - C.cut, top, 1, 0.55); }
    walls(K, out, top - C.cut, top, -1, 0.55);
    K.face('blasted', out.map(at(top - C.cut)), [0, 0, 1], uv, { holes: isles.map(i => i.map(at(top - C.cut))) });
  }
  // dark under the line round it and in the seam
  darkBox(K, -x - 0.35, x + 0.35, -y - 0.35, y + 0.35, -0.35, 0.1);
  for (const d of [-1, 1]) darkBox(K, ...[d * (x - 0.2), d * (BAND.widthClasp / 2 - 0.25)].sort((a, b) => a - b), -0.6, 0.6, -0.45, 0.2);
}

function frame(K, seamZ) {
  const runs = railRuns(), [hy, hz] = onArc(C.hingeY, 0);
  for (const side of [1, -1]) {
    K.at = laid(0, [0, seamZ], side);
    const hole = Array.from({ length: 24 }, (_, i) => [hy + 0.42 * Math.cos(i * Math.PI / 12), hz + 0.42 * Math.sin(i * Math.PI / 12)]);
    for (const e of [1, -1]) {
      const [x0, x1] = [e * C.railX0, e * C.railX1].sort((a, b) => a - b);
      pushed(K, runs, x0, x1, { off: 2 * e, holes: [hole] });
      pinEnd(K, e, C.railX1, hy, hz, 0.42, null, hole.map(p => [e * C.railX1, ...p]), 0.12);
    }
    // the blade: from the barrel on the hinge back to the middle, under the plate
    const t0 = Math.asin((C.plateY - 0.6) / C.arcR), t1 = Math.asin(C.hingeY / C.arcR);
    const arc = (out, a, b) => steps(a, b, 30, t => [(C.arcR + out) * Math.sin(t), C.arcZ - (C.arcR + out) * Math.cos(t)]);
    const lower = arc(C.bladeOut, t0, t1), upper = arc(C.bladeIn, t1, t0);
    pushed(K, [lower, [lower[lower.length - 1], upper[0]], upper, [upper[upper.length - 1], lower[0]]], -C.bladeX, C.bladeX, { off: 4 });
    rod(K, 'brushed', -C.bladeX, C.bladeX, hy, hz, C.rail - 0.01, { n: 36 });
    rod(K, 'dark', -C.railX1 + 0.4, C.railX1 - 0.4, hy, hz, 0.4, { caps: false });
  }
  // the centre plate, its slot and what shows in it
  K.at = laid(0, [0, seamZ]);
  const X = C.railX1, Y = C.plateY, uv = p => [p[1], p[0] + 1];
  const outline = [[-X, -Y], [X, -Y], [X, Y], [-X, Y]], slot = roundPoly([[-C.slotW / 2, -C.slotL / 2], [C.slotW / 2, -C.slotL / 2], [C.slotW / 2, C.slotL / 2], [-C.slotW / 2, C.slotL / 2]], C.slotW / 2 - 0.01, 8);
  const face = slab(K, { outline, z0: C.plateZ0, edge: [[0, C.plateZ1 - 0.14], [0.14, C.plateZ1]], bin: null, side: 'brushed', under: 'dark', uv });
  const z = C.plateZ1;
  K.face('brushed', face.map(p => [...p, z]), [0, 0, 1], uv, { holes: [slot.map(p => [...p, z])] });
  walls(K, slot, z - 1.3, z, -1, 0.75);
  K.face('dark', slot.map(p => [...p, z - 1.3]), [0, 0, 1], uv);
  K.grid('polished', 9, 2, (i, j) => { // the catch: a bright bar along the slot
    const a = Math.PI * i / 8;
    return { p: [0.42 * Math.cos(a), (j ? 1 : -1) * 2.3, z - 1.25 + 0.42 * Math.sin(a)], n: [Math.cos(a), 0, Math.sin(a)], uv: [0, 0], g: 0.8 };
  });
}

function pushers(K, seamZ) {
  const zm = (C.pushZ0 + C.pushZ1) / 2, hz = (C.pushZ1 - C.pushZ0) / 2, y = C.pushY, r = 0.28;
  const outline = roundPoly([[-y, -hz], [y, -hz], [y, hz], [-y, hz]], 0.45, 6);
  const edge = [[0, C.pushX1 - r], ...[1, 2, 3, 4].map(i => { const a = i * Math.PI / 8; return [r * (1 - Math.cos(a)), C.pushX1 - r + r * Math.sin(a)]; })];
  for (const side of [1, -1]) { // drawn lying on its back: its own z is the way out of the clasp
    K.at = (a, b, c, w) => [side * c, side * a, b + w * (seamZ + zm)];
    slab(K, { outline, z0: C.pushX0, edge, round: true, bin: 'polished', under: 'dark', uv: p => [p[0], p[1]] });
  }
  K.at = laid(0, [0, seamZ]);
  for (const d of [-1, 1]) darkBox(K, ...[d * (C.railX1 - 0.2), d * (C.pushX0 + 0.1)].sort((a, b) => a - b), -3.1, 3.1, C.plateZ0 + 0.1, C.pushZ1 - 0.3);
}

/** AUDEMARS PIGUET on the 12 o'clock blade's wrist side: read with 3 o'clock up, from the hinge to the middle. */
function engraving(K, seamZ) {
  K.at = laid(0, [0, seamZ]);
  const k = C.nameW / WORDMARK_W, r = C.arcR + C.bladeIn - 0.02, mid = Math.asin(C.nameY / r);
  for (const shape of WORDMARK) {
    const [loop, ...holes] = shape.map(l => loopOf(l, k, -k / 2)), all = [loop, ...holes].flat();
    const id = all.map(([tx, ty]) => {
      const t = mid - tx / r;
      return K.vert('blasted', [ty, r * Math.sin(t), C.arcZ - r * Math.cos(t)], [0, -Math.sin(t), Math.cos(t)], [tx, ty]);
    });
    const flat = l => l.map(p => new THREE.Vector2(p[0], p[1]));
    for (const f of THREE.ShapeUtils.triangulateShape(flat(loop), holes.map(flat))) K.tri('blasted', id[f[0]], id[f[1]], id[f[2]]);
  }
}

/** The folded parts against the band round them and the case above them, by their side views. */
function check(L, seamZ) {
  const bad = [], rail = railRuns().flat().map(([y, z]) => [y, z + seamZ]).filter(([y]) => y > C.plateY + 0.1);
  let air = Infinity;
  for (let k = 3; k <= BAND.segments; k++) {
    const block = k === BAND.segments, s = k * BAND.pitch, len = block ? BAND.head : BAND.pitch;
    const h = (bandThick(s) + bandThick(s + (block ? 0 : BAND.pitch))) / 4;
    const p = plateProfile({ yA: BAND.slit / 2, yB: len - (block ? C.seam : BAND.slit / 2), h, rA: LINK.roundLug, rB: LINK.roundFar, ri: LINK.roundIn });
    air = Math.min(air, polyGap(placed(bare(p), L.pins[k], block ? L.headHeading : L.heading[k]), rail));
  }
  const under = C.plateZ0 - bandThick(BAND.segments * BAND.pitch) / 2, top = Math.max(...rail.map(p => p[1]));
  if (air < 0.1) bad.push(`the folded rails are ${air.toFixed(2)} from the band`);
  if (under < 0.1) bad.push(`the centre plate is ${under.toFixed(2)} from the blocks`);
  if (top > D.backZ - 5) bad.push(`the folded blades reach up to ${top.toFixed(1)}, near the case back`);
  if (C.pushX0 <= BAND.widthClasp / 2 + 0.05) bad.push('the pushers touch the blocks');
  return { bad, air, under, top };
}

export function buildClasp({ M = {}, F, report } = {}) {
  F = F || {};
  const group = new THREE.Group(), { L } = solveBand(), seamZ = L.seam[1], K = new Pieces();
  const h = blocks(K, L);
  badge(K, seamZ, h);
  frame(K, seamZ);
  pushers(K, seamZ);
  engraving(K, seamZ);
  meshes(group, K, { brushed: F.brushed, polished: F.polishedAO, dark: M.dark, blasted: F.blasted }, 'clasp');
  // F.blasted draws its sand in the mesh's own millimetres, 0.035 a grain: made for the case, coarse in letters this fine.
  const sunk = group.children.find(m => m.name === 'clasp-blasted');
  sunk.geometry.scale(C.sand, C.sand, C.sand); sunk.scale.setScalar(1 / C.sand);
  const c = check(L, seamZ);
  if (report) {
    report.clasp = { air: c.air, under: c.under, top: c.top };
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...c.bad.map(b => `clasp: ${b}`));
  }
  return { group };
}
