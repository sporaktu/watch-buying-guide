// The case back: a polished edge cut with sixteen matt scallops, a flat brushed ring with its engraving, and the sapphire
// over the movement (movement.js builds what is behind it).
//
// Everything is built facing +Z in an inner group turned half round about Y, so nothing is mirrored: there x runs to the
// right as seen from behind, y is 12 o'clock and z is minus the watch's own. All figures were read off Omega's back
// picture unrolled round its middle (work/view/back-unroll.png, 24.54 px/mm).
//
// A scallop is a hollow ground into the sloping edge: from behind and from the side alike a half-moon, straight along the
// case and round toward the glass. Each column of the edge is polished from the flat ring down to the scallop's rim and
// matt from there on, so the rim is a true, crisp line however close the reader comes.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const TAU = Math.PI * 2;
const RING = -D.backRingZ, FOOT = 0.4;       // [R] the polished edge runs from the ring's height to this one
const BULGE = 0.1;                           // [E] how far the edge stands out from a straight slope
const HALF = 8.1 * DEG;                      // [R] half a scallop's width along its straight side
const REACH = 0.1;                           // [R] its round end stops this share of the edge short of the ring
const DEPTH = 0.3;                           // [E] how deep it is ground at the straight side
const RING_IN = 16.02;                       // [R] inner edge of the brushed ring; a thin polished line, then the glass

/** The polished edge before it is cut: a point and its normal at t, 0 at the flat ring and 1 at the case. */
function edge(t) {
  const dr = D.backR - D.backScallopR, dz = RING - FOOT, l = Math.hypot(dr, dz), nr = dz / l, nz = dr / l;
  const b = BULGE * 4 * t * (1 - t), a = Math.atan2(nr, nz) - 4 * BULGE / l * (1 - 2 * t);
  return [D.backScallopR + dr * t + nr * b, RING - dz * t + nz * b, Math.sin(a), Math.cos(a)];
}

function skin() {
  // columns: 28 over a scallop, closer together at its ends where the rim is steep, and 5 over the metal between two
  const cols = [];
  for (let k = 0; k < D.backScallops; k++) {
    const mid = TAU * k / D.backScallops, gap = TAU / D.backScallops - 2 * HALF;
    for (let i = 0; i <= 28; i++) { const a = (i / 28 - 0.5) * Math.PI; cols.push([mid + HALF * Math.sin(a), 1 - (1 - REACH) * Math.cos(a)]); }
    for (let i = 1; i < 5; i++) cols.push([mid + HALF + gap * i / 5, 1]);
  }
  const n = cols.length, ROWS = 15, at = (j) => cols[j % n];
  const place = (o, r, a, z) => { o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = z; };
  const polished = gridGeo(ROWS, n, (i, j, o) => { const [a, rim] = at(j), p = edge(rim * i / (ROWS - 1)); place(o, p[0], a, p[1]); },
    (i, j, o) => { o[0] = j / n; o[1] = i / ROWS; }, { closedJ: true, flip: true });
  const N = polished.attributes.normal;
  for (let i = 0; i < ROWS; i++) for (let j = 0; j <= n; j++) {
    const [a, rim] = at(j), p = edge(rim * i / (ROWS - 1));
    N.setXYZ(i * (n + 1) + j, p[2] * Math.sin(a), p[2] * Math.cos(a), p[3]);
  }
  const matt = [];
  for (let k = 0; k < D.backScallops; k++) {
    matt.push(gridGeo(13, 29, (i, j, o) => {
      const [a, rim] = cols[k * 33 + j], s = i / 12, p = edge(rim + (1 - rim) * s);
      const d = DEPTH * (1 - (1 - s) * (1 - s)) * Math.sqrt((1 - rim) / (1 - REACH));
      place(o, p[0] - p[2] * d, a, p[1] - p[3] * d);
    }, (i, j, o) => { o[0] = j / 28; o[1] = i / 12; }, { flip: true }));
  }
  return { polished, matt: merge(matt) };
}

