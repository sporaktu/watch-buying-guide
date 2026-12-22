// Everything above the case top: the fixed bezel, one turned and mirror-polished ring; the flat crystal with its polished
// broken edge; the black gasket under and beside the crystal. Nothing is written on any of it.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { CRYSTAL } from './finish.js';

const SEGS = 480;             // round the bezel, so that a reflection's edge does not wobble
const SAG = 0.045;            // NOT IN DIMS: [E] the slope is this much full in its middle: a highlight slides over it, from 40 to 32 degrees
const BREAK = 4 * DEG;        // [R] the slope ends at the rounded edge in a line, not a blend: front picture, bright to dark in one pixel
const CREST = 0.11;           // [R] rounding at the slope's inner end, the bright line at r 17.95 to 18.1 on launch photograph 7
const GASKET_Z = 8.85;        // [E] top of the gasket in the gap between crystal and bezel
const EDGE_STEEL = 0.34;      // [R] strength of the crystal's broken edge, which reads as a bright ring from r 17.05 to 17.45

function part(geo, mat, name, { cast = true, receive = true, order = 0 } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive; m.renderOrder = order;
  return m;
}

/** A quadratic curve from a to b with its corner at c. */
function curve(a, c, b, n) {
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * a[k] + 2 * u * t * c[k] + t * t * b[k]); });
}

/** The section of the steel ring, from its underside round the outside to the inner wall: a list of smooth runs. */
function section() {
  const edge = [D.bezelEdgeR, D.bezelEdgeZ], crest = [D.bezelCrestR, D.bezelTop];
  const dr = crest[0] - edge[0], dz = crest[1] - edge[1], c = Math.hypot(dr, dz), slope = Math.atan2(dz, -dr);
  const tilt = Math.atan(4 * SAG / c);                       // the slope is this much steeper at its foot, flatter at its crest
  const on = (t) => { const s = 4 * SAG * t * (1 - t); return [edge[0] + dr * t + dz / c * s, edge[1] + dz * t - dr / c * s]; };
  const t1 = 1 - CREST / c, top = on(t1), n = 14;
  const face = Array.from({ length: n + 1 }, (_, i) => on(t1 * i / n));
  const foot = [D.bezelR, D.bezelEdgeZ - (D.bezelR - D.bezelEdgeR) * Math.tan(slope + tilt + BREAK)];
  const wall = [[D.bezelR - 0.1, D.bezelZ0], [D.bezelR - 0.03, D.bezelZ0 + 0.02], [D.bezelR, D.bezelZ0 + 0.09], [D.bezelR, 6.5], [D.bezelR, D.bezelWallZ - 0.04],
    ...curve([D.bezelR, D.bezelWallZ], foot, edge, 16)];
  // over the crest, down a narrow chamfer and into the inner wall
  const land = [D.bezelInnerR + 0.07, D.bezelTop - 0.035];
  const over = curve(top, [D.bezelCrestR - 0.02, D.bezelTop + 0.012], land, 8);
  return [
    [[D.bezelR - 1, D.bezelZ0], [D.bezelR - 0.1, D.bezelZ0]],
    wall, face, over,
    [land, [D.bezelInnerR, land[1] - 0.09]],
    [[D.bezelInnerR, land[1] - 0.09], [D.bezelInnerR, D.rehautZ]],
  ];
}

function crystal(M) {
  const outer = M.crystal.clone(), inner = M.crystalInner.clone(), edge = M.crystal.clone();
  outer.name = 'bbOneCrystal'; inner.name = 'bbOneCrystalInner'; edge.name = 'bbOneCrystalEdge';
  outer.specularIntensity = CRYSTAL.outer; inner.specularIntensity = CRYSTAL.inner;
  // The broken edge turns the light inside the glass as a mirror would: it adds the room like a dim, slightly soft steel.
  edge.metalness = 1; edge.color = new THREE.Color(EDGE_STEEL, EDGE_STEEL, EDGE_STEEL * 1.03); edge.roughness = 0.12;
  const shoulder = [D.glassR, D.glassTop - (D.glassR - D.glassBevelR)], rim = [D.glassBevelR, D.glassTop];
  const off = { cast: false, receive: false };
  return [
    part(lathe([[[0, D.glassUnder], [6, D.glassUnder], [12, D.glassUnder], [D.glassR, D.glassUnder]]], { segs: 160 }), inner, 'crystal underside', { ...off, order: 19 }),
    part(lathe([[[D.glassR, GASKET_Z - 0.05], shoulder], [rim, [12, D.glassTop], [6, D.glassTop], [0, D.glassTop]]], { segs: 240 }), outer, 'crystal', { ...off, order: 20 }),
    part(lathe([[shoulder, [(shoulder[0] + rim[0]) / 2 + 0.004, (shoulder[1] + rim[1]) / 2 + 0.004], rim]], { segs: 360 }), edge, 'crystal edge', { ...off, order: 21 }),
  ];
}

export function buildBezel({ M, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const r0 = D.rehautR + 0.02, skirt = D.bezelR - 1;
  // Black: the skirt inside the case, and the gasket, whose foot stands just outside the rehaut's top.
  const black = lathe([
    [[skirt, D.caseTop - 0.25], [skirt, D.bezelZ0]],
    [[D.bezelInnerR, GASKET_Z], [D.glassR - 0.03, GASKET_Z]],
    [[D.bezelInnerR, D.glassUnder - 0.03], [r0, D.glassUnder - 0.03]],
    [[r0, D.glassUnder - 0.03], [r0, D.rehautZ - 0.2]],
  ], { segs: 200 });
  group.add(part(lathe(section(), { segs: SEGS }), M.polished, 'bezel steel'), part(black, M.gasket, 'gasket', { cast: false }), ...crystal(M));

  if (report) {
    let triangles = 0;
    for (const m of group.children) triangles += m.geometry.index.count / 3;
    report.bezel = { triangles, meshes: group.children.length, slopeDegrees: +(Math.atan2(D.bezelTop - D.bezelEdgeZ, D.bezelEdgeR - D.bezelCrestR) / DEG).toFixed(1) };
    if (triangles > 60000) report.warnings.push(`bezel: ${triangles} triangles, budget 60000`);
  }
  return { group };
}
