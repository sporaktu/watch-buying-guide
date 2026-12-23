// The dial, white or black (faces.js): a lacquer plate with its print, framed applied markers, the date, the engraved rehaut and the
// steel ledge above it. 0,0 is the centre, +Y is 12, and all of it stands at APPARENT height (dims.js).
// - Every letter is this file's own drawing, set between the edges measured on the maker's front picture. The letters the
//   hands hide there were measured on a straight dealer photograph and scaled to it (marked ~).
// - The coronet at 12 is PRINTED: in every photograph it is flat black, without a wall, a glint or a shadow. The relief in
//   the maker's picture is drawn on, as it is on the letters.
// - Markers are swept black frames, half round on top, round lume that lies a little below them.
// - The date is given as the Cyclops shows it (DATE) and built at its real size, about 0.56 of that: lens.js enlarges it.
// - STATED TRICK. The rehaut has its true shape, but its shading normals lean towards the viewer and it mirrors a small room
//   of its own (steelLight): so steep a mirror would show only the studio's dark back. The minute ticks it reflects are
//   faint streaks painted into it.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, arc, rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { grain, makeRoom } from './finish.js';
import { FACES } from './faces.js';
import { drawCoronet } from './coronet.js';
import { behind } from './lens.js';

const HALF = D.dialR + 0.2;    // half the painted canvas, mm: the plate runs on under the rehaut
// The stage lights a white dial to the top of its tone curve, where a colour pales. So the inks of the white dial are painted darker
// than they look: on screen they come out as the maker's near-black and #eb5f01. `sheen` in faces.js is the most light the lacquer's
// clear coat may add, so that a bright mirror never greys the print, nor the black.
// The stage's key lamp is warm: a neutral white comes out 249, 246, 244. This balance, on every white of the dial, undoes it.
const neutral = (m) => { m.color.r *= 0.966; m.color.b *= 1.03; return m; };
const HOLE = 0.8;              // the hole for the hands' arbors, hidden by the lowest hand's disc
const FRAME = D.markerFrame, FRAME_ROUND = D.markerFrameRound;

