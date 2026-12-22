// The dial: the fine-blasted silver plate with its print, the two sunk sub-dials, the date window with its frame and disc,
// and the polished ring round it all. 0,0 is the centre, +Y is 12.
// - Every letter and figure is this file's own drawing: a line skeleton with round ends, set into the ink box measured on
//   the maker's picture. IWC is a filled outline, read off the same picture.
// - STATED TRICK. The stage's lamps are warm and the display case's are warm and blue. On the maker's pictures this dial is
//   neutral in every light, so its materials keep how bright the light is and drop its tint, and strong light is held back the way
//   a photographer sets an exposure, so the plate never burns out (neutral).
// - STATED TRICK. The steep ring round the dial mirrors the dial, which a room map does not hold: its shader works out where the
//   mirrored ray meets the dial and shows that tone, drawn out along the circle as the ring's fine turning does (mirrorsDial).
// - STATED TRICK. The date frame's four walls carry a baked tone (WALLS), and the disc below them a baked shade that stays with the
//   window: the soft lights of both rooms reach every wall alike, and the frame would vanish from the front.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, merge, rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { COL } from './finish.js';

const HALF = D.dialR + 0.2;     // half the painted canvas, mm: the plate runs on under the ring
const FLOOR_Z = D.dialZ - D.subDrop;
const INK = '#0d0d0d';          // darker than COL.ink, which is the tone the finished print shows under its lacquer
const BOLD = 0.02;              // added to every printed line: on screen the bright ground eats that much of it

// NOT IN DIMS: all of these are measured on iwc-501702-front-orig.jpg (81.75 px/mm) unless said otherwise.
const RAIL = { line: 0.073, bar: 0.22, open: [168.3, 192.4] };              // the track is open at 6, between these two bars (degrees)
const SUB = { floor: 5.9, step: 6.17, circle: 5.77, line: 0.12, long: 4.145, short: 5.33, stroke: 0.105, pitch: 0.154 };
const NUM = { feet: 4.135, top: 5.015, line: 0.108 };                       // small seconds' figures, radii
const RES = { r0: 4.257, r1: 5.735, line: 0.1, gap: 30, corner: 0.13, feet: 4.6, top: 5.37, num: 0.105 };
const FRAME = { r0: 12.33, r1: 16.84, half0: 1.59, half1: 2.07, wall: 0.3, corner: 0.1 };   // on IW501701's picture, where the frame is clean
// Tone of the frame's walls from the outer edge to the opening, then down to the disc: the light comes from the upper left, so the
// upper and left walls lie in shade.
const WALLS = { left: [0.66, 0.6, 0.46, 0.34, 0.3], low: [1.06, 1.08, 1.08, 0.95, 0.7], right: [1.1, 1.14, 1.14, 0.95, 0.6], top: [0.9, 0.86, 0.76, 0.5, 0.35] };
const DATE = { r: 14.715, h: 2.385, w: 1.085, one: 0.6, gap: 0.195, line: 0.268, flat: 0.05, squeeze: 0.8 };
const RING = { foot: 18.24, groove: 18.5, grooveZ: 6.74 };                  // the plate shows out to 18.24 at 12, 2, 5 and 9, not to D.dialR; a dark groove stands at 18.5
const CELL = { w: 3.4, h: 4.4, cols: 7, rows: 5 };                          // one day's field on the date canvas, mm