// --- the engraving: single strokes, a wide square face with rounded corners, in units of a capital's height -----------
const R = 0.17;                               // the corners' radius
const GLYPH = {                               // [width, strokes]; [x, y] corners, a third figure rounds the corner
  A: [1.0, [[[0, 0], [0.5, 1], [1, 0]], [[0.17, 0.33], [0.83, 0.33]]]],
  Q: [0.98, [[[0.49, 0], [0, 0, R], [0, 1, R], [0.98, 1, R], [0.98, 0, R], [0.49, 0]], [[0.62, 0.24], [0.98, -0.1]]]],
  U: [0.92, [[[0, 1], [0, 0, R], [0.92, 0, R], [0.92, 1]]]],
  T: [0.96, [[[0, 1], [0.96, 1]], [[0.48, 1], [0.48, 0]]]],
  E: [0.78, [[[0.78, 1], [0, 1], [0, 0], [0.78, 0]], [[0, 0.52], [0.7, 0.52]]]],
  R: [0.88, [[[0, 0], [0, 1], [0.86, 1, R], [0.86, 0.42, R], [0, 0.42]], [[0.5, 0.42], [0.88, 0]]]],
  1: [0.24, [[[0, 0.78], [0.24, 1], [0.24, 0]]]],
  5: [0.74, [[[0.72, 1], [0.04, 1], [0.02, 0.58], [0.74, 0.62, R], [0.74, 0, R], [0, 0, R], [0, 0.16]]]],
  0: [0.76, [[[0.38, 0], [0, 0, R], [0, 1, R], [0.76, 1, R], [0.76, 0, R], [0.38, 0]]]],
  m: [1.06, [[[0, 0], [0, 0.72]], [[0, 0.5], [0, 0.72, R], [0.53, 0.72, R], [0.53, 0]], [[0.53, 0.5], [0.53, 0.72, R], [1.06, 0.72, R], [1.06, 0]]]],
  '/': [0.44, [[[0, -0.1], [0.44, 1.06]]]],
  f: [0.42, [[[0.42, 1], [0.13, 1, 0.12], [0.13, 0]], [[0, 0.68], [0.4, 0.68]]]],
  t: [0.42, [[[0.13, 0.95], [0.13, 0, 0.12], [0.42, 0]], [[0, 0.68], [0.4, 0.68]]]],
};
// [text, from, to (degrees clockwise from 12 as seen from behind), foot radius, capital's height, height of the first letter]
const WORDS = [['AQUA', -23.4, -2.7, 16.6, 1.0, 1.29], ['TERRA', 0.9, 23.6, 16.6, 1.0, 1.29], ['150m', 161.0, 179.2, 16.52, 1.13], ['/', 180.9, 183.1, 16.52, 1.13], ['500ft', 185.4, 204.3, 16.52, 1.13]];
const PATCH = { from: -26 * DEG, to: 26 * DEG, r0: 16.35, r1: 18.0, w: 2048, h: 256 };   // two patches, at 12 and at 6

function engraving(maxAniso) {
  const c = document.createElement('canvas'); c.width = PATCH.w; c.height = PATCH.h * 2;
  const x = c.getContext('2d');
  // a point of a letter at (angle, radius) on the canvas: the patch at 12 above, the one at 6 below
  const at = (deg, r) => { const low = deg > 90, a = (low ? deg - 180 : deg) * DEG; return [(a - PATCH.from) / (PATCH.to - PATCH.from) * PATCH.w, (low ? 2 : 1) * PATCH.h - (r - PATCH.r0) / (PATCH.r1 - PATCH.r0) * PATCH.h]; };
  const mm = PATCH.h / (PATCH.r1 - PATCH.r0);
  const draw = (dx, dy, width, style) => {
    x.lineWidth = width * mm; x.strokeStyle = style; x.lineCap = x.lineJoin = 'round';
    for (const [text, from, to, foot, cap, first] of WORDS) {
      const wide = [...text].map((ch, i) => GLYPH[ch][0] * (i ? cap : first || cap)), sum = wide.reduce((a, b) => a + b, 0);
      const span = (to - from) * DEG * (foot + 0.5), air = text.length > 1 ? (span - sum) / (text.length - 1) : 0;
      let along = 0;
      [...text].forEach((ch, i) => {
        const h = i ? cap : first || cap, k = text.length > 1 ? 1 : span / sum;
        for (const s of GLYPH[ch][1]) {
          const p = s.map(([u, v, q]) => { const [px, py] = at(from + (along + u * h * k) / (foot + 0.5) / DEG, foot + v * h); return [px + dx * mm, py + dy * mm, (q || 0) * h * mm]; });
          x.beginPath(); x.moveTo(p[0][0], p[0][1]);
          for (let n = 1; n < p.length; n++) { if (p[n][2] && n < p.length - 1) x.arcTo(p[n][0], p[n][1], p[n + 1][0], p[n + 1][1], p[n][2]); else x.lineTo(p[n][0], p[n][1]); }
          x.stroke();
        }
        along += wide[i] * k + air;
      });
    }
  };
  draw(0.02, 0.025, 0.11, 'rgba(236,238,240,0.75)');   // the groove's lit lower edge
  draw(0, 0, 0.09, 'rgba(66,68,72,0.95)');             // the groove
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  const patch = (low) => gridGeo(3, 65, (i, j, o) => {
    const a = PATCH.from + (PATCH.to - PATCH.from) * j / 64 + (low ? Math.PI : 0), r = PATCH.r0 + (PATCH.r1 - PATCH.r0) * i / 2;
    o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = RING + 0.004;
  }, (i, j, o) => { o[0] = j / 64; o[1] = (low ? 0 : 0.5) + i / 4; }, { flip: true });
  const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, metalness: 0.55, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  return new THREE.Mesh(merge([patch(false), patch(true)]), mat);
}