/** A canvas in mm with +Y up. Drawn in memory, not on the graphics card, where large even-odd fills have come out blank. */
function sheet(w, h, k, x0 = w / 2, y0 = h / 2) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(k, 0, 0, -k, x0 * k, y0 * k);
  return { c, x };
}
function texture(c, aniso, colour = true) {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = aniso;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/**
 * The picture's smaller copies, made here instead of on the graphics card. The card averages in linear light, where a
 * hair of ink on an over-bright white all but vanishes: from arm's length the ticks and small print went grey and the
 * orange line pink. A canvas averages the stored values, which is nearer to what the eye makes of thin print. The small
 * copies, where a stroke is a pixel or two, are laid once more over themselves to deepen the half-covered pixels, or to
 * lighten them where the print is white (`how`: 'multiply' or 'screen').
 */
function reductions(c, how) {
  const all = [c];
  for (let last = c; last.width > 1;) {
    const next = document.createElement('canvas'), n = next.width = next.height = Math.max(1, last.width >> 1);
    const x = next.getContext('2d', { willReadFrequently: true });
    x.drawImage(last, 0, 0, n, n);
    if (n < c.width / 4) { x.globalCompositeOperation = how; x.globalAlpha = 0.2; x.drawImage(next, 0, 0); }
    all.push(last = next);
  }
  return all;
}

// ---------------------------------------------------------------------------------------------------------------- print
// ROLEX in units of its cap height: [width, draw]. Heavy stems (0.245) and thin slabs (0.13) with round ends. `k` is the
// weight of the heavy strokes: 1 in the printed wordmark, less in the rehaut's engraving.
const STEM = 0.245, SLAB = 0.13, FOOT = SLAB / 2, HEAD = 1 - SLAB / 2;
function rule(x, w, ...pts) {
  x.lineWidth = w; x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
  x.stroke();
}
const slab = (x, a, b, y) => rule(x, SLAB, [a + SLAB / 2, y], [b - SLAB / 2, y]);
const stem = (x, mid, k) => { x.fillRect(mid - STEM * k / 2, FOOT, STEM * k, 1 - SLAB); };
/** The pointed serif at the end of an arm: from the arm at height y, `up` tall, its outer edge at `right`. */
function beak(x, right, y, up) {
  x.lineWidth = 0.07; x.beginPath();
  x.moveTo(right - 0.3, y); x.quadraticCurveTo(right - 0.15, y + up * 0.25, right - 0.115, y + up * 0.86);
  x.lineTo(right - 0.035, y + up * 0.86); x.lineTo(right - 0.035, y); x.closePath();
  x.fill(); x.stroke();
}
const SERIF = {
  R: [1.256, (x, k) => {
    const e = 1.2 - 0.255 * k, f = 0.28 * k;   // the bowl's inner edge, the leg's thickness
    x.beginPath();
    x.moveTo(0.2, 1); x.lineTo(0.8, 1); x.bezierCurveTo(1.08, 1, 1.2, 0.87, 1.2, 0.69); x.bezierCurveTo(1.2, 0.5, 1.06, 0.385, 0.8, 0.385); x.lineTo(0.2, 0.385); x.closePath();
    x.moveTo(0.3, 0.855); x.lineTo(0.74, 0.855); x.bezierCurveTo(e - 0.065, 0.855, e, 0.79, e, 0.695); x.bezierCurveTo(e, 0.59, e - 0.065, 0.53, 0.74, 0.53); x.lineTo(0.3, 0.53); x.closePath();
    x.fill('evenodd');
    stem(x, 0.245, k); slab(x, 0, 0.5, HEAD); slab(x, 0, 0.48, FOOT); slab(x, 0.78, 1.256, FOOT);
    x.beginPath(); x.moveTo(0.94 - f, 0.42); x.lineTo(0.94, 0.42); x.quadraticCurveTo(1.02, 0.25, 1.16, 0.1); x.lineTo(1.15 - f, 0.08); x.closePath(); x.fill();
  }],
  O: [1.152, (x, k) => {
    x.beginPath(); x.ellipse(0.576, 0.5, 0.576, 0.52, 0, 0, TAU); x.ellipse(0.576, 0.5, 0.576 - 0.241 * k, 0.385, 0, 0, TAU); x.fill('evenodd');
  }],
  L: [1.028, (x, k) => { stem(x, 0.25, k); slab(x, 0.02, 0.48, HEAD); slab(x, 0, 1.0, FOOT); beak(x, 1.028, FOOT, 0.27); }],
  E: [1.13, (x, k) => {
    stem(x, 0.21, k); slab(x, 0, 1.09, HEAD); slab(x, 0, 1.11, FOOT); beak(x, 1.13, FOOT, 0.27); beak(x, 1.108, HEAD, -0.27);
    rule(x, 0.145, [0.25, 0.51], [0.68, 0.51]);
    x.lineWidth = 0.08; x.beginPath(); x.moveTo(0.62, 0.51); x.quadraticCurveTo(0.7, 0.55, 0.73, 0.62); x.lineTo(0.77, 0.62); x.lineTo(0.77, 0.4); x.lineTo(0.73, 0.4); x.quadraticCurveTo(0.7, 0.47, 0.62, 0.51); x.closePath(); x.fill(); x.stroke();
  }],
  X: [1.232, (x, k) => {
    slab(x, 0, 0.47, HEAD); slab(x, 0.83, 1.232, HEAD); slab(x, 0.01, 0.45, FOOT); slab(x, 0.76, 1.232, FOOT);
    x.lineCap = 'butt'; rule(x, 0.205 * k, [0.255, 0.89], [0.965, 0.11]); rule(x, 0.15 * k, [0.255, 0.11], [0.975, 0.89]); x.lineCap = 'round';
  }],
};
/** One letter of the wordmark between x0 and x1, its foot at y0 and `cap` tall. */
function serif(x, ch, x0, x1, y0, cap, k = 1) {
  const [w, draw] = SERIF[ch];
  x.save();
  x.translate(x0, y0); x.scale((x1 - x0) / w, cap);
  x.strokeStyle = x.fillStyle; x.lineCap = x.lineJoin = 'round';
  draw(x, k);
  x.restore();
}

// Everything else is a letter's centre lines in a unit box, stroked at the line's own weight, so that setting a letter
// to its measured width never changes how thick it is. 'M' move, 'L' lines, 'C' curves.
/** A closed squarish oval between two corners of the box, as centre lines. */
const oval = (a, b, c, d, k = 0.6) => {
  const mx = (a + c) / 2, my = (b + d) / 2, hx = (c - a) / 2 * k, hy = (d - b) / 2 * k;
  return [['M', mx, d], ['C', mx - hx, d, a, my + hy, a, my], ['C', a, my - hy, mx - hx, b, mx, b],
    ['C', mx + hx, b, c, my - hy, c, my], ['C', c, my + hy, mx + hx, d, mx, d]];
};
const BOWL = [['M', 0, 0], ['L', 0, 1, 0.6, 1], ['C', 0.87, 1, 1, 0.9, 1, 0.73], ['C', 1, 0.55, 0.87, 0.455, 0.6, 0.455], ['L', 0, 0.455]];
const SANS = {
  A: [['M', 0, 0], ['L', 0.46, 1, 0.54, 1, 1, 0], ['M', 0.17, 0.31], ['L', 0.83, 0.31]],
  C: [['M', 1, 0.76], ['C', 0.97, 0.92, 0.8, 1, 0.53, 1], ['C', 0.18, 1, 0, 0.86, 0, 0.62], ['L', 0, 0.38], ['C', 0, 0.14, 0.18, 0, 0.53, 0], ['C', 0.8, 0, 0.97, 0.08, 1, 0.24]],
  D: [['M', 0, 0], ['L', 0, 1, 0.42, 1], ['C', 0.82, 1, 1, 0.82, 1, 0.5], ['C', 1, 0.18, 0.82, 0, 0.42, 0], ['L', 0, 0]],
  E: [['M', 0.97, 1], ['L', 0, 1, 0, 0, 1, 0], ['M', 0, 0.53], ['L', 0.86, 0.53]],
  F: [['M', 1, 1], ['L', 0, 1, 0, 0], ['M', 0, 0.49], ['L', 0.86, 0.49]],
  H: [['M', 0, 0], ['L', 0, 1], ['M', 1, 0], ['L', 1, 1], ['M', 0, 0.5], ['L', 1, 0.5]],
  I: [['M', 0.5, 0], ['L', 0.5, 1]],
  L: [['M', 0, 1], ['L', 0, 0, 1, 0]],
  M: [['M', 0, 0], ['L', 0, 1, 0.5, 0.27, 1, 1, 1, 0]],
  N: [['M', 0, 0], ['L', 0, 1, 1, 0, 1, 1]],
  O: [['M', 0.5, 1], ['C', 0.16, 1, 0, 0.84, 0, 0.6], ['L', 0, 0.4], ['C', 0, 0.16, 0.16, 0, 0.5, 0], ['C', 0.84, 0, 1, 0.16, 1, 0.4], ['L', 1, 0.6], ['C', 1, 0.84, 0.84, 1, 0.5, 1]],
  P: BOWL,
  R: [...BOWL, ['M', 0.55, 0.455], ['L', 1, 0]],
  S: [['M', 0.97, 0.8], ['C', 0.9, 0.96, 0.7, 1, 0.5, 1], ['C', 0.22, 1, 0.05, 0.9, 0.05, 0.75], ['C', 0.05, 0.42, 1, 0.62, 1, 0.26], ['C', 1, 0.08, 0.8, 0, 0.5, 0], ['C', 0.25, 0, 0.06, 0.06, 0, 0.23]],
  T: [['M', 0, 1], ['L', 1, 1], ['M', 0.5, 1], ['L', 0.5, 0]],
  U: [['M', 0, 1], ['L', 0, 0.36], ['C', 0, 0.12, 0.18, 0, 0.5, 0], ['C', 0.82, 0, 1, 0.12, 1, 0.36], ['L', 1, 1]],
  V: [['M', 0, 1], ['L', 0.5, 0, 1, 1]],
  W: [['M', 0, 1], ['L', 0.25, 0, 0.5, 0.95, 0.75, 0, 1, 1]],
  X: [['M', 0, 1], ['L', 1, 0], ['M', 1, 1], ['L', 0, 0]],
  Y: [['M', 0, 1], ['L', 0.5, 0.45, 1, 1], ['M', 0.5, 0.45], ['L', 0.5, 0]],
  '=': [['M', 0, 1], ['L', 1, 1], ['M', 0, 0], ['L', 1, 0], ['M', 0.27, 0], ['L', 0.27, 1], ['M', 0.73, 0], ['L', 0.73, 1]],   // the II, one letter
};
// The date's open grotesque figures. 2 and 8 follow the maker's picture and 9 the dealer's straight front; no picture of
// this watch shows the others, so those are drawn to match.
const NINE = [...oval(0, 0.385, 0.97, 1, 0.62), ['M', 0.5, 1], ['C', 0.84, 1, 1, 0.82, 1, 0.55], ['C', 1, 0.2, 0.8, 0, 0.5, 0], ['C', 0.25, 0, 0.05, 0.09, 0.02, 0.27]];
const FIGURES = {
  0: [0.93, oval(0, 0, 1, 1, 0.64)],
  1: [0.4, [['M', 0, 0.76], ['C', 0.5, 0.8, 0.85, 0.88, 1, 1], ['L', 1, 0]]],
  2: [0.857, [['M', 0.02, 0.61], ['C', 0.05, 0.86, 0.26, 1, 0.53, 1], ['C', 0.83, 1, 1, 0.87, 1, 0.68], ['C', 1, 0.44, 0.72, 0.43, 0.42, 0.31], ['C', 0.18, 0.21, 0, 0.13, 0, 0], ['L', 1, 0]]],
  3: [0.87, [['M', 0.05, 0.77], ['C', 0.1, 0.93, 0.28, 1, 0.5, 1], ['C', 0.8, 1, 0.95, 0.9, 0.95, 0.77], ['C', 0.95, 0.62, 0.8, 0.54, 0.45, 0.54], ['M', 0.45, 0.54], ['C', 0.82, 0.54, 1, 0.43, 1, 0.27], ['C', 1, 0.1, 0.8, 0, 0.5, 0], ['C', 0.23, 0, 0.03, 0.08, 0, 0.25]]],
  4: [0.92, [['M', 0.74, 0], ['L', 0.74, 1, 0, 0.27, 1, 0.27]]],
  5: [0.87, [['M', 0.92, 1], ['L', 0.16, 1, 0.07, 0.5], ['C', 0.2, 0.6, 0.35, 0.63, 0.52, 0.63], ['C', 0.82, 0.63, 1, 0.5, 1, 0.31], ['C', 1, 0.12, 0.8, 0, 0.5, 0], ['C', 0.23, 0, 0.03, 0.08, 0, 0.24]]],
  6: [0.91, NINE.map(([op, ...n]) => [op, ...n.map(v => 1 - v)])],
  7: [0.84, [['M', 0, 1], ['L', 1, 1], ['C', 0.62, 0.7, 0.4, 0.4, 0.34, 0]]],
  8: [0.925, [...oval(0.09, 0.543, 0.91, 1, 0.62), ...oval(0, 0, 1, 0.543, 0.62)]],
  9: [0.91, NINE],
};
/** Strokes centre lines so that their ink fills x0 to x1 and y0 to y0 + cap, `w` thick, ends square but a little rounded. */
function strokes(x, lines, x0, x1, y0, cap, w) {
  const ax = x0 + w / 2, ay = y0 + w / 2, sx = x1 - x0 - w, sy = cap - w, soft = w * 0.17;
  const X = (u) => ax + u * sx, Y = (v) => ay + v * sy, path = new Path2D();
  for (const [op, ...n] of lines) {
    if (op === 'M') path.moveTo(X(n[0]), Y(n[1]));
    else if (op === 'L') for (let i = 0; i < n.length; i += 2) path.lineTo(X(n[i]), Y(n[i + 1]));
    else path.bezierCurveTo(X(n[0]), Y(n[1]), X(n[2]), Y(n[3]), X(n[4]), Y(n[5]));
  }
  x.save();
  x.strokeStyle = x.fillStyle; x.lineCap = 'square'; x.lineJoin = 'round'; x.lineWidth = w - 2 * soft;
  for (let i = 0; i < 12; i++) { x.save(); x.translate(soft * Math.cos(i * TAU / 12), soft * Math.sin(i * TAU / 12)); x.stroke(path); x.restore(); }
  x.restore();
}

// Left and right edge of every letter, mm.
const ROLEX = { y0: 5.53, cap: 1.05, at: { R: [-3.48, -2.17], O: [-1.93, -0.73], L: [-0.44, 0.62] /* ~ */, E: [0.87, 2.03], X: [2.22, 3.49] } };
const LINES = [
  { text: 'OYSTERPERPETUALDATE', y0: 4.53, cap: 0.64, w: 0.122, at: [
    [-6.13, -5.58] /* ~ */, [-5.56, -4.98] /* ~ */, [-4.92, -4.42] /* ~ */, [-4.34, -3.79] /* ~ */, [-3.65, -3.18] /* ~ */, [-3.07, -2.53],
    [-2.14, -1.58], [-1.53, -1.04], [-0.93, -0.38], [-0.29, 0.27], [0.35, 0.83] /* ~ */, [0.87, 1.4], [1.49, 2.02], [2.11, 2.73], [2.84, 3.28],
    [3.67, 4.29], [4.36, 5.0], [5.06, 5.57], [5.66, 6.15]] },
  { text: 'EXPLORER=', y0: 3.43, cap: 0.72, w: 0.11, orange: true, at: [
    [-3.75, -3.11] /* ~ */, [-3.05, -2.21] /* ~ */, [-2.1, -1.36], [-1.26, -0.73], [-0.63, 0.11], [0.21, 0.99], [1.12, 1.78], [1.91, 2.68], [3.08, 3.78]] },
  { text: 'SUPERLATIVECHRONOMETER', y0: -5.9, cap: 0.58, w: 0.078, at: [
    [-4.79, -4.4], [-4.33, -3.96], [-3.87, -3.5], [-3.46, -3.11], [-3.0, -2.62], [-2.56, -2.25], [-2.21, -1.8], [-1.82, -1.44], [-1.37, -1.26], [-1.2, -0.8], [-0.71, -0.36],
    [-0.08, 0.27], [0.36, 0.75], [0.82, 1.19], [1.26, 1.63], [1.72, 2.11], [2.18, 2.57], [2.64, 3.1], [3.17, 3.52], [3.58, 3.93], [4.0, 4.33], [4.44, 4.82]] },
  { text: 'OFFICIALLYCERTIFIED', y0: -6.77, cap: 0.6, w: 0.078, at: [
    [-3.69, -3.31], [-3.2, -2.87], [-2.78, -2.46], [-2.37, -2.26], [-2.17, -1.82], [-1.73, -1.62], [-1.56, -1.12], [-1.05, -0.73], [-0.66, -0.37], [-0.33, 0.04],
    [0.31, 0.68], [0.77, 1.1], [1.21, 1.58], [1.62, 1.97], [2.04, 2.15], [2.24, 2.56], [2.67, 2.78], [2.88, 3.21], [3.31, 3.69]] },
];
// SWISS and MADE stand on the circle r, feet outward: x of each letter's edges, measured along the letter's own middle.
const EDGE = { r: 14.93, cap: 0.335, w: 0.07, text: 'SWISSMADE',
  at: [[-2.65, -2.25], [-2.22, -1.72], [-1.68, -1.57], [-1.53, -1.14], [-1.11, -0.72], [0.74, 1.22], [1.3, 1.78], [1.82, 2.24], [2.29, 2.68]] };
const EDGE_CORONET = { y: -14.59, h: 0.68, w: 0.7 };
const CUT_R1 = 14.42;          // where the ticks at 29 and 31 stop, above SWISS and MADE
const TICKS = Array.from({ length: 60 }, (_, i) => i).filter(i => i !== 30);

function paintDial(x, { ground, ink, orange }) {
  x.fillStyle = ground; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  // the faintest grey round each marker's foot, where the light from the room does not reach
  x.lineJoin = 'round';
  for (const { ring, put } of MARKERS) for (const [spread, a] of [[0.36, 0.022], [0.27, 0.026], [0.18, 0.034], [0.1, 0.05], [0.04, 0.07]]) {
    x.strokeStyle = `rgba(30,32,38,${a})`; x.lineWidth = 2 * spread; x.beginPath();
    ring(0).forEach(([a0, b0], i) => { const [[px, py]] = put([a0, b0, 0], [0, 0, 1]); if (i) x.lineTo(px, py); else x.moveTo(px, py); });
    x.closePath(); x.stroke();
  }
  x.fillStyle = ink;
  for (const i of TICKS) {
    const w = i % 5 ? 0.11 : 0.18, r1 = i === 29 || i === 31 ? CUT_R1 : D.trackR1;
    x.save(); x.rotate(-i * 6 * DEG); x.beginPath(); x.roundRect(-w / 2, D.trackR0, w, r1 - D.trackR0, 0.025); x.fill(); x.restore();
  }
  for (const ch of 'ROLEX') serif(x, ch, ...ROLEX.at[ch], ROLEX.y0, ROLEX.cap);
  for (const L of LINES) {
    x.fillStyle = L.orange ? orange : ink;
    [...L.text].forEach((ch, i) => strokes(x, SANS[ch], ...L.at[i], L.y0, L.cap, L.w));
  }
  x.fillStyle = ink;
  [...EDGE.text].forEach((ch, i) => {
    const [a, b] = EDGE.at[i], half = (b - a) / 2;
    x.save(); x.rotate(Math.asin((a + b) / 2 / EDGE.r)); x.translate(0, -EDGE.r); strokes(x, SANS[ch], -half, half, 0, EDGE.cap, EDGE.w); x.restore();
  });
  drawCoronet(x, 0, 9.03 - 2.25 / 2, 2.25);
  drawCoronet(x, 0, EDGE_CORONET.y, EDGE_CORONET.h, { w: EDGE_CORONET.w });
}

// ------------------------------------------------------------------------------------------------------------- geometry
/** Collects triangles with given normals and turns each to face the way its normals point. */
function mesher() {
  const P = [], N = [], C = [], I = [];
  let shade = 1;
  const v = (p, n) => { const l = Math.hypot(...n) || 1; P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); C.push(shade, shade, shade); return P.length / 3 - 1; };
  const tri = (a, b, c) => {
    const [p, q, r] = [a, b, c].map(i => P.slice(i * 3, i * 3 + 3));
    const u = q.map((e, k) => e - p[k]), w = r.map((e, k) => e - p[k]);
    const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...f) < 1e-10) return;
    const facing = f.reduce((s, e, k) => s + e * (N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]), 0);
    if (facing < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  return { v, tri, tone: (t) => { shade = t; }, quad: (a, b, c, d) => { tri(a, b, c); tri(a, c, d); },
    get top() { let t = -1e9; for (let i = 2; i < P.length; i += 3) t = Math.max(t, P[i]); return t; },
    geometry() {
      const g = new THREE.BufferGeometry(), set = (name, list, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      set('position', P, 3); set('normal', N, 3); set('color', C, 3); g.setIndex(I);
      return g;
    } };
}
/** An outline as a function of how far in it lies: a list of [x, y, nx, ny]. Here a polygon (anticlockwise), corners rounded. */
function cornered(pts, radius, steps = 7) {
  const n = pts.length, out = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; });
  return (d) => pts.flatMap((p, i) => {
    const a = out[(i + n - 1) % n], b = out[i], q = Math.max(d, radius), k = q / (1 + a[0] * b[0] + a[1] * b[1]);
    const cx = p[0] - (a[0] + b[0]) * k, cy = p[1] - (a[1] + b[1]) * k, a0 = Math.atan2(a[1], a[0]), turn = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1]));
    return Array.from({ length: steps + 1 }, (_, j) => { const t = a0 + turn * j / steps, c = Math.cos(t), s = Math.sin(t); return [cx + (q - d) * c, cy + (q - d) * s, c, s]; });
  });
}
const round = (r, n = 96) => (d) => Array.from({ length: n }, (_, i) => { const c = Math.cos(i * TAU / n), s = Math.sin(i * TAU / n); return [(r - d) * c, (r - d) * s, c, s]; });
/** Sweeps a profile round an outline. Profile points: [how far in, height, tilt], tilt 0 facing out, 90 up, 180 in. */
function sweep(m, put, ring, profile) {
  const rows = profile.map(([d, z, tilt, tone = 1]) => { m.tone(tone); return ring(d).map(([x, y, nx, ny]) => m.v(...put([x, y, z], [nx * Math.cos(tilt * DEG), ny * Math.cos(tilt * DEG), Math.sin(tilt * DEG)]))); });
  for (let i = 1; i < rows.length; i++) for (let j = 0, a = rows[i - 1], b = rows[i], n = a.length; j < n; j++) m.quad(a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]);
  m.tone(1);
}
function fill(m, put, ring, z) {
  const o = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
  const ids = o.map(p => m.v(...put([p[0], p[1], z], [0, 0, 1])));
  for (const f of THREE.ShapeUtils.triangulateShape(o.map(p => new THREE.Vector2(p[0], p[1])), [])) m.tri(ids[f[0]], ids[f[1]], ids[f[2]]);
}
/** Placement at `deg` clockwise from 12, the shape's own +y pointing outward and its origin r from the dial's centre. */
const putAt = (deg, r = 0) => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return ([x, y, z], [a, b, n]) => [[x * c + (y + r) * s, -x * s + (y + r) * c, z + D.dialZ], [a * c + b * s, -a * s + b * c, n]];
};

