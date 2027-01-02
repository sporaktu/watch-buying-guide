// The dials of the Tudor Royal: the sunray plate and its print, the applied markers (eleven sticks with twelve lume dots, or Roman
// numerals in a railroad track), the day (12) and date (3) windows with their sunk frames and the discs below, and the rehaut from
// the dial's edge up to the steel ring. How a dial looks is in faces.js, the numerals are in roman.js, the hands in hands.js.
// Millimetres; +Z faces the reader, +Y is 12, +X is 3. [R] measured on the maker's square-on pictures (28.67 px/mm); [E] estimated.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, merge, xform, planarUV, rng } from '../../kit/geo.js';
import { polar, onCircle } from '../../kit/type.js';
import { makeLume } from './finish.js';
import { drawShield, windows as shieldWindows } from './emblem.js';
import { pearlOver, pearlShine } from '../../kit/pearl.js';
import romanOf from './roman.js';

/** The part file for one size of the Royal (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size, own = (name, value) => size.own('dial', name, value);
  const { numerals, railroad, ROMAN_SWISS, TRACK_MID } = size.part(romanOf);
  const HAS_DAY = D.dayR0 !== undefined, HAS_DATE = D.dateX0 !== undefined;     // the 36 has no day, the 30 neither

  const HALF = own('HALF', 15.3), SIZE = 4096, SURF_SIZE = 2048;   // the dial canvases: half-extent in mm, pixels

  // NOT IN DIMS: the date window, its figures too, sits a little above the 3 o'clock line: its frame runs y -1.17 to 1.35 [R]
  const DATE_Y = own('DATE_Y', 0.09);
  // NOT IN DIMS: the day's baseline; D.dayTextR (12.3) leaves the letters low in the opening, they run r 12.37 to 13.57 [R]
  const DAY_BASE = 12.33;
  const DAY = { cap: 1.2, stroke: 0.175, max: 20.7 };              // [R]; the longest names are condensed to +-max degrees
  const DATE = own('DATE', { cap: 1.46, w: 0.83, gap: 0.15, stroke: 0.195 });     // [R] a figure's height and width, the gap, the stroke
  const STROKE_W = own('STROKE_W', 0.25);                                            // [R] the minute strokes
  // [R] strokes stand only between the hours (each hour has its lume dot alone), and none at 29 and 31, under the words
  const BARE = own('BARE', [29, 31]), STROKES = Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5 && !BARE.includes(i));
  // the hours with a full stick; D.marker3R0, where a size has it, is the short one beside the date
  const STICK_HOURS = own('STICK_HOURS', [1, 2, 4, 5, 6, 7, 8, 9, 10, 11]);
  const SET_HOURS = own('SET_HOURS', [12, 6, 9]);                   // the numerals that stay on a dial with diamonds
  const STICK_WALL = 0.27;                                          // [E] how high the sticks' sides stand off the dial
  const FRAME_LIP = 0.05;                                           // [E] the frames end this far above the discs
  const FLANGE = 0.25;                                              // the rehaut runs on under the steel ring by this much

  // The sunray: metal brushed from the centre under a thin lacquer. The anisotropy map says which way the brushing
  // spreads the light, so the bright fans belong to the lamps and sweep as the watch turns. Part metal only: the rest is
  // the dial's own colour, which keeps the dark quarters alive, and the lacquer's ior adds a sheen that pales the lit
  // fans; on the champagne that sheen is tinted towards green, because the page's tone curve pulls bright gold towards orange.
  // How metallic, how rough and what sheen is each dial's own (faces.js, sun).
  const SUNRAY = { anisotropy: 0.92, rays: 36000, lean: [[22, 4], [90, 0.8], [1440, 1.5]], turn: 102 };

  // ------------------------------------------------------------------------------------------------ lettering
  // Tudor's sans is a wide grotesque, not the site's Jost, so the letters are drawn here as strokes. Each is given in a
  // unit square (the centre lines of its outer strokes) and set in the exact box measured on the picture; the box also
  // trims the ends of slanting strokes flat. `e` is far enough to run past the box.
  const ELL = (x, cx, rx, a0, a1) => x.ellipse(cx, 0.5, rx, 0.5, 0, a0 * DEG, a1 * DEG);
  const PATH = (x, ...p) => p.forEach((q, i) => (i ? (q.length === 6 ? x.bezierCurveTo(...q) : x.lineTo(...q)) : x.moveTo(...q)));
  const SANS = {
    A: (x, e) => { PATH(x, [-0.5 * e, -e], [0.5, 1], [1 + 0.5 * e, -e]); PATH(x, [0.16, 0.31], [0.84, 0.31]); },
    C: x => ELL(x, 0.55, 0.55, 36, 324),
    D: x => { PATH(x, [0, 0], [0, 1], [0.42, 1], [0.82, 1, 1, 0.8, 1, 0.5], [1, 0.2, 0.82, 0, 0.42, 0]); x.closePath(); },
    E: (x, e) => { PATH(x, [1 + e, 1], [0, 1], [0, 0], [1 + e, 0]); PATH(x, [0, 0.52], [0.97, 0.52]); },
    F: (x, e) => { PATH(x, [1 + e, 1], [0, 1], [0, -e]); PATH(x, [0, 0.5], [0.9, 0.5]); },
    G: x => { ELL(x, 0.53, 0.53, 38, 306); PATH(x, [0.84, 0.095], [0.93, 0.13, 0.97, 0.17, 1, 0.2], [1, 0.46], [0.54, 0.46]); },
    H: (x, e) => { PATH(x, [0, -e], [0, 1 + e]); PATH(x, [1, -e], [1, 1 + e]); PATH(x, [0, 0.52], [1, 0.52]); },
    I: (x, e) => PATH(x, [0.5, -e], [0.5, 1 + e]),
    L: (x, e) => PATH(x, [0, 1 + e], [0, 0], [1 + e, 0]),
    M: (x, e) => { PATH(x, [0, -e], [0, 1], [0.5, 0], [1, 1], [1, -e]); },
    N: (x, e) => PATH(x, [0, -e], [0, 1], [1, 0], [1, 1 + e]),
    O: x => ELL(x, 0.5, 0.5, 0, 360),
    R: (x, e) => { PATH(x, [0, -e], [0, 1], [0.6, 1], [0.86, 1, 0.95, 0.89, 0.95, 0.74], [0.95, 0.58, 0.86, 0.47, 0.6, 0.47], [0, 0.47]);
      PATH(x, [0.48, 0.47], [0.7, 0.46, 0.76, 0.3, 1, -0.04], [1 + 0.5 * e, -e]); },
    S: x => PATH(x, [0.95, 0.73], [0.93, 0.92, 0.75, 1, 0.5, 1], [0.22, 1, 0.05, 0.9, 0.05, 0.745], [0.05, 0.57, 0.27, 0.55, 0.5, 0.51],
      [0.8, 0.46, 1, 0.42, 1, 0.26], [1, 0.09, 0.78, 0, 0.51, 0], [0.2, 0, 0.02, 0.1, 0, 0.31]),
    T: (x, e) => { PATH(x, [-e, 1], [1 + e, 1]); PATH(x, [0.5, 1], [0.5, -e]); },
    U: (x, e) => PATH(x, [0, 1 + e], [0, 0.36], [0, 0.1, 0.2, 0, 0.5, 0], [0.8, 0, 1, 0.1, 1, 0.36], [1, 1 + e]),
    V: (x, e) => PATH(x, [-0.5 * e, 1 + e], [0.5, 0], [1 + 0.5 * e, 1 + e]),
    W: (x, e) => PATH(x, [-0.26 * e, 1 + e], [0.26, 0], [0.5, 1], [0.74, 0], [1 + 0.26 * e, 1 + e]),
    Y: (x, e) => { PATH(x, [-0.9 * e, 1 + e], [0.5, 0.44], [1 + 0.9 * e, 1 + e]); PATH(x, [0.5, 0.44], [0.5, -e]); },
    0: x => ELL(x, 0.5, 0.5, 0, 360),
    1: (x, e) => PATH(x, [0.08, 0.7], [0.42, 0.78, 0.6, 0.9, 0.7, 1.02], [0.7, -e]),
    2: (x, e) => PATH(x, [0.03, 0.7], [0.03, 0.9, 0.22, 1, 0.5, 1], [0.8, 1, 0.97, 0.88, 0.97, 0.71], [0.97, 0.42, 0.1, 0.32, 0, 0], [1 + e, 0]),
    3: x => PATH(x, [0.04, 0.76], [0.08, 0.92, 0.25, 1, 0.48, 1], [0.77, 1, 0.94, 0.9, 0.94, 0.75], [0.94, 0.6, 0.77, 0.53, 0.42, 0.53],
      [0.8, 0.53, 1, 0.45, 1, 0.28], [1, 0.1, 0.8, 0, 0.49, 0], [0.2, 0, 0.02, 0.1, 0, 0.29]),
    4: (x, e) => PATH(x, [0.74, -e], [0.74, 1], [0, 0.27], [1 + e, 0.27]),
    5: x => PATH(x, [0.93, 1], [0.18, 1], [0.06, 0.5], [0.16, 0.6, 0.3, 0.65, 0.5, 0.65], [0.82, 0.65, 1, 0.53, 1, 0.33], [1, 0.12, 0.8, 0, 0.49, 0], [0.2, 0, 0.03, 0.09, 0, 0.27]),
    6: x => { PATH(x, [0.95, 0.78], [0.9, 0.93, 0.74, 1, 0.55, 1], [0.18, 1, 0, 0.8, 0, 0.44], [0, 0.14, 0.18, 0, 0.51, 0], [0.82, 0, 1, 0.13, 1, 0.32],
      [1, 0.52, 0.82, 0.63, 0.53, 0.63], [0.2, 0.63, 0.02, 0.5, 0.01, 0.34]); },
    7: (x, e) => PATH(x, [-e, 1], [1, 1], [0.64, 0.7, 0.36, 0.35, 0.33, -e]),
    8: x => { x.ellipse(0.5, 0.765, 0.44, 0.235, 0, 0, TAU); x.moveTo(1, 0.265); x.ellipse(0.5, 0.265, 0.5, 0.265, 0, 0, TAU); },
    9: x => { PATH(x, [0.05, 0.22], [0.1, 0.07, 0.26, 0, 0.45, 0], [0.82, 0, 1, 0.2, 1, 0.56], [1, 0.86, 0.82, 1, 0.49, 1], [0.18, 1, 0, 0.87, 0, 0.68],
      [0, 0.48, 0.18, 0.37, 0.47, 0.37], [0.8, 0.37, 0.98, 0.5, 0.99, 0.66]); },
  };
  /** One letter filling the box x0..x1, y0..y1 with strokes `t` thick, in the current strokeStyle. */
  function glyph(x, ch, x0, x1, y0, y1, t) {
    const w = Math.max(1e-3, x1 - x0 - t), h = y1 - y0 - t;
    x.save();
    x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.clip();
    x.save();
    x.translate(ch === 'I' ? (x0 + x1) / 2 - w / 2 : x0 + t / 2, y0 + t / 2); x.scale(w, h);
    x.beginPath(); SANS[ch](x, 0.6 * t / Math.min(w, h) + 0.02);
    x.restore();
    x.lineWidth = t; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 6;
    x.stroke();
    x.restore();
  }
  /** A straight line of letters, each in its own measured box [x0, x1]. */
  const row = (x, str, boxes, y, cap, t) => [...str].forEach((ch, i) => glyph(x, ch, boxes[i][0], boxes[i][1], y, y + cap, t));

  // [R] every letter's left and right edge on the picture. The two lower lines are not quite centred there: nor are they here.
  const LINES = own('LINES', [
    ['GENEVE', [[-1.98, -1.3], [-1.21, -0.67], [-0.54, 0.02], [0.15, 0.69], [0.72, 1.37], [1.42, 1.99]], 4.62, 0.72, 0.165],
    ['CHRONOMETER', [[-4.03, -3.4], [-3.3, -2.71], [-2.6, -1.97], [-1.94, -1.24], [-1.14, -0.54], [-0.47, 0.22], [0.29, 0.99], [1.13, 1.69],
      [1.76, 2.28], [2.39, 2.91], [3.01, 3.64]], -5.86, 0.62, 0.15],
    ['OFFICIALLYCERTIFIED', [[-5.36, -4.66], [-4.59, -4.1], [-4, -3.47], [-3.4, -3.26], [-3.16, -2.53], [-2.43, -2.29], [-2.22, -1.59],
      [-1.52, -1.07], [-0.96, -0.51], [-0.54, 0.08], [0.36, 0.99], [1.1, 1.62], [1.72, 2.35], [2.39, 2.94], [3.01, 3.15], [3.29, 3.78],
      [3.87, 4.01], [4.13, 4.69], [4.79, 5.39]], -6.83, 0.62, 0.15],
  ]);
  // [R] SWISS and MADE in the track: each letter's first and last degree, reading left to right (tops towards the centre)
  const SWISS = own('SWISS', { r0: 14.27, r1: 14.77, t: 0.1, set: [
    ['S', 191.02, 189.4], ['W', 189.25, 186.6], ['I', 186.5, 185.95], ['S', 185.75, 184.1], ['S', 183.9, 182.2],
    ['M', 177.65, 175.4], ['A', 175.25, 173.2], ['D', 172.95, 171], ['E', 170.65, 168.95]] });

  // [R] how heavy the print is: S and T are TUDOR's serifs and stems, for a letter 1 tall; k thins its other strokes, and the sans with
  // them; heavy is what the shield's bars gain. Tudor prints the dark dials finer: the same letters in the same boxes, about two thirds
  // of the stroke.
  const WEIGHT = { black: { S: 0.18, T: 0.27, k: 0.8, heavy: 0 }, pale: { S: 0.15, T: 0.225, k: 0.68, heavy: 0 } };
  // TUDOR: outlines 1 tall, slab serifs, after the picture. Each is stretched to its own measured box.
  const box = (x, x0, y0, x1, y1) => { x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.fill(); };
  function bracket(x, cx, cy, sx, sy, r = 0.06) {
    x.beginPath();
    x.moveTo(cx - sx * 0.01, cy - sy * 0.01); x.lineTo(cx + sx * r, cy - sy * 0.01);
    x.quadraticCurveTo(cx, cy, cx - sx * 0.01, cy + sy * r);
    x.closePath(); x.fill();
  }
  const SERIF = {
    T: { w: 0.95, draw(x, { S, T, k }) {
      const m = 0.475, a = m - T / 2, b = m + T / 2;
      box(x, a, 0, b, 1); box(x, a - 0.19, 0, b + 0.19, S); box(x, 0, 1 - S, 0.95, 1);
      for (const s of [-1, 1]) {
        const e = m + s * m;
        x.beginPath(); x.moveTo(e, 1); x.lineTo(e, 0.66); x.lineTo(e - s * 0.075, 0.66);
        x.quadraticCurveTo(e - s * 0.1, 0.82, e - s * 0.22, 1 - S); x.lineTo(e - s * 0.22, 1); x.closePath(); x.fill();
      }
      bracket(x, a, S, -1, 1); bracket(x, b, S, 1, 1); bracket(x, a, 1 - S, -1, -1); bracket(x, b, 1 - S, 1, -1);
    } },
    U: { w: 1.07, draw(x, { S, T, k }) {
      const l0 = 0.12, l1 = l0 + T, r1 = 0.94, r0 = r1 - 0.14 * k, y = 0.36;
      box(x, l0, y, l1, 1); box(x, r0, y, r1, 1);
      box(x, 0, 1 - S, l1 + 0.13, 1); box(x, r0 - 0.14, 1 - S, 1.07, 1);
      x.beginPath();
      x.moveTo(l0, y); x.ellipse((l0 + r1) / 2, y, (r1 - l0) / 2, y + 0.015, 0, Math.PI, TAU);
      x.lineTo(r0, y); x.ellipse((l1 + r0) / 2, y, (r0 - l1) / 2, y - 0.12 * k, 0, TAU, Math.PI, true);
      x.closePath(); x.fill();
    } },
    D: { w: 0.99, draw(x, { S, T, k }) {
      const l0 = 0.13, l1 = l0 + T, i = l1 - 0.02, c = 0.99 - 0.25 * k;
      box(x, l0, 0, l1, 1); box(x, 0, 0, 0.45, S); box(x, 0, 1 - S, 0.45, 1);
      x.beginPath();
      PATH(x, [i, 1], [0.5, 1], [0.82, 1, 0.99, 0.8, 0.99, 0.5], [0.99, 0.2, 0.82, 0, 0.5, 0], [i, 0]); x.closePath();
      PATH(x, [i, 1 - S], [0.46, 1 - S], [c - 0.09, 1 - S, c, 0.74, c, 0.5], [c, 0.26, c - 0.09, S, 0.46, S], [i, S]); x.closePath();
      x.fill('evenodd');
    } },
    O: { w: 1.09, draw(x, { S, T, k }) {
      x.beginPath();
      x.ellipse(0.545, 0.5, 0.545, 0.52, 0, 0, TAU);
      const a = 0.545 - 0.27 * k;
      x.moveTo(0.545 + a, 0.5); x.ellipse(0.545, 0.5, a, 0.52 - S, 0, 0, TAU);
      x.fill('evenodd');
    } },
    R: { w: 1.07, draw(x, { S, T, k }) {
      const l0 = 0.13, l1 = l0 + T, i = l1 - 0.02, e = 0.93, c = e - T;
      box(x, l0, 0, l1, 1); box(x, 0, 0, l1 + 0.12, S); box(x, 0, 1 - S, 0.45, 1);
      bracket(x, l0, S, -1, 1); bracket(x, l1, S, 1, 1);
      x.beginPath();
      PATH(x, [i, 1], [0.58, 1], [0.8, 1, e, 0.9, e, 0.735], [e, 0.57, 0.8, 0.45, 0.58, 0.45], [i, 0.45]); x.closePath();
      PATH(x, [i, 1 - S], [0.54, 1 - S], [c - 0.04, 1 - S, c, 0.82, c, 0.73], [c, 0.63, c - 0.04, 0.45 + S, 0.54, 0.45 + S], [i, 0.45 + S]); x.closePath();
      x.fill('evenodd');
      x.beginPath(); PATH(x, [0.42, 0.5], [0.68, 0.48], [0.93, S], [1.07, S], [1.07, 0], [0.78, 0]); x.closePath(); x.fill();
    } },
  };
  // [R] at: where each letter stands, from its left to its right edge
  const TUDOR = own('TUDOR', { y: 5.6, h: 0.94, at: { T: [-2.7, -1.8], U: [-1.63, -0.61], D: [-0.44, 0.5], O: [0.61, 1.65], R: [1.69, 2.7] } });
  const SHIELD = own('SHIELD', { y: 7.745, h: 1.69 });     // [R]
  const APART = own('APART', { up: 0.44, down: 0.45 });      // [R] on the dials with numerals the same print stands that much further from the middle

  // ------------------------------------------------------------------------------------------------ the painter
  // One drawing, run with two sets of paints. Surface: green is roughness times the material's, blue metalness.
  // The print is a full metal of almost no reflectance: that alone stays black under the lamps, with no grey sheen.
  // Pale print is matt paint: no metal, and rough.
  const blueOf = (face) => Math.round(255 * face.sun.metal);
  const colours = (face) => ({ ground: face.ground, light: face.light, dark: face.dark, alpha: 1, print: face.print, shade: true });
  const surfaces = (face) => {
    const B = blueOf(face);
    return { ground: `rgb(128,225,${B})`, light: `rgb(255,185,${B})`, dark: `rgb(0,255,${B})`, alpha: 1.5, print: face.ink === 'black' ? 'rgb(128,255,255)' : 'rgb(128,255,0)', shade: false };
  };

  function paintDial(x, pal, face) {
    x.fillStyle = pal.ground; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    x.lineCap = 'butt';
    if (face.pearl && pal.shade) pearlOver(x, HALF, { ...face.pearl, ground: pal.ground });
    // the brushing: many short fine scratches along the radii, light and dark
    const r = rng(23);
    if (!face.pearl) for (let n = 0; n < SUNRAY.rays; n++) {
      const a = r() * TAU, r0 = Math.sqrt(r()) * HALF, r1 = Math.min(HALF, r0 + 0.5 + r() * r() * 6), s = Math.sin(a), c = Math.cos(a);
      x.strokeStyle = n & 1 ? pal.light : pal.dark;
      x.globalAlpha = Math.min(1, (0.0125 + 0.03 * r()) * pal.alpha);
      x.lineWidth = 0.01 + 0.018 * r();
      x.beginPath(); x.moveTo(r0 * s, r0 * c); x.lineTo(r1 * s, r1 * c); x.stroke();
    }
    x.globalAlpha = 1;
    if (pal.shade) {        // [R] the dial darkens over its last half millimetre, under the rehaut
      const g = x.createRadialGradient(0, 0, D.dialR - 0.8, 0, 0, D.dialR);
      g.addColorStop(0, `rgba(${face.edge[0]},0)`); g.addColorStop(0.5, `rgba(${face.edge[0]},0.12)`); g.addColorStop(1, `rgba(${face.edge[1]},0.45)`);
      x.fillStyle = g; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    }
    x.fillStyle = x.strokeStyle = pal.print;
    const roman = face.markers !== 'sticks', { up, down } = roman ? APART : { up: 0, down: 0 }, weight = WEIGHT[face.ink];
    if (roman) railroad(x);
    else for (const i of STROKES) {
      const a = polar(D.trackR0, i * 6), b = polar(D.trackR1, i * 6);
      x.lineWidth = STROKE_W; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke();
    }
    drawShield(x, 0, SHIELD.y + up, SHIELD.h);
    // [R] in black the shield is printed heavier than the emblem's drawing: its windows are smaller, its outline the same
    x.lineWidth = 2 * weight.heavy; x.lineJoin = 'miter';
    if (weight.heavy) for (const w of shieldWindows(SHIELD.h, 0, SHIELD.y + up)) { x.beginPath(); w.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.stroke(); }
    for (const [ch, g] of Object.entries(SERIF)) {
      const [left, right] = TUDOR.at[ch];
      x.save(); x.translate(left, TUDOR.y + up); x.scale((right - left) / g.w, TUDOR.h); g.draw(x, weight); x.restore();
    }
    for (const [str, boxes, y, cap, t] of LINES) row(x, str, boxes, y > 0 ? y + up : y - down, cap, t * weight.k);
    const made = roman ? ROMAN_SWISS : SWISS, stroke = made.t * (roman ? 1 : weight.k), rm = (made.r0 + made.r1) / 2, h = (made.r1 - made.r0) / 2;
    for (const [ch, a, b] of made.set) {
      const w = Math.abs(a - b) * DEG * rm / 2;
      onCircle(x, rm, (a + b) / 2, () => glyph(x, ch, -w, w, -h, h, stroke), true);
    }
  }

  /** A canvas drawn in software: on the graphics card a 4096 canvas can come out blank after a large even-odd fill. */
  function softCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { c, x: c.getContext('2d', { willReadFrequently: true }) };
  }
  function canvasTexture(c, aniso, srgb = true) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = aniso;
    return t;
  }

  /** The dial as the dark metal of the rehaut mirrors it: small, so a little soft, and mostly the metal's own tone. */
  function mirrorCanvas(dial, mirror, px = 1024) {
    const { c, x } = softCanvas(px, px);
    x.imageSmoothingQuality = 'high';
    x.drawImage(dial, 0, 0, px, px);
    x.globalAlpha = mirror.veil; x.fillStyle = mirror.tone; x.fillRect(0, 0, px, px);
    return c;
  }

  /** Which way the brushing spreads light at each point: round the centre, each fine ray leaning a little of its own. */
  function sunrayMap(size = 2048) {
    const r = rng(11), TABLE = 5760, lean = new Float32Array(TABLE);
    for (const [cells, amount] of SUNRAY.lean) {
      const v = Array.from({ length: cells }, () => (r() + r() + r() - 1.5) * 2 * amount * DEG);
      for (let i = 0; i < TABLE; i++) {
        const t = i / TABLE * cells, k = Math.floor(t), f = t - k, e = f * f * (3 - 2 * f);
        lean[i] += v[k] * (1 - e) + v[(k + 1) % cells] * e;
      }
    }
    const data = new Uint8Array(size * size * 4);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const at = Math.atan2((j + 0.5) / size * 2 - 1, (i + 0.5) / size * 2 - 1), k = (j * size + i) * 4;
      const a = at + SUNRAY.turn * DEG + lean[Math.floor(((at / TAU + 1) % 1) * TABLE) % TABLE];
      data[k] = Math.round(127.5 - 127.5 * Math.sin(a)); data[k + 1] = Math.round(127.5 + 127.5 * Math.cos(a));
      data[k + 2] = data[k + 3] = 255;
    }
    const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }

  // ------------------------------------------------------------------------------------------------ geometry
  function geo(P, N, U, idx) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    if (idx) g.setIndex(idx);
    return g;
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };

  /** The sides of the two openings, anticlockwise, each a run of points; corners belong to both sides they join. */
  function dateSides(x0, x1, h) {
    const c = [[x0, DATE_Y - h / 2], [x1, DATE_Y - h / 2], [x1, DATE_Y + h / 2], [x0, DATE_Y + h / 2]];
    return c.map((p, i) => [p, c[(i + 1) % 4]]);
  }
  function daySides(r0, r1, half, n = 28) {
    const arc = (r, a, b) => Array.from({ length: n + 1 }, (_, i) => polar(r, a + (b - a) * i / n));
    return [arc(r0, -half, half), [polar(r0, half), polar(r1, half)], arc(r1, half, -half), [polar(r1, -half), polar(r0, -half)]];
  }
  /** A window's frame: a slope from the opening in the plate down to the inner edge, then a short upright lip into the disc. */
  function frameGeo(outer, inner, zTop, zLow, zEnd) {
    const P = [], N = [], U = [], idx = [];
    const strip = (A, za, B, zb) => {
      const at = P.length / 3, n = A.length;
      for (let i = 0; i < n; i++) {
        const p = A[Math.max(0, i - 1)], q = A[Math.min(n - 1, i + 1)], t = [q[0] - p[0], q[1] - p[1], 0];
        // in the middle of a run B lies square to it; at the mitred ends only the part square to it may count
        const l2 = t[0] * t[0] + t[1] * t[1], d = [B[i][0] - A[i][0], B[i][1] - A[i][1], zb - za];
        const k = (d[0] * t[0] + d[1] * t[1]) / l2;
        const nn = unit(cross(t, [d[0] - k * t[0], d[1] - k * t[1], d[2]]));
        P.push(A[i][0], A[i][1], za, B[i][0], B[i][1], zb); N.push(...nn, ...nn);
        U.push(A[i][0], A[i][1], B[i][0], B[i][1]);
        if (i < n - 1) { const a = at + 2 * i; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
      }
    };
    outer.forEach((A, s) => { strip(A, zTop, inner[s], zLow); strip(inner[s], zLow, inner[s], zEnd); });
    return geo(P, N, U, idx);
  }
  /**
   * An applied stick standing on z0, its length along +Y from y0 (inner end) to y1 (square outer end). Two planes meet on
   * a ridge down its middle and are cut off by the outline, so the ridge runs straight to the rounded tip.
   */
  function stick(y0, y1, w, z0, wall, top, round) {
    const h = w / 2, right = [], n = round ? 10 : 1;
    if (round) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; right.push([h * Math.sin(a), y0 + h * (1 - Math.cos(a))]); }
    else right.push([0, y0], [h, y0]);
    right.push([h, y1], [0, y1]);
    const P = [], N = [], U = [], z = x => top - (top - wall) * Math.abs(x) / h;
    const tri = (a, b, c, m) => { const nn = unit(cross(b.map((v, i) => v - a[i]), c.map((v, i) => v - a[i]))), s = m ? [m(a), m(b), m(c)] : [nn, nn, nn];
      [a, b, c].forEach((v, i) => { P.push(...v); N.push(...s[i]); U.push(v[0], v[1]); }); };
    for (const s of [1, -1]) {
      const o = right.map(p => [s * p[0], p[1]]), L = o.length, put = (a, b, c, m) => (s > 0 ? tri(a, b, c, m) : tri(a, c, b, m));
      const up = p => [p[0], p[1], z(p[0])], down = p => [p[0], p[1], z0];
      for (let i = 1; i < L - 1; i++) put([0, y1, top], up(o[i - 1]), up(o[i]));      // a fan in one plane
      for (let i = 0; i < L - 1; i++) {
        const smooth = round && i < n ? v => unit([v[0], v[1] - (y0 + h), 0]) : null;   // the rounded end is one smooth wall
        put(down(o[i]), down(o[i + 1]), up(o[i + 1]), smooth);
        if (i || !round) put(down(o[i]), up(o[i + 1]), up(o[i]), smooth); else put(down(o[i]), up(o[i + 1]), up(o[i]), smooth);
      }
    }
    return geo(P, N, U);
  }
  /** The rehaut: a cone from the dial's edge to the steel ring. `uvR` is the dial radius it shows at each radius of its own. */
  function rehautGeo(r0, z0, r1, z1, uvR, lean, segs = 180, rows = 4) {
    const P = [], N = [], U = [], idx = [], n0 = unit([-(z1 - z0), r1 - r0]);
    const n = unit([n0[0] * (1 - lean), n0[1] * (1 - lean) + lean]);
    for (let j = 0; j <= segs; j++) {
      const a = TAU * j / segs, c = Math.cos(a), s = Math.sin(a);
      for (let i = 0; i <= rows; i++) {
        const r = r0 + (r1 - r0) * i / rows, u = uvR(r);
        P.push(r * c, r * s, z0 + (z1 - z0) * i / rows); N.push(n[0] * c, n[0] * s, n[1]);
        U.push(0.5 + u * c / (2 * HALF), 0.5 + u * s / (2 * HALF));
        if (j < segs && i < rows) { const k = j * (rows + 1) + i, m = k + rows + 1; idx.push(k, k + 1, m + 1, k, m + 1, m); }
      }
    }
    return geo(P, N, U, idx);
  }

  // ------------------------------------------------------------------------------------------------ the discs
  const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  // [R] M O N D A Y; [E] the others, in the same face. Millimetres at cap 1.2.
  const WIDE = { M: 1.38, O: 1.32, N: 1.15, D: 1.16, A: 1.21, Y: 1.05, T: 1.06, U: 1.13, E: 1, S: 1.1, W: 1.75, H: 1.13, R: 1.17, F: 0.94, I: 0.14 };
  const OPEN = 'AYTWF';                 // letters with open sides stand closer
  const gapOf = (a, b) => (OPEN.includes(a) && OPEN.includes(b) ? 0.17 : OPEN.includes(a) || OPEN.includes(b) ? 0.25 : 0.36);
  /** Where a day's letters go: [letter, first mm, last mm] about the middle, condensed where the name is long. */
  function setDay(name) {
    const rm = DAY_BASE + DAY.cap / 2, at = [];
    let s = 0;
    [...name].forEach((ch, i) => { if (i) s += gapOf(name[i - 1], ch); at.push([ch, s, s + WIDE[ch]]); s += WIDE[ch]; });
    const k = Math.min(1, 2 * DAY.max * DEG * rm / s);
    return { rm, k, half: s * k / 2 / rm / DEG, at: at.map(([ch, a, b]) => {
      const c = ((a + b) / 2 - s / 2) * k, w = ch === 'I' ? b - a : (b - a) * k;
      return [ch, c, w];
    }) };
  }

  const DISC_INK = '#040302';                        // matt black, which the lamps lift to the print's own tone
  const SHADE = '58,52,34';        // [R] the shade along the opening's edge; the discs' own colour is the face's
  /** A date about the middle, and a day's name on its circle about the watch's middle, at 12: mm. */
  function writeDate(x, day) {
    x.strokeStyle = DISC_INK;
    const s = String(day), total = s.length * DATE.w + (s.length - 1) * DATE.gap;
    [...s].forEach((ch, i) => { const x0 = -total / 2 + i * (DATE.w + DATE.gap); glyph(x, ch, x0, x0 + DATE.w, -DATE.cap / 2, DATE.cap / 2, DATE.stroke); });
  }
  function writeDay(x, name) {
    x.strokeStyle = DISC_INK;
    const set = setDay(name), t = DAY.stroke * (0.7 + 0.3 * set.k), h = DAY.cap / 2;
    for (const [ch, mm, w] of set.at) onCircle(x, set.rm, mm / set.rm / DEG, () => glyph(x, ch, -w / 2, w / 2, -h, h, t));
  }
  function dayDisc(aniso, DISC) {
    const X = 5.9, Y0 = 10.7, Y1 = 14, W = 2048, H = Math.round(W * (Y1 - Y0) / (2 * X)), k = W / (2 * X);
    const { c, x } = softCanvas(W, H), map = canvasTexture(c, aniso);
    const draw = (name) => {
      x.setTransform(k, 0, 0, -k, W / 2, Y1 * k);
      x.fillStyle = DISC; x.fillRect(-X, Y0, 2 * X, Y1 - Y0);
      const g = x.createRadialGradient(0, 0, D.dayR1 - 0.2, 0, 0, D.dayR1);
      g.addColorStop(0, `rgba(${SHADE},0)`); g.addColorStop(1, `rgba(${SHADE},0.4)`);
      x.fillStyle = g; x.fillRect(-X, Y0, 2 * X, Y1 - Y0);
      writeDay(x, name);
      map.needsUpdate = true;
    };
    const P = [], N = [], U = [], idx = [], n = 32, r0 = D.dayR0 - 0.25, r1 = D.dayR1 + 0.25, half = D.dayHalf + 1.2;
    for (let i = 0; i <= n; i++) {
      for (const r of [r0, r1]) { const p = polar(r, -half + 2 * half * i / n); P.push(p[0], p[1], D.discZ); N.push(0, 0, 1); U.push((p[0] + X) / (2 * X), (p[1] - Y0) / (Y1 - Y0)); }
      if (i < n) { const a = 2 * i; idx.push(a, a + 3, a + 1, a, a + 2, a + 3); }
    }
    return { g: geo(P, N, U, idx), map, draw };
  }
  function dateDisc(aniso, DISC) {
    const cx = (D.dateX0 + D.dateX1) / 2, w = D.dateX1 - D.dateX0 + 0.5, h = D.dateH + 0.5, W = 512, H = Math.round(W * h / w), k = W / w;
    const { c, x } = softCanvas(W, H), map = canvasTexture(c, aniso);
    const draw = (day) => {
      x.setTransform(k, 0, 0, -k, W / 2, H / 2);
      x.fillStyle = DISC; x.fillRect(-w / 2, -h / 2, w, h);
      const top = D.dateH / 2, side = (D.dateX1 - D.dateX0) / 2;
      for (const [a, b, c1, d, o] of [[0, top, 0, top - 0.18, 0.4], [-side, 0, -side + 0.18, 0, 0.35]]) {
        const g = x.createLinearGradient(a, b, c1, d);
        g.addColorStop(0, `rgba(${SHADE},${o})`); g.addColorStop(1, `rgba(${SHADE},0)`);
        x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h);
      }
      writeDate(x, day);
      map.needsUpdate = true;
    };
    return { g: new THREE.PlaneGeometry(w, h).translate(cx, DATE_Y, D.discZ), map, draw };
  }

  // ------------------------------------------------------------------------------------------------
  async function buildDial({ M, renderer, frozen, report, model, face: looks }) {
    void frozen;                                     // nothing here moves by dt: only the calendar changes it
    const face = looks(model), { metals: metal, sun } = face, roman = face.markers !== 'sticks';
    const group = new THREE.Group();
    group.name = 'dial';
    const warn = m => report.warnings.push(`dial: ${m}`);
    const aniso = M.maxAniso ?? renderer.capabilities.getMaxAnisotropy();
    const pixels = Math.min(SIZE, renderer.capabilities.maxTextureSize);
    const mine = [];                                 // what dispose() frees
    const keep = o => { mine.push(o); return o; };
    const add = (name, g, m, cast = false) => {
      const mesh = new THREE.Mesh(keep(g), m);
      mesh.name = name; mesh.receiveShadow = true; mesh.castShadow = cast;
      group.add(mesh);
      return mesh;
    };

    // --- the canvases
    const paint = (px, pal) => {
      const { c, x } = softCanvas(px, px), k = px / (2 * HALF), t0 = performance.now();
      x.setTransform(k, 0, 0, -k, px / 2, px / 2);
      paintDial(x, pal, face);
      const at = (mx, my) => x.getImageData(Math.round(px / 2 + mx * k), Math.round(px / 2 - my * k), 1, 1).data;
      // the T's stem, the stroke at 1 minute (or the track at 5), and plain dial below the centre
      const [left, right] = TUDOR.at.T, stem = at((left + right) / 2, TUDOR.y + TUDOR.h / 2 + (roman ? APART.up : 0)), mark = at(...(roman ? polar(TRACK_MID, 30) : polar((D.trackR0 + D.trackR1) / 2, 6))), plain = at(0, -0.2 * D.dialR);
      return { c, ms: Math.round(performance.now() - t0), stem, mark, plain };
    };
    const BLUE = blueOf(face), col = paint(pixels, colours(face)), srf = paint(Math.min(SURF_SIZE, pixels), surfaces(face));
    const sum = (c) => c[0] + c[1] + c[2], apart = (a, b) => Math.abs(sum(a) - sum(b)) > 150;
    if (!apart(col.stem, col.plain) || !apart(col.mark, col.plain) || !sum(col.plain)) warn('the print or the ground did not reach the colour canvas');
    if ((face.ink === 'black' ? srf.stem[2] < 240 : srf.stem[2] > 15) || Math.abs(srf.plain[2] - BLUE) > 12) warn('the print did not reach the surface canvas');
    if (Math.max(col.ms, srf.ms) > 2000) warn(`painting took ${col.ms} and ${srf.ms} ms, over 2 s`);
    const map = keep(canvasTexture(col.c, aniso)), surf = keep(canvasTexture(srf.c, aniso, false));

    // --- the plate, cut through for the two windows
    const ground = keep(new THREE.MeshPhysicalMaterial({
      map, roughnessMap: surf, metalnessMap: surf, roughness: sun.rough, metalness: 1, ior: sun.ior, specularColor: new THREE.Color(...sun.sheen),
      anisotropy: SUNRAY.anisotropy, anisotropyMap: face.pearl ? null : keep(sunrayMap()), clearcoat: 0.06, clearcoatRoughness: 0.3,
    }));
    ground.name = 'sunray and print';
    if (face.pearl) { ground.anisotropy = 0; keep(pearlShine(ground, face.pearl)); }
    const dateOut = HAS_DATE && dateSides(D.dateFrameX0, D.dateFrameX1, D.dateFrameH), dayOut = HAS_DAY && daySides(D.dayFrameR0, D.dayFrameR1, D.dayFrameHalf);
    const shape = new THREE.Shape();
    shape.absarc(0, 0, D.dialR + 0.05, 0, TAU, false);
    for (const sides of [dateOut, dayOut]) if (sides) shape.holes.push(new THREE.Path(sides.flatMap(s => s.slice(0, -1)).map(p => new THREE.Vector2(p[0], p[1]))));
    add('dial plate', planarUV(new THREE.ShapeGeometry(shape, 90), HALF).translate(0, 0, D.dialZ), ground);

    // --- the windows' frames, the discs under them, and a dark floor below everything
    // stamped in the dial and lacquered with it; the champagne's are the markers' gold
    const zLow = D.discZ + FRAME_LIP, zEnd = D.discZ - 0.03, windows = [], discs = {};
    if (HAS_DATE) { windows.push(frameGeo(dateOut, dateSides(D.dateX0, D.dateX1, D.dateH), D.dialZ, zLow, zEnd)); discs.date = dateDisc(aniso, face.disc); }
    if (HAS_DAY) { windows.push(frameGeo(dayOut, daySides(D.dayR0, D.dayR1, D.dayHalf), D.dialZ, zLow, zEnd)); discs.day = dayDisc(aniso, face.disc); }
    if (windows.length) {
      let frames = metal.satin;
      if (face.frames) { frames = keep(metal.satin.clone()); frames.color.set(face.frames); frames.emissive.set(face.frames); frames.emissiveIntensity = 0.12; }
      add('window frames', merge(windows), frames);
    }
    for (const [name, d] of Object.entries(discs)) add(`${name} disc`, d.g, keep(new THREE.MeshPhysicalMaterial({ map: keep(d.map), roughness: 0.8, metalness: 0, specularIntensity: 0.2 })));
    add('dial underside', new THREE.CircleGeometry(D.dialR + 0.05, 64).translate(0, 0, D.discZ - 0.1), M.gasket);

    // --- the applied markers: numerals, on some dials with diamonds between them, or sticks with a lume dot at every hour
    if (roman) {
      const set = face.markers === 'roman-diamonds';
      add('numerals', numerals(set ? SET_HOURS : undefined), (face.bright ? metal.bright : metal.numeral), true);
      if (set) {
        const { default: diamondsOf } = await import('./diamonds.js');
        for (const [g, m, name] of size.part(diamondsOf).diamonds({ M, metal })) add(name, g, m, false);
      }
    }
    else {
      const z0 = D.dialZ - 0.05, wall = D.dialZ + STICK_WALL;
      // two facets each, in the room the kit draws for such: one side light while the other is dark
      const sticks = STICK_HOURS.map(h => xform(stick(D.markerR0, D.markerR1, D.markerW, z0, wall, D.markerTop, true), { rz: -h * 30 * DEG }));
      if (D.marker3R0 !== undefined) sticks.push(xform(stick(D.marker3R0, D.markerR1, D.markerW, z0, wall, D.markerTop, false), { rz: -90 * DEG }));
      add('sticks', merge(sticks), metal.stick, true);
      const R = D.lumeDotD / 2, top = D.dialZ + 0.07;
      const dot = () => lathe([[[R, z0], [R, top - 0.035]], [[R, top - 0.035], [R - 0.03, top - 0.01], [R - 0.09, top - 0.002], [0, top]]], { segs: 28 });
      add('lume dots', merge(Array.from({ length: 12 }, (_, h) => { const p = polar(D.lumeDotR, h * 30); return xform(dot(), { t: [p[0], p[1], 0] }); })), keep(makeLume(M, face.lume)));
    }

    // --- the rehaut. A STATED TRICK: the real ring is polished metal that, seen from the front, mirrors the dial's track,
    // darkly. The studio's map knows nothing of the dial, so the ring carries the dial's own canvas, read at the radius a
    // mirror at its slope would show, veiled to the tone measured on the picture, its normals leaning to +Z.
    const slope = (D.rehautZ - D.dialZ) / (D.rehautR - D.dialR), fold = 1 / Math.tan(2 * Math.atan(slope) - Math.PI / 2), reach = slope * fold - 1;
    const mirror = r => Math.max(0, D.dialR - 0.1 - reach * Math.max(0, r - D.dialR));
    const ring = keep(new THREE.MeshPhysicalMaterial({ map: keep(canvasTexture(mirrorCanvas(col.c, face.mirror), aniso)), roughness: 0.45, metalness: 0, specularIntensity: 0.2 }));
    ring.name = 'rehaut';
    const foot = 0.04;
    add('rehaut', rehautGeo(D.dialR - foot, D.dialZ - foot * slope, D.rehautR, D.rehautZ, mirror, 0.6), ring);
    // it runs on, falling a little, under the steel ring, so no gap shows between them
    add('rehaut flange', lathe([[[D.rehautR + FLANGE, D.rehautZ - 0.06], [D.rehautR - 0.004, D.rehautZ]]], { segs: 120 }), M.rehaut);

    let shown = '';
    const tick = (now) => {
      const d = now.getDate(), w = now.getDay(), key = `${w} ${d}`;
      if (key === shown) return;
      shown = key;
      discs.day?.draw(DAYS[w]); discs.date?.draw(d);
      if (report.dial) { report.dial.day = DAYS[w]; report.dial.date = d; }
    };
    tick(new Date());

    let triangles = 0, casters = 0;
    group.traverse(o => {
      if (!o.isMesh) return;
      const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      if (o.geometry.attributes.position.array.some(v => !Number.isFinite(v))) warn(`${o.name} has a point that is not a number`);
      triangles += n; if (o.castShadow) casters += n;
    });
    const spans = HAS_DAY && Object.fromEntries(DAYS.map(n => { const s = setDay(n); return [n, [+s.half.toFixed(2), +s.k.toFixed(2)]]; }));
    for (const [n, [half]] of Object.entries(spans || {})) if (half > 21) warn(`${n} spans +-${half} degrees, over 21`);
    if (triangles > 40000) warn(`${triangles} triangles, over 40000`);
    report.dial = {
      day: DAYS[+shown.split(' ')[0]], date: +shown.split(' ')[1], triangles, shadowCasterTriangles: casters, paintMs: [col.ms, srf.ms],
      pxPerMm: +(pixels / (2 * HALF)).toFixed(1), minuteStrokes: roman ? 60 : STROKES.length, daySpans: spans, rehautShows: [+mirror(D.dialR).toFixed(2), +mirror(D.rehautR).toFixed(2)],
    };
    /** For the watch taken apart (apart.js): the plate with the hole for the hands, and what its back and its discs are made with. write.date(x, n) is at the middle of its window, [cx, DATE_Y]. */
    const loosened = (hole) => {
      const s = shape.clone(); s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, TAU, true));
      return { shape: s, plate: planarUV(new THREE.ShapeGeometry(s, 90), HALF).translate(0, 0, D.dialZ), ground: face.disc, days: DAYS, window: [(D.dateX0 + D.dateX1) / 2, DATE_Y], write: { date: writeDate, day: writeDay } };
    };
    return { group, tick, apart: loosened, dispose() { for (const o of mine) o.dispose(); } };
  }

  return { buildDial };
};
