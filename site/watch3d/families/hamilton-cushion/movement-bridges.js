// The H-42's main plate, its three bridges and the pallet bridge, with their screws: what stands still and carries the rest.
// The bridges' edges are crisp on both pictures, only broken by a hair, so they have no wide bevel; the polish lies in the sinks of the jewels
// and screws. The engraving is cut into the faces, 0.05 deep with a matt floor.
import * as THREE from '../../vendor/three.module.js';
import { Heap, ring, inside, screw, slab, turned } from './movement-shapes.js';
import { H, JEWELS, R, SCREW, SCREWS, SMALL, footAt } from './movement-data.js';
import * as O from './movement-outlines.js';
import * as L from './movement-letters.js';

const SLOPE = Math.tan(17 * Math.PI / 180), CS = Math.cos(17 * Math.PI / 180), SN = Math.sin(17 * Math.PI / 180), CUT = 0.05, LAP = 0.006;
const high = (x, y) => H.face - Math.max(0, Math.hypot(x, y) - R.flat) * SLOPE;
const lean = (x, y) => { const r = Math.hypot(x, y); return [x / r * SN, y / r * SN, CS]; };

/** A polished sink: a cone from the rim down to what sits in it, and the dark gap round that. */
function sink(edge, at, rim, r, z, { deep = 0.17, gap = 0.3, segs = 56, lift = null } = {}) {
  turned(edge, at, [[[r - 0.05, z - gap], [r + 0.03, z - gap]], [[r + 0.03, z - gap], [r + 0.03, z - deep]], [[r + 0.03, z - deep], [rim, z]]], { segs, tint: [0.22, [0.25, 0.55], [0.72, 1]], lift });
}
const jewelSink = (edge, j, z = H.face) => sink(edge, j.at, j.sink, j.stone - 0.02, z, { deep: z - j.h + 0.05, gap: 0.24, segs: 48 });

/** A letter cut into a face: its floor; the walls come with the face's holes. */
const engraved = (wall, loops, z) => {
  const ccw = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0, outer = loops.filter(ccw), holes = loops.filter((l) => !ccw(l));
  wall.tint = 0.46; for (const o of outer) wall.flat(o, holes.filter((h) => inside(h[0], o)), z - CUT); wall.tint = 1;
};

function bridge(name, S, shape, { jewels = [], words = [], screws = [], extra = null }) {
  const face = new Heap(), edge = new Heap(), wall = new Heap(), group = new THREE.Group(), islands = []; group.name = name;
  const holes = [...jewels.map((j) => ({ loop: ring(j.at, j.sink, 48), foot: null })), ...words.map((loop) => ({ loop, foot: H.face - CUT, wall }))];
  for (const s of screws) {
    const r = s.sink || SCREW.sink, over = Math.hypot(...s.at) + r > R.flat;            // one sink runs out over the slope: it is cut from the outline
    if (!over) holes.push({ loop: ring(s.at, r, 56), foot: null });
    sink(edge, s.at, r, SCREW.r + 0.01, H.face, over ? { lift: (x, y, q) => (q > r - 0.01 ? high(x, y) : 0) } : {});
  }
  for (const j of jewels) jewelSink(edge, j);
  // the inside of a letter (A, O) is a hole in its floor and a piece of the face of its own
  const turns = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0;
  for (let i = holes.length - 1; i >= 0; i--) if (holes[i].wall && turns(holes[i].loop)) islands.push(...holes.splice(i, 1));
  const overs = screws.filter((s) => Math.hypot(...s.at) + (s.sink || SCREW.sink) > R.flat);
  const notEdge = (x, y) => Math.abs(Math.hypot(x, y) - R.flat) < 0.006 || overs.some((s) => Math.abs(Math.hypot(x - s.at[0], y - s.at[1]) - SCREW.sink) < 0.008);
  if (extra) holes.push(...extra({ face, edge, wall }));
  const run = { z: H.face, foot: footAt, ease: 0.03, skip: notEdge, dark: 0.4 };
  shape.face.forEach((loop) => slab({ top: face, edge, wall }, loop, { ...run, holes: holes.filter((h) => inside(h.loop[0], loop)) }));
  for (const h of islands) slab({ top: face, edge, wall }, h.loop, { z: H.face, foot: H.face - CUT, ease: 0 });
  shape.slope.forEach((loop) => slab({ top: wall, edge, wall }, loop, { ...run, z: high, up: lean, foot: (x, y) => Math.min(footAt(x, y), high(x, y) - 0.02) }));
  if (words.length) engraved(wall, words, H.face);
  group.add(face.mesh(`${name}, face`, S.bridge), edge.mesh(`${name}, edges and sinks`, S.polish), wall.mesh(`${name}, walls and slope`, S.frost));
  return group;
}

function screws(name, list, S) {
  const top = new Heap(), edge = new Heap(), group = new THREE.Group(); group.name = name;
  for (const s of list) screw(top, edge, s.at, s.r || SCREW.r, s.h ?? H.bridgeScrew, s.slot);
  group.add(top.mesh(`${name}, heads`, S.turned), edge.mesh(`${name}, chamfers and slots`, S.polish));
  return group;
}

