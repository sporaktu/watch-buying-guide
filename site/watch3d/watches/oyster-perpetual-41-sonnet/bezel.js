// Everything above the case top: the smooth, domed, polished Oystersteel bezel, the flat sapphire crystal with a small
// chamfer, and the black gasket under the crystal's edge. All sizes from dims.js; the dome's curve is this file's own.
// The dome is one smooth run (curved normals): an upright band, a quarter-ellipse rising from it to the crest, then a
// small round falling to the inner edge; the wall down beside the crystal is its own mesh (wall(), lighter steel).
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { makeStudio } from './room.js';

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
  return pts;
}

// Fake occlusion for the dome, as vertex tones (M.polishedAO multiplies them into the steel): the real bezel is bright
// across most of its width, with a soft darker band where it falls to the crystal and a thin dark line at its outer edge.
// s = r as the point lies on the dome; the upright band under it takes the dark line.
function domeTone(r, z) {
  if (z < D.bezelBandZ - 0.01) return 0.42;                                  // the upright band: the thin dark line round the edge
  const inner = D.bezelInnerR, crest = D.bezelCrestR;
  if (r < crest) {                                                            // falling to the crystal: a soft darker band
    const t = Math.max(0, (r - inner) / (crest - inner));
    return 0.5 + 0.5 * Math.sin(t * Math.PI / 2);
  }
  const t = (r - crest) / (D.bezelR - crest);                                 // 0 at the crest, 1 at the outer edge
  const edge = 0.52 + 0.48 * Math.min(1, (1 - t) / 0.16);                     // darkens over the outermost sixth of the width
  return edge * (0.94 + 0.06 * Math.cos(t * Math.PI * 1.5));
}

function bezelSteel(M, room) {
  // The kit's polished steel with that room as its own environment, and a touch of roughness so the reflection is
  // the smooth gradient of a photograph. Stated in NOTES, "Tricks".
  const steel = M.polishedAO.clone();
  steel.roughness = 0.09;
  if (room) { steel.envMap = room.texture; steel.envMapIntensity = 1.0; }
  return steel;
}

function bezel(M, steel) {
  const geo = lathe([
    domeRun(),
    [[UNDER_R, D.caseTop - 0.15], [UNDER_R, D.bezelZ0]],                      // wall dropping into the case top
    [[UNDER_R, D.bezelZ0], [D.bezelBaseR - 0.1, D.bezelZ0]],                  // underside
  ], { segs: SEGS, shade: (r, z) => domeTone(r, z) });
  return mesh(geo, steel, 'bezel');
}

/**
 * The bezel's inner wall, the cylinder the crystal sits against, as its own mesh: it is seen through the crystal's edge, and
 * as a mirror it reflected the dark of the studio and read as a thick black ring. As in the kit it is steel in shade
 * (M.rehaut, the environment of the scene, not the studio), which is what the real wall shows through the glass.
 */
function wallSteel(M) {
  const m = M.rehaut.clone();               // the kit's shaded steel, lifted to a light grey so it is not a dark ring
  m.name = 'bezel inner wall';
  m.color.set(0xc4c9cc); m.metalness = 0.55; m.roughness = 0.42; m.envMapIntensity = 1.0;
  return m;
}

function wall(M) {
  const geo = lathe([[[D.bezelInnerR, D.bezelInnerTop], [D.bezelInnerR, WALL_FOOT]]], { segs: SEGS });
  return mesh(geo, wallSteel(M), 'bezel inner wall');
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

export function buildBezel({ M, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const room = renderer ? makeStudio(renderer) : null;
  const steel = bezelSteel(M, room);
  const wallMesh = wall(M);
  group.add(bezel(M, steel), wallMesh, crystal(M), gasket(M));
  if (report) {
    let tris = 0;
    group.traverse((o) => { if (o.isMesh) tris += o.geometry.index.count / 3; });
    report.bezel = { triangles: tris };
  }
  const dispose = () => { steel.dispose(); wallMesh.material.dispose(); if (room) room.dispose(); };
  return { group, dispose };
}
