// The bezel: the black gasket under it, the octagon with its satin band, eight mirror facets and satin face, the eight
// white gold screws in their pockets, and the flat sapphire. Nothing here moves.
//
// Each side of the octagon is one shallow arc and each facet spans two of them, so a facet has the true normals of a gently
// curved face and stops dead at the mitre: no normal is shared across an edge. Face, facet and band share their edge points.
// Seams: the case's top is at gasketZ0; the dial's inner ring ends at rehautR, rehautZ, just inside and below the crystal's seat.
//
// Marks: [R] measured on a picture, [E] estimated.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, merge } from '../../kit/geo.js';
import { D, octagon } from './dims.js';
import { Skin, greyed, slotted } from './case.js';

const STEPS = 28;                 // points along one side of the octagon
// How much the sapphire throws back. [M] It is glareproofed; at the kit's 0.2 a flat glass this size mirrored a whole lamp at
// some angles and the dial under it went white.
const GLASS = { top: 0.04, inner: 0.014 };
const SEGS = 256;                 // round the opening and the crystal
const LIP = 0.09;                 // [E] the small polished chamfer at the opening
const SEAT_R = 14.8, SEAT_Z = 5.6; // [E] a ledge under the crystal's edge; the flat rim of the dial's inner ring (r 14.67 to 15.14, z 5.71) covers it
const AIR = 0.045;                // [R] steel-dial-macro-monochrome-1: the dark hairline between a screw and its pocket
const HEAD_BEVEL = 0.05;          // [R] the same picture
const SLOT_DEEP = 0.25, POCKET = 0.45;   // [E]

const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const ringXY = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos(TAU * i / n), r * Math.sin(TAU * i / n)]);
/** A side of an octagon outline, both corners included, and its outward normal and length at each point. */
function sideOf(poly, k) {
  const pts = Array.from({ length: STEPS + 1 }, (_, i) => poly[(k * STEPS + i) % poly.length]), n = pts.length;
  let len = 0;
  // The points stand evenly on an arc, so the way from one to the next but one is the tangent between; at the ends it is carried on.
  const dirs = pts.slice(1).map((p, i) => Math.atan2(p[1] - pts[i][1], p[0] - pts[i][0]));
  const step = Math.atan2(Math.sin(dirs[1] - dirs[0]), Math.cos(dirs[1] - dirs[0]));
  return pts.map((p, i) => {
    if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    const t = i === 0 ? dirs[0] - step / 2 : i === n - 1 ? dirs[n - 2] + step / 2 : dirs[i - 1] + step / 2;
    return { p, n: [Math.sin(t), -Math.cos(t)], s: len };
  });
}
const hexagon = (flats, turn) => Array.from({ length: 6 }, (_, i) => { const a = turn + i * TAU / 6, r = flats / Math.sqrt(3); return [r * Math.cos(a), r * Math.sin(a)]; });
const SCREWS = Array.from({ length: 8 }, (_, k) => (k + 0.5) * TAU / 8);
const pocketAt = (a) => hexagon(D.screwFlats + 2 * AIR, a).map(([x, y]) => [x + D.screwR * Math.cos(a), y + D.screwR * Math.sin(a)]);

