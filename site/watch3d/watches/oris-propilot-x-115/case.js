// The multi-piece titanium case under the bezel: a round body, four lugs cut from flat planes, two guards that hold the
// crown between them, and the crown, which winds the spring while it is held down.
// Every plane goes through corners found in space on three or four of the maker's pictures (dims.js, NOTES.md).
import * as THREE from '../../vendor/three.module.js';
import { lathe, xform, merge, DEG } from '../../kit/geo.js';
import { D } from './dims.js';
import { solid, ribbed, planeOf, plane } from './solid.js';
import { crownName } from './logo.js';

const BODY_R = 21.7;             // [R3] the round body and the lugs' flanks, which run off it as tangents
const TANGENT = 22.4 * DEG;      // [R3] where they leave it, counted from 3 (and 9) o'clock
const BODY_LOW = 1.55;           // [R3] its lower edge, on the back ring
// the lower guard's corners, watch coordinates; the upper guard is its mirror image. [R3]
const G = { A: [21.8, -4.9, 6.95], B: [23.02, -4.92, 5.7], H: [20.8, -6.86, 6.85], J: [20.69, -7.89, 1.6], K: [23.4, -5.69, 2.0] };
const RECESS = 4.2;              // [R3] the round cut in both guards that the crown stands in

export function buildCase({ F, frozen, state }) {
  const group = new THREE.Group();
  const add = (g, m, parent = group, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
  const faces = [], edges = [];
  const put = (s) => { faces.push(s.face); edges.push(s.edge); };

  // --- lugs
  const flank = [Math.cos(TANGENT), Math.sin(TANGENT), 0], along = [-flank[1], flank[0], 0];
  const { lugCreaseIn: ci, lugCreaseOut: co, lugTipIn: ti, lugTipOut: to } = D, inside = [15, 18, 3];
  const under = 1.6 / 17.3;      // the underside climbs from the tip to the round body's lower edge
  const quarter = [
    plane([-1, 0, 0], -D.lugGap, { grain: [0, 1, 0] }),                                          // the side toward the end link
    plane(flank, BODY_R + 0.02, { grain: [along[0], along[1], -0.09] }),
    planeOf(ci, co, [18.7, 11.6, 6.95], inside, { grain: [along[0], along[1], -0.3] }),              // the long upper facet
    planeOf(ci, co, [(ti[0] + to[0]) / 2, (ti[1] + to[1]) / 2, 0.01], inside, { grain: [1, 0, 0] }),     // the tip's facet
    plane([0, -under, -1], -under * 25.5, { grain: [along[0], along[1], 0] }),
    plane([0, 0, 1], D.bezelLowZ - 0.02, { hide: true }),
    plane([-0.64, -0.77, 0], -17.5, { hide: true }), plane([-along[0], -along[1], 0], -(20.1 * along[0] + 8.26 * along[1]), { hide: true }),
  ];
  const mirrored = (list, sx, sy) => list.map(p => ({ ...p, n: [p.n[0] * sx, p.n[1] * sy, p.n[2]], grain: p.grain && [p.grain[0] * sx, p.grain[1] * sy, p.grain[2]] }));
  for (const sx of [1, -1]) for (const sy of [1, -1]) put(solid(mirrored(quarter, sx, sy), { bevel: 0.13 }));

  // --- crown guards: a block with four facets, cut round for the crown. The cut is a fan of flat pieces.
  const mid = [21.5, -5.5, 4], guard = [
    planeOf(G.A, G.B, [21.7, -2.8, 7.02], mid, { grain: [0, 1, 0] }),
    planeOf(G.A, G.B, G.H, mid, { grain: [1, -0.6, 0] }),
    planeOf(G.H, G.K, G.J, mid, { grain: [1, 0.95, 0] }),
    planeOf(G.B, G.K, [G.K[0] + 0.02, 0, G.K[2]], mid, { grain: [0, 1, 0] }),
    plane([0.12, 0, -1], 0.12 * 20.7 - 1.62, { grain: [0, 1, 0] }),
    plane([0, 0, 1], D.bezelLowZ - 0.02, { hide: true }), plane([-1, 0, 0], -19.6, { hide: true }), plane([0, 1, 0], -0.4, { hide: true }),
  ];
  const fan = [], n = 12;
  for (let i = 0; i < n; i++) {
    const a0 = (-90 + 180 * i / n) * DEG, a1 = (-90 + 180 * (i + 1) / n) * DEG, am = (a0 + a1) / 2, ax = (a, s) => [0, -Math.cos(a) * s, Math.sin(a) * s];
    // angles run round the crown's axis from below, over the guard's side, to above; the axis is at z = crownZ
    const r0 = [0, Math.sin(a0) * -1, -Math.cos(a0)], r1 = [0, Math.sin(a1), Math.cos(a1)], out = ax(am, -1);
    fan.push([{ n: r0, d: r0[2] * D.crownZ }, { n: r1, d: r1[2] * D.crownZ }, { n: out, d: out[2] * D.crownZ - RECESS * Math.cos((a1 - a0) / 2), show: true, grain: [1, 0, 0] }]);
  }
  for (const sy of [1, -1]) put(solid(mirrored(guard, 1, sy), { bevel: 0.12, cuts: fan.map(c => mirrored(c, 1, sy)) }));

  // --- the round body, and its dark inside
  add(merge([...faces, lathe([[[BODY_R, BODY_LOW + 0.08], [BODY_R, D.bezelLowZ - 0.1]]], { segs: 200 }).toNonIndexed()]), F.ti);
  add(merge([...edges, lathe([[[BODY_R - 0.08, BODY_LOW], [BODY_R, BODY_LOW + 0.08]]], { segs: 200 }).toNonIndexed()]), F.edge);
  add(lathe([[[20.3, BODY_LOW], [BODY_R - 0.08, BODY_LOW]], [[BODY_R, D.bezelLowZ - 0.1], [BODY_R - 0.3, D.bezelLowZ - 0.02], [18, D.bezelLowZ - 0.02]]], { segs: 160 }), F.tiBlast);
  add(lathe([[[17.15, D.flangeTopZ], [17.15, 1.2]].map(([r, z]) => [r, z])], { segs: 120 }), F.gap, group, false);

  // --- crown: 20 flats and grooves, a chamfer the grooves run out on, a sunk face with the raised name. Built about +z.
  const crown = new THREE.Group(), spin = new THREE.Group(), L = D.crownX1 - D.crownX0, T = D.crownFaceX - D.crownX0, R = D.crownR, r = D.crownFaceR;
  const GR = { n: 20, share: 0.2, depth: 0.24, at: 9 * DEG, bevel: 0.04, facet: true, across: 4 };
  const barrel = ribbed([[R, 0.18], [R, L]], GR), cone = ribbed([[R, L], [r + 0.03, T - 0.04]], { ...GR, share: 0.17, depth: 0.2, to: 0.72 });
  add(merge([barrel.rib, cone.rib]), F.ti, spin); add(merge([barrel.edge, cone.edge]), F.edge, spin, false); add(merge([barrel.groove, cone.groove]), F.tiBlast, spin);
  const rim = r - 0.3, sunk = T - 0.14;
  add(lathe([[[R - 0.3, 0], [R - 0.2, 0], [R - 0.24, 0.2]], [[r + 0.03, T - 0.04], [r - 0.02, T], [rim + 0.05, T]], [[rim + 0.05, T], [rim, T - 0.05], [rim - 0.03, sunk]]], { segs: 96 }), F.edge, spin);
  add(lathe([[[R - 0.24, 0.2], [R, 0.18]], [[1.5, 0], [R - 0.3, 0]]], { segs: 96 }), F.tiBlast, spin);
  const field = lathe([[[rim, sunk], [0.001, sunk]]], { segs: 72 }); add(field, F.tiBlast, spin);
  add(crownName(2 * rim * 0.86, sunk - 0.02, T - 0.01, 0.29), F.edge, spin);
  add(lathe([[[1.7, -1.2], [1.7, 0.1]]], { segs: 40 }), F.steelDark, spin);                        // the tube it turns on
  // about +z with y up on the face -> pointing to 3 o'clock with the name's top toward the dial
  spin.rotation.z = 0; crown.add(spin); crown.rotation.set(0, Math.PI / 2, 0); crown.position.set(D.crownX0, 0, D.crownZ);
  const upright = new THREE.Group(); upright.rotation.z = Math.PI / 2; spin.children.slice().forEach(o => upright.add(o)); spin.add(upright);
  group.add(crown);

  let angle = 0, last = state.turn;
  const tick = (date, dt) => {
    if (frozen) return;
    if (state.winding) angle -= state.turn - last;                       // forward: the top of the crown goes toward 12
    else if (angle) { const rest = Math.round(angle / (2 * Math.PI)) * 2 * Math.PI; angle += (rest - angle) * Math.min(1, 6 * dt); if (Math.abs(rest - angle) < 1e-3) angle = 0; }
    last = state.turn; spin.rotation.z = angle;
  };
  return { group, tick, press: [{ object: crown, down: () => { state.winding = true; }, up: () => { state.winding = false; } }] };
}