// ------------------------------------------------------------------------------------------------------------ letters
// A skeleton lives in a box from 0,0 (lower left) to 1,1. M, L and C are the canvas's own; E is part of an ellipse:
// centre, half axes, first and last angle in degrees, anticlockwise from the right.
const S_ = (s) => s.trim().split(/\s*(?=[MLCEZ])/).map(c => [c[0], ...(c.slice(1).trim() ? c.slice(1).trim().split(/[\s,]+/).map(Number) : [])]);
const ROUND = 'E.5 .5 .5 .5 0 360 Z';
const GLYPH = Object.fromEntries(Object.entries({
  A: 'M0 0 L.5 1 L1 0 M.17 .34 L.83 .34',
  C: 'E.52 .5 .52 .5 29 331',
  D: 'M0 0 L0 1 L.42 1 C.8 1 1 .8 1 .5 C1 .2 .8 0 .42 0 Z',
  E: 'M1 1 L0 1 L0 0 L1 0 M0 .52 L.93 .52',
  F: 'M1 1 L0 1 L0 0 M0 .49 L.92 .49',
  H: 'M0 0 L0 1 M1 0 L1 1 M0 .51 L1 .51',
  I: 'M.5 0 L.5 1',
  M: 'M0 0 L0 1 L.5 0 L1 1 L1 0',
  N: 'M0 0 L0 1 L1 0 L1 1',
  O: ROUND,
  S: 'M.96 .74 C.94 .92 .76 1 .5 1 C.2 1 .04 .88 .04 .74 C.04 .57 .25 .55 .52 .5 C.82 .44 1 .41 1 .25 C1 .08 .78 0 .5 0 C.2 0 .02 .09 0 .28',
  T: 'M0 1 L1 1 M.5 1 L.5 0',
  U: 'M0 1 L0 .38 C0 .12 .18 0 .5 0 C.82 0 1 .12 1 .38 L1 1',
  W: 'M0 1 L.27 0 L.5 1 L.73 0 L1 1',
  Y: 'M0 1 L.5 .45 L1 1 M.5 .45 L.5 0',
  // SCHAFFHAUSEN is set in a rounder, more open face than the rest
  c: 'E.63 .5 .63 .5 54 306',
  s: 'M.93 .87 C.82 .97 .68 1 .5 1 C.22 1 .06 .88 .06 .74 C.06 .6 .25 .55 .5 .51 C.8 .46 1 .4 1 .25 C1 .08 .78 0 .48 0 C.28 0 .1 .05 0 .15',
  0: 'M.5 1 C.84 1 1 .85 1 .62 L1 .38 C1 .15 .84 0 .5 0 C.16 0 0 .15 0 .38 L0 .62 C0 .85 .16 1 .5 1 Z',
  1: 'M1 0 L1 1 M0 .74 L.3 .74 C.72 .74 1 .84 1 1',
  2: 'M.03 .72 C.03 .88 .2 1 .5 1 C.82 1 1 .89 1 .73 C1 .57 .88 .49 .6 .37 C.28 .25 .04 .19 0 0 L1 0',
  3: 'M.03 .75 C.07 .92 .25 1 .48 1 C.78 1 .94 .89 .94 .76 C.94 .6 .76 .53 .42 .53 M.5 .53 C.82 .53 1 .42 1 .27 C1 .1 .78 0 .5 0 C.22 0 .03 .1 0 .27',
  4: 'M.76 0 L.76 1 L0 .27 L1 .27',
  5: 'M1 1 L.16 1 L.05 .5 C.15 .58 .3 .63 .51 .63 C.82 .63 1 .51 1 .33 C1 .13 .8 0 .48 0 C.22 0 .04 .09 0 .25',
  6: 'M.97 .79 C.92 .93 .76 1 .53 1 C.18 1 0 .78 0 .42 C0 .15 .2 0 .5 0 C.8 0 1 .13 1 .31 C1 .5 .8 .62 .52 .62 C.24 .62 0 .52 0 .36',
  7: 'M0 1 L1 1 C.72 .74 .42 .4 .33 0',
  8: 'E.5 .765 .43 .235 0 360 Z E.5 .265 .5 .265 0 360 Z',
  9: 'M.03 .21 C.08 .07 .24 0 .47 0 C.82 0 1 .22 1 .58 C1 .85 .8 1 .5 1 C.2 1 0 .87 0 .69 C0 .5 .2 .38 .48 .38 C.76 .38 1 .48 1 .64',
}).map(([k, v]) => [k, S_(v)]));
// The date's figures: a narrow face with square ends, read off the 25 on the maker's picture; round figures stand a little over flat ones.
const DATE_GLYPH = { 0: GLYPH[0], 8: GLYPH[8], ...Object.fromEntries(Object.entries({
  1: 'M1 -.1 L1 1.1 M-.2 .77 L.1 .77 C.65 .77 1 .84 1 1.1',
  2: 'M.035 .68 C.035 .88 .22 1 .53 1 C.82 1 1 .88 1 .72 C1 .6 .93 .53 .78 .445 C.34 .29 .03 .22 0 .025 L1.127 .025',
  3: 'M.03 .71 C.03 .89 .22 1 .5 1 C.78 1 .95 .89 .95 .76 C.95 .61 .78 .535 .5 .535 L.33 .535 M.45 .535 C.82 .535 1 .42 1 .27 C1 .1 .8 0 .5 0 C.2 0 0 .1 0 .275',
  4: 'M.78 -.1 L.78 1.1 M.8 1.1 L.0 .27 L1.13 .27',
  5: 'M1.04 .978 L.19 .978 L.03 .46 M.05 .49 C.14 .58 .32 .62 .52 .62 C.82 .62 1 .51 1 .32 C1 .12 .78 0 .47 0 C.17 0 0 .1 0 .235',
  6: 'M.96 .75 C.95 .91 .78 1 .53 1 C.18 1 0 .78 0 .42 C0 .15 .2 0 .5 0 C.8 0 1 .13 1 .31 C1 .5 .8 .62 .52 .62 C.24 .62 0 .55 0 .42',
  7: 'M-.127 .978 L1 .978 C.74 .74 .42 .4 .33 -.1',
  9: 'M.04 .25 C.05 .09 .22 0 .47 0 C.82 0 1 .22 1 .58 C1 .85 .8 1 .5 1 C.2 1 0 .87 0 .69 C0 .5 .2 .38 .48 .38 C.76 .38 1 .45 1 .58',
}).map(([k, v]) => [k, S_(v)])) };

/** Draws one glyph's skeleton so that its INK fills the box x0..x1, y0..y1 with a line of width lw. */
function glyph(x, name, x0, x1, y0, y1, lw, face = GLYPH) {
  const h = lw / 2, w = Math.max(0, x1 - x0 - lw), t = y1 - y0 - lw, X = (u) => x0 + h + u * w, Y = (v) => y0 + h + v * t;
  x.lineWidth = lw + (face === GLYPH ? BOLD : 0); x.beginPath();
  for (const [c, ...a] of face[name]) {
    if (c === 'M') x.moveTo(X(a[0]), Y(a[1]));
    else if (c === 'L') x.lineTo(X(a[0]), Y(a[1]));
    else if (c === 'C') x.bezierCurveTo(X(a[0]), Y(a[1]), X(a[2]), Y(a[3]), X(a[4]), Y(a[5]));
    else if (c === 'Z') x.closePath();
    else for (let i = 0; i <= 48; i++) { const q = (a[4] + (a[5] - a[4]) * i / 48) * DEG; x[i ? 'lineTo' : 'moveTo'](X(a[0] + a[2] * Math.cos(q)), Y(a[1] + a[3] * Math.sin(q))); }
  }
  x.stroke();
}
/** Runs fn in a frame that stands on a circle: +Y outward at `deg` clockwise from 12, or inward when `inward`. */
function on(x, cx, cy, deg, fn, inward = false) {
  x.save(); x.translate(cx, cy); x.rotate(-(deg + (inward ? 180 : 0)) * DEG); fn(); x.restore();
}
const circle = (x, cx, cy, r, w, a0 = 0, a1 = 360) => { x.lineWidth = w + BOLD / 2; x.beginPath(); x.arc(cx, cy, r, (90 - a1) * DEG, (90 - a0) * DEG); x.stroke(); };
const line = (x, x0, y0, x1, y1, w) => { x.lineWidth = w + BOLD / 2; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };

