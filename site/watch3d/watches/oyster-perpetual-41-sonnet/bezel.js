// Everything above the case top: the smooth, domed, polished Oystersteel bezel, the flat sapphire crystal with a small
// chamfer, and the black gasket under the crystal's edge. All sizes from dims.js; the dome's curve is this file's own.
// The dome is one smooth run (curved normals): an upright band, a quarter-ellipse rising from it to the crest, then a
// small round falling to the inner edge and a wall down beside the crystal.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

const WALL_FOOT = 7.25;   // inner wall runs down to here, 0.2 below the gasket top so the two overlap
const UNDER_R = 16.9;     // underside runs in to here; a wall drops into the case top to close the slit
const SEGS = 288;

function mesh(geo, mat, name, order) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  if (order != null) { m.renderOrder = order; m.castShadow = false; m.receiveShadow = false; }
  return m;
}

/** Bezel section as [r, z] points, anticlockwise (r right, z up). */
function domeRun() {
  const pts = [];
  const bandTop = D.bezelBandZ;
  pts.push([D.bezelBaseR - 0.1, D.bezelZ0], [D.bezelBaseR, D.bezelZ0 + 0.02]);
  // upright band: from the foot out to bezelR at a small belly, then up to bandTop
  for (let i = 1; i <= 6; i++) { const t = i / 6; pts.push([D.bezelBaseR + (D.bezelR - D.bezelBaseR) * Math.sin(t * Math.PI / 2), D.bezelZ0 + 0.02 + (bandTop - D.bezelZ0 - 0.02) * t]); }
  // dome: quarter ellipse from (bezelR, bandTop), vertical tangent, to (crestR, top), horizontal tangent
  const a = D.bezelR - D.bezelCrestR, b = D.bezelTop - bandTop;
  for (let i = 1; i <= 64; i++) { const t = i / 64 * Math.PI / 2; pts.push([D.bezelCrestR + a * Math.cos(t), bandTop + b * Math.sin(t)]); }
  // fall from the crest to the inner edge: quarter ellipse ending with a vertical tangent
  const ia = D.bezelCrestR - D.bezelInnerR, ib = D.bezelTop - D.bezelInnerTop;
  for (let i = 1; i <= 16; i++) { const t = i / 16 * Math.PI / 2; pts.push([D.bezelCrestR - ia * Math.sin(t), D.bezelInnerTop + ib * Math.cos(t)]); }
  pts.push([D.bezelInnerR, WALL_FOOT]);
  return pts;
}

function bezel(M) {
  const geo = lathe([
    domeRun(),
    [[UNDER_R, D.caseTop - 0.15], [UNDER_R, D.bezelZ0]],                      // wall dropping into the case top
    [[UNDER_R, D.bezelZ0], [D.bezelBaseR - 0.1, D.bezelZ0]],                  // underside
  ], { segs: SEGS });
  return mesh(geo, M.polished, 'bezel');
}

/** Flat sapphire with a chamfered top edge, as one closed section; outer shell and inner (back-face) shell. */
function crystal(M) {
  const R = D.glassR, c = D.glassChamfer, T = D.glassTop, U = D.glassUnder;
  const geo = lathe([
    [[0, U], [R, U]],
    [[R, U], [R, T - c]],
    [[R, T - c], [R - c, T]],
    [[R - c, T], [0, T]],
  ], { segs: SEGS });
  const g = new THREE.Group();
  g.name = 'crystal';
  g.add(mesh(geo, M.crystal, 'crystal', 20), mesh(geo, M.crystalInner, 'crystal inner', 19));
  return g;
}

/** Black ring under the crystal's edge, from the rehaut's top out into the bezel's inner wall, with a lip over the rehaut. */
function gasket(M) {
  const r0 = D.rehautR - 0.03, r1 = D.bezelInnerR + 0.1;
  const geo = lathe([
    [[r1, D.gasketZ], [r0, D.gasketZ]],                  // top, facing up (listed outer to inner)
    [[r0, D.gasketZ], [r0, D.rehautZ - 0.02]],           // lip facing the axis
  ], { segs: 240 });
  return mesh(geo, M.gasket, 'gasket');
}

export function buildBezel({ M, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  group.add(bezel(M), crystal(M), gasket(M));
  if (report) {
    let tris = 0;
    group.traverse((o) => { if (o.isMesh) tris += o.geometry.index.count / 3; });
    report.bezel = { triangles: tris };
  }
  return { group };
}