export function buildBack({ M, F }) {
  const group = new THREE.Group(), inner = new THREE.Group();
  inner.rotation.y = Math.PI;
  group.add(inner);
  const add = (geo, mat, name) => { const m = geo.isMesh ? geo : new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = !mat || !mat.transparent; inner.add(m); return m; };
  const { polished, matt } = skin();
  // with the edge: the ledge behind the scallops, the wall that runs into the case, the fine line round the glass and the
  // wall under it, down to the seat. A lathe's run faces the side on its left: outward to inward for one that faces +Z
  const line = RING - 0.12, floor = -D.backGlassUnder - 0.05;
  const ledge = lathe([
    [[D.backR, FOOT], [D.backR - 0.45, FOOT]], [[D.backR, -0.35], [D.backR, FOOT]],
    [[RING_IN, RING], [RING_IN - 0.03, RING + 0.012], [D.backGlassR + 0.02, RING - 0.05], [D.backGlassR + 0.01, line]],
    [[D.backGlassR + 0.01, line], [D.backGlassR, floor]],
  ], { segs: 224 });
  add(merge([polished, ledge]), F.mirror, 'back edge');
  const dull = new THREE.MeshStandardMaterial({ color: 0xa4a6a9, metalness: 0.85, roughness: 0.58 });   // blasted, no grain
  add(matt, dull, 'back scallops');
  // the flat ring, its grain running round
  const turns = Math.round(TAU * 17 / BRUSH_TILE);
  add(gridGeo(4, 192, (i, j, o) => { const a = TAU * j / 192, r = RING_IN + (D.backScallopR - RING_IN) * i / 3; o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = RING; },
    (i, j, o) => { o[0] = turns * j / 192; o[1] = (RING_IN + (D.backScallopR - RING_IN) * i / 3) / BRUSH_TILE; }, { closedJ: true, flip: true }), M.brushed, 'back ring');
  add(engraving(M.maxAniso), null, 'back engraving').castShadow = false;
  // behind the glass: a grey satin seat, then the dark wall down to the movement
  const under = -D.backGlassUnder;
  add(lathe([[[D.backGlassR, under - 0.05], [15.1, under - 0.05]]], { segs: 160 }), dull, 'back seat');
  // the wall ends in the ring that holds the movement, or the dial's far side would show through the gap round it
  const hold = -D.plateZ - 0.45;
  add(lathe([[[15.1, under - 0.05], [D.backWallR, under - 0.35]], [[D.backWallR, under - 0.35], [D.backWallR, hold]], [[D.backWallR, hold], [13.4, hold]]], { segs: 160 }), M.dark, 'back wall');
  const face = M.crystal.clone();
  face.specularIntensity = 0.06;
  const glass = add(lathe([[[0, -D.backGlassZ], [0.2, -D.backGlassZ], [D.backGlassR - 0.12, -D.backGlassZ]], [[D.backGlassR - 0.12, -D.backGlassZ], [D.backGlassR, RING - 0.03]]], { segs: 192 }), face, 'crystal back');
  glass.castShadow = glass.receiveShadow = false; glass.renderOrder = 20;
  return { group };
}
