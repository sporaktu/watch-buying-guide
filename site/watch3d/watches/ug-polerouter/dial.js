// The dial of the Polerouter Date UGPO002: the blue disc in four quarters, its print, the raised emblem and hour dots, the
// ribbed steel ring with its markers, and the date in its frame.
// Measured on C, the maker's dial close-up (38.6 px a mm, centre 204.3, 533.6), and checked on F, its straight front (16.78 px
// a mm, centre 531.7, 619.8). Heights are estimates, judged on P, the press three-quarter picture: no side view exists.
// Clock angles are degrees clockwise from 12.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, roundPoly } from '../../kit/geo.js';
import { mmCanvas, onCircle, polar } from '../../kit/type.js';
import { finishMaterial } from '../../kit/finishes.js';
import { D } from './dims.js';
import { PRINT, inCase, lampFlash, roomLevel } from './finish.js';

// NOT IN DIMS: the blue of the metal itself [R]. On F the lit quarters read 0, 100, 148 and the shaded ones 0, 22, 37: one hue,
// green to blue 0.42 in light. P leans a little less to green (0.37). This is between them.
const DISC_BLUE = '#127cbc';
// Which quarters are brushed in circles (the others are sunray), counted clockwise from 12. The two straight fronts show arcs
// from 12 to 3 and from 6 to 9; the press and cloth photographs show them in the other two. Built to the front: [1, 3] swaps.
const CIRCLED = [0, 2];

// ------------------------------------------------------------------------------------------------------------- print sizes
const HALF = D.dialR + 0.02;              // half the painted canvas, mm
const DOT_R = 11.99;                      // NOT IN DIMS: [R] circle fitted to the dots, F 11.98 and C 11.99
const DOT_PAIR = 2.65;                    // NOT IN DIMS: [R] the two dots at 12 lie this many degrees either side
const STROKE = [11.86, 12.28], STROKE_W = 0.085;   // NOT IN DIMS: [R] C
const LINE_W = 0.072;                     // NOT IN DIMS: [R] C
const UP = [[11.6, 9.9], [3.72, -5.4], [-6.41, -11.46]], ACROSS = [-11.46, 10.2];   // NOT IN DIMS: [R] C, F: the crosshair's pieces
// Hours carry dots; 14 and 16 lie under the date frame; SWISS and MADE stand where 32 and 28 would be [R, C].
const STROKES = Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5 && ![14, 16, 28, 32].includes(i));
const DOT_HOURS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11];

// Letters as pen lines in a box 1 by 1, drawn after C by eye. The nib is wider than tall where the face has contrast.
const O = 'M.5 1C.78 1 1 .78 1 .5C1 .22 .78 0 .5 0C.22 0 0 .22 0 .5C0 .78 .22 1 .5 1Z';
const ABC = {
  A: 'M0 0L.5 1L1 0M.19 .31L.81 .31', C: 'M1 .84C.9 .95 .77 1 .62 1C.26 1 0 .79 0 .5C0 .21 .26 0 .62 0C.77 0 .9 .05 1 .16',
  D: 'M0 0L0 1L.36 1C.79 1 1 .8 1 .5C1 .2 .79 0 .36 0Z', E: 'M1 1L0 1L0 0L1 0M0 .52L.85 .52',
  G: 'M.93 .85C.84 .95 .71 1 .56 1C.23 1 0 .79 0 .5C0 .21 .23 0 .56 0C.77 0 .91 .06 1 .16L1 .47L.62 .47',
  I: 'M0 0L0 1', L: 'M0 1L0 0L1 0', M: 'M0 0L.07 1L.5 .2L.93 1L1 0', N: 'M0 0L0 1L1 0L1 1', O,
  P: 'M0 0L0 1L.5 1C.84 1 1 .87 1 .7C1 .52 .84 .39 .5 .39L0 .39',
  R: 'M0 0L0 1L.46 1C.79 1 .93 .88 .93 .73C.93 .57 .79 .46 .46 .46L0 .46M.53 .4L1 0',
  S: 'M.92 .83C.84 .94 .7 1 .5 1C.24 1 .06 .9 .06 .75C.06 .59 .24 .55 .5 .5C.79 .45 .97 .4 .97 .25C.97 .1 .77 0 .5 0C.26 0 .09 .07 0 .19',
  T: 'M0 1L1 1M.5 1L.5 0', U: 'M0 1L0 .38C0 .12 .19 0 .5 0C.81 0 1 .12 1 .38L1 1', V: 'M0 1L.5 0L1 1', W: 'M0 1L.27 0L.5 .93L.73 0L1 1',
};
// NOT IN DIMS: foot and cap, nib, and the left and right edge of every letter, mm [R, C]. `lean` is the slant to the right.
const LINES = [
  { text: 'UNIVERSAL', y: [5.815, 6.77], nib: [0.125, 0.12], at: [-3.65, -2.9, -2.648, -1.896, -1.596, -1.471, -1.307, -0.417, -0.25, 0.332, 0.554, 1.232, 1.368, 1.944, 2.045, 2.913, 3.071, 3.655] },
  { text: 'GENEVE', y: [4.985, 5.475], nib: [0.085, 0.083], at: [-1.398, -0.949, -0.812, -0.516, -0.367, 0.024, 0.196, 0.496, 0.592, 1.034, 1.128, 1.426] },
  // the minute hand hides the last three letters on every picture found: set by the first line's own widths and gaps [E]
  { text: 'POLEROUTERDATE', y: [3.965, 4.61], nib: [0.142, 0.092], lean: 0.22, at: [-4.598, -4.138, -4.071, -3.311, -3.216, -2.782, -2.642, -2.209, -2.066, -1.575, -1.484, -0.736, -0.616, -0.001, 0.087, 0.664, 0.748, 1.175, 1.322, 1.818, 2.25, 2.88, 2.965, 3.645, 3.5, 4.08, 4.165, 4.6] },
  { text: 'MICROTOR', y: [-6.215, -5.585], nib: [0.093, 0.098], at: [-2.368, -1.723, -1.537, -1.444, -1.305, -0.781, -0.621, -0.175, -0.078, 0.546, 0.6, 1.051, 1.09, 1.725, 1.864, 2.312] },
];
const GRAVE = [[0.29, 5.655], [0.4, 5.565]];  // the accent on GENÈVE's second E
// NOT IN DIMS: SWISS and MADE, tops to the centre: the clock angle of each letter's left and right edge [R, C unrolled].
const RIM = { foot: 12.31, cap: 0.43, nib: 0.07, set: [['SWISS', [196.6, 195, 194.75, 192, 191.6, 191.28, 190.9, 189.35, 189, 187.5]], ['MADE', [172.2, 169.9, 169.5, 167.7, 167.3, 165.6, 165.2, 163.75]]] };