// IWC, in pixels of a crop of the maker's picture: 212.55 to the mm, its corner at -3.2, 11.4.
const LOGO = [
  'M95 152 L244 152 L244 159 C221 163 205 180 205 210 L204 530 C204 560 222 574 247 580 L247 588 L92 588 L92 580 C118 574 135 560 135 530 L136 210 C136 180 119 163 95 159 Z',
  `M281 152 L437 152 L437 158 C414 163 402 180 406 206 L492 462 L575 264 L556 206 C546 180 533 164 511 159 L511 152 L666 152 L666 158 C639 164 628 180 633 206
   L717 456 L808 206 C815 180 804 164 773 159 L773 152 L905 152 L905 158 C880 164 862 180 851 206 L711 578 C703 594 695 594 687 578 L594 326 L484 578 C476 594 464 594 456 578 L331 212 C322 185 305 165 281 159 Z`,
  `M1249 158 C1253 154 1257 156 1258 161 L1264 270 C1264 288 1250 291 1244 276 C1221 214 1175 178 1112 178 C1015 178 968 270 968 375 C968 485 1020 568 1105 568 C1165 568 1214 545 1247 503
   C1256 492 1267 498 1262 511 C1238 570 1175 602 1105 602 C975 602 889 510 889 385 C889 245 985 146 1108 146 C1152 146 1185 168 1218 177 C1234 181 1241 171 1249 158 Z`,
].map(S_);

// Every word: glyph and ink box, mm.
const WORDS = [
  { y0: 7.06, y1: 7.702, lw: 0.129, set: [['s', -4.795, -4.33], ['c', -4.073, -3.523], ['H', -3.217, -2.667], ['A', -2.373, -1.761], ['F', -1.468, -0.991], ['F', -0.685, -0.208],
    ['H', 0.08, 0.63], ['A', 0.942, 1.566], ['U', 1.798, 2.361], ['s', 2.654, 3.119], ['E', 3.425, 3.902], ['N', 4.225, 4.795]] },
  { y0: -8.061, y1: -7.254, lw: 0.139, set: [['A', -3.804, -3.095], ['U', -2.862, -2.202], ['T', -1.982, -1.346], ['O', -1.162, -0.379], ['M', -0.11, 0.697], ['A', 0.93, 1.639],
    ['T', 1.7, 2.336], ['I', 2.569, 2.704], ['C', 2.985, 3.694]] },
];
const OVER = { O: 0.014, C: 0.018, c: 0.01, s: 0.01, U: 0.006 };   // round letters stand a little over the line and under it
// SWISS MADE leans along the rail's circle with its feet outward: middle of each letter in degrees, and its width.
const SWISS = [['S', 189.45, 0.396], ['W', 187.68, 0.62], ['I', 186.36, 0.1], ['S', 185.35, 0.402], ['S', 183.9, 0.393], ['M', 175.86, 0.485], ['A', 174.15, 0.41], ['D', 172.57, 0.427], ['E', 171.03, 0.372]];
const DAYS = [['D', -12.75, 0.67], ['A', -3.25, 0.7], ['Y', 4.65, 0.69], ['S', 13.35, 0.67]];

