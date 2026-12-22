// The 6190's solid case back: the last of the polished under-rim, and the screwed lid with its six key slots. The lid is
// brushed in circles in two zones, a level middle and an outer ring that leans away to the edge, with a fine turned line
// between them, so the two never take the light alike. It is built facing +Z, as a dial is, in a group turned half a turn
// about Y: 12 o'clock stays up, 3 o'clock comes to lie on the left, and the words read the right way round from behind.
// Heights here are therefore -z.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, arc, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { RIM, underRim } from './case.js';

const { hypot, max, min, sin, cos, asin, abs } = Math;
const lerp = (a, b, t) => a + (b - a) * t;

const FACE = -D.backZ, STEP = -D.backRimZ, HALF = D.slotW / 2;
// NOT IN DIMS: the outer zone leans. The maker's side picture shows the lid's edge at z -1.7, not -2.15, and in Fratello's
// low picture and Monochrome's the ring outside r 14.1 is dark while the middle is light. [R] edge height, within 0.1
const EDGE = 1.7, LINE = { w: 0.05, deep: 0.05 };
const SLOT = 1.2;                                      // [R] height of the slots' floors, from Fratello's low picture
const SOFT = 0.05;
/** Height of the lid's face at a radius r. The middle is crowned by a few hundredths. */
const face = (r) => (r < D.zoneR ? FACE - 0.04 * (r / D.zoneR) ** 2 : lerp(FACE - 0.05, EDGE,
  (r - D.zoneR) / (D.lidR - D.zoneR)));

// --- what is engraved, off the maker's back picture: [letter, angle clockwise from 12 seen from behind, width in mm] ---
// The ring reads clockwise all the way round with the letters' feet to the middle. [R] fitted letter by letter to the
// picture, good to about 0.5 degrees.
const RING = [
  ['C', 295.9, 1.18], ['H', 303.3, 1.13], ['R', 311.2, 1.0], ['O', 318.8, 1.23], ['N', 326.8, 1.03], ['O', 334.7, 1.23],
    ['M', 343.3, 1.28], ['È', 351.2, 0.86], ['T', 357.8, 0.94], ['R', 5, 0.99], ['E', 12, 0.9],
  ['-', 21, 0.5], ['2', 31.1, 1.0], ['0', 37.4, 1.11], ['0', 44.2, 1.11], ['m', 50.6, 1.2], ['/', 60.7, 0.61],
    ['6', 70.2, 1.0], ['6', 76.2, 1.0], ['0', 82.5, 1.08], ['f', 86.4, 0.8], ['t', 89.2, 0.53],
  ['-', 98.9, 0.5], ['M', 108.9, 1.35], ['O', 117.6, 1.2], ['N', 125.4, 1.03], ['T', 132.4, 0.92], ['R', 139.3, 0.98],
    ['E', 146.5, 0.86], ['S', 153.3, 0.97], ['S', 164.1, 0.97], ['E', 171.5, 0.88], ['R', 178.5, 1.03], ['I', 183.9, 0],
      ['C', 189.7, 1.15], ['A', 197.3, 1.08],
  ['-', 206.7, 0.5], ['F', 216.3, 0.86], ['A', 222.9, 1.1], ['B', 230.1, 0.97], ['.', 235.6, 0], ['S', 244.6, 0.98],
    ['U', 252, 1.02], ['I', 257.6, 0], ['S', 263.1, 1.02], ['S', 270.2, 0.97], ['E', 276.8, 0.88], ['-', 286, 0.52],
];
// By the rim at lower left. At upper right the real lid also carries its own number (05242/0643 on the maker's picture):
// that is one watch's number, so it is left off here.
const MODEL = [['6', 235.4, 0.78], ['1', 239.2, 0.34], ['9', 242.9, 0.75], ['0', 246.7, 0.81]];
// [R] middle of the letters, height, pen
const TEXT = { ringR: 11.64, ringCap: 1.13, ringPen: 0.17, modelR: 15.35, modelCap: 1.14, modelPen: 0.14 };
// the ring unrolled in two halves, cut between two letters, and the model number
const ART = { w: 4096, row: 256, start: 181.6 };