/** One letter or figure in the box x0..x1 by y0..y1; the nib is nw wide and nh tall. */
function pen(x, d, x0, x1, y0, y1, nw, nh) {
  const p = new Path2D();
  p.addPath(new Path2D(d), { a: Math.max(1e-6, (x1 - x0 - nw) / nw), b: 0, c: 0, d: (y1 - y0 - nh) / nh, e: 0, f: 0 });
  x.save();
  x.beginPath(); x.rect(x0 - nw, y0, x1 - x0 + 2 * nw, y1 - y0); x.clip();        // slanted legs end level, points end flat [R, C]
  x.translate(x0 + nw / 2, y0 + nh / 2);
  x.scale(nw, nh);
  x.lineWidth = 1; x.lineCap = 'square'; x.lineJoin = 'miter'; x.miterLimit = 5;
  x.stroke(p);
  x.restore();
}

function drawPrint(x) {
  const seg = (a, b, c, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
  x.lineCap = 'butt';
  x.lineWidth = LINE_W;
  for (const [a, b] of UP) seg(0, a, 0, b);
  seg(ACROSS[0], 0, ACROSS[1], 0);
  x.lineWidth = STROKE_W;
  for (const m of STROKES) seg(...polar(STROKE[0], m * 6), ...polar(STROKE[1], m * 6));
  for (const L of LINES) {
    x.save();
    if (L.lean) x.transform(1, 0, L.lean, 1, -L.lean * (L.y[0] + L.y[1]) / 2, 0);
    [...L.text].forEach((ch, i) => pen(x, ABC[ch], L.at[2 * i], L.at[2 * i + 1], ...L.y, ...L.nib));
    x.restore();
  }
  x.lineWidth = 0.085;
  seg(...GRAVE[0], ...GRAVE[1]);
  for (const [text, at] of RIM.set) [...text].forEach((ch, i) => {
    const mid = (at[2 * i] + at[2 * i + 1]) / 2, w = (at[2 * i] - at[2 * i + 1]) * DEG * (RIM.foot - RIM.cap / 2);
    onCircle(x, RIM.foot, mid, () => pen(x, ABC[ch], -w / 2, w / 2, 0, RIM.cap, RIM.nib, RIM.nib), true);
  });
}

/** Red holds how much print covers a point, green how much shade: two plain amounts, turned into ink by printMaterial(). */
function paintPrint(size) {
  const { c, x, k } = mmCanvas(size, HALF);
  x.fillStyle = '#000'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.globalCompositeOperation = 'lighter';
  // A stated trick: the soft shade the thick print, the dots, the emblem and the date frame throw is painted [R, C: below each].
  // The shapes themselves are drawn off the canvas, so only their shadows land on it.
  const cast = (draw, blur, dy, amount) => {
    x.save();
    x.shadowColor = `rgb(0,${Math.round(255 * amount)},0)`; x.shadowBlur = blur * k;
    x.shadowOffsetX = 3 * size; x.shadowOffsetY = dy * k;
    x.translate(-3 * size / k, 0);
    x.fillStyle = x.strokeStyle = '#000';
    draw();
    x.restore();
  };
  cast(() => drawPrint(x), 0.09, 0.05, 0.5);
  cast(() => { for (const [px, py] of dotPlaces()) { x.beginPath(); x.arc(px, py, D.dotR, 0, TAU); x.fill(); } }, 0.16, 0.05, 0.55);
  const u = emblemRing(0).concat(emblemRing(1).reverse()), frame = frameLoop(FRAME.out);
  const fill = (l) => { x.beginPath(); l.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.closePath(); x.fill(); };
  for (const [blur, dy, amount] of [[0.2, 0.05, 0.5], [0.55, 0.16, 0.45]]) { cast(() => fill(u), blur, dy, amount); cast(() => fill(frame), blur, dy, amount); }
  x.fillStyle = x.strokeStyle = 'rgb(255,0,0)';
  drawPrint(x);
  return c;
}

// ---------------------------------------------------------------------------------------------------------------- geometry
/** Collects flat faces; corners anticlockwise as seen from outside. Coordinates for a texture are plain millimetres. */
function facets() {
  const P = [], N = [], U = [];
  const tri = (a, b, c) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
    if (l < 1e-9) return;
    for (const p of [a, b, c]) { P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); U.push(p[0], p[1]); }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  return {
    tri, quad,
    /** A face whose two ends, a b and c d, have normals of their own, so that it reads as slightly crowned. */
    crowned(a, b, c, d, ab, cd) { for (const [p, n] of [[a, ab], [b, ab], [c, cd], [a, ab], [c, cd], [d, cd]]) { const l = Math.hypot(...n); P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); U.push(p[0], p[1]); } },
    /** The band between two closed loops of equal length, both anticlockwise from above: from the lower or outer one to the other. */
    band: (A, B) => A.forEach((a, i) => { const j = (i + 1) % A.length; quad(a, A[j], B[j], B[i]); }),
    geometry() {
      const g = new THREE.BufferGeometry();
      for (const [name, list, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      return g;
    },
  };
}

// The disc is level to about dialStepR and then leans outward: the lean comes on over DISC_BEND and stays [R, F and C].
const DISC_BEND = [9.7, 10.7], DISC_OUT = D.dialR + 0.2;     // it runs on under the ring
const bend = (r) => { const t = Math.min(1, Math.max(0, (r - DISC_BEND[0]) / (DISC_BEND[1] - DISC_BEND[0]))); return t * t * (3 - 2 * t); };
const LEAN = D.dialDrop / (D.dialR - (DISC_BEND[0] + DISC_BEND[1]) / 2);
function discZ(r) {
  const w = DISC_BEND[1] - DISC_BEND[0], t = Math.min(1, Math.max(0, (r - DISC_BEND[0]) / w));
  return D.dialZ - LEAN * (w * (t ** 3 - t ** 4 / 2) + Math.max(0, r - DISC_BEND[1]));
}
const DISC_RINGS = [0, 0.6, 2.5, 5, 7.5, DISC_BEND[0], ...Array.from({ length: 8 }, (_, i) => DISC_BEND[0] + (i + 1) / 8 * (DISC_BEND[1] - DISC_BEND[0])), 11.6, DISC_OUT];
const PER_QUARTER = 96;
/** The disc's surface between two clock angles (whole steps of a quarter / 96) and two radii of DISC_RINGS. */
function discPatch(s0, s1, rings, lift = 0, uvHalf = 0) {
  const at = (j) => (s0 + j) * 90 / PER_QUARTER * DEG;
  // i runs outward and j clockwise, so the face is turned over to look up
  const g = gridGeo(rings.length, s1 - s0 + 1, (i, j, o) => { const r = rings[i], a = at(j); o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = discZ(r) + lift; },
    (i, j, o) => { const r = rings[i], a = at(j); o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); if (uvHalf) { o[0] = 0.5 + o[0] / (2 * uvHalf); o[1] = 0.5 + o[1] / (2 * uvHalf); } }, { flip: true });
  const N = g.attributes.normal;          // exact normals: the lean is slight and shows only through them
  rings.forEach((r, i) => { for (let j = 0; j <= s1 - s0; j++) { const l = LEAN * bend(r), h = Math.hypot(1, l), a = at(j); N.setXYZ(i * (s1 - s0 + 1) + j, l * Math.sin(a) / h, l * Math.cos(a) / h, 1 / h); } });
  return g;
}
const HOLE_STEPS = 8, HOLE_R = 10.52;     // the hole under the date frame: 8 steps, 7.5 degrees, either side of 3
/** One quarter, 0 to 3 clockwise from 12, with its share of the hole for the date. */
function quarter(q) {
  const s = q * PER_QUARTER, e = s + PER_QUARTER;
  if (q > 1) return [discPatch(s, e, DISC_RINGS)];
  const rings = [...DISC_RINGS, HOLE_R].sort((a, b) => a - b), cut = rings.indexOf(HOLE_R);
  return [discPatch(s, e, rings.slice(0, cut + 1)), q ? discPatch(s + HOLE_STEPS, e, rings.slice(cut)) : discPatch(s, e - HOLE_STEPS, rings.slice(cut))];
}