/** All the print, in mm with +Y up, on whatever ground is there. */
export function paintDial(x, ink) {
  x.strokeStyle = x.fillStyle = ink; x.lineCap = 'butt'; x.lineJoin = 'round';

  // the minute track: two circles and a bar at each minute, open at 6
  const [r0, r1] = [D.railR0, D.railR1], [e0, e1] = RAIL.open;
  for (const r of [r0, r1]) circle(x, 0, 0, r, RAIL.line, e1 - 360, e0);
  for (let i = 0; i < 60; i++) {
    if (i > 28 && i < 32) continue;
    on(x, 0, 0, i === 28 ? e0 : i === 32 ? e1 : i * 6, () => line(x, 0, r0 - RAIL.line / 2, 0, r1 + RAIL.line / 2, RAIL.bar));
  }

  // words
  x.lineCap = 'round';
  for (const w of WORDS) for (const [g, a, b] of w.set) glyph(x, g, a, b, w.y0 - (OVER[g] || 0), w.y1 + (OVER[g] || 0), w.lw);
  for (const [g, deg, w] of SWISS) on(x, 0, 0, deg, () => glyph(x, g, -w / 2, w / 2, -17.832, -17.328, 0.1), true);
  const k = 1 / 212.55;
  x.beginPath();
  for (const part of LOGO) for (const [c, ...a] of part) {
    const p = a.map((v, i) => (i % 2 ? 11.4 - v * k : -3.2 + v * k));
    if (c === 'M') x.moveTo(...p); else if (c === 'L') x.lineTo(...p); else if (c === 'C') x.bezierCurveTo(...p); else x.closePath();
  }
  x.fill(); x.lineWidth = 1.6 * BOLD; x.stroke();

  // 9 o'clock: small seconds
  const sx = -D.subX;
  circle(x, sx, 0, SUB.circle, SUB.line);
  for (let i = 0; i < 12; i++) on(x, sx, 0, i * 30, () => line(x, 0, (i % 2 ? SUB.long : SUB.short) + SUB.stroke / 2, 0, SUB.circle, SUB.stroke));
  ['60', '10', '20', '30', '40', '50'].forEach((s, i) => on(x, sx, 0, i * 60, () => {
    if (s[0] === '1') glyph(x, '1', -0.54, -0.165, NUM.feet, NUM.top, NUM.line); else glyph(x, s[0], -0.605, 0.01, NUM.feet, NUM.top, NUM.line);
    glyph(x, '0', 0.08, 0.695, NUM.feet, NUM.top, NUM.line);
  }));

  // 3 o'clock: the power reserve, seven fields in a band that is open at the top
  const px = D.subX, step = (360 - 2 * RES.gap) / 7, c = RES.corner;
  const at = (r, deg) => [px + r * Math.sin(deg * DEG), r * Math.cos(deg * DEG)];
  x.lineWidth = RES.line + BOLD / 2; x.beginPath();
  const dOut = c / RES.r1 / DEG, dIn = c / RES.r0 / DEG, ang = (deg) => (90 - deg) * DEG;
  x.moveTo(...at(RES.r1, RES.gap + dOut));
  x.arc(px, 0, RES.r1, ang(RES.gap + dOut), ang(360 - RES.gap - dOut), true);
  x.bezierCurveTo(...at(RES.r1, -RES.gap - dOut / 3), ...at(RES.r1 - c / 3, -RES.gap), ...at(RES.r1 - c, -RES.gap));
  x.lineTo(...at(RES.r0 + c, -RES.gap));
  x.bezierCurveTo(...at(RES.r0 + c / 3, -RES.gap), ...at(RES.r0, -RES.gap - dIn / 3), ...at(RES.r0, -RES.gap - dIn));
  x.arc(px, 0, RES.r0, ang(360 - RES.gap - dIn), ang(RES.gap + dIn), false);
  x.bezierCurveTo(...at(RES.r0, RES.gap + dIn / 3), ...at(RES.r0 + c / 3, RES.gap), ...at(RES.r0 + c, RES.gap));
  x.lineTo(...at(RES.r1 - c, RES.gap));
  x.bezierCurveTo(...at(RES.r1 - c / 3, RES.gap), ...at(RES.r1, RES.gap + dOut / 3), ...at(RES.r1, RES.gap + dOut));
  x.stroke();
  for (let i = 1; i < 7; i++) line(x, ...at(RES.r0, -RES.gap - i * step), ...at(RES.r1, -RES.gap - i * step), RES.line);
  for (let i = 0; i < 7; i++) {
    const n = String(i + 1), w = n === '1' ? [-0.15, 0.19] : [-0.3, 0.3];
    on(x, px, 0, -RES.gap - (i + 0.5) * step, () => glyph(x, n, ...w, RES.feet, RES.top, RES.num));
  }
  for (const [g, deg, w] of DAYS) on(x, px, 0, deg, () => glyph(x, g, -w / 2, w / 2, 4.33, 5.105, 0.09));
}

/** The date disc's 31 fields on one canvas: each figure is set in the middle by its ink. */
export function paintDates(x, W, H, paper, ink) {
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = paper; x.fillRect(0, 0, W, H);
  x.strokeStyle = ink; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 5;
  const q = DATE.squeeze, kx = W / CELL.cols / CELL.w, ky = H / CELL.rows / CELL.h, h = DATE.h / 2;
  for (let d = 1; d <= 31; d++) {
    const s = String(d), i = d - 1, wide = [...s].map(c => (c === '1' ? DATE.one : DATE.w)), gap = s === '11' ? 0.4 : /1/.test(s) ? 0.29 : DATE.gap;
    x.setTransform(kx * q, 0, 0, -ky, ((i % CELL.cols) + 0.5) * W / CELL.cols, (Math.floor(i / CELL.cols) + 0.5) * H / CELL.rows);
    let a = -(wide.reduce((t, w) => t + w, 0) + (s.length - 1) * gap) / 2;
    [...s].forEach((c, n) => {
      const flat = /[147]/.test(c) ? DATE.flat : 0;                 // these are cut level at head and foot
      x.save(); x.beginPath(); x.rect(a / q, flat - h, wide[n] / q, DATE.h - 2 * flat); x.clip();
      glyph(x, c, a / q, (a + wide[n]) / q, -h, h, DATE.line, DATE_GLYPH);
      x.restore(); a += wide[n] + gap;
    });
  }
}