// The letters as the path of the round cutter that made them, in a box 1 wide and 1 high: [x, y] starts a stroke or runs
// straight on, six numbers are a curve. Jost has another M, R, 6 and 9 and thick square ends, so they are drawn.
const oval = (a0, a1) => {
  const n = Math.ceil(abs(a1 - a0) / 60), d = (a1 - a0) / n * DEG, k = 4 / 3 * Math.tan(d / 4),
    at = (a) => [0.5 + 0.5 * cos(a), 0.5 + 0.5 * sin(a)], out = [at(a0 * DEG)];
  for (let i = 0; i < n; i++) {
    const a = a0 * DEG + d * i, b = a + d, [x, y] = at(a), [u, v] = at(b);
    out.push([x - k * 0.5 * sin(a), y + k * 0.5 * cos(a), u + k * 0.5 * sin(b), v - k * 0.5 * cos(b), u, v]);
  }
  return out;
};
const E = [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.52], [0.9, 0.52]]], O = [oval(90, 450)];
const SIX = [[[0.9, 0.84], [0.82, 0.95, 0.7, 1, 0.53, 1], [0.2, 1, 0, 0.8, 0, 0.42], [0, 0.15, 0.2, 0, 0.5, 0],
  [0.8, 0, 1, 0.12, 1, 0.31], [1, 0.5, 0.8, 0.62, 0.52, 0.62], [0.25, 0.62, 0.05, 0.5, 0.01, 0.36]]];
const STROKES = {
  C: [oval(40, 320)], O, 0: O, E, 6: SIX, 9: SIX.map(l => l.map(p => p.map(v => 1 - v))),
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  R: [[[0, 0], [0, 1], [0.6, 1], [0.85, 1, 0.97, 0.9, 0.97, 0.75], [0.97, 0.6, 0.85, 0.5, 0.6, 0.5], [0, 0.5]],
    [[0.58, 0.5], [1, 0]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], M: [[[0, 0], [0, 1], [0.5, 0], [1, 1], [1, 0]]],
  'È': [...E, [[0.3, 1.36], [0.58, 1.2]]], T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]], I: [[[0, 0], [0, 1]]],
  S: [[[0.95, 0.77], [0.93, 0.92, 0.76, 1, 0.5, 1], [0.22, 1, 0.04, 0.9, 0.04, 0.74], [0.04, 0.58, 0.25, 0.55, 0.5, 0.5],
    [0.78, 0.44, 1, 0.42, 1, 0.26], [1, 0.08, 0.78, 0, 0.5, 0], [0.2, 0, 0.02, 0.09, 0, 0.25]]],
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.17, 0.34], [0.83, 0.34]]], F: [[[1, 1], [0, 1], [0, 0]], [[0, 0.5], [0.88, 0.5]]],
  B: [[[0, 0.53], [0, 1], [0.6, 1], [0.8, 1, 0.92, 0.91, 0.92, 0.765], [0.92, 0.62, 0.8, 0.53, 0.6, 0.53], [0, 0.53], [0, 0],
    [0.62, 0], [0.86, 0, 1, 0.1, 1, 0.265], [1, 0.43, 0.86, 0.53, 0.6, 0.53]]],
  U: [[[0, 1], [0, 0.37], [0, 0.13, 0.18, 0, 0.5, 0], [0.82, 0, 1, 0.13, 1, 0.37], [1, 1]]],
  1: [[[0, 0.76], [0.5, 0.82, 0.9, 0.9, 1, 1], [1, 0]]],
  2: [[[0.03, 0.74], [0.05, 0.9, 0.22, 1, 0.5, 1], [0.78, 1, 0.96, 0.9, 0.96, 0.73], [0.96, 0.45, 0.2, 0.38, 0, 0], [1, 0]]],
  m: [[[0.04, 0.55], [0.16, 0.74], [0.02, 0]], [[0.1, 0.42], [0.24, 0.68, 0.36, 0.78, 0.46, 0.72],
    [0.54, 0.66, 0.42, 0.3, 0.38, 0]],
    [[0.44, 0.4], [0.58, 0.68, 0.72, 0.78, 0.83, 0.72], [0.96, 0.62, 0.68, 0.14, 0.8, 0.02], [0.86, -0.02, 0.94, 0.04, 1, 0.14]]],
  f: [[[1.05, 1.0], [0.96, 1.16, 0.7, 1.12, 0.62, 0.8], [0.3, -0.2], [0.24, -0.42, 0.08, -0.46, -0.08, -0.32]],
    [[0.2, 0.64], [0.95, 0.64]]],
  t: [[[0.75, 0.98], [0.36, 0.16], [0.28, -0.02, 0.6, -0.04, 0.88, 0.16]], [[0.16, 0.64], [1, 0.64]]],
  '-': [[[0, 0.5], [1, 0.5]]], '/': [[[0, -0.05], [1, 1.05]]], '.': [[[0.5, 0], [0.5, 0.02]]],
};