// a rounded point stands back from the sharp one it is cut from: this much, for a corner of radius r
const TRI_R = 0.1, TRI_BACK = TRI_R * (Math.hypot(D.triHalfW, D.batonR1 - D.triPointY) / D.triHalfW - 1);
const TRIANGLE = cornered([[0, D.triPointY - TRI_BACK], [D.triHalfW + 0.04, D.batonR1], [-D.triHalfW - 0.04, D.batonR1]], TRI_R);
const BATON = cornered([[-D.batonW / 2, D.batonR0], [D.batonW / 2, D.batonR0], [D.batonW / 2, D.batonR1], [-D.batonW / 2, D.batonR1]], 0.07);
const MARKERS = [
  { ring: TRIANGLE, frame: FRAME, put: putAt(0) },
  ...[6, 9].map(h => ({ ring: BATON, frame: FRAME, put: putAt(h * 30) })),
  ...[1, 2, 4, 5, 7, 8, 10, 11].map(h => ({ ring: round(D.markerRound), frame: FRAME_ROUND, put: putAt(h * 30, D.markerR) })),
];
const TOP = D.markerTop - D.dialZ, LUME_Z = TOP - 0.075;
const LUME_TONE = 0.85;        // the lume is a shade greyer than the dial, near and far

/** One marker: walls, a frame with both its edges rounded over, and the lume, which greys a little where the frame shades it. */
function marker(black, lume, { ring, frame, put }) {
  const over = 0.42 * frame, drop = 0.1, n = 7, profile = [[0, -0.05, 0], [0, TOP - drop, 0]];
  const tilt = (t) => Math.atan2(Math.sin(t) / drop, Math.cos(t) / over) / DEG;
  for (let i = 1; i <= n; i++) { const t = i / n * 90 * DEG; profile.push([over * (1 - Math.cos(t)), TOP - drop + drop * Math.sin(t), tilt(t)]); }
  for (let i = n; i >= 0; i--) { const t = i / n * 90 * DEG; profile.push([frame - over * (1 - Math.cos(t)), TOP - drop + drop * Math.sin(t), 180 - tilt(t)]); }
  sweep(black, put, ring, profile);
  sweep(lume, put, ring, [[frame - 0.04, LUME_Z, 90, 0.45], [frame + 0.03, LUME_Z, 90, 0.58], [frame + 0.1, LUME_Z, 90, 0.72], [frame + 0.2, LUME_Z, 90, LUME_TONE]]);
  lume.tone(LUME_TONE);
  fill(lume, put, ring(frame + 0.2), LUME_Z);
  lume.tone(1);
}

