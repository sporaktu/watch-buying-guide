// The case back: a titanium ring that slopes in to a sapphire window, with six round-ended notches for the maker's key and
// the engraving round it. The movement behind the glass is movement.js.
// Everything here is built facing +Z, as you would hold the watch to read its back, and the group is turned half a turn at
// the end. Heights h are measured down from the mid-case's underside: h = -z. Clock angles are as seen from the back.
//
// The engraving is relief: a height field of round-ended milled strokes, turned into the ring's own normal map together
// with the satin grain, and darkened a little along the cut's edges. It is laid out on a polar sheet, a quarter of the ring
// to a row, so the grain and the lettering run round the ring without a seam.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe, flatRing, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { script } from './emblem.js';

const EDGE = -D.backEdgeZ, RING = -D.backRingZ, FACE = -D.backZ, TOP = -D.underZ;
const R0 = D.backRingR0, R1 = D.backR;
const FLOOR = EDGE - 0.5;            // [R] side render: the notches cut half a millimetre into the edge below them
const NOTCH = { half: 1.05, centre: 18.2, at: [30, 90, 150, 210, 270, 330] };   // [R] back render: 2.1 wide, round inner end at r 17.15
const height = (r) => EDGE + (RING - EDGE) * (R1 - r) / (R1 - R0);

// ------------------------------------------------------------------------------------------ the ring's columns

const PHI = Math.asin(NOTCH.half / (R1 - 0.05));   // half a notch's angle at the ring's edge; its sides run along radii from there
/** Where a radius d (radians) off a notch's axis meets the notch. */
const notchR = (d) => NOTCH.centre * Math.cos(d) - Math.sqrt(Math.max(0, NOTCH.half ** 2 - (NOTCH.centre * Math.sin(d)) ** 2));

/** Clock angles (radians) from a0 to a1 with the radius the ring's face runs out to at each; `cut` is set inside a notch. */
function columns(a0, a1) {
  const stops = [];
  const notches = NOTCH.at.flatMap(a => [a * DEG, a * DEG + TAU]).filter(a => a > a0 && a < a1).sort((p, q) => p - q);
  const plain = (from, to) => { const n = Math.max(1, Math.ceil((to - from) / (0.5 * DEG))); for (let i = 0; i <= n; i++) stops.push({ a: from + (to - from) * i / n, r: R1, cut: false }); };
  let at = a0;
  for (const c of notches) {
    plain(at, c - PHI);
    for (let i = 0; i <= 32; i++) { const d = -PHI * Math.cos(Math.PI * i / 32); stops.push({ a: c + d, r: notchR(d), cut: true }); }
    at = c + PHI;
  }
  plain(at, a1);
  return stops;
}