/** One letter, its middle on the origin, +Y up, mm: `cap` high and `width` wide over all, cut with a pen this thick. */
function cut(x, ch, cap, width, pen) {
  const w = max(0, width - pen), h = cap - pen, X = (v) => (v - 0.5) * w, Y = (v) => (v - 0.5) * h;
  x.lineWidth = pen; x.lineJoin = x.lineCap = 'round';
  for (const [first, ...rest] of STROKES[ch]) {
    x.beginPath(); x.moveTo(X(first[0]), Y(first[1]));
    for (const p of rest) { const q = p.map((v, i) => (i % 2 ? Y(v) : X(v))); if (q.length === 2) x.lineTo(...q);
      else x.bezierCurveTo(...q); }
    x.stroke();
  }
}

/** The engraving as a thin skin over the lid: the lean of the cut's walls (a normal map) and its darker floor. */
function engraving(M, F) {
  const { w, row, start } = ART, h = row * 3, k = w / (Math.PI * TEXT.ringR), c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.strokeStyle = '#fff';
  const put = (ch, cap, width, pen, along, line) => { x.setTransform(k, 0, 0, -k, along * k, (line + 0.5) * row);
    cut(x, ch, cap, width, pen); };
  for (const [ch, deg, width] of RING) { const a = (deg - start + 360) % 360;
    put(ch, TEXT.ringCap, width, TEXT.ringPen, a % 180 * DEG * TEXT.ringR, a < 180 ? 0 : 1); }
  for (const [ch, deg, width] of MODEL) put(ch, TEXT.modelCap, width, TEXT.modelPen, (deg - 230) * DEG * TEXT.modelR, 2);
  const src = x.getImageData(0, 0, w, h).data, soft = new Float32Array(w * h), pass = new Float32Array(w * h), reach = 3;
  const blur = (from, to, step, at) => {               // a box blur along one direction
    for (let i = 0; i < w * h; i++) { let s = 0; for (let q = -reach; q <= reach;
      q++) s += at(from, min(w * h - 1, max(0, i + q * step))); to[i] = s / (2 * reach + 1); }
  };
  blur(src, pass, 1, (a, i) => a[i * 4 + 3] / 255);
  blur(pass, soft, w, (a, i) => a[i]);
  const nrm = new Uint8Array(w * h * 4), col = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = j * w + i, q = ((h - 1 - j) * w + i) * 4, s = soft[o];      // a texture's first row is its bottom
    const gx = i && i < w - 1 ? (soft[o + 1] - soft[o - 1]) * 3.2 : 0,
      gy = j && j < h - 1 ? (soft[o - w] - soft[o + w]) * 3.2 : 0, l = hypot(gx, gy, 1);
    nrm[q] = 127.5 + 127.5 * gx / l; nrm[q + 1] = 127.5 + 127.5 * gy / l; nrm[q + 2] = 127.5 + 127.5 / l; nrm[q + 3] = 255;
    col[q] = col[q + 1] = col[q + 2] = 255 * (1 - 0.3 * s) * (1 - 0.6 * 4 * s * (1 - s)); col[q + 3] = min(255, s * 420);
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
    t.anisotropy = M.maxAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  const steel = F.steel.clone();
  steel.roughness = 0.32; steel.map = tex(col, true); steel.normalMap = tex(nrm, false);
  Object.assign(steel, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    polygonOffsetUnits: -1 });
  // the strips lie on the lid, u clockwise and v outward
  const strip = (r, from, to, line) => {
    const n = Math.ceil((to - from) / 2), tall = row / k;
    return gridGeo(4, n + 1, (i, j, o) => { const q = r + (i / 3 - 0.5) * tall, a = lerp(from, to, j / n) * DEG;
      o[0] = q * sin(a); o[1] = q * cos(a); o[2] = face(q) + 0.01; },
      (i, j, o) => { o[0] = j / n * (to - from) * DEG * r * k / w; o[1] = 1 - (line + 1 - i / 3) / 3; }, { flip: true });
  };
  return new THREE.Mesh(merge([strip(TEXT.ringR, start, start + 180, 0), strip(TEXT.ringR, start + 180, start + 360, 1),
    strip(TEXT.modelR, 230, 252, 2)]), steel);
}