// ----------------------------------------------------------------------------------------------------------- surfaces
/** A canvas held in memory: on the graphics card large ones have come out blank. */
function sheet(w, h = w) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return { c, x: c.getContext('2d', { willReadFrequently: true }) };
}
function texture(c, aniso, colour) {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = aniso; if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** A normal map from a slope function (dx, dy) over a tile that repeats. */
function slopes(w, h, slope, aniso) {
  const { c, x } = sheet(w, h), im = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [a, b] = slope(i, j), l = 1 / Math.hypot(a, b, 1), o = 4 * (j * w + i);
    im.data[o] = 127.5 - 127.5 * a * l; im.data[o + 1] = 127.5 + 127.5 * b * l; im.data[o + 2] = 127.5 + 127.5 * l; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const t = texture(c, aniso); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** Fine even noise that repeats, a little blurred: 0 to 1, about 0.5. */
function noise(N) {
  const r = rng(4242), a = new Float32Array(N * N), b = new Float32Array(N * N), m = N - 1;
  for (let i = 0; i < a.length; i++) a[i] = r();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let s = 0;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) s += a[((j + v) & m) * N + ((i + u) & m)] * (u ? 1 : 2) * (v ? 1 : 2);
    b[j * N + i] = s / 16;
  }
  return b;
}
/** The blasted grain as slopes. */
function grain(aniso) {
  const N = 512, b = noise(N), m = N - 1;
  return slopes(N, N, (i, j) => [(b[j * N + ((i + 1) & m)] - b[j * N + ((i - 1) & m)]) * 1.6, (b[((j + 1) & m) * N + i] - b[((j - 1) & m) * N + i]) * 1.6], aniso);
}
const GRAIN_MID = 224, GRAIN = 112;                    // the specks' middle tone, of 255, and their spread: none may reach white, or only dark ones show
const RINGS = 8;                // rings on one tile of the sub-dials' relief
/** The turned rings: low round ridges with a sharp, shallow cut between them. U runs along the radius. */
function rings(aniso) {
  const W = 512, r = rng(77), amp = Array.from({ length: RINGS }, () => 0.85 + 0.3 * r());
  return slopes(W, 4, (i) => { const t = (i + 0.5) / W * RINGS, k = Math.floor(t), u = 2 * (t - k) - 1; return [-0.34 * amp[k] * Math.sign(u) * Math.abs(u) ** 1.7, 0]; }, aniso);
}

const LUM = 'vec3( 0.2126, 0.7152, 0.0722 )';
const HELD = `float held( float l ) { return l < 0.85 ? l : 0.85 + ( l - 0.85 ) * 0.2; }`;
const GROUND = 'vec3( 1.004, 1.0, 0.986 )';      // a trace of warmth: the glass over the dial adds a little blue
const edit = (src, pairs) => pairs.reduce((t, [a, b]) => t.replace(`#include <${a}>`, `#include <${a}>\n${b}`), src);