/** Quads between neighbouring columns: at(c, k) gives [r, h] for k = 0 (nearer the axis or lower) and 1. */
function strips(cols, at, uv, normal) {
  const P = [], N = [], U = [];
  for (let i = 0; i + 1 < cols.length; i++) {
    const a = cols[i], b = cols[i + 1];
    if (b.a - a.a < 1e-9 || a.cut !== b.cut) continue;
    const v = (c, k) => { const [r, h] = at(c, k), n = normal(c, k); return { p: [r * Math.sin(c.a), r * Math.cos(c.a), h], n, u: uv(c, k, r, h) }; };
    const q = [v(a, 0), v(a, 1), v(b, 1), v(a, 0), v(b, 1), v(b, 0)];
    // clockwise columns as seen from outside: check one triangle against its normal and turn it if need be
    const [A, B, C] = q, e = [0, 1, 2].map(k => B.p[k] - A.p[k]), f = [0, 1, 2].map(k => C.p[k] - A.p[k]);
    const x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (x[0] * A.n[0] + x[1] * A.n[1] + x[2] * A.n[2] < 0) { [q[1], q[2]] = [q[2], q[1]]; [q[4], q[5]] = [q[5], q[4]]; }
    for (const w of q) { P.push(...w.p); N.push(...w.n); U.push(...w.u); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

// ------------------------------------------------------------------------------------------ the engraving

// Condensed capitals as the engraver's cutter draws them: one stroke, round ends. Boxes w wide, 1 tall.
const Q = 0.2;
const LETTERS = {
  A: [0.5, [[0, 0], [0.25, 1], [0.5, 0]], [[0.09, 0.3], [0.41, 0.3]]],
  B: [0.46, [[0, 0], [0, 1], [0.44, 1, Q], [0.44, 0.52, Q], [0, 0.52]], [[0.2, 0.52], [0.46, 0.52, Q], [0.46, 0, Q], [0, 0]]],
  D: [0.46, [[0, 0], [0, 1], [0.46, 1, Q + 0.04], [0.46, 0, Q + 0.04], [0, 0]]],
  E: [0.4, [[0.4, 1], [0, 1], [0, 0], [0.4, 0]], [[0, 0.52], [0.35, 0.52]]],
  G: [0.47, [[0.47, 0.76], [0.47, 1, Q], [0, 1, Q], [0, 0, Q], [0.47, 0, Q], [0.47, 0.46], [0.26, 0.46]]],
  H: [0.47, [[0, 0], [0, 1]], [[0.47, 0], [0.47, 1]], [[0, 0.52], [0.47, 0.52]]],
  I: [0, [[0, 0], [0, 1]]],
  M: [0.6, [[0, 0], [0, 1], [0.3, 0.12], [0.6, 1], [0.6, 0]]],
  N: [0.47, [[0, 0], [0, 1], [0.47, 0], [0.47, 1]]],
  O: [0.47, [[0.235, 1], [0, 1, Q], [0, 0, Q], [0.47, 0, Q], [0.47, 1, Q], [0.235, 1]]],
  R: [0.46, [[0, 0], [0, 1], [0.44, 1, Q], [0.44, 0.5, Q], [0, 0.5]], [[0.22, 0.5], [0.46, 0]]],
  S: [0.45, [[0.45, 0.76], [0.45, 1, Q], [0, 1, Q], [0, 0.54, Q], [0.45, 0.48, Q], [0.45, 0, Q], [0, 0, Q], [0, 0.24]]],
  T: [0.44, [[0, 1], [0.44, 1]], [[0.22, 1], [0.22, 0]]],
  U: [0.46, [[0, 1], [0, 0, Q + 0.03], [0.46, 0, Q + 0.03], [0.46, 1]]],
  V: [0.5, [[0, 1], [0.25, 0], [0.5, 1]]],
  W: [0.74, [[0, 1], [0.18, 0], [0.37, 0.92], [0.56, 0], [0.74, 1]]],
  Y: [0.5, [[0, 1], [0.25, 0.44], [0.5, 1]], [[0.25, 0.44], [0.25, 0]]],
  0: [0.45, [[0.225, 1], [0, 1, Q], [0, 0, Q], [0.45, 0, Q], [0.45, 1, Q], [0.225, 1]]],
  1: [0.24, [[0, 0.76], [0.2, 1], [0.2, 0]]],
  2: [0.45, [[0, 0.76], [0, 1, Q], [0.44, 1, Q], [0.44, 0.58, Q], [0, 0], [0.45, 0]]],
  3: [0.45, [[0, 0.78], [0, 1, Q], [0.43, 1, Q], [0.43, 0.53, Q], [0.18, 0.53]], [[0.18, 0.53], [0.45, 0.53, Q], [0.45, 0, Q], [0, 0, Q], [0, 0.22]]],
  4: [0.5, [[0.38, 0], [0.38, 1], [0, 0.26], [0.5, 0.26]]],
  5: [0.45, [[0.41, 1], [0.05, 1], [0.03, 0.52], [0.12, 0.62, 0.08], [0.45, 0.62, Q], [0.45, 0, Q], [0, 0, Q], [0, 0.22]]],
  7: [0.44, [[0, 1], [0.44, 1], [0.14, 0]]],
  9: [0.45, [[0.45, 0.6], [0.45, 0.4, Q], [0, 0.4, Q], [0, 1, Q], [0.45, 1, Q], [0.45, 0, Q], [0, 0, Q], [0, 0.2]]],
  '.': [0, [[0, 0], [0, 0.01]]],
  '/': [0.36, [[0, -0.04], [0.36, 1.04]]],
};
const CAP = 1.1, STROKE = 0.19, AT = 17.34;    // [R] capitals 1.28 over their strokes, centred at this radius
// [R] back render: what is cut, the clock angle of its middle and the angle it spans. 903.21247 is the serial number of the
// watch in Sinn's own picture.
const WORDS = [['NAVIGATIONSUHR', 60.8, 41.4], ['TITAN / GRADE 5', 120.6, 36.8], ['MADE IN GERMANY', 180.4, 44.3], ['WD 20 BAR', 240.2, 25.5], ['903.21247', 299.9, 24.7]];

/** Each letter of a line with its clock angle, spaced out to the span measured on the picture. */
function setLine([text, mid, span]) {
  const chars = [...text], w = chars.map(c => (c === ' ' ? 0.1 : LETTERS[c][0]) * CAP), ink = span * DEG * AT - STROKE;
  const gap = (ink - w.reduce((a, b) => a + b, 0)) / (chars.length - 1);
  let x = -ink / 2;
  return chars.flatMap((c, i) => { const m = x + w[i] / 2; x += w[i] + gap; return c === ' ' ? [] : [{ c, w: w[i], a: mid * DEG + m / AT }]; });
}

// each row: 90 degrees and 4 to spare at each end, so that the whole ring is 11264 pixels round: the kit's grain, 512 to a
// tile, then goes round it 11 times at exactly two pixels to one. At any odd scale the two sets of pixels beat into a grid.
const ROUND = 11264, ROW = { w: 3072, h: 320, from: 15 * DEG, span: 3072 / ROUND * 360 * DEG, r0: R0 - 0.2, r1: R1 + 0.2 };
ROW.lead = (ROW.span - 90 * DEG) / 2;

/** Draw every word on the four rows in the current style. */
function engrave(x) {
  for (let q = 0; q < 4; q++) {
    const a0 = ROW.from + q * 90 * DEG - ROW.lead, sx = ROW.w / ROW.span, sy = ROW.h / (ROW.r1 - ROW.r0);
    x.save();
    x.beginPath(); x.rect(0, q * ROW.h, ROW.w, ROW.h); x.clip();
    /** Units of mm at radius r, clock angle a, +Y outward. */
    const at = (a, r, fn) => { x.save(); x.translate((a - a0) * sx, q * ROW.h + (ROW.r1 - r) * sy); x.scale(sx / AT, -sy); fn(); x.restore(); };
    x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = STROKE;
    for (const word of WORDS) for (const { c, w, a } of setLine(word)) {
      for (const turn of [0, TAU]) at(a + turn, AT, () => {
        for (const line of LETTERS[c].slice(1)) {
          const p = line.map(([u, v, r]) => [u * CAP - w / 2, (v - 0.5) * CAP, (r || 0) * CAP]);
          x.beginPath(); x.moveTo(p[0][0], p[0][1]);
          for (let i = 1; i < p.length - 1; i++) { if (p[i][2]) x.arcTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i][2]); else x.lineTo(p[i][0], p[i][1]); }
          x.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
          x.stroke();
        }
      });
    }
    // Sinn's script stands straight, not bent round the ring: every point of it is carried into the sheet by itself
    for (const poly of script(6.72, {})) {
      x.beginPath();
      poly.forEach(([px, py], i) => {
        const X = px - 0.42, Y = py + 17.42, a = Math.atan2(X, Y), r = Math.hypot(X, Y);   // [R] x -3.8 to 2.95, foot at 16.3
        const k = a < a0 - 40 * DEG ? TAU : 0;
        const u = (a + k - a0) * sx, v = q * ROW.h + (ROW.r1 - r) * sy;
        if (i) x.lineTo(u, v); else x.moveTo(u, v);
      });
      x.closePath(); x.fill();
    }
    x.restore();
  }
}

/** The ring's colour and normal maps: the kit's own grain, with the engraving's slopes added to it. */
function ringMaps(M) {
  const W = ROW.w, H = ROW.h * 4;
  const canvas = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  // depth, 0 at the face to 1 at the cut's floor, its edges softened into slopes
  const [, x] = canvas();
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  x.fillStyle = x.strokeStyle = '#fff';
  engrave(x);
  const ink = x.getImageData(0, 0, W, H).data, depth = new Float32Array(W * H), tmp = new Float32Array(W * H);
  for (let i = 0; i < depth.length; i++) depth[i] = ink[i * 4] / 255;
  const soften = (rx, ry) => {   // two box passes, along and across, inside the rows' own bands
    for (let y = 0; y < H; y++) { let s = 0; const o = y * W; for (let k = -rx; k <= rx; k++) s += depth[o + Math.min(W - 1, Math.max(0, k))]; for (let i = 0; i < W; i++) { tmp[o + i] = s / (2 * rx + 1); s += depth[o + Math.min(W - 1, i + rx + 1)] - depth[o + Math.max(0, i - rx)]; } }
    for (let i = 0; i < W; i++) { let s = 0; for (let k = -ry; k <= ry; k++) s += tmp[Math.min(H - 1, Math.max(0, k)) * W + i]; for (let y = 0; y < H; y++) { depth[y * W + i] = s / (2 * ry + 1); s += tmp[Math.min(H - 1, y + ry + 1) * W + i] - tmp[Math.max(0, y - ry) * W + i]; } }
  };
  const mx = W / (ROW.span * AT), my = H / 4 / (ROW.r1 - ROW.r0);   // pixels to a millimetre
  soften(3, 2); soften(2, 1);
  const bn = M.brushN.image.data, bc = M.brushC.image.data, S = M.brushN.image.width;
  const lead = ROUND * ROW.lead / (2 * Math.PI);
  const [cn, xn] = canvas(), [cc, xc] = canvas(), nrm = xn.createImageData(W, H), col = xc.createImageData(W, H), DEEP = 0.085;
  for (let y = 0; y < H; y++) {
    // a row carries on where the last one stopped, so the grain passes from one quarter to the next without a step
    const v = (y % ROW.h % S) * S * 4, start = Math.floor(y / ROW.h) * ROUND / 4 - lead + ROUND;
    const up = y ? -W : 0, down = y < H - 1 ? W : 0;
    for (let i = 0; i < W; i++) {
      const k = y * W + i, at = Math.round(start + i), g0 = v + (at >> 1) % S * 4, g1 = at & 1 ? v + ((at >> 1) + 1) % S * 4 : g0;
      const grain = (d, o) => (d[g0 + o] + d[g1 + o]) / 2;
      const l = i ? -1 : 0, r = i < W - 1 ? 1 : 0;
      const sx = -DEEP * (depth[k + r] - depth[k + l]) / 2 * mx, sy = -DEEP * (depth[k + up] - depth[k + down]) / 2 * my;   // slopes, x along and y outward
      const cut = depth[k], floor = 1 - 0.4 * cut;
      let nx = (grain(bn, 0) / 127.5 - 1) * floor - sx, ny = (grain(bn, 1) / 127.5 - 1) * floor - sy;
      const m = Math.hypot(nx, ny, 1); nx /= m; ny /= m;
      nrm.data[k * 4] = (nx * 0.5 + 0.5) * 255; nrm.data[k * 4 + 1] = (ny * 0.5 + 0.5) * 255; nrm.data[k * 4 + 2] = (0.5 / m + 0.5) * 255; nrm.data[k * 4 + 3] = 255;
      const wall = Math.min(1, Math.hypot(sx, sy) * 1.3), g = grain(bc, 0) * (1 - 0.1 * cut) * (1 - 0.5 * wall);
      col.data[k * 4] = col.data[k * 4 + 1] = col.data[k * 4 + 2] = g; col.data[k * 4 + 3] = 255;
    }
  }
  xn.putImageData(nrm, 0, 0); xc.putImageData(col, 0, 0);
  const tex = (c, space) => { const t = new THREE.CanvasTexture(c); t.colorSpace = space; t.anisotropy = M.maxAniso; return t; };
  return { map: tex(cc, THREE.SRGBColorSpace), normalMap: tex(cn, THREE.NoColorSpace) };
}

// ------------------------------------------------------------------------------------------ the part

export function buildBack({ M, F, report }) {
  const group = new THREE.Group(); group.name = 'back';
  const polished = [], satin = [], blast = [], dark = [];
  const add = (g, mat, name) => { const m = new THREE.Mesh(g, mat); m.name = name; group.add(m); return m; };

  // the sloping face, a quarter to a row of the sheet; its outer edge is broken by a hair of a chamfer
  const lean = Math.atan2(RING - EDGE, R1 - R0), faces = [];
  const slope = (c) => [Math.sin(c.a) * Math.sin(lean), Math.cos(c.a) * Math.sin(lean), Math.cos(lean)];
  const out = (c) => [Math.sin(c.a), Math.cos(c.a), 0];
  for (let q = 0; q < 4; q++) {
    const a0 = ROW.from + q * 90 * DEG, cols = columns(a0, a0 + 90 * DEG);
    const rOut = (c) => (c.cut ? c.r : R1 - 0.05);
    // in eight steps outward: a strip wider at one end than the other stretches the grain differently in its two triangles
    const step = (c, k) => { const r = R0 + (rOut(c) - R0) * k / 8; return [r, height(r)]; };
    for (let b = 0; b < 8; b++) faces.push(strips(cols, (c, k) => step(c, b + k), (c, k, r) => [
      (c.a - a0 + ROW.lead) / ROW.span, 1 - (q + (ROW.r1 - r) / (ROW.r1 - ROW.r0)) / 4], slope));
    // the edge below it, satin with the grain round it, cut down by the notches
    const uvEdge = (c, k, r, h) => [c.a * R1 / BRUSH_TILE, h / BRUSH_TILE];
    satin.push(strips(cols, (c, k) => [R1, k ? (c.cut ? FLOOR : EDGE - 0.05) : TOP], uvEdge, out));
    const bright = cols.filter(c => !c.cut);
    polished.push(strips(bright, (c, k) => (k ? [R1 - 0.05, height(R1 - 0.05)] : [R1, EDGE - 0.05]), () => [0, 0], (c) => [Math.sin(c.a) * 0.6, Math.cos(c.a) * 0.6, 0.8]));
    // the notches: a flat blasted floor and a wall standing up to the face
    blast.push(strips(cols.filter(c => c.cut), (c, k) => [k ? R1 : c.r, FLOOR], () => [0, 0], () => [0, 0, 1]));
  }
  for (const deg of NOTCH.at) {
    const run = [];
    for (let i = 0; i <= 40; i++) { const d = -PHI * Math.cos(Math.PI * i / 40), r = notchR(d); run.push([d, r]); }
    const pts = [[-PHI, R1], ...run, [PHI, R1]].map(([d, r]) => { const a = deg * DEG + d; return [r * Math.sin(a), r * Math.cos(a), r]; });
    const P = [], N = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l, 0];
      const ha = Math.max(FLOOR, height(Math.min(a[2], R1 - 0.05))), hb = Math.max(FLOOR, height(Math.min(b[2], R1 - 0.05)));
      P.push(a[0], a[1], FLOOR, b[0], b[1], hb, b[0], b[1], FLOOR, a[0], a[1], FLOOR, a[0], a[1], ha, b[0], b[1], hb);
      for (let k = 0; k < 6; k++) N.push(...n);
    }
    // the wall must face into the notch, that is outward at its round end: turn it if it does not
    const mid = Math.floor(pts.length / 2) * 18, axis = [Math.sin(deg * DEG), Math.cos(deg * DEG)];
    if (N[mid] * axis[0] + N[mid + 1] * axis[1] < 0) for (let i = 0; i < N.length; i++) N[i] = -N[i];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
    // make the winding agree with the normals
    const e = (i, k) => P[i * 3 + k] - P[k], cz = [e(1, 1) * e(2, 2) - e(1, 2) * e(2, 1), e(1, 2) * e(2, 0) - e(1, 0) * e(2, 2)];
    if (cz[0] * N[0] + cz[1] * N[1] < 0) for (const key of ['position', 'normal', 'uv']) {
      const t = g.attributes[key], n = t.itemSize;
      for (let i = 0; i < t.count; i += 3) for (let k = 0; k < n; k++) { const s = t.array[(i + 1) * n + k]; t.array[(i + 1) * n + k] = t.array[(i + 2) * n + k]; t.array[(i + 2) * n + k] = s; }
    }
    blast.push(g);
  }

  // the step between the ring and the glass, the seat under it, and the lip that closes the gap to the mid-case
  polished.push(lathe([[[R0, RING], [R0 - 0.06, RING - 0.03], [D.backGlassR + 0.04, RING - 0.2]]], { segs: 256 }));
  dark.push(lathe([[[D.backGlassR + 0.04, RING - 0.2], [D.backGlassR + 0.02, RING - 0.6]]], { segs: 192 }));
  dark.push(flatRing(D.underR - 0.4, R1, TOP, { segs: 192, down: true }));
  // the wall between the glass and the movement, and the case's holding ring round the calibre, in shadow
  dark.push(lathe([[[D.backGlassR + 0.3, RING - 0.6], [D.backGlassR + 0.3, 1.0]]], { segs: 192 }));
  dark.push(flatRing(D.backGlassR - 0.05, D.backGlassR + 0.6, RING - 0.6, { segs: 192, down: true }));

  const plain = (g) => (g.index ? g.toNonIndexed() : g), join = (list) => merge(list.map(plain));
  const ringMat = F.neutral(F.tiSatin.clone());
  Object.assign(ringMat, ringMaps(M));
  ringMat.normalScale = new THREE.Vector2(0.8, 0.8);
  // the grain's direction, given rather than worked out from each triangle: clockwise round the ring
  const face = join(faces), pos = face.attributes.position, T = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) { const l = Math.hypot(pos.getX(i), pos.getY(i)); T.set([pos.getY(i) / l, -pos.getX(i) / l, 0, 1], i * 4); }
  face.setAttribute('tangent', new THREE.BufferAttribute(T, 4));
  add(face, ringMat, 'back-engraved-ring');
  add(join(satin), F.tiSatin, 'back-edge');
  add(join(polished), F.tiPolished, 'back-polished');
  add(join(blast), F.tiBlast, 'back-notches');
  add(join(dark), F.dark, 'back-shadow');

  // the sapphire, its edge broken by a chamfer; it sits a tenth proud of the ring
  const G = D.backGlassR;
  const glass = add(lathe([[[G, RING - 0.3], [G, FACE - 0.22]], [[G, FACE - 0.22], [G - 0.22, FACE]], [[G - 0.22, FACE], [0, FACE]]], { segs: 192 }), M.crystal, 'crystal back');
  glass.renderOrder = 20;

  let tris = 0; group.traverse(o => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (report) report.back = { triangles: Math.round(tris), notches: NOTCH.at.length };
  group.rotation.y = Math.PI;
  return { group };
}