/** The lid, with real slots cut from its edge inward. */
function lid() {
  const brushed = [], polished = [], floors = [], R = D.lidR, R0 = D.slotR0, reps = Math.round(TAU * R / BRUSH_TILE), segs = 288;
  const ring = (pts) => lathe([pts], { segs, rRef: R });
  const zone = [], n = 6, inner = D.zoneR - LINE.w, outer = D.zoneR + LINE.w;
  for (let i = 0; i <= n; i++) { const r = lerp(R0 - SOFT, outer, i / n); zone.push([r, face(r)]); }
  const middle = Array.from({ length: 21 }, (_, i) => { const r = inner * (1 - i / 20); return [r, face(r)]; });
  brushed.push(ring(zone), ring(middle));
  polished.push(ring([[outer, face(outer)], [D.zoneR, face(outer) - LINE.deep], [inner, face(inner)]]));
  // the lid's side, whole up to the slots' floors
  polished.push(lathe([[[R, 0.9], [R, SLOT]]], { segs }));
  const step = TAU / D.slots, S = 40;
  for (let q = 0; q < D.slots; q++) {
    const mid = q * step;                              // the first slot stands at 3 o'clock; angles run anticlockwise here
    // from this slot's edge to the next one's, at radius r and `off` beyond the slot's side
    const at = (r, off, t) => lerp(mid + asin((HALF + off) / r), mid + step - asin((HALF + off) / r), t);
    const land = (pts, nj, out) => out.push(gridGeo(pts.length, nj + 1, (i, j, o) => {
      const [r, z, off = SOFT] = pts[i], a = at(r, off, j / nj); o[0] = r * cos(a); o[1] = r * sin(a); o[2] = z;
    }, (i, j, o) => { o[0] = at(pts[i][0], SOFT, j / nj) / TAU * reps; o[1] = -pts[i][0] / BRUSH_TILE; }, { flip: true }));
    land([0, 1, 2, 3, 4].map(i => { const r = lerp(R - SOFT, R0 - SOFT, i / 4); return [r, face(r)]; }), S, brushed);
    land([[R, SLOT, 0], [R, EDGE - SOFT, 0], ...arc(R - SOFT, EDGE - SOFT, SOFT, 0, Math.PI / 2 - 0.13, 3,
      true).map((p, i) => [...p, SOFT * (i + 1) / 4]),
      [R - SOFT, face(R - SOFT)]], S, polished);
    // the slot itself: floor, two sides and the end, each with its softened upper edge
    const c = cos(mid), s = sin(mid), place = (o, e, t, z) => { o[0] = e * c - t * s; o[1] = e * s + t * c; o[2] = z; };
    const reachOut = (t) => Math.sqrt(R * R - t * t);
    floors.push(gridGeo(3, 5, (i, j, o) => { const t = lerp(-HALF, HALF, j / 4);
      place(o, lerp(R0 - 0.02, reachOut(t), i / 2), t, SLOT); },
      (i, j, o) => { o[0] = j / 4 * D.slotW / BRUSH_TILE; o[1] = i / 2 * 2 / BRUSH_TILE; }));
    for (const g of [-1, 1]) polished.push(gridGeo(3, 7, (i, j, o) => {
      const t = g * (i === 0 ? HALF + SOFT : HALF), e = lerp(R0 - SOFT, reachOut(t), j / 6);
      place(o, e, t, i === 2 ? SLOT - 0.02 : face(min(R, hypot(e, t))) - (i ? SOFT : 0));
    }, (i, j, o) => { o[0] = i / 9; o[1] = j / 9; }, { flip: g < 0 }));
    polished.push(gridGeo(3, 7, (i, j, o) => {
      const t = lerp(-HALF - SOFT, HALF + SOFT, j / 6), r = i ? R0 : R0 - SOFT;
      place(o, Math.sqrt(r * r - t * t), t, i === 2 ? SLOT - 0.02 : face(r) - (i ? SOFT : 0));
    }, (i, j, o) => { o[0] = i / 9; o[1] = j / 9; }));
  }
  return { brushed: merge(brushed), polished: merge(polished), floors: merge(floors) };
}

export function buildBack({ M, F }) {
  const group = new THREE.Group();
  group.name = 'back';
  group.rotation.y = Math.PI;
  const add = (name, o, cast = true) => { o.name = name; o.castShadow = cast; o.receiveShadow = true; group.add(o); };
  const { brushed, polished, floors } = lid();
  // the under-rim from inside backR to where the lid's side steps in, then down the gap beside the lid
  const rim = [], r1 = D.backR + 0.05, wall = RIM.r0 - 0.01;
  for (let i = 0; i <= 8; i++) { const r = lerp(r1, RIM.r0 + 0.08, i / 8); rim.push([r, -underRim(r)]); }
  rim.push([RIM.r0 + 0.03, STEP - 0.02], [wall, STEP - 0.07], [wall, 0.9]);
  add('back rim', new THREE.Mesh(merge([lathe([rim], { segs: 256 }), polished]), F.steel));
  add('back lid', new THREE.Mesh(brushed, M.brushed));
  add('back slots', new THREE.Mesh(floors, F.blast));
  add('back gap', new THREE.Mesh(lathe([[[wall + 0.05, 0.95], [D.lidR - 0.05, 0.95]]], { segs: 96 }), M.gasket), false);
  const words = engraving(M, F);
  words.renderOrder = 1;                               // the lid is drawn first
  add('back engraving', words, false);
  return { group, dispose() { words.material.map.dispose(); words.material.normalMap.dispose(); } };
}