/** Light on the dial without its tint, held back where it is strong. The clear coat's mirror is kept down so the print stays black. */
function neutral(m, { coat = false, vertex = [], fragment = [], key = '', uniforms = {} } = {}) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = edit(sh.vertexShader, vertex);
    sh.fragmentShader = edit(sh.fragmentShader, [['common', HELD], ...fragment, ...(coat ? [['lights_fragment_end', `{
      float hold = 0.05 / ( 0.05 + max( clearcoatSpecularDirect.g, clearcoatSpecularIndirect.g ) );
      clearcoatSpecularDirect *= hold; clearcoatSpecularIndirect *= hold; }`]] : [])]).replace('#include <opaque_fragment>', `{
      float light = 0.8 * dot( totalDiffuse, ${LUM} ) / max( dot( diffuseColor.rgb, ${LUM} ) * ( 1.0 - metalnessFactor ), 1e-4 );
      outgoingLight = ${GROUND} * dot( outgoingLight, ${LUM} ) * held( light ) / max( light, 1e-4 );
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `portugieser-42-dial-${coat}-${key}`;
  return m;
}
const AXES = 'varying vec3 vAt; varying vec3 vDx; varying vec3 vDy;';
const AXES_AT = 'vAt = position; vDx = normalize( normalMatrix * vec3( 1., 0., 0. ) ); vDy = normalize( normalMatrix * vec3( 0., 1., 0. ) );';
/** The turned floors: the grain's direction is the true radius at each pixel; taken from the triangles it breaks into spokes. */
const TURNED = {
  key: 'turned', vertex: [['common', AXES], ['begin_vertex', AXES_AT]],
  fragment: [['common', AXES], ['normal_fragment_begin', `{
    vec2 arm = vec2( vAt.x - sign( vAt.x ) * ${D.subX.toFixed(3)}, vAt.y ); arm /= max( length( arm ), 1e-4 );
    tbn = mat3( normalize( arm.x * vDx + arm.y * vDy ), normalize( arm.x * vDy - arm.y * vDx ), normal ); }`]],
};

/** The shade the frame throws on the date disc below it: deepest under the upper edge. It stays with the window while the disc turns. */
const shaded = (turn) => ({
  key: 'date', uniforms: { turn }, vertex: [['common', AXES], ['begin_vertex', AXES_AT]],
  fragment: [['common', AXES + ' uniform float turn;'], ['map_fragment', `{
    vec2 at = mat2( cos( turn ), sin( turn ), - sin( turn ), cos( turn ) ) * vAt.xy; float r = length( at );
    float side = mix( ${D.dateHalf0.toFixed(3)}, ${D.dateHalf1.toFixed(3)}, ( r - ${(-D.dateY0).toFixed(3)} ) / ${(D.dateY0 - D.dateY1).toFixed(3)} ) - abs( at.x );
    float over = max( r - ${(-D.dateY0).toFixed(3)}, 0.0 ), under = max( ${(-D.dateY1).toFixed(3)} - r, 0.0 ); side = max( side, 0.0 );
    float flank = at.x < 0.0 ? 0.26 * exp( - side / 0.16 ) + 0.16 * exp( - side / 0.03 ) : 0.3 * exp( - side / 0.06 );
    diffuseColor.rgb *= ( 1.0 - 0.45 * exp( - over / 0.42 ) - 0.13 * exp( - over / 0.04 ) ) * ( 1.0 - flank ) * ( 1.0 - 0.06 * exp( - under / 0.06 ) ); }`]],
});

/** The ring's shader: where the mirrored ray runs down to the dial it shows the dial's tone and light, smeared along the circle. */
function mirrorsDial(m, albedo) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = edit(sh.vertexShader, [['common', AXES], ['begin_vertex', AXES_AT]]);
    sh.fragmentShader = edit(sh.fragmentShader, [['common', AXES + HELD]]).replace('#include <opaque_fragment>', `{
        vec3 R = reflect( - geometryViewDir, normal ), up = normalize( cross( vDx, vDy ) );
        vec3 ray = vec3( dot( R, vDx ), dot( R, vDy ), dot( R, up ) );
        float down = smoothstep( 0.1, -0.2, ray.z );
        float far = length( vAt.xy + ray.xy * ( vAt.z - ${D.dialZ.toFixed(3)} ) / max( - ray.z, 0.05 ) );
        float light = 0.0;
        #ifdef USE_ENVMAP
          light += dot( getIBLIrradiance( up ), ${LUM} );
        #endif
        #if NUM_DIR_LIGHTS > 0
          for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) light += dot( directionalLights[ i ].color, ${LUM} ) * max( dot( directionalLights[ i ].direction, up ), 0. );
        #endif
        light *= ${(albedo / Math.PI).toFixed(4)};
        // the dial's tone at that radius: pale, with the two lines of the minute track; past its edge stands the ring's other side
        float tone = 1.0 - 0.34 * exp( - pow2( ( far - ${D.railR1.toFixed(2)} ) / 0.09 ) ) - 0.34 * exp( - pow2( ( far - ${D.railR0.toFixed(2)} ) / 0.09 ) )
          - 0.1 * smoothstep( 17.0, 17.2, far ) * smoothstep( 18.0, 17.8, far );
        tone = mix( tone, 0.72, smoothstep( 18.0, 19.0, far ) );
        // fine turning: bands that run round the ring
        float z = vAt.z, bands = 0.5 * sin( z * 9.0 + 1.1 ) + 0.3 * sin( z * 23.0 ) + 0.2 * sin( z * 41.0 + 2.0 );
        float seen = held( light ) * tone * ( 0.78 + 0.13 * bands );
        float own = dot( outgoingLight, ${LUM} );
        own = ( 0.16 * held( light ) + 0.84 * min( own, 1.1 ) ) * ( 0.93 + 0.09 * bands );       // a trace of the dial's light keeps a dark side of the room from turning it black
        outgoingLight = mix( vec3( own ), seen * ${GROUND} + 0.06 * own, down );
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'portugieser-42-ring';
  return m;
}