/** What carries the print: the whole disc less the date's hole, or the print's shade would lie over the date. */
function printSheets() {
  const rings = [...DISC_RINGS.map(r => Math.min(r, D.dialR)), HOLE_R].sort((a, b) => a - b), cut = rings.indexOf(HOLE_R), three = PER_QUARTER + HOLE_STEPS;
  return [discPatch(0, 4 * PER_QUARTER, rings.slice(0, cut + 1), 0.02, HALF), discPatch(three, three + 4 * PER_QUARTER - 2 * HOLE_STEPS, rings.slice(cut), 0.02, HALF)];
}

function dotPlaces() { return [-DOT_PAIR, DOT_PAIR, ...DOT_HOURS.map(h => h * 30)].map(a => polar(DOT_R, a)); }
/** The pale domed dots [R, P]: shallow caps standing on the disc. */
function dots() {
  const h = 0.13, foot = 0.03, n = 7, z = discZ(DOT_R);
  const run = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 90 * DEG; return [D.dotR * Math.cos(a), foot + (h - foot) * Math.sin(a)]; });
  return dotPlaces().map(([x, y]) => lathe([[[D.dotR, -0.05], [D.dotR, foot]], run], { segs: 40, tile: 1 }).translate(x, y, z));
}

// The emblem: a U of two parallel ridges with a groove between, the outer one coming to a small point at its foot [R, C, P].
// NOT IN DIMS: its half widths, the level its arms end at, the level its curves start at, and how far they go down.
const U_OUT = 0.865, U_IN = 0.363, U_TOP = 9.6, U_MID = 8.46, U_OUT_DROP = 0.77, U_IN_DROP = 0.355, U_POINT = 0.07;
const U_H = 0.36;                         // [E] its height over the disc, from its shadow
/** The line a share f of the way from the outer edge (0) to the inner one (1), from the left arm's end to the right one's. */
function emblemRing(f) {
  const w = U_OUT + (U_IN - U_OUT) * f, d = U_OUT_DROP + (U_IN_DROP - U_OUT_DROP) * f, out = [[-w, U_TOP]];
  for (let i = 0; i <= 40; i++) { const a = Math.PI * (1 + i / 40), x = w * Math.cos(a); out.push([x, U_MID + d * Math.sin(a) - U_POINT * (1 - f) * Math.max(0, 1 - Math.abs(x) / 0.13)]); }
  return [...out, [w, U_TOP]];
}
function emblem() {
  const m = facets(), z = D.dialZ;
  const cut = [[0, -0.04], [0, U_H - 0.09], [0.09, U_H], [0.36, U_H], [0.5, U_H - 0.17], [0.64, U_H], [0.91, U_H], [1, U_H - 0.09], [1, -0.04]];
  const L = cut.map(([f, h]) => emblemRing(f).map(([x, y]) => [x, y, z + h]));
  for (let i = 1; i < L.length; i++) for (let j = 1; j < L[0].length; j++) m.quad(L[i - 1][j - 1], L[i - 1][j], L[i][j], L[i][j - 1]);
  for (const j of [0, L[0].length - 1]) for (let i = 1; i < L.length; i++) {    // the arms' cut ends, looking to 12
    const low = (p) => [p[0], p[1], z - 0.04], [a, b] = j ? [L[i][j], L[i - 1][j]] : [L[i - 1][j], L[i][j]];
    m.quad(low(b), low(a), a, b);
  }
  return m.geometry();
}