// ---------------------------------------------------------------------------------------------------------------- date
const DATE = { w: 4.97, h: 3.24, r: 0.19, lip: 0.035, drop: 0.26, pad: 0.2, cap: 2.18, stroke: 0.32, gap: 0.19 };   // as seen through the lens from the front
/** The opening's outline, `grow` wider than its foot, where it really is at the height z: [x, y, nx, ny]. */
const windowAt = (grow, z) => cornered([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * (DATE.w / 2 + grow), b * (DATE.h / 2 + grow)]), DATE.r + grow, 6)(0)
  .map(([x, y, nx, ny]) => [...behind(x + D.dateX, y, z), nx, ny]);

function dateDisc(aniso) {
  const w = DATE.w + 2 * DATE.pad, h = DATE.h + 2 * DATE.pad, { c, x } = sheet(w, h, 220), map = texture(c, aniso);
  const shade = (x0, y0, x1, y1, a) => {
    const g = x.createLinearGradient(x0, y0, x1, y1);
    for (const [t, k] of [[0, 1], [0.35, 0.5], [0.7, 0.14], [1, 0]]) g.addColorStop(t, `rgba(26,28,34,${a * k})`);
    x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h);
  };
  const draw = (day) => {
    x.fillStyle = '#edeeef'; x.fillRect(-w / 2, -h / 2, w, h);
    // the opening's edge shades the disc, most under its top
    shade(0, DATE.h / 2, 0, DATE.h / 2 - 0.45, 0.55); shade(-DATE.w / 2, 0, -DATE.w / 2 + 0.3, 0, 0.36);
    shade(DATE.w / 2, 0, DATE.w / 2 - 0.22, 0, 0.26); shade(0, -DATE.h / 2, 0, -DATE.h / 2 + 0.16, 0.22);
    x.fillStyle = '#111113';
    // one figure alone is wider and a little heavier than either of two
    const text = String(day), one = text.length === 1, size = (ch) => FIGURES[ch][0] * DATE.cap * (one && ch !== '1' ? 1.13 : 1);
    const gap = DATE.gap + (text.includes('1') ? 0.12 : 0);
    let at = -([...text].reduce((s, ch) => s + size(ch), 0) + (text.length - 1) * gap) / 2;
    for (const ch of text) { strokes(x, FIGURES[ch][1], at, at + size(ch), -DATE.cap / 2, DATE.cap, DATE.stroke + (one ? 0.03 : 0)); at += size(ch) + gap; }
    map.needsUpdate = true;
  };
  return { w, h, map, draw };
}
/** The opening's small bevel and its walls down to the disc, facing into the opening. */
function dateWalls() {
  const m = mesher();
  const row = (grow, z, up, tone) => { m.tone(tone); return windowAt(grow, z).map(([x, y, nx, ny]) => m.v([x, y, z], [-nx * Math.cos(up), -ny * Math.cos(up), Math.sin(up)])); };
  const rows = [row(DATE.lip, D.dialZ, 60 * DEG, 0.6), row(0, D.dialZ - DATE.lip, 40 * DEG, 0.4), row(0, D.dialZ - DATE.lip, 0, 0.5), row(0, D.dialZ - DATE.drop - 0.02, 0, 0.3)], n = rows[0].length;
  for (const i of [1, 3]) for (let j = 0; j < n; j++) m.quad(rows[i - 1][j], rows[i - 1][(j + 1) % n], rows[i][(j + 1) % n], rows[i][j]);
  return m.geometry();
}