// ------------------------------------------------------------------------------------------------------------- shapes
/** The date window's edges, each side as points from corner to corner, anticlockwise: outer frame edge and opening. */
function windowLoops() {
  const bow = (r, h, y) => (t) => { const a = Math.asin(h / r) * t; return [r * Math.sin(a), -r * Math.cos(a) + (y ?? 0)]; };
  const sides = (r0, r1, h0, h1) => {
    const top = bow(r0, h0), low = bow(r1, h1), A = top(-1), B = low(-1), C = low(1), E = top(1), mix = (p, q) => (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    return [mix(A, B), (t) => low(2 * t - 1), mix(C, E), (t) => top(1 - 2 * t)];     // left, bottom, right, top
  };
  return { outer: sides(FRAME.r0, FRAME.r1, FRAME.half0, FRAME.half1), inner: sides(-D.dateY0, -D.dateY1, D.dateHalf0, D.dateHalf1) };
}
/** A geometry from a grid of points with their normals: rows of [x, y, z, nx, ny, nz]. */
function sheetOf(rows) {
  const g = new THREE.BufferGeometry(), P = [], N = [], U = [], C = [], I = [], w = rows[0].length;
  rows.forEach((row, j) => row.forEach((p, i) => { P.push(p[0], p[1], p[2]); N.push(p[3], p[4], p[5]); C.push(p[6], p[6], p[6]); U.push(0.5 + p[0] / (2 * HALF), 0.5 + p[1] / (2 * HALF)); if (i && j) { const a = (j - 1) * w + i - 1, b = a + 1, c = a + w, d = c + 1; I.push(a, b, c, b, d, c); } }));
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  return g;
}
/** The frame: four slopes that meet in mitres, a rolled edge where they leave the plate, and the wall down to the disc. */
function dateFrame() {
  const { outer, inner } = windowLoops(), out = [], n = 20, low = D.dialZ - FRAME.wall, c = FRAME.corner;
  for (let s = 0; s < 4; s++) {
    const rows = [[], [], [], []], wall = [[], []], tone = [WALLS.left, WALLS.low, WALLS.right, WALLS.top][s];
    for (let i = 0; i <= n; i++) {
      const t = i / n, e = 0.001, o = outer[s](t), p = inner[s](t), a = inner[s](Math.max(0, t - e)), b = inner[s](Math.min(1, t + e));
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;    // into the opening
      // the opening's corners are round: the ends of each side draw in
      const len = Math.hypot(inner[s](1)[0] - inner[s](0)[0], inner[s](1)[1] - inner[s](0)[1]), near = Math.min(t, 1 - t) * len, cut = near < c ? c - Math.sqrt(Math.max(0, c * c - (c - near) ** 2)) : 0;
      const q = [p[0] + nx * cut * 0.55, p[1] + ny * cut * 0.55];
      const run = Math.max(0.05, (q[0] - o[0]) * nx + (q[1] - o[1]) * ny), k = Math.hypot(FRAME.wall, run), sx = nx * FRAME.wall / k, sy = ny * FRAME.wall / k, sz = run / k;
      const f = 0.14, at = (u) => [o[0] + (q[0] - o[0]) * u, o[1] + (q[1] - o[1]) * u];
      rows[0].push([...at(0), D.dialZ + 0.001, sx * 0.1, sy * 0.1, 1, tone[0]]);
      rows[1].push([...at(f), D.dialZ - FRAME.wall * f * 0.8, sx, sy, sz, tone[1]]);
      rows[2].push([...at(0.93), low + FRAME.wall * 0.07, sx, sy, sz, tone[2]]);
      rows[3].push([...q, low - 0.012, nx * 0.9, ny * 0.9, 0.45, tone[3]]);
      wall[0].push([...q, low - 0.012, nx, ny, 0, tone[3]]); wall[1].push([...q, D.dateDiscZ + 0.02, nx, ny, 0, tone[4]]);
    }
    out.push(sheetOf(rows), sheetOf(wall));
  }
  return out;
}
/** The rounded step from the plate down to a sunk floor. */
function step(cx) {
  const [a, b] = [SUB.floor, SUB.step], run = [[a - 0.02, FLOOR_Z - 0.02]];
  for (let i = 0; i <= 10; i++) { const q = i / 10 * Math.PI / 2; run.push([b - (b - a) * Math.cos(q), FLOOR_Z + (D.dialZ + 0.001 - FLOOR_Z) * Math.sin(q)]); }
  return lathe([run.reverse()], { segs: 160 }).translate(cx, 0, 0);
}
/** Both sunk floors: uv is the place on the painted canvas, uv1.x is the radius in turned rings. */
function floors() {
  const P = [], N = [], U = [], V = [], I = [], S = 144, R = [0.02, 1.5, 3, 4.5, SUB.floor + 0.03];
  for (const cx of [-D.subX, D.subX]) {
    const base = P.length / 3;
    R.forEach((r, j) => {
      for (let i = 0; i <= S; i++) {
        const a = i / S * TAU, x = cx + r * Math.cos(a), y = r * Math.sin(a);
        P.push(x, y, FLOOR_Z); N.push(0, 0, 1); U.push(0.5 + x / (2 * HALF), 0.5 + y / (2 * HALF)); V.push(r / (RINGS * SUB.pitch), 0.5);
        if (i && j) { const d = base + j * (S + 1) + i, c = d - 1, b = d - S - 1, e = b - 1; I.push(e, c, b, b, c, d); }
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(V, 2)); g.setIndex(I);
  return g;
}
/** The date disc: 31 fields round the middle, today's at 6. The figures stand upright there, so their feet point outward. */
function dateRing() {
  const P = [], N = [], U = [], I = [], pitch = TAU / 31, r0 = 12.45, r1 = 16.72, n = 4;
  for (let d = 0; d < 31; d++) {
    const base = P.length / 3, turn = d * pitch, u0 = (d % CELL.cols + 0.5) / CELL.cols, v0 = 1 - (Math.floor(d / CELL.cols) + 0.5) / CELL.rows;
    for (let j = 0; j < 2; j++) for (let i = 0; i <= n; i++) {
      const a = (i / n - 0.5) * pitch, r = j ? r1 : r0, x = r * Math.sin(a), y = -r * Math.cos(a), c = Math.cos(turn), s = Math.sin(turn);
      P.push(x * c - y * s, x * s + y * c, 0); N.push(0, 0, 1);
      U.push(u0 + x / CELL.w / CELL.cols, v0 + (y + DATE.r) / CELL.h / CELL.rows);
      if (i && j) { const q = base + n + 1 + i, p = q - 1, b = base + i, e = b - 1; I.push(e, p, b, b, p, q); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}
function plate() {
  const { outer } = windowLoops(), shape = new THREE.Shape(), win = new THREE.Path();
  shape.absarc(0, 0, HALF - 0.02, 0, TAU, false);
  for (const cx of [-D.subX, D.subX]) { const h = new THREE.Path(); h.absarc(cx, 0, SUB.step, 0, TAU, true); shape.holes.push(h); }
  const pts = [];
  outer.forEach((f) => { for (let i = 0; i < 20; i++) pts.push(new THREE.Vector2(...f(i / 20))); });
  win.setFromPoints(pts); shape.holes.push(win);
  const g = new THREE.ShapeGeometry(shape, 80), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * HALF), 0.5 + p.getY(i) / (2 * HALF));
  return g;
}

// -------------------------------------------------------------------------------------------------------------- build
export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group(), aniso = Math.max(8, M.maxAniso || 8), max = renderer?.capabilities?.maxTextureSize ?? 4096;
  const add = (g, mat, name, z = 0, cast = false) => { const o = new THREE.Mesh(g, mat); o.name = name; o.position.z = z; o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };

  // the print, on pale specks: each material brings its own colour
  const size = Math.min(4096, max), { c, x } = sheet(size), k = size / (2 * HALF);
  const grey = noise(512), spot = sheet(512), im = spot.x.createImageData(512, 512);    // the blasted grain: paler and darker specks
  for (let i = 0; i < grey.length; i++) { const v = Math.max(0, Math.min(255, GRAIN_MID + (grey[i] - 0.5) * GRAIN)); im.data[4 * i] = im.data[4 * i + 1] = im.data[4 * i + 2] = v; im.data[4 * i + 3] = 255; }
  spot.x.putImageData(im, 0, 0);
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = x.createPattern(spot.c, 'repeat'); x.fillRect(0, 0, size, size);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  for (const cx of [-D.subX, D.subX]) {                            // the floors are smooth, with shade in the cuts between the turned rings
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, 0, SUB.step, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.13)';
    for (let r = SUB.pitch; r < SUB.floor; r += SUB.pitch) circle(x, cx, 0, r, 0.045);
  }
  x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 0.08; x.beginPath();     // the fine shadow line where the date's frame leaves the plate
  windowLoops().outer.forEach((f, n) => { for (let i = 0; i < 20; i++) x[n || i ? 'lineTo' : 'moveTo'](...f(i / 20)); });
  x.closePath(); x.stroke();
  paintDial(x, INK);
  const row = x.getImageData(0, Math.round(size / 2 - 9.6 * k), size, 1).data;
  let dark = 255;
  for (let i = 0; i < row.length; i += 4) dark = Math.min(dark, row[i]);
  if (dark > 60) report.warnings.push('dial: the print did not reach the canvas (nothing dark across the name)');
  const print = texture(c, aniso, true);

  const relief = grain(aniso);
  relief.repeat.set(2 * HALF / 4.2, 2 * HALF / 4.2);
  const lacquer = neutral(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(COL.dial), map: print, metalness: 0.12, roughness: 0.56, clearcoat: 0.5, clearcoatRoughness: 0.22, envMapIntensity: 0.9,
    normalMap: relief, normalScale: new THREE.Vector2(0.35, 0.35),
  }), { coat: true });
  lacquer.color.multiplyScalar((255 / GRAIN_MID) ** 2.2);
  add(plate(), lacquer, 'plate', D.dialZ);

  const turned = neutral(new THREE.MeshPhysicalMaterial({
    color: 0xececec, map: print, metalness: 0.42, roughness: 0.46, anisotropy: 0.6, normalMap: rings(aniso), normalScale: new THREE.Vector2(0.75, 0.75), envMapIntensity: 1,
  }), TURNED);
  turned.normalMap.channel = 1;
  add(floors(), turned, 'sub-dials');

  add(merge([step(-D.subX), step(D.subX)]), neutral(new THREE.MeshPhysicalMaterial({ color: 0xf1f1f1, metalness: 0.6, roughness: 0.27 })), 'steps');
  // the date's frame is blasted like the plate, and brighter
  add(merge(dateFrame()), neutral(new THREE.MeshPhysicalMaterial({ color: 0xf6f6f6, vertexColors: true, metalness: 0.35, roughness: 0.42, normalMap: relief, normalScale: new THREE.Vector2(0.22, 0.22) }), { key: 'frame' }), 'date frame');

  // the date
  const W = Math.min(2048, max), days = sheet(W);
  paintDates(days.x, W, W, '#ffffff', INK);
  const turn = { value: 0 };
  const paper = neutral(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(COL.dateDisc), map: texture(days.c, aniso, true), roughness: 0.6, envMapIntensity: 0.9 }), shaded(turn));
  const disc = add(dateRing(), paper, 'date disc', D.dateDiscZ);

  // the ring round the dial: a low foot, a groove, the tall slope, and a small round lip that meets the glass's seat
  const g = RING, steel = M.polished.clone();
  steel.color.set(0xe4e5e6); steel.roughness = 0.2;
  mirrorsDial(steel, 0.8);
  add(lathe([
    [[D.rehautR + 0.12, D.seatZ], [D.rehautR + 0.04, D.seatZ], [D.rehautR - 0.015, D.seatZ - 0.025], [D.rehautR - 0.04, D.seatZ - 0.08]],
    [[D.rehautR - 0.04, D.seatZ - 0.08], [g.groove + 0.05, g.grooveZ + 0.03], [g.groove + 0.02, g.grooveZ - 0.04]],
    [[g.groove + 0.02, g.grooveZ - 0.04], [g.groove - 0.01, g.grooveZ - 0.03], [g.groove - 0.05, g.grooveZ - 0.05], [g.foot + 0.05, D.dialZ + 0.08], [g.foot, D.dialZ - 0.02]],
  ], { segs: 240 }), steel, 'rehaut');

  // nothing shines through from behind
  add(new THREE.CylinderGeometry(18.6, 18.6, 0.2, 96).rotateX(Math.PI / 2), M.dark, 'blind', 5.1);

  let day = 0;
  const tick = (date) => {
    const now = date.getDate();
    if (now > 0 && now !== day) {                                  // a date that is none (NaN) would turn the disc out of sight
      day = now; disc.rotation.z = turn.value = -(day - 1) * TAU / 31;
    }
  };
  tick(new Date());
  return { group, tick };
}