// ------------------------------------------------------------------------------------------------------- ring and markers
const RING_SLOPE = (D.ringZ1 - D.ringZ0) / (D.ringR1 - D.dialR), ringZ = (r) => D.ringZ0 + (r - D.dialR) * RING_SLOPE;
const RIB_R = 12.74;                      // NOT IN DIMS: [R] F and C: the plain band ends and the ribs begin
const MARK_DEG = 3.03, MARK_H = 0.5;      // NOT IN DIMS: [R] C: sides on radii 3.03 degrees either side of the hour. [E, P] height over the ring
const PAIR_DEG = 3.56, PAIR_W = 1.34;     // NOT IN DIMS: [R] F: the pair at 12, each of one width, its middle this far off 12
const UNDER_FRAME = [7.8, 14.56];         // the ring's opening for the date, degrees off 3 and outer radius: both under the frame's flat rim
// NOT IN DIMS: [R] C and F agree: the band round the date frame reads 31 to 45 where the ring reads 205, and is this wide above,
// below and outside the frame. A stated trick: it is painted on the ring, which runs on under the frame without a gap.
const FRAME_SHADE = [0.22, 0.14, 0.31];
// NOT IN DIMS: [R] C and F: the ribs stop this far short of a marker, which stands in a plain slot: 150 beside it, then 55.
const SLOT = 0.3;

