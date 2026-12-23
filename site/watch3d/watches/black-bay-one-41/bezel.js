// Everything above the case top, as two parts: the fixed bezel, one turned and mirror-polished ring, in steel or gold; and the flat
// crystal with its polished broken edge and the black gasket under and beside it. Nothing is written on any of it.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { CRYSTAL } from './finish.js';

const SEGS = 480;             // round the bezel, so that a reflection's edge does not wobble
const SAG = 0.014;            // NOT IN DIMS: [E] the slope is this much full in its middle, 37 to 35 degrees: a highlight slides over it and still
                              // fills it from edge to edge
const BREAK = 4 * DEG;        // [R] the slope ends at the rounded edge in a line, not a blend: front picture, bright to dark in one pixel
const BARREL = 2.1, BELLY_Z = 6.42; // NOT IN DIMS: [E] the wall is a slight barrel of this radius, fullest at this height
const CREST = 0.11;           // [R] rounding at the slope's inner end, the bright line at r 17.95 to 18.1 on launch photograph 7
const GASKET_Z = 8.85;        // [E] top of the gasket in the gap between crystal and bezel
const GLASS_SOFT = 0.1;       // [E] just enough blur that the edge of a mirrored lamp runs clean across the dial, without steps
const EDGE_STEEL = 0.2;       // [R] strength of the crystal's broken edge, which reads as a bright ring from r 17.05 to 17.45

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
  // the wall, and the rounding that carries on from it to the slope's foot
  const belly = (z) => D.bezelR - (z - BELLY_Z) ** 2 / (2 * BARREL), z0 = D.bezelZ0 + 0.09, z1 = D.bezelWallZ;
  const lean = (z1 - BELLY_Z) / BARREL, k = Math.tan(slope + tilt + BREAK), u = (belly(z1) - edge[0] - lean * (edge[1] - z1)) / (1 - lean * k);
  const wall = [[belly(z0) - 0.1, D.bezelZ0], [belly(z0) - 0.03, D.bezelZ0 + 0.02]];
  for (let i = 0; i < 9; i++) { const z = z0 + (z1 - z0) * i / 9; wall.push([belly(z), z]); }
  wall.push(...curve([belly(z1), z1], [edge[0] + u, edge[1] - u * k], edge, 16));
  // over the crest, down a narrow chamfer and into the inner wall
  const land = [D.bezelInnerR + 0.07, D.bezelTop - 0.035];
  const over = curve(top, [D.bezelCrestR - 0.02, D.bezelTop + 0.012], land, 8);
  return [
    [[D.bezelR - 1, D.bezelZ0], wall[0]],
    wall, face, over,
    [land, [D.bezelInnerR, land[1] - 0.09]],
    [[D.bezelInnerR, land[1] - 0.09], [D.bezelInnerR, D.rehautZ]],
  ];
}

/** The rounded edge mirrors the dark between bezel, case and strap: on every picture it is a darker line round the slope. */
const edgeShade = (r, z) => (r < D.bezelEdgeR + 1e-4 || z > D.bezelEdgeZ ? 1 : 0.62 + 0.3 * Math.min(1, Math.max(0, (D.bezelEdgeZ - 0.15 - z) / 0.5)));

/**
 * Puts a soft ceiling on what one crystal shell adds to the picture, as a share of full white on screen: a lamp mirrored in
 * the flat glass is a veil the dial can be read through, not a white hole in it. The shell lightens what is behind it towards
 * white and never past it (screen, not add): the display case draws a glow round whatever reaches full white, and with plain
 * adding that was the white print.
 */
function capGlare(m, top) {
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcColorFactor;
  m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; // as the stage has it: glass adds no cover of its own
  m.onBeforeCompile = (shader) => {
    // after the colour space, because the shells are added to the picture in screen values
    shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
      gl_FragColor.rgb = ${top.toFixed(4)} * ( 1.0 - exp( - gl_FragColor.rgb / ${top.toFixed(4)} ) );`);
  };
  m.customProgramCacheKey = () => `bb-one-crystal-${top.toFixed(4)}`;
}

function crystal(M) {
  const outer = M.crystal.clone(), inner = M.crystalInner.clone(), edge = M.crystal.clone();
  outer.name = 'bbOneCrystal'; inner.name = 'bbOneCrystalInner'; edge.name = 'bbOneCrystalEdge';
  outer.specularIntensity = CRYSTAL.outer; inner.specularIntensity = CRYSTAL.inner;
  outer.roughness = inner.roughness = GLASS_SOFT;
  capGlare(outer, CRYSTAL.capOuter); capGlare(inner, CRYSTAL.capInner);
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

const count = (group) => group.children.reduce((t, m) => t + m.geometry.index.count / 3, 0);

export function buildCrystal({ M, report }) {
  const group = new THREE.Group();
  group.name = 'crystal';
  const r0 = D.rehautR + 0.02, skirt = D.bezelR - 1;
  // Black: the skirt inside the case, and the gasket, whose foot stands just outside the rehaut's top.
  const black = lathe([
    [[skirt, D.caseTop - 0.25], [skirt, D.bezelZ0]],
    [[D.bezelInnerR, GASKET_Z], [D.glassR - 0.03, GASKET_Z]],
    [[D.bezelInnerR, D.glassUnder - 0.03], [r0, D.glassUnder - 0.03]],
    [[r0, D.glassUnder - 0.03], [r0, D.rehautZ - 0.2]],
  ], { segs: 200 });
  group.add(part(black, M.gasket, 'gasket', { cast: false }), ...crystal(M));
  if (report) report.crystal = { triangles: count(group), meshes: group.children.length };
  return { group };
}

export function buildBezel({ M, gold, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  group.add(part(lathe(section(), { segs: SEGS, shade: edgeShade }), (gold || M).polishedAO, gold ? 'bezel gold' : 'bezel steel', { receive: false }));

  if (report) {
    const triangles = count(group);
    report.bezel = { triangles, meshes: group.children.length, slopeDegrees: +(Math.atan2(D.bezelTop - D.bezelEdgeZ, D.bezelEdgeR - D.bezelCrestR) / DEG).toFixed(1) };
    if (triangles > 60000) report.warnings.push(`bezel: ${triangles} triangles, budget 60000`);
  }
  return { group };
}