function buildRing(satin, mirror) {
  const outer = octagon(D.bezelCorner, D.bezelMid, STEPS), inner = octagon(D.faceCorner, D.faceMid, STEPS);
  for (let k = 0; k < 8; k++) {
    const a = sideOf(outer, k), b = sideOf(inner, k);
    // the upright band, its grain along the side
    satin.grid(a.map(q => [D.bezelZ0, D.bezelBandZ].map(z => [[q.p[0], q.p[1], z], [q.n[0], q.n[1], 0], [q.s + k * 3.1, z]])));
    // the mirror facet: straight from the band's edge to the face's edge
    mirror.grid(a.map((q, i) => {
      const w = b[i], up = [w.p[0] - q.p[0], w.p[1] - q.p[1], D.bezelTop - D.bezelBandZ];
      return [0, 0.5, 1].map((t) => {
        const n2 = [0, 1].map(j => q.n[j] * (1 - t) + w.n[j] * t), tan = [-n2[1], n2[0], 0];
        const n = unit([tan[1] * up[2], -tan[0] * up[2], tan[0] * up[1] - tan[1] * up[0]]);
        return [[q.p[0] + up[0] * t, q.p[1] + up[1] * t, D.bezelBandZ + up[2] * t], n];
      });
    }));
  }
  // the face, its pockets cut right through it
  satin.flat(inner, [ringXY(D.bezelOpenR + LIP, SEGS), ...SCREWS.map(pocketAt)], ([x, y]) => [[x, y, D.bezelTop], [0, 0, 1], [y, x]]);
  // the opening: a polished lip, the wall beside the crystal, and the ledge under its edge
  const at = (r, z, a) => [r * Math.cos(a), r * Math.sin(a), z], out = (nr, nz, a) => [nr * Math.cos(a), nr * Math.sin(a), nz];
  const R = D.bezelOpenR;
  mirror.turned([[R + LIP, D.bezelTop, -1, 1], [R, D.bezelTop - LIP, -1, 1]], SEGS, at, out);
  mirror.turned([[R, D.bezelTop - LIP, -1, 0, 0.3], [R, D.bezelTop - 0.4, -1, 0, 0.05], [R, SEAT_Z, -1, 0, 0.05]], SEGS, at, out);
  mirror.turned([[R, SEAT_Z, 0, 1, 0.05], [SEAT_R, SEAT_Z, 0, 1, 0.3]], SEGS, at, out);
  mirror.turned([[SEAT_R, SEAT_Z, -1, 0, 0.2], [SEAT_R, SEAT_Z - 0.12, -1, 0, 0.1]], SEGS, at, out);
  mirror.turned([[SEAT_R, SEAT_Z - 0.12, 0, -1, 0.05], [R - 0.02, SEAT_Z - 0.12, 0, -1, 0.05]], SEGS, at, out);
  mirror.turned([[R - 0.02, SEAT_Z - 0.12, -1, 0, 0.05], [R - 0.02, D.gasketZ0 - 0.3, -1, 0, 0.05]], SEGS, at, out);
  // the underside that overhangs the gasket
  mirror.flat(outer, [ringXY(R, SEGS)], ([x, y]) => [[x, y, D.bezelZ0], [0, 0, -1], [0, 0], 0.03]);
}

function buildScrews(white) {
  for (const a of SCREWS) {
    const c = Math.cos(a), s = Math.sin(a);
    // local x runs along the slot, square to the radius; local y points outwards, to a corner
    const dir = ([x, y, z]) => [-x * s + y * c, x * c + y * s, z];
    const at = (p) => { const q = dir(p); return [q[0] + D.screwR * c, q[1] + D.screwR * s, q[2] + D.screwTop]; };
    // half a head: from the slot's end on one flat, over the two corners and the outer one, to the other flat
    const line = (flats) => { const h = flats / 2, r = flats / Math.sqrt(3), w = D.screwSlot / 2; return [[h, w], [h, r / 2], [0, r], [-h, r / 2], [-h, w]]; };
    const o = line(D.screwFlats), n = line(D.screwFlats - 2 * HEAD_BEVEL), k = Math.SQRT1_2;
    const side = [0, 60, 120, 180].map(d => [k * Math.cos(d * Math.PI / 180), k * Math.sin(d * Math.PI / 180), k]);
    const half = o.map((p, i) => ({ outer: p, inner: n[i], n: side[Math.max(0, i - 1)], next: side[Math.min(3, i)] }));
    slotted(white, half, { slot: D.screwSlot, cut: SLOT_DEEP, bevel: HEAD_BEVEL, deep: POCKET + 0.05 }, at, dir);
    // the pocket: walls that go dark at once, and a black floor
    const p = pocketAt(a), wall = (z, g) => (q, m) => [[q[0], q[1], z], m, [0, 0], g];
    p.forEach((q, i) => {
      const w = p[(i + 1) % 6], m = unit([q[1] - w[1], w[0] - q[0], 0]);
      white.grid([wall(D.bezelTop, 0.12), wall(D.bezelTop - 0.1, 0.02), wall(D.bezelTop - POCKET, 0.01)].map(f => [f(q, m), f(w, m)]));
    });
    white.flat(p, [], q => [[q[0], q[1], D.bezelTop - POCKET + 0.02], [0, 0, 1], [0, 0], 0.01]);
  }
}