function ring() {
  const P = [], N = [], U = [], R = [], I = [];
  // rows of [radius, height, share of the ribs, lean inward of the normal (dz/dr)]; `gap` degrees left open either side of 3
  const sheet = (rows, gap, segs) => {
    const base = P.length / 3, a0 = 90 + gap, a1 = 450 - gap;
    for (const [r, z, rib, s] of rows) for (let j = 0; j <= segs; j++) {
      const a = (a0 + (a1 - a0) * j / segs) * DEG, h = s === Infinity ? [1, 0] : [s / Math.hypot(1, s), 1 / Math.hypot(1, s)];
      P.push(r * Math.sin(a), r * Math.cos(a), z); N.push(-h[0] * Math.sin(a), -h[0] * Math.cos(a), h[1]); U.push(r * Math.sin(a), r * Math.cos(a)); R.push(rib);
    }
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < segs; j++) { const a = base + (i - 1) * (segs + 1) + j, b = a + segs + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  };
  const on = (r, rib) => [r, ringZ(r), rib, RING_SLOPE], [gap, past] = UNDER_FRAME;
  sheet([[D.dialR, discZ(D.dialR) - 0.1, 0, Infinity], [D.dialR, D.ringZ0, 0, Infinity]], gap, 320);
  sheet([on(D.dialR, 0), on(RIB_R - 0.03, 0), on(RIB_R + 0.09, 1), on(past, 1)], gap, 320);
  sheet([on(past - 0.02, 1), on(D.ringR1, 1)], 0, 360);        // unbroken outside the opening [R, P]
  sheet([[D.ringR1, D.ringZ1, 0, 0], [D.ringR1 + 0.25, D.ringZ1, 0, 0]], 0, 240);   // runs on under the bezel
  const g = new THREE.BufferGeometry();
  for (const [name, list, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['rib', R, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  g.setIndex(I);
  return g;
}

/** One marker: its middle on clock angle `deg`, half as wide as w0 / 2 at its inner end and w1 / 2 at its outer one. */
function marker(m, deg, w0, w1) {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG), r0 = D.markerR0 + 0.16, r1 = D.markerR1;
  const SIDE = 0.24, IN = 0.27, OUT = 0.2, FALL = 0.23;        // NOT IN DIMS: [R] C and P: the bevels' widths. [E] their fall
  const half = (r) => (w0 + (w1 - w0) * (r - r0) / (r1 - r0)) / 2;
  const loop = (side, a, b, over) => [[-half(a) + side, a], [half(a) - side, a], [half(b) - side, b], [-half(b) + side, b]]
    .map(([x, r]) => [x * c + r * s, -x * s + r * c, ringZ(r) + over]);
  const foot = loop(0, r0, r1, -0.12), edge = loop(0, r0, r1, MARK_H - FALL), top = loop(SIDE, r0 + IN, r1 - OUT, MARK_H);
  m.band(foot, edge); m.band(edge, top);
  // NOT IN DIMS: [R] F: every top runs evenly from about 235 at one end to 195 at the other, so it is a little crowned along its length
  const at = (i, j, f) => top[i].map((v, k) => v + (top[j][k] - v) * f), n = 6;
  const up = (f) => { const l = RING_SLOPE - Math.tan(5.6 * DEG) * (2 * f - 1); return [-l * s, -l * c, 1]; };
  for (let i = 0; i < n; i++) m.crowned(at(0, 3, i / n), at(1, 2, i / n), at(1, 2, (i + 1) / n), at(0, 3, (i + 1) / n), up(i / n), up((i + 1) / n));
}
const MARK_HOURS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11];
function markers() {
  const m = facets(), w = (r) => 2 * r * Math.sin(MARK_DEG * DEG);
  for (const h of MARK_HOURS) marker(m, h * 30, w(D.markerR0 + 0.16), w(D.markerR1));
  for (const e of [-1, 1]) marker(m, e * PAIR_DEG, PAIR_W, PAIR_W);
  return m.geometry();
}

// --------------------------------------------------------------------------------------------------------------- the date
// The frame as four-cornered loops: inner edge x and half height, outer edge x and half height, how far the outer edge swells
// (it follows the ring), corner radius. Read off C through its centre line.
const D_FRAME_DEG = D.dateHalfDeg, tanF = Math.tan(D_FRAME_DEG * DEG), FRAME_R1 = D.dateR1, FRAME_X1 = FRAME_R1 * Math.cos(D_FRAME_DEG * DEG);
const FRAME = {
  out: [D.dateR0, D.dateR0 * tanF, FRAME_X1, FRAME_X1 * tanF, FRAME_R1 - FRAME_X1, 0.12],
  rim: [D.dateR0 + 0.05, D.dateR0 * tanF - 0.045, FRAME_X1 - 0.05, FRAME_X1 * tanF - 0.055, FRAME_R1 - FRAME_X1, 0.1],
  lip: [10.6, 1.35, 14.33, 1.8, 0.1, 0.07],
  sill: [D.dateOpen0, 1.075, 13.84, 1.26, D.dateOpen1 - 13.84, 0.06],
};
function frameLoop([a, ha, b, hb, swell, r]) {
  const out = [], push = (p) => { const t = (p[0] - a) / (b - a); out.push([p[0] + swell * Math.max(0, 1 - (p[1] / hb) ** 2) * t, p[1]]); };
  const p = roundPoly([[a, -ha], [b, -hb], [b, hb], [a, hb]], r, 4);
  p.forEach((q, i) => {                   // the outer edge is cut finer, so that it can swell; corner arcs are 5 points each
    push(q);
    if (i === 9) for (let k = 1; k < 12; k++) push([b, q[1] + (p[10][1] - q[1]) * k / 12]);
  });
  return out;
}
function dateFrame() {
  const m = facets(), z = (l, h) => frameLoop(l).map(([x, y]) => [x, y, h]);
  const low = D.dateDiscZ - 0.06, L = [z(FRAME.out, low), z(FRAME.out, D.dateTop - 0.05), z(FRAME.rim, D.dateTop), z(FRAME.lip, D.dateTop - 0.01), z(FRAME.sill, D.dateDiscZ + 0.14), z(FRAME.sill, low)];
  for (let i = 1; i < L.length; i++) m.band(L[i - 1], L[i]);
  return m.geometry();
}
// The figures, pen lines in a box 1 by 1. 1 and 8 are drawn after C; the others follow their round, even-lined manner [E].
// Width in mm, and how far the round ones reach over and under the flat ones.
const FLAT_H = 1.46, ROUND = 0.1, FIG_NIB = [0.225, 0.212], FIG_GAP = 0.28;   // NOT IN DIMS: [R] C. The 8 is 1.67 high, the 1 is 1.46
const SIX = 'M.72 1C.42 .8 0 .55 0 .315C0 .12 .2 0 .5 0C.8 0 1 .12 1 .315C1 .51 .8 .63 .5 .63C.3 .63 .13 .57 .05 .46';
const FIGURES = {
  0: [1.18, 1, 1, O], 1: [0.2, 0, 0, 'M0 0L0 1'], 2: [1.02, 1, 0, 'M.03 .7C.05 .88 .22 1 .5 1C.78 1 .96 .87 .96 .69C.96 .56 .85 .44 .66 .34L.02 0L1 0'],
  3: [1.04, 1, 1, 'M.06 .8C.13 .93 .28 1 .5 1C.77 1 .93 .9 .93 .765C.93 .63 .77 .54 .42 .54C.8 .54 1 .44 1 .275C1 .11 .8 0 .5 0C.24 0 .06 .08 0 .23'],
  4: [1.2, 0, 0, 'M.76 0L.76 1L0 .27L1 .27'], 5: [1.04, 0, 1, 'M.9 1L.2 1L.1 .55C.2 .62 .34 .66 .5 .66C.81 .66 1 .53 1 .33C1 .13 .8 0 .5 0C.25 0 .08 .07 0 .2'],
  6: [1.12, 1, 1, SIX], 7: [1.04, 0, 0, 'M0 1L1 1L.3 0'], 9: [1.12, 1, 1, SIX],
  8: [1.22, 1, 1, 'M.5 1C.77 1 .93 .9 .93 .765C.93 .63 .77 .53 .5 .53C.23 .53 .07 .63 .07 .765C.07 .9 .23 1 .5 1ZM.5 .53C.81 .53 1 .43 1 .265C1 .1 .81 0 .5 0C.19 0 0 .1 0 .265C0 .43 .19 .53 .5 .53Z'],
};
const DATE = { x: 12.35, w: 3.8, h: 2.9 };
function paintDate(c, day) {
  const x = c.getContext('2d'), k = c.width / DATE.w;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = '#f1f1ef'; x.fillRect(0, 0, c.width, c.height);
  // A stated trick: what the deep frame keeps from the disc is painted, most under its upper side [R, C: 120 there, 240 below].
  const shade = (x0, y0, x1, y1, amount) => {
    const g = x.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(24,25,28,${amount})`); g.addColorStop(0.5, `rgba(24,25,28,${amount * 0.42})`); g.addColorStop(1, 'rgba(24,25,28,0)');
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  };
  const up = (DATE.h / 2 - 1.2) * k, left = (D.dateOpen0 - DATE.x + DATE.w / 2) * k, right = (D.dateOpen1 - DATE.x + DATE.w / 2) * k;
  shade(0, up, 0, up + 1.25 * k, 0.5); shade(left, 0, left + 0.4 * k, 0, 0.26); shade(right, 0, right - 0.4 * k, 0, 0.2);
  x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
  x.strokeStyle = '#070708';
  const set = [...String(day)].map(d => [d, ...FIGURES[d]]);
  let at = -(set.reduce((s, f) => s + f[1], 0) + FIG_GAP * (set.length - 1)) / 2;
  for (const [d, w, over, under, lines] of set) {
    const y0 = -FLAT_H / 2 - ROUND * under, y1 = FLAT_H / 2 + ROUND * over;
    x.save();
    if (d === '9') { x.translate(2 * at + w, 0); x.scale(-1, -1); }     // a 6 turned over
    pen(x, lines, at, at + w, y0, y1, ...FIG_NIB);
    x.restore();
    at += w + FIG_GAP;
  }
}

// ------------------------------------------------------------------------------------------------------------- the light
// The kit's studio has its bright lamps where neither finish catches them from the front, and one reflection a point cannot show
// brushing at all: seen square on, every groove mirrors the same spot. So the disc and the ring each look into a small room of
// their own, as the steel does (rooms.js), and each point of them gathers a fan of reflections across its grooves.
// A stated trick: the rooms are invented. They stand still in the watch's axes, so all of it moves as the watch turns. They are
// worked out in the shader and not made into textures, for three.js softens those until the dark between the lamps is gone.
const ROOMS = /* glsl */`
  vec3 mirrored( vec3 n, vec3 toEye ) { return ( vec4( reflect( - toEye, n ), 0.0 ) * viewMatrix ).xyz; }
  // A lamp above and a weaker one low down, with dark between: a groove lying across the way to a lamp lights up. The figures are
  // fitted to F, 9 radii and 48 clock angles; the outer lights only keep the tipped dial from going dark.
  float discRoom( vec3 d ) {
    float u = d.y * 0.995 + d.x * 0.100, w = d.x * 0.995 - d.y * 0.100;
    float up = smoothstep( 0.300, 0.580, u ) * ( 1.0 - smoothstep( 0.730, 1.010, u ) );
    float low = smoothstep( 0.342, 0.502, - u ) * ( 1.0 - smoothstep( 0.522, 0.682, - u ) );
    float lamps = ( 6.0 * up + 1.3 * low ) * ( 1.0 - 0.547 * smoothstep( 0.097, 0.447, abs( w ) ) );
    float outer = 0.8 * smoothstep( 0.78, 0.98, abs( u ) ) + 0.6 * smoothstep( 0.5, 0.85, abs( w ) ) * ( 1.0 - 0.5 * smoothstep( 0.3, 0.7, abs( u ) ) );
    return 0.020 + ( lamps + outer ) * smoothstep( - 0.35, 0.1, d.z );
  }
  // What the less even scratches of the sunray quarters gather from all round, with a glow where the rim leans up toward 11.
  float discHaze( vec3 d ) { return 0.1 + 0.6 * smoothstep( - 0.293, 0.207, d.y + 0.5 * d.x ) + 1.533 * smoothstep( 0.07, 0.23, 0.819 * d.y - 0.574 * d.x ); }
  // The ribs lie across the light at 3 and 9 and along it at 12 and 6. Fitted to F's light and dark in twelve places round the ring.
  float ringRoom( vec3 d ) {
    float a = d.x * d.x - d.y * d.y;
    float top = mix( 0.475, 1.700, smoothstep( - 0.100, 0.100, a ) ), flank = mix( 1.152, 0.294, smoothstep( - 0.173, 0.173, a ) );
    return mix( flank, top, smoothstep( 0.45, 0.86, d.z ) ) * mix( 0.45, 1.0, smoothstep( - 0.3, 0.35, d.z ) ) * ( 1.0 - 0.103 * d.x + 0.254 * d.y );
  }
  // The markers' polish. On F every slope that looks up is white, every one that looks sideways or a little down is black, and
  // straight down is pale; the line between lies lower for the markers near 12, for the lamp stood close. y is the place, mm.
  float markerRoom( vec3 d, float y ) {
    float line = - 0.063 - 0.031 * y, slope = mix( 0.035, 1.3, smoothstep( line - 0.22, line + 0.22, d.y ) ) + 0.5 * smoothstep( 0.8, 0.95, - d.y );
    float lean = min( length( d.xy ) - 0.34, 0.3 ), top = 0.739 + 0.582 * lean + dot( d.xy, vec2( - 0.905, 0.425 ) ) * ( 0.227 - 2.549 * lean );
    return mix( slope, max( top, 0.12 ), smoothstep( 0.1, 0.5, d.z ) );
  }
  // The date frame is satin: soft light from above. F and C read 110 on its upper wall, 201 on the lower, 119 and 159 left and right.
  float frameRoom( vec3 d ) { return mix( max( 0.35 + 0.42 * d.y - 0.16 * d.x, 0.2 ), 0.78 + 0.1 * d.y, smoothstep( 0.2, 0.7, d.z ) ); }`;

/** Runs `more` after whatever a material already does to its shader. `key` names the change. */
function addShader(m, key, more) {
  const before = m.onBeforeCompile, old = m.customProgramCacheKey();
  m.onBeforeCompile = (s, renderer) => { before.call(m, s, renderer); more(s); };
  m.customProgramCacheKey = () => `${old}|ug-polerouter ${key}`;
  return m;
}
/** A copy of a finish with its shader change, which three.js leaves behind when it clones. */
const copyOf = (m) => Object.assign(m.clone(), { onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey });

// Hands and emblem shade what the metal mirrors too: a mirror takes no shadow, but this one is mostly lamp light.
const KEY_SHADOW = /* glsl */`
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if ( receiveShadow ) {
      DirectionalLightShadow q = directionalLightShadows[ 0 ];
      radiance *= mix( SHADED, 1.0, getShadow( directionalShadowMap[ 0 ], q.shadowMapSize, q.shadowIntensity, q.shadowBias, q.shadowRadius, vDirectionalShadowCoord[ 0 ] ) );
    }
  #endif`;

/** One of the disc's two finishes. The kit works out which way the grooves run; the fan across them is added here. */
function blue(kind, base, { measures, haze, tone = 0.15 }) {
  const m = finishMaterial(kind, { color: DISC_BLUE, metalness: 1, roughness: 0.3, anisotropy: 0.85, measures, relief: 0.022, tone, glare: 0 });
  m.envMap = base.envMap;      // three.js wants one here; what the disc mirrors is worked out below
  return addShader(inCase(m, 0.75), `disc ${haze}`, (s) => {
    // Bare metal mirrors white light at a flat angle, and the blue went pale from the side. The colour lies in the finish: keep it blue.
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = 0.1;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${ROOMS}`).replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      {
        float fan = 0.0, all = 0.0;
        for ( int i = - 4; i <= 4; i ++ ) {
          float t = float( i ) / 4.0, w = exp( - 2.25 * t * t );
          fan += w * discRoom( mirrored( normalize( geometryNormal + material.anisotropyT * t * 0.379 ), geometryViewDir ) );
          all += w;
        }
        float seen = mix( fan / all, discHaze( mirrored( geometryNormal, geometryViewDir ) ), ${haze.toFixed(3)} );
        iblIrradiance = irradiance = vec3( 0.0 );        // light from all round would lift every quarter alike and hide the brushing
        // A film's shoulder: facing a lamp the blue stays blue. Tipped away from the eye the disc looks straight into the upper lamp,
        // so the shoulder comes sooner there, at the brightest blue on the maker's pictures; straight on nothing changes.
        float most = mix( 0.6, 1.4, smoothstep( 0.80, 0.98, dot( geometryNormal, geometryViewDir ) ) );
        radiance = vec3( most * ( 1.0 - exp( - seen * 1.036 / most ) ) * envMapIntensity );
        ${KEY_SHADOW.replace('SHADED', '0.4')}
      }`);
  });
}

/** Ribs worked out in the shader. Each pixel averages the ribs under it, so they fade to an even satin and never shimmer. */
function ribbed(base) {
  const m = copyOf(base);
  return addShader(inCase(m, 0.6), 'ribs', (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float rib; varying float vRib; varying vec2 vRibP; varying vec3 vRibX; varying vec3 vRibY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRib = rib; vRibP = position.xy; vRibX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vRibY = normalMatrix * vec3( 0.0, 1.0, 0.0 );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vRib; varying vec2 vRibP; varying vec3 vRibX; varying vec3 vRibY;\n${ROOMS}`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      {
        float r = length( vRibP ), turn = atan( vRibP.x, vRibP.y ), n = ${D.ribs.toFixed(1)} / ${TAU.toFixed(6)};
        float px = length( fwidth( vRibP ) ) * 0.7071 * n / r;                  // ribs to a pixel
        // From two pixels a rib on, a pixel takes in one whole rib, from a fixed start: the average is the same wherever a rib
        // is begun, so nothing is left to beat against the pixels. Sharp lights need more samples to average true.
        float foot = min( 1.0, px * ( 1.0 + smoothstep( 0.3, 0.5, px ) ) ), start = foot < 1.0 ? turn * n : 0.0;
        int count = foot > 0.5 ? 24 : 8;
        vec3 way = normalize( ( vRibX * vRibP.y - vRibY * vRibP.x ) / r );       // clockwise, along the ring
        way = normalize( way - geometryNormal * dot( way, geometryNormal ) );
        float got = 0.0;
        for ( int i = 0; i < 24; i ++ ) {
          if ( i >= count ) break;
          float f = fract( start + foot * ( ( float( i ) + 0.5 ) / float( count ) - 0.5 ) ) * 2.0 - 1.0;      // 0 on a rib's crest, 1 in the groove
          float open = 1.0 - 0.591 * smoothstep( 0.6, 1.0, abs( f ) );                               // little light reaches the groove
          got += ringRoom( mirrored( normalize( geometryNormal + way * ( vRib * 1.800 * f * abs( f ) ) ), geometryViewDir ) ) * mix( 1.0, open, vRib );
        }
        iblIrradiance = irradiance = vec3( 0.0 );
        // A stated trick: where ribs are too small to draw, a soft wave three ribs long stands in for them, as faint as on F shrunk to
        // the same size (4.4 of 255 from its mean). Without it the ring looks plain. It goes too before it could shimmer.
        float far = smoothstep( 0.45, 0.62, px ) * ( 1.0 - smoothstep( 0.95, 1.3, px ) );
        got *= 1.0 + 0.085 * far * vRib * cos( turn * n * ${(TAU / 3).toFixed(6)} );
        radiance = vec3( got / float( count ) * envMapIntensity );
        reflectedLight.directSpecular = vec3( 0.0 );       // the lamps are in the room already; their own glint takes the ring for smooth and bleaches it
        // the plain slot each marker stands in
        float deg = degrees( turn ), off = abs( mod( deg + 15.0, 30.0 ) - 15.0 );
        float gap = abs( deg ) < 15.0 ? abs( off - ${PAIR_DEG.toFixed(3)} ) * ${DEG.toFixed(6)} * r - ${(PAIR_W / 2).toFixed(3)} : ( off - ${MARK_DEG.toFixed(3)} ) * ${DEG.toFixed(6)} * r;
        float mm = length( fwidth( vRibP ) ) * 0.7071;
        if ( abs( deg - 90.0 ) > 15.0 && r > ${(RIB_R - 0.03).toFixed(3)} && r < ${(D.markerR1 + 0.1).toFixed(3)} ) radiance = mix( vec3( mix( 0.3, 0.045, smoothstep( 0.1, 0.17, gap ) ) * envMapIntensity ), radiance, smoothstep( ${(SLOT - 0.03).toFixed(3)} - 0.5 * mm, ${(SLOT + 0.03).toFixed(3)} + 0.5 * mm, gap ) );
        // the deep shade round the date frame: how far out of it, over the shade's width above, below and outside
        // the two ways are taken together, which rounds the shade's corners as on C
        float side = deg - 90.0;
        float clear = length( max( vec2( ( abs( side ) - ${D_FRAME_DEG.toFixed(3)} ) * ${DEG.toFixed(6)} * r / ( side < 0.0 ? ${FRAME_SHADE[0].toFixed(3)} : ${FRAME_SHADE[1].toFixed(3)} ), ( r - ${FRAME_R1.toFixed(3)} ) / ${FRAME_SHADE[2].toFixed(3)} ), 0.0 ) );
        radiance *= mix( 0.08, 1.0, smoothstep( 0.3, 1.05, clear ) );
        ${KEY_SHADOW.replace('SHADED', '0.55')}
      }`);
  });
}

/** A copy of a finish that mirrors one of the rooms above; `room` is written in the shader's language. */
function facing(base, key, room) {
  return addShader(inCase(copyOf(base), 0.65, 'sharp'), key, (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vUp;\n${ROOMS}`).replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      {
        vec3 d = mirrored( geometryNormal, geometryViewDir );
        iblIrradiance = irradiance = vec3( 0.0 );
        ${lampFlash(0.65)}
        radiance = vec3( ${room} * envMapIntensity ) + flash;
      }`);
  });
}