// -------------------------------------------------------------------------------------------------------------- rehaut
// One letter to a minute, tops outward; nothing from 26 to 34, where the real watch has its own serial number.
const RING = Array.from({ length: 60 }, (_, i) => (i === 0 ? '*' : i <= 25 ? 'ROLEX'[(i - 1) % 5] : i >= 35 ? 'ROLEX'[i % 5] : ' '));
const CELLS = ' *ROLEX', LIP = 0.05, RING_TOP = D.rehautZ - 0.03;
const TALL = Math.hypot(D.rehautR - D.dialR, RING_TOP - D.dialZ), WIDE = TAU * (D.dialR + D.rehautR) / 2 / 60;
const LEAN = [62, 78];         // degrees up from the dial's plane that the shading normals point, foot and top
const ring = { ground: '#b0b2b4', cut: '#ffffff' };
// NOT IN DIMS: how wide each engraved letter is on front-flat.png, mm, and its stems, 0.19 (0.8 of the wordmark's)
const CUT = { cap: 0.9, k: 0.74, w: { R: 1.17, O: 1.12, L: 0.88, E: 0.97, X: 0.96 } };

/** The engraving, one cell to a character: its colour (the cut is frosted, so paler) and its normals. */
function engraving(aniso) {
  const K = 150, w = WIDE * CELLS.length, { cap, k } = CUT;
  const letters = (x) => [...CELLS].forEach((ch, i) => {
    const mid = (i + 0.5) * WIDE;
    if (ch === '*') drawCoronet(x, mid, TALL * 0.5, 1.08, { w: 1.14 });
    else if (ch !== ' ') { const half = CUT.w[ch] / 2; serif(x, ch, mid - half, mid + half, TALL * 0.5 - cap / 2, cap, k); }
  });
  const paint = sheet(w, TALL, K, 0, TALL), x = paint.x;
  x.fillStyle = ring.ground; x.fillRect(0, 0, w, TALL);
  const random = rng(226570);
  for (let y = 0; y < TALL; y += 0.012) {   // fine brushing round the ring; whole rows, so that it runs on from cell to cell
    x.fillStyle = random() < 0.5 ? `rgba(20,22,26,${0.13 * random()})` : `rgba(255,255,255,${0.16 * random()})`; x.fillRect(0, y, w, 0.013);
  }
  for (let i = 0; i < CELLS.length; i++) {   // the tick below, mirrored
    const g = x.createLinearGradient((i + 0.5) * WIDE - 0.13, 0, (i + 0.5) * WIDE + 0.13, 0);
    g.addColorStop(0, 'rgba(24,25,28,0)'); g.addColorStop(0.5, 'rgba(24,25,28,0.2)'); g.addColorStop(1, 'rgba(24,25,28,0)');
    x.fillStyle = g; x.fillRect(i * WIDE, 0, WIDE, TALL * 0.7);
  }
  x.fillStyle = ring.cut; letters(x);
  // normals: the letters' own height field, softened, so that a thin stroke is one rounded groove
  const cut = sheet(w, TALL, K, 0, TALL), W = cut.c.width, H = cut.c.height;
  cut.x.fillStyle = '#000'; cut.x.fillRect(0, 0, w, TALL); cut.x.fillStyle = '#fff'; letters(cut.x);
  const px = cut.x.getImageData(0, 0, W, H), q = px.data;
  let h = Float32Array.from({ length: W * H }, (_, i) => q[i * 4] / 255);
  for (let pass = 0; pass < 6; pass++) for (const s of [1, W]) {
    const b = h.slice();
    for (let i = 2 * s; i < h.length - 2 * s; i++) b[i] = (h[i - 2 * s] + h[i - s] + h[i] + h[i + s] + h[i + 2 * s]) / 5;
    h = b;
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, gx = i && i < W - 1 ? (h[k + 1] - h[k - 1]) * 1.6 : 0, gy = j && j < H - 1 ? (h[k - W] - h[k + W]) * 1.6 : 0, l = Math.hypot(gx, gy, 1);
    q[k * 4] = 127.5 + 127.5 * gx / l; q[k * 4 + 1] = 127.5 + 127.5 * gy / l; q[k * 4 + 2] = 127.5 + 127.5 / l; q[k * 4 + 3] = 255;
  }
  cut.x.putImageData(px, 0, 0);
  return { map: texture(paint.c, aniso), normalMap: texture(cut.c, aniso, false) };
}
function rehautGeometry(per = 8, rows = 6) {
  const P = [], N = [], U = [], I = [], dr = D.rehautR - D.dialR, dz = RING_TOP - D.dialZ;
  for (let m = 0; m < 60; m++) {
    const cell = CELLS.indexOf(RING[m]), base = P.length / 3, n = rows + 2;
    for (let i = 0; i <= per; i++) {
      const a = (m - 0.5 + i / per) * 6 * DEG, s = Math.sin(a), c = Math.cos(a);
      for (let j = -1; j <= rows; j++) {   // the first row runs on below the plate
        const t = Math.max(0, j / rows), r = D.dialR + dr * t, e = (LEAN[0] + (LEAN[1] - LEAN[0]) * t) * DEG;
        P.push(r * s, r * c, j < 0 ? D.dialZ - 0.2 : D.dialZ + dz * t);
        N.push(-Math.cos(e) * s, -Math.cos(e) * c, Math.sin(e));
        U.push((cell + 0.01 + 0.98 * i / per) / CELLS.length, 0.004 + 0.992 * t);
        if (i < per && j < rows) { const k = base + i * n + j + 1; I.push(k, k + n, k + 1, k + n, k + n + 1, k + 1); }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
/** The rounded lip on top of the rehaut (a thin bright line from the front), a fine groove, and the ledge out to the bezel. */
function ledgeGeometry() {
  const r = D.rehautR, z = RING_TOP - LIP, end = r + 2 * LIP;
  const face = [[D.ledgeR, RING_TOP - 0.01], [(D.ledgeR + end) / 2 + 0.05, RING_TOP - 0.035], [end + 0.05, RING_TOP - 0.045]];
  return lathe([face, [[end + 0.05, RING_TOP - 0.045], [end + 0.012, z - 0.03]], [[end, z - 0.03], ...arc(r + LIP, z, LIP, 0, 180 * DEG, 12)]], { segs: 240 });
}
/** What the rehaut mirrors: grey ahead, darkest for the part at 12 and lightest for the part at 7 to 8, as on the maker's. */
const steelLight = (x, y, z) => {
  const away = Math.acos(Math.min(1, Math.max(-1, z))) / DEG, turn = Math.atan2(y, x), ease = (a, b) => THREE.MathUtils.smoothstep(away, a, b);
  const near = 0.74 - 0.004 * Math.min(away, 60) + 0.13 * Math.cos(turn - 0.87) + 0.04 * Math.cos(3 * turn + 0.6);
  return Math.max(0.02, near + (0.95 - near) * ease(62, 92) - 0.7 * ease(100, 130));
};

// --------------------------------------------------------------------------------------------------------------- build
export async function buildDial({ M, F, renderer, report, model }) {
  const look = FACES[model.dial], frames = F[look.metal];
  const group = new THREE.Group(), began = performance.now(), aniso = M.maxAniso;
  const add = (g, mat, name, cast = false) => { const o = new THREE.Mesh(g, mat); o.name = name; o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };

  // plate
  const size = Math.min(4096, renderer.capabilities.maxTextureSize), { c, x } = sheet(2 * HALF, 2 * HALF, size / (2 * HALF));
  paintDial(x, look);
  const ink = x.getImageData(Math.round(size / 2 - 3.6 * size / (2 * HALF)), Math.round(size / 2 - 6.05 * size / (2 * HALF)), Math.round(size * 7.2 / (2 * HALF)), 1).data;
  let low = 255, high = 0;
  for (let i = 0; i < ink.length; i += 4) { low = Math.min(low, ink[i]); high = Math.max(high, ink[i]); }
  if (high - low < 180) report.warnings.push('dial: the print did not reach the canvas (nothing stands out across the wordmark)');
  const lacquer = neutral(F.lacquer.clone());
  lacquer.map = texture(c, aniso);
  lacquer.map.mipmaps = reductions(c, look.small); lacquer.map.generateMipmaps = false;
  const paintMs = Math.round(performance.now() - began);
  lacquer.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 coat = clearcoatSpecularDirect + clearcoatSpecularIndirect;
        float hold = ${look.sheen} / (${look.sheen} + max(coat.r, max(coat.g, coat.b)));
        clearcoatSpecularDirect *= hold; clearcoatSpecularIndirect *= hold; }`);
  };
  const shape = new THREE.Shape(), path = (pts) => new THREE.Path(pts.map(p => new THREE.Vector2(p[0], p[1])));
  shape.absarc(0, 0, D.dialR + 0.15, 0, TAU, false);
  shape.holes.push(path(windowAt(DATE.lip, D.dialZ)), path(round(HOLE, 48)(0)));
  const disc = new THREE.ShapeGeometry(shape, 180), p = disc.attributes.position, uv = disc.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * HALF), 0.5 + p.getY(i) / (2 * HALF));
  add(disc, lacquer, 'plate').position.z = D.dialZ;

  lacquer.customProgramCacheKey = () => `explorer-ii-226570-lacquer-${model.dial}`;
  if (model.dial === 'black') { lacquer.specularIntensity = 0; lacquer.envMapIntensity = 0.5; }   // the clear coat alone shines: a second, soft mirror greys black
  const plug = add(new THREE.CircleGeometry(HOLE + 0.1, 48), F.pvd, 'centre hole');   // dark, so that nothing below shines through
  plug.position.z = D.dialZ - 0.12; plug.userData.lens = 'none';

  // date
  const walls = neutral(F.lacquer.clone()), white = neutral(F.lacquer.clone()), date = dateDisc(aniso);
  walls.vertexColors = true; walls.clearcoat = 0; walls.color.multiplyScalar(look.walls);
  white.map = date.map; white.clearcoat = 0;
  add(dateWalls(), walls, 'date window');
  const foot = D.dialZ - DATE.drop, [x0, y0] = behind(D.dateX - date.w / 2, -date.h / 2, foot), [x1, y1] = behind(D.dateX + date.w / 2, date.h / 2, foot);
  add(new THREE.PlaneGeometry(x1 - x0, y1 - y0), white, 'date disc').position.set((x0 + x1) / 2, 0, foot);

  // markers
  const black = mesher(), glow = mesher();
  for (const m of MARKERS) marker(black, glow, m);
  // the kit's grain only darkens, and fades out with distance: centred on its mean, the lume keeps one tone near and far
  const pad = grain(neutral(F.lume.clone()), 0.5), speckle = pad.onBeforeCompile;
  pad.onBeforeCompile = (sh) => { speckle(sh); sh.fragmentShader = sh.fragmentShader.replace('0.35 * specks(q * 2.1)', '0.35 * specks(q * 2.1) - 0.5'); };
  pad.color.r *= 0.996; pad.color.b *= 1.013;   // F.lume is a hair warm: this brings it to 245 in all three channels
  pad.vertexColors = true;
  add(black.geometry(), frames, 'marker frames', true);
  add(glow.geometry(), pad, 'marker lume');

  // rehaut and ledge
  const room = makeRoom(renderer, (...d) => look.ring * steelLight(...d)), steel = F.rehaut.clone(), lip = F.rehaut.clone();
  for (const m of [steel, lip]) { m.envMap = room.texture; m.envMapIntensity = 1; }
  // a lamp's point of light on a cut letter sparkles: the engraved ring takes its light from the room alone
  steel.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = vec3(0.0);');
  };
  Object.assign(steel, engraving(aniso), { roughness: 0.3 });
  steel.color.set(0xffffff);
  add(rehautGeometry(), steel, 'rehaut');
  add(ledgeGeometry(), lip, 'ledge').userData.lens = 'beside';   // too high and too far out to be seen through it

  let triangles = 0;
  group.traverse(o => { const g = o.geometry; if (g) triangles += (g.index ? g.index.count : g.attributes.position.count) / 3; });
  report.dial = { triangles, calls: group.children.length, canvas: size, pixelsPerMm: +(size / (2 * HALF)).toFixed(1), paintMs, ms: Math.round(performance.now() - began), date: null };
  if (black.top > D.markerTop + 1e-4) report.warnings.push(`dial: markers reach ${black.top.toFixed(3)}, over D.markerTop`);

  let day = 0;
  const tick = (now) => { const d = now.getDate(); if (d !== day) { day = d; date.draw(d); report.dial.date = d; } };
  return { group, tick, dispose: () => room.dispose() };
}
