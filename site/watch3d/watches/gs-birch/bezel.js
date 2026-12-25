// The fixed bezel of the White Birch and the front crystal in it. Millimetres; the section is dims.js's "bezel" group.
//
// Bezel, from outside in: a low upright wall, the wide polished slope, a flat ring whose hair runs straight from 12 to 6 (not
// round it), and a polished lip that falls to the crystal. The crystal is a box: an upright wall that stands clear of the
// bezel, a small round, then a low dome, and it is hollowed out underneath, so its thick edge shows as a ring of streaks.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE as T, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const EDGE = 0.04;       // [R] bright line at each side of the brushed ring and over the wall
const RING_Z0 = 8.31;    // [R] the brushed ring rises a hair inwards to this (dims.js's note at bezelTopR0)
const SEGS = 256;

const run = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

function bezel(S) {
  const R1 = D.bezelTopR1, R0 = D.bezelTopR0, Z = D.bezelTopZ, G = D.glassR;
  // The slope is bowed by 0.02, as polishing leaves it, so that a lamp draws out along it instead of filling it at once.
  const a = [D.bezelR - EDGE * 0.6, D.bezelWallZ + EDGE * 0.7], b = [R1 + EDGE * 0.7, Z - EDGE * 0.7], l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
  const slope = run(6, t => { const s = 0.02 * 4 * t * (1 - t); return [a[0] + (b[0] - a[0]) * t + out[0] * s, a[1] + (b[1] - a[1]) * t + out[1] * s]; });
  // The lip is hollow: steep under the ring, flatter at the crystal.
  const lip = run(6, t => [R0 - EDGE * 0.4 + (G - R0 + EDGE * 0.4) * t, RING_Z0 - EDGE * 0.7 + (D.bezelLipZ - RING_Z0 + EDGE * 0.7) * Math.sin(t * Math.PI / 2) ** 0.8]);
  const polish = lathe([
    [[18.9, D.bezelZ0], [D.bezelR - 0.03, D.bezelZ0]], [[D.bezelR - 0.03, D.bezelZ0], [D.bezelR, D.bezelZ0 + 0.03]],
    [[D.bezelR, D.bezelZ0 + 0.03], [D.bezelR, D.bezelWallZ]], [[D.bezelR, D.bezelWallZ], a], slope, [b, [R1 - EDGE * 0.4, Z]],
    [[R0 + EDGE * 0.5, RING_Z0], [R0 - EDGE * 0.4, RING_Z0 - EDGE * 0.7]], lip, [[G, D.bezelLipZ], [G, 7.7]],
  ], { segs: SEGS });
  const ring = lathe([[[R1 - EDGE * 0.4, Z], [(R1 + R0) / 2, (Z + RING_Z0) / 2], [R0 + EDGE * 0.5, RING_Z0]]], { segs: SEGS }), p = ring.attributes.position;
  for (let i = 0; i < p.count; i++) ring.attributes.uv.setXY(i, p.getY(i) / T, p.getX(i) / T);
  return [[polish, S.zaratsu, 'bezel polish'], [ring, S.brushed, 'bezel ring']].map(([geo, mat, name]) => {
    const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; return m;
  });
}

// NOT IN DIMS: how the crystal is hollowed underneath, read off the ring of streaks on the maker's three-quarter picture
const HOLLOW_R = 15.8;   // [R] the thick edge reaches in to here...
const HOLLOW_Z = 8.38;   // [E] ...and its inner wall goes up to here, then a small round into the inner face
const ROUND = 0.16;      // [R] round between the outer wall and the dome

function crystal(M) {
  const R = D.glassR - 0.03, zw = D.glassEdgeZ - ROUND * 0.6, foot = D.bezelLipZ + 0.02;
  // the dome runs from the top of the round to glassTop on one circle; inside it is nearly flat
  const r1 = R - ROUND, z1 = D.glassEdgeZ + ROUND * 0.25, sag = D.glassTop - z1, Q = (r1 * r1 + sag * sag) / (2 * sag), P = D.glassInnerDome;
  const dome = (r) => D.glassTop - Q + Math.sqrt(Q * Q - r * r), under = (r) => D.glassUnder - P + Math.sqrt(P * P - r * r);
  const row = (from, n, z) => run(n, t => { const r = from * (1 - t); return [r, z(r)]; });
  const round = run(5, t => { const a = t * Math.PI / 2 * 0.94; return [R - ROUND * (1 - Math.cos(a)), zw + (z1 - zw) * Math.sin(a) / Math.sin(Math.PI / 2 * 0.94)]; });
  round[5] = [r1, z1];
  // the middle of a dome looks straight up, or a lamp leaves a dot there
  const domed = (runs, segs) => { const g = lathe(runs, { segs }), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getY(i)) < 1e-6) g.attributes.normal.setXYZ(i, 0, 0, 1); return g; };
  const inWall = [[HOLLOW_R, foot], [HOLLOW_R, HOLLOW_Z - 0.1]], inRound = run(4, t => { const a = t * Math.PI / 2; return [HOLLOW_R - 0.2 * (1 - Math.cos(a)), HOLLOW_Z - 0.1 + (under(HOLLOW_R - 0.2) - HOLLOW_Z + 0.1) * Math.sin(a)]; });

  const outer = M.crystal.clone(), inner = M.crystalInner.clone();        // own copies: other parts share M
  outer.name = 'crystal outside'; inner.name = 'crystal inside';
  // [R] Coated inside, so it hardly shows. At 0.13 and 0.06 a lamp in it laid a grey veil over the dark dials from low down:
  // the green one read 163, 165, 167 under it and 63, 61, 57 with the crystal taken off, against the maker's 13, 44, 41.
  outer.specularIntensity = 0.045; inner.specularIntensity = 0.02;
  // A lamp in the glass lightens what is behind it towards white and never past it: plain adding washed the white dials out.
  for (const m of [outer, inner]) { m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcColorFactor; }
  // The kit's glass only adds reflections; the ground edge also has a faint pale body.
  const edge = new THREE.MeshPhysicalMaterial({ name: 'crystal edge', color: 0x9aa1a6, metalness: 0, roughness: 0.12, specularIntensity: 1, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const meshes = [
    [domed([[[R, foot], [R, zw]], round, row(r1, 22, dome)], 180), outer, 'crystal', 20],
    [domed([[...inRound, ...row(HOLLOW_R - 0.2, 12, under).slice(1)]], 144), inner, 'crystal underside', 19],
    [lathe([[[R - 0.02, foot], [R - 0.02, zw]], inWall], { segs: 200 }), edge, 'crystal edge', 18],
  ].map(([geo, mat, name, order]) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; m.castShadow = m.receiveShadow = false; return m; });
  return { meshes, dispose() { for (const m of [outer, inner, edge]) m.dispose(); } };
}

export async function buildBezel({ M, S, report }) {
  const group = new THREE.Group(), glass = crystal(M);
  group.name = 'bezel';
  group.add(...bezel(S), ...glass.meshes);
  const box = new THREE.Box3().setFromObject(glass.meshes[0]);
  if (Math.abs(box.max.z - D.glassTop) > 0.01) report?.warnings.push(`bezel: the crystal's top is at ${box.max.z.toFixed(2)}, should be ${D.glassTop}`);
  return { group, dispose: glass.dispose };
}