/** White ink over its own soft shade, from the two amounts painted by paintPrint(). It is paint, not metal, so it stays white. */
function printMaterial(map) {
  const m = new THREE.MeshStandardMaterial({ color: PRINT, map, metalness: 0, roughness: 0.6, transparent: true, depthWrite: false });
  return addShader(m, 'print', (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      vec2 paint = texture2D( map, vMapUv, - 0.5 ).rg;       // a little sharper than the usual mip level: the lines are fine
      float shade = paint.g * ( 1.0 - paint.r );
      diffuseColor = vec4( diffuse * paint.r / max( paint.r + shade, 1e-4 ), paint.r + shade );`);
  });
}

// --------------------------------------------------------------------------------------------------------------- build
export function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group(), began = performance.now(), own = [];
  const keep = (o) => { own.push(o); return o; };
  const add = (g, mat, name, { cast = false, receive = true } = {}) => {
    const o = new THREE.Mesh(g, mat);
    o.name = name; o.castShadow = cast; o.receiveShadow = receive;
    group.add(o);
    return o;
  };
  // Each quarter is brushed on its own, and the two sunray ones not equally even: the one from 3 to 6 is the hazier [R] F.
  const circled = keep(blue('grain', F.ring, { measures: [0.05, 0, 0, 0], haze: 0.031 }));
  const sunray = [0.395, 0.75].map(haze => keep(blue('sunburst', F.ring, { measures: [1100, 0, 0, 0], haze, tone: 0.09 })));   // fine and faint: no long streaks on C [R]
  for (let q = 0; q < 4; q++) quarter(q).forEach(g => add(g, CIRCLED.includes(q) ? circled : sunray[q === 1 || q === 2 ? 1 : 0], `disc quarter ${q + 1}`));

  const print = keep(new THREE.CanvasTexture(paintPrint(Math.min(4096, renderer.capabilities.maxTextureSize))));
  print.anisotropy = M.maxAniso; print.colorSpace = THREE.NoColorSpace;     // amounts, not a colour
  const ink = keep(printMaterial(print));
  for (const g of printSheets()) add(g, ink, 'print').renderOrder = -1;
  const painted = performance.now() - began;

  const pale = keep(new THREE.MeshPhysicalMaterial({ color: PRINT, metalness: 0, roughness: 0.32 }));
  const domes = dots();
  domes.forEach(g => add(g, pale, 'hour dot', { receive: false }));
  // the shadow map is too coarse for faces this small, so they throw a shadow and take none
  add(emblem(), F.applied, 'emblem', { cast: true, receive: false });
  add(ring(), keep(ribbed(F.ring)), 'ribbed ring');
  add(markers(), keep(facing(F.applied, 'markers', 'markerRoom( d, vUp )')), 'markers', { cast: true, receive: false });

  const satin = keep(facing(F.applied, 'date frame', 'frameRoom( d )'));
  satin.roughness = 0.24;                 // P: the frame is finely frosted, not a mirror
  // One slope of it faces the night view's moon and shone white by itself, brighter than anything but the lume.
  const moon = { value: 1 };
  addShader(satin, 'moon', (s) => {
    s.uniforms.moon = moon;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float moon;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= moon;');
  });
  add(dateFrame(), satin, 'date frame', { cast: true, receive: false }).onBeforeRender = (renderer, scene) => { moon.value = roomLevel(scene); };
  const page = document.createElement('canvas');
  page.width = 1216; page.height = 928;
  const dates = keep(new THREE.CanvasTexture(page));
  dates.colorSpace = THREE.SRGBColorSpace; dates.anisotropy = M.maxAniso;
  // Kept under full white: over it, a pixel half on a figure comes out white and the strokes wear thin. Read a little sharp, too.
  const paper = addShader(keep(new THREE.MeshStandardMaterial({ map: dates, color: 0xcfcfcd, roughness: 1, metalness: 0, envMapIntensity: 0.6 })), 'date disc', (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -0.6 )'));
  });
  add(new THREE.PlaneGeometry(DATE.w, DATE.h), paper, 'date disc', { receive: false }).position.set(DATE.x, 0, D.dateDiscZ);

  let day = 0;
  const tick = (date) => {
    if (date.getDate() === day) return;
    day = date.getDate();
    paintDate(page, day);
    dates.needsUpdate = true;
  };
  tick(new Date());

  // checks
  const warn = (ok, text) => { if (!ok) report.warnings.push(`dial: ${text}`); };
  let triangles = 0;
  const top = {};
  for (const o of group.children) {
    const g = o.geometry, n = g.attributes.position.count;
    triangles += (g.index ? g.index.count : n) / 3;
    g.computeBoundingBox();
    top[o.name] = g.boundingBox.max.z + o.position.z;
    warn(g.attributes.normal && g.attributes.uv, `${o.name} has no normals or coordinates`);
    warn(Object.values(g.attributes).every(a => a.array.every(Number.isFinite)), `${o.name} has a number missing`);
  }
  warn(triangles <= 120000, `${triangles} triangles, over 120,000`);
  warn(STROKES.length === 44, `${STROKES.length} minute strokes, not 44`);
  warn(domes.length === 12, `${domes.length} hour dots, not 12`);
  for (const L of [...LINES, ...RIM.set.map(([text, at]) => ({ text, at }))]) warn(L.at.length === 2 * L.text.length, `${L.text} has ${L.at.length / 2} places for ${L.text.length} letters`);
  warn(top['ribbed ring'] < D.glassUnder - 0.5, 'the ring reaches the crystal');
  warn(top.markers <= D.markerTop + 0.01, `the markers reach ${top.markers.toFixed(3)}, over ${D.markerTop}`);
  warn(top['date frame'] <= D.minuteZ - 0.4, 'the minute hand meets the date frame');
  warn(top.emblem <= D.hourZ - 0.4, 'the hour hand meets the emblem');
  report.dial = { triangles, meshes: group.children.length, paintMs: Math.round(painted), ms: Math.round(performance.now() - began), minuteStrokes: STROKES.length, dots: domes.length };
  return { group, tick, dispose: () => { for (const o of own) o.dispose(); } };
}