/** The black line under the bezel. */
function buildGasket() {
  const g = new Skin(), r = D.gasketIn, poly = octagon(D.bezelCorner - r / Math.cos(Math.PI / 8), D.bezelMid - r, STEPS);
  for (let k = 0; k < 8; k++) g.grid(sideOf(poly, k).map(q => [D.gasketZ0 - 0.05, D.gasketZ1 + 0.02].map(z => [[q.p[0], q.p[1], z], [q.n[0], q.n[1], 0]])));
  // and a black ring down in the gap between crystal and bezel
  const at = (a, z, t) => [a * Math.cos(t), a * Math.sin(t), z], out = (nr, nz, t) => [nr * Math.cos(t), nr * Math.sin(t), nz];
  g.turned([[D.glassR - 0.02, D.bezelTop - 0.3, 0, 1], [D.bezelOpenR + 0.02, D.bezelTop - 0.3, 0, 1]], SEGS, at, out);
  return g;
}

/** Flat sapphire: two additive shells, and its bevelled edge, which on the real watch is one bright thin ring. */
function buildCrystal(M, F) {
  const R = D.glassR, r = R - D.glassChamfer, z = D.glassTop - D.glassChamfer * 0.7;
  const top = lathe([[[r, D.glassTop], [r / 2, D.glassTop], [0, D.glassTop]]], { segs: SEGS });
  const under = lathe([[[0, D.glassUnder], [r / 2, D.glassUnder], [R, D.glassUnder]]], { segs: SEGS });
  // The bevel throws light back from inside the glass, which additive shells cannot do: it is drawn as half-clear bright metal.
  const edge = merge([lathe([[[R, z - 0.12], [R, z]]], { segs: SEGS }), lathe([[[R, z], [r, D.glassTop]]], { segs: SEGS })]);
  let bright = F.white;
  if (bright && bright.clone) {
    bright = bright.clone();
    bright.name = 'crystal edge'; bright.transparent = true; bright.opacity = 0.55; bright.depthWrite = false;   // [E]
    bright.roughness = 0.3;   // [E] light from all round, so the ring stays light whichever way the watch is turned
  }
  // M belongs to this watch alone (kit/stage.js makes a new set for each), so the glass is set here, for the case back too.
  M.crystal.specularIntensity = GLASS.top; M.crystalInner.specularIntensity = GLASS.inner;
  const add = (g, m, name, order) => { const o = new THREE.Mesh(g, m); o.name = name; o.renderOrder = order; return o; };
  return { meshes: [add(under, M.crystalInner, 'crystal underside', 18), add(edge, bright, 'crystal edge', 19), add(top, M.crystal, 'crystal', 20)], bright };
}

export async function buildBezel({ M, F }) {
  const satin = new Skin(), mirror = new Skin(), white = new Skin(), group = new THREE.Group();
  buildRing(satin, mirror);
  buildScrews(white);
  const heads = greyed(F.white), glass = buildCrystal(M, F);
  const gasket = buildGasket().mesh(M.gasket, 'gasket');
  group.add(gasket, satin.mesh(F.brushed, 'bezel satin'), mirror.mesh(F.polishedAO, 'bezel mirror'), white.mesh(heads, 'bezel screws'), ...glass.meshes);
  return { group, dispose() { for (const m of [heads, glass.bright]) if (m && m.dispose) m.dispose(); } };
}