function plate(S) {
  const f = new Heap(), depth = [[-2, 0.4], [-1.6, 0.58], [-1.4, 0.7], [-1, 0.62], [0, 0.85]];
  const levels = O.FLOORS.map(([z]) => z);
  for (const [z, loops] of O.FLOORS) {
    f.tint = depth.find(([d]) => z < d)[1]; const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), outer = loops.filter((l) => area(l) > 0), holes = loops.filter((l) => area(l) < 0);
    for (const o of outer) f.flat(o, holes.filter((h) => inside(h[0], o)), z);
  }
  // the walls of the sinks, each from its floor up to the next level; none where a sink runs out through the plate's side
  for (const [z, loops] of O.WALLS) {
    const up = levels[levels.indexOf(z) + 1];
    for (const l of loops) {
      const n = l.length, s = l.reduce((t, p, i) => { const q = l[(i + 1) % n]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? -1 : 1, e = l.map((p, i) => { const q = l[(i + 1) % n], k = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, o = s < 0 ? 1 : -1; return [s * o * (q[1] - p[1]) / k, s * o * (p[0] - q[0]) / k]; });
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = l[i], b = l[j]; if (Math.hypot(a[0] + b[0], a[1] + b[1]) / 2 > R.out - 0.08) continue;
        const mix = (u, v) => { if (u[0] * v[0] + u[1] * v[1] < 0.7) return [...u, 0]; const k = Math.hypot(u[0] + v[0], u[1] + v[1]); return [(u[0] + v[0]) / k, (u[1] + v[1]) / k, 0]; }, na = mix(e[i], e[(i + n - 1) % n]), nb = mix(e[i], e[j]);
        f.milled = true; f.quad([...a, z], [...b, z], [...b, up], [...a, up], na, nb, nb, na, 0.4, 0.4, 0.75, 0.75); f.milled = false;
      }
    }
  }
  f.tint = 1;
  turned(f, [0, 0], [[[R.out - 0.35, H.flangeTop], [R.flange, H.flangeTop]], [[R.flange, H.flangeTop], [R.flange, H.flangeLow]], [[R.flange, H.flangeLow], [R.seat, H.seat]], [[R.seat, H.seat], [0.5, H.seat]], [[R.out, H.plate], [R.out, H.flangeTop]], [[0, H.seat + 0.05], [R.out, H.seat + 0.05]]], { segs: 96, tint: [0.9, 0.9, 0.8, 0.7, 0.7, 0.14] });
  f.tint = 0.3; for (const l of L.ON_PLATE.filter((l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0)) f.flat(l, L.ON_PLATE.filter((h) => h !== l && inside(h[0], l)), (l[0][0] < 6 ? H.ledge : H.floor) + 0.02);
  return f.mesh('main plate', S.frost);
}

function palletBridge(S) {
  const face = new Heap(), edge = new Heap(), group = new THREE.Group(), z = H.palletBridge, s = SMALL.pallet, j = JEWELS.pallet; group.name = 'pallet bridge';
  const pins = [[9.49, -0.21], [7.85, -4.72]];
  slab({ top: face, edge }, O.PALLETBRIDGE[0], { z, foot: (x, y) => (Math.hypot(x - j.at[0], y - j.at[1]) < 1.3 ? z - 0.1 : H.floor), ease: 0.03, holes: [{ loop: ring(j.at, j.sink, 48), foot: null }, { loop: ring(s.at, s.sink, 48), foot: null }, ...pins.map((p) => ({ loop: ring(p, 0.37, 32), foot: z - 0.12 }))] });
  jewelSink(edge, j, z); sink(edge, s.at, s.sink, s.r + 0.01, z, { segs: 48, deep: 0.2, gap: 0.3 });
  for (const p of pins) turned(edge, p, [[[0, z - 0.05], [0.3, z - 0.05]], [[0.3, z - 0.05], [0.33, z - 0.12]], [[0.33, z - 0.12], [0.37, z - 0.12]]], { segs: 32, tint: [0.62, 0.5, 0.25] });      // a steady pin, dull at its end
  group.add(face.mesh('pallet bridge, face', S.lever), edge.mesh('pallet bridge, edges', S.polish));
  return group;
}

export function buildBridges({ S }) {
  const group = new THREE.Group(), J = JEWELS;
  group.add(plate(S),
    bridge('barrel bridge', S, O.BARREL, { jewels: [J.centre], words: L.ON_BARREL, screws: SCREWS.barrel, extra: ({ edge, wall }) => {
      wall.tint = 0.8; slab({ top: wall, edge: wall }, O.RECESSFLOOR[0], { z: H.recess, foot: H.recess - 0.08, ease: 0, holes: O.RECESSFLOOR.slice(1).map((loop) => ({ loop, foot: H.recess - 0.08 })) }); wall.tint = 1;
      return [{ loop: O.RECESS[0], foot: H.recess - LAP, ease: 0.03, wall: edge }];       // its wall is turned bright
    } }),
    bridge('train wheel bridge', S, O.TRAIN, { jewels: [J.third, J.fourth, J.escape], words: L.ON_TRAIN, screws: SCREWS.train }),
    bridge('balance bridge', S, O.BALANCE, { words: L.ON_BALANCE, screws: SCREWS.balance, extra: ({ edge, wall }) => {
      wall.tint = 0.92; slab({ top: wall, edge, wall }, O.BALANCE.low[0], { z: H.sunk, foot: -0.46, ease: 0.02, holes: O.BALANCE.low.slice(1).map((loop) => ({ loop, foot: -0.46 })) }); wall.tint = 1; return [];
    } }),
    palletBridge(S),
    screws('barrel bridge screws', SCREWS.barrel, S), screws('train wheel bridge screws', SCREWS.train, S), screws('balance bridge screw', SCREWS.balance, S), screws('pallet bridge screw', [{ ...SMALL.pallet, h: H.palletScrew }], S));
  return { group };
}
