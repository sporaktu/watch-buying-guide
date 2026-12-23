// Dial of the Farer Pembroke III: the flat face, which is lume all over; the navy print lying on it as a layer of
// its own; the raised tone-on-tone arrow under the 12 o'clock triangle; the sloped ring with the pointer-date scale;
// and the black closure round and under it. Nothing here moves.
//
// Layers, from the bottom:
//   'dial face'   a disc at D.dialZ in a clone of F.dialLume with a fine grain. The only material here that carries
//                 userData.lume. Nothing is painted on it.
//   'dial print'  a disc 0.025 above it in a clone of F.navyPrint: a canvas that is clear except where there is ink.
//                 No lume, so by night the print shows black against the glow.
//   'dial emblem' the arrow, real geometry 0.05 tall, paint without lume.
//   'date ring'   the cone from (D.dialR, D.dialZ) to (D.ringR1, D.ringZ1) in a clone of F.ringPaint. Its scale is on
//                 the same canvas as the print, drawn in plan, so a figure D.dateH tall on the canvas is D.dateH tall
//                 seen from straight above and longer along the slope.
//   'dial closure' black, out of sight: a shelf outward from the ring's top edge, a wall down, a floor.
// One painter (paintDial) draws print and scale in millimetres and is run twice: for colour, and for a surface canvas
// from which the relief (reliefMap) is worked out, so the raised ink and the sunk strokes can never drift from the
// colour.
import * as THREE from '../../vendor/three.module.js';
import { TAU, flatRing, planarUV, merge, roundPoly, lathe, rng } from '../../kit/geo.js';
import { DEG, polar, onCircle, arcLetters } from '../../kit/type.js';
import { D, ringZ, dateAngle, dateFlipped, dateRed } from './dims.js';
import { COL } from './finish.js';

// ---------------------------------------------------------------------------------------------
// sizes that are this file's own
//
// Everything marked NOT IN DIMS was measured on the maker's front render (refs/01, 25.6 px to the mm) about the
// centre of the minute track's two circles, which a circle fit puts at pixel (1022.2, 1015.5): 3.5 px below the
// centre the research file used. Measured from there the flat face's edge is 14.32 out, not 14.18, and every radius
// in dims.js is short by the same 1%. dims.js is what the other parts are built to, so the render's millimetres are
// brought into its frame by REN and the whole dial is drawn 1% small, in proportion.
const REN = D.dialR / 14.32;
const mm = (v) => v * REN;

const HALF = D.ringR1 + 0.12;      // the canvas covers +-HALF mm
const SEGS = 256;                  // points round the face, the ring and the closure
const PRINT_LIFT = 0.025;          // the print layer above the face
const FACE_R = D.dialR + 0.3;      // the face runs on under the ring's foot
const CLOSE_R = 17.7;              // NOT IN DIMS: the closure's wall, inside D.bezelInnerR (17.8)
const CLOSE_Z = D.dialZ - 0.25;    // NOT IN DIMS: the closure's floor, just above D.caseTop
const GRAIN_TILE = 3.6;            // the face's grain repeats every so many mm

// NOT IN DIMS: the minute track. dims.js has the blocks 0.55 wide from 12.85 to 14.1; on the render they are 0.58 to
// 0.60 wide, reach 0.42 in past the inner circle's centre line, and end flush with the outer circle's outer edge
// (D.blockR1 leaves them 0.09 proud of it). The lines measure 0.12 with their soft edges; 0.115 of hard ink matches.
const TRACK = { line: 0.115, stroke: 0.115, blockW: 0.58, blockR0: D.trackR0 - mm(0.42), blockR1: D.trackR1 + 0.0575 };
const PAINT_R0 = TRACK.blockR1 + 0.03;   // the ring's ground is painted from here out, so its foot never meets a clear pixel
const PRINT_R = TRACK.blockR1 + 0.015;   // the print layer's edge: past the blocks' ends, short of the ring's ground,
                                         // so that no paint but the ink lies over the lume

// NOT IN DIMS: bars and triangle. The research file has the bars 0.75 thick; they are 0.93 on the render at three
// radii on both bars.
const BAR = { r0: mm(9.29), r1: mm(12.53), w: mm(0.93), sixY0: mm(-12.25), sixY1: mm(-11.27), sixHalf: mm(1.64), corner: 0.05 };
const TRIANGLE = { apexR: mm(8.94), baseR: mm(12.56), half: mm(1.31), corner: 0.04 };

// NOT IN DIMS: the hour numerals, in the render's millimetres. They do not stand on a circle: 11, 1, 7 and 5 are on
// two rows 9.46 above and below the centre, 10, 2, 8 and 4 on two rows 5.04 above and below, which puts 2, 4, 8 and
// 10 nearly 3 degrees off the hour and 0.2 further out than D.numeralR. The 1 and the 2 are Jost's, stretched to the
// box [x0, y0, x1, y1] the figure fills on the render; Jost's 0, 4, 5, 7 and 8 are too wide or differently built, so
// those are drawn here from the outlines measured on the render.
const NUMERAL_WEIGHT = 500;
const NUMERAL_BOXES = [
  ['1', [-11.07, 3.46, -10.01, 6.59]],                                         // of 10
  ['1', [-6.73, 7.89, -5.67, 11.04]], ['1', [-5.20, 7.89, -4.15, 11.04]],      // 11
  ['1', [4.99, 7.89, 6.05, 11.02]],
  ['2', [8.87, 3.45, 10.75, 6.65]],
];
// rings as [cx, cy, outer rx, outer ry, inner rx, inner ry]
const NUMERAL_RINGS = [
  [-8.475, 5.01, 1.065, 1.61, 0.63, 1.155],        // the 0 of 10
  [-9.92, -4.225, 0.85, 0.825, 0.405, 0.385],      // 8, upper bowl
  [-9.905, -5.63, 1.065, 0.98, 0.63, 0.56],        // 8, lower bowl
];
const NUMERAL_SHAPES = [
  // 4: the outline, then its counter
  [[10.15, -3.46], [10.42, -3.46], [10.42, -5.44], [10.92, -5.44], [10.92, -5.85], [10.42, -5.85], [10.42, -6.61],
    [9.99, -6.61], [9.99, -5.85], [8.47, -5.85], [8.47, -5.63]],
  [[9.99, -4.33], [9.99, -5.44], [9.135, -5.44]],
  // 7
  [[-5.99, -7.92], [-4.05, -7.92], [-4.05, -8.22], [-5.44, -11.07], [-5.92, -11.07], [-4.59, -8.32], [-5.99, -8.32]],
  // 5: the bar, the upright and its foot running into the bowl
  [[4.91, -7.88], [6.38, -7.88], [6.38, -8.31], [5.285, -8.31], [5.205, -8.94], [5.48, -8.94], [5.48, -9.38], [4.715, -9.52]],
];
// 5: the bowl, an arc [cx, cy, outer r, inner r, from, to] in degrees anticlockwise from 3 o'clock, run clockwise.
// It starts 6 degrees inside the foot above, so the two fills overlap and leave no hairline between them.
const NUMERAL_BOWL = [5.48, -10.0, 1.06, 0.62, 96, -144];

// NOT IN DIMS: the words. The research file's sizes were read about the old centre and through too small a window.
const FARER = {
  weight: 450, y0: mm(4.98), y1: mm(5.97),
  boxes: [['F', -3.67, -2.98], ['R', -0.45, 0.42], ['E', 1.27, 1.97], ['R', 2.83, 3.68]],
  // The A has no bar: a chevron stands in it. Half-widths at the foot, figures as shares of the cap height.
  a: { cx: mm(-1.765), foot: mm(0.53), leg: mm(0.165), top: mm(0.045), barTop: 0.47, barUnder: 0.32, barFall: 0.55 },
};
// UNIVERSAL is printed in a blue, not the navy: its darkest pixels are #00295d on three renders where FARER's and the
// depth rating's are #001023.
const UNIVERSAL = { weight: 600, cx: mm(0.05), y0: mm(-5.91), cap: mm(0.44), width: mm(6.58), colour: '#06417c' };
// Jost has no italic: the depth rating is its bold, widened and sheared.
const DEPTH = { weight: 700, cx: mm(0.01), y0: mm(-6.84), cap: mm(0.42), width: mm(3.92), slant: 13 };
// SWISS MADE follows the track, heads to the centre, with the 6 o'clock block between the words.
const SWISS = { weight: 600, r: mm(12.79), cap: mm(0.47), words: [['SWISS', 186.2, mm(2.08)], ['MADE', 173.6, mm(2.03)]] };

// NOT IN DIMS: the arrow under the triangle, 1.52 wide and tall on the render (the research file has 1.1 by 1.25).
// It is paint laid thick: a touch darker and yellower than the face and smoother, so its shoulders take the light.
const EMBLEM = { apexY: mm(8.08), footY: mm(6.56), notchY: mm(6.93), half: mm(0.76), rise: 0.05, bevel: 0.08, colour: '#e2d0b3', roughness: 0.5 };

// NOT IN DIMS: the date scale. Its figures are an extended monoline face, wider than tall (0.98 by 0.92 on the render,
// the 1 0.38 wide, 0.17 between figures, strokes 0.15 to 0.18 at half intensity), which no weight of Jost comes
// near: they are stroked here.
// `wide` and `one` are ink widths as shares of the height D.dateH. The sunk strokes between the dates run from
// 14.93 to 16.22 on the render, ending level with the figures' heads and 0.3 nearer the centre than their feet;
// dims.js has them shorter (D.dateTickR0 14.95 to D.dateTickR1 16.0).
const DATE = { wide: 1.065, one: 0.41, gap: 0.185, stroke: 0.165, tickW: 0.11, tickR0: mm(14.93), tickR1: mm(16.22) };

// How far the ring's shading normals lean in from upright. The true slope is atan(1.8 / 2.92), 31.6 degrees.
const RING_LEAN = Math.atan2(D.ringZ1 - D.dialZ, D.ringR1 - D.dialR) / DEG;

// ---------------------------------------------------------------------------------------------
// paints. The colour run leaves the face clear and paints only ink there; the ring's ground is opaque.
// The surface run is read by reliefMap: green is ink on the face, red is the ring's height.

const COLOUR = {
  face: null, navy: COL.navy, blue: UNIVERSAL.colour, ring: COL.ivoryRing, tick: '#c6b59e', foot: 'rgba(96, 80, 62, 0.22)',
  dateBlue: COL.dateBlue, dateRed: COL.dateRed,
};
const SURFACE = {
  face: 'rgb(0,0,0)', navy: 'rgb(0,255,0)', blue: 'rgb(0,255,0)', ring: 'rgb(200,0,0)', tick: 'rgb(0,0,0)', foot: null,
  dateBlue: 'rgb(255,0,0)', dateRed: 'rgb(255,0,0)',
};

/** A canvas drawn in software: on the graphics card a 4096 canvas can come out blank after one large curved fill. */
function mmSoftCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k, size };
}

function canvasTexture(canvas, aniso, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

// ---------------------------------------------------------------------------------------------
// lettering in Jost, placed by its ink. The kit's `letters` centres a line by its advance widths; the hour numerals
// and the maker's name have to sit in boxes measured on the render, so here a glyph's own ink is measured first.

const CAP = 0.7;      // Jost's cap height in ems
const FPX = 200;      // glyphs are set at this many pixels and scaled
const INK = new Map();

/** The ink of one glyph in ems from its origin on the baseline: left, right, top, bottom, and its advance. */
function inkBox(weight, ch) {
  const key = `${weight}${ch}`;
  if (INK.has(key)) return INK.get(key);
  const P = 256, c = document.createElement('canvas');
  c.width = 3 * P; c.height = 3 * P;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.font = `${weight} ${P}px Jost`;
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  const adv = x.measureText(ch).width / P;
  x.fillText(ch, P, 2 * P);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const W = c.width, H = c.height;                  // asked of the canvas once: asking at every point costs most of the scan
  for (let j = 0, o = 3; j < H; j++) {
    for (let i = 0; i < W; i++, o += 4) {
      if (d[o] < 128) continue;
      if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j;
    }
  }
  const box = x1 < x0
    ? { l: 0, r: adv, t: 0, b: 0, adv, blank: true }
    : { l: (x0 - P) / P, r: (x1 + 1 - P) / P, t: (2 * P - y0) / P, b: (2 * P - y1 - 1) / P, adv, blank: false };
  INK.set(key, box);
  return box;
}

/** One glyph stretched so that its ink fills the box [x0, y0, x1, y1]. */
function glyphInBox(x, ch, weight, [x0, y0, x1, y1]) {
  const b = inkBox(weight, ch);
  const sx = (x1 - x0) / (b.r - b.l), sy = (y1 - y0) / (b.t - b.b);
  x.save();
  x.translate(x0 - b.l * sx, y0 - b.b * sy);
  x.scale(sx / FPX, -sy / FPX);
  x.font = `${weight} ${FPX}px Jost`;
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.fillText(ch, 0, 0);
  x.restore();
}

/**
 * A straight line of lettering whose ink is `width` across, centred on cx, standing on y0, capitals `cap` tall.
 * The letters are spaced out evenly to the width; `squeeze` widens or narrows them first, `slant` leans them
 * (degrees, about the middle of their height).
 */
function word(x, str, { weight, cx, y0, cap, width, squeeze = 1, slant = 0 }) {
  const em = cap / CAP, chars = [...str], boxes = chars.map(ch => inkBox(weight, ch)), n = chars.length;
  let run = boxes[n - 1].r - boxes[0].l;
  for (let i = 0; i < n - 1; i++) run += boxes[i].adv;
  const track = n > 1 ? (width / (em * squeeze) - run) / (n - 1) : 0;
  x.save();
  x.translate(cx, y0 + cap / 2);
  if (slant) x.transform(1, 0, Math.tan(slant * DEG), 1, 0, 0);
  x.scale(em * squeeze / FPX, -em / FPX);
  x.font = `${weight} ${FPX}px Jost`;
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  let pen = -width / (2 * em * squeeze) - boxes[0].l;
  for (let i = 0; i < n; i++) {
    x.fillText(chars[i], pen * FPX, (CAP / 2) * FPX);
    pen += boxes[i].adv + track;
  }
  x.restore();
  return track * em * squeeze;
}

/** A rectangle with slightly rounded corners, as the pad leaves it. */
function softRect(x, x0, y0, x1, y1, r) {
  x.beginPath();
  x.moveTo(x0 + r, y0);
  x.arcTo(x1, y0, x1, y1, r); x.arcTo(x1, y1, x0, y1, r); x.arcTo(x0, y1, x0, y0, r); x.arcTo(x0, y0, x1, y0, r);
  x.closePath(); x.fill();
}

function poly(x, pts) {
  x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
  x.closePath();
}

/** FARER's A: two legs cut square at the foot, and a chevron where the bar would be. */
function farerA(x) {
  const a = FARER.a, h = FARER.y1 - FARER.y0, y0 = FARER.y0;
  const outer = [[-a.foot, 0], [a.foot, 0], [a.top, h], [-a.top, h]];
  // the counter's edges run parallel to the legs' outer edges, `leg` in from them
  const fall = (a.foot - a.top) / h, innerFoot = a.foot - a.leg, innerApex = innerFoot / fall;
  x.save();
  x.translate(a.cx, y0);
  poly(x, outer);
  x.moveTo(-innerFoot, 0); x.lineTo(0, innerApex); x.lineTo(innerFoot, 0); x.closePath();
  x.fill('evenodd');
  poly(x, outer); x.clip();
  const w = a.foot, top = a.barTop * h, under = a.barUnder * h, drop = a.barFall * w;
  poly(x, [[-w, top - drop], [0, top], [w, top - drop], [w, under - drop], [0, under], [-w, under - drop]]);
  x.fill();
  x.restore();
}

// ---------------------------------------------------------------------------------------------
// the hour numerals that are drawn, not set

/** The drawn hour numerals, in the render's millimetres (the caller scales). */
function drawnNumerals(x) {
  for (const [cx, cy, rx, ry, ix, iy] of NUMERAL_RINGS) {
    x.beginPath();
    x.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    x.ellipse(cx, cy, ix, iy, 0, 0, TAU);
    x.fill('evenodd');
  }
  x.beginPath();
  for (const pts of NUMERAL_SHAPES) {
    pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.closePath();
  }
  x.fill('evenodd');
  const [cx, cy, ro, ri, a0, a1] = NUMERAL_BOWL;
  x.beginPath();
  x.arc(cx, cy, ro, a0 * DEG, a1 * DEG, true);
  x.arc(cx, cy, ri, a1 * DEG, a0 * DEG, false);
  x.closePath();
  x.fill();
}

// ---------------------------------------------------------------------------------------------
// the date scale's figures: an extended monoline face, stroked. Each figure is drawn on its centre lines in a box
// w wide and 1 tall, the units being the height between the top and bottom centre lines.

const FIG = {
  0: (x, w) => { x.ellipse(w / 2, 0.5, w / 2, 0.5, 0, 0, TAU); },
  1: (x, w) => { x.moveTo(0, 0.74); x.lineTo(w, 1); x.lineTo(w, 0); },
  2: (x, w) => {
    x.moveTo(0.02 * w, 0.7);
    x.bezierCurveTo(0.02 * w, 1.1, 0.98 * w, 1.1, 0.98 * w, 0.7);
    x.bezierCurveTo(0.98 * w, 0.4, 0.25 * w, 0.32, 0, 0);
    x.lineTo(w, 0);
  },
  3: (x, w) => {
    x.moveTo(0.06 * w, 0.82);
    x.bezierCurveTo(0.2 * w, 1.06, 0.94 * w, 1.08, 0.94 * w, 0.76);
    x.bezierCurveTo(0.94 * w, 0.6, 0.7 * w, 0.53, 0.4 * w, 0.53);
    x.moveTo(0.4 * w, 0.53);
    x.bezierCurveTo(0.74 * w, 0.53, w, 0.46, w, 0.27);
    x.bezierCurveTo(w, -0.08, 0.16 * w, -0.08, 0, 0.2);
  },
  4: (x, w) => { x.moveTo(0.74 * w, 0); x.lineTo(0.74 * w, 1); x.lineTo(0, 0.3); x.lineTo(w, 0.3); },
  5: (x, w) => {
    x.moveTo(0.92 * w, 1); x.lineTo(0.1 * w, 1); x.lineTo(0.06 * w, 0.54);
    x.bezierCurveTo(0.3 * w, 0.66, w, 0.72, w, 0.31);
    x.bezierCurveTo(w, -0.08, 0.2 * w, -0.08, 0, 0.17);
  },
  6: (x, w) => {
    x.ellipse(w / 2, 0.31, w / 2, 0.31, 0, 0, TAU);
    x.moveTo(0, 0.31);
    x.bezierCurveTo(0, 0.7, 0.3 * w, 1, 0.82 * w, 1);
  },
  7: (x, w) => { x.moveTo(0, 1); x.lineTo(w, 1); x.lineTo(0.3 * w, 0); },
  8: (x, w) => {
    x.ellipse(w / 2, 0.765, 0.42 * w, 0.235, 0, 0, TAU);
    x.moveTo(w, 0.265);
    x.ellipse(w / 2, 0.265, w / 2, 0.265, 0, 0, TAU);
  },
  9: (x, w) => {
    x.ellipse(w / 2, 0.69, w / 2, 0.31, 0, 0, TAU);
    x.moveTo(w, 0.69);
    x.bezierCurveTo(w, 0.3, 0.7 * w, 0, 0.18 * w, 0);
  },
};

/** A number of the date scale, `h` tall in ink, centred on the origin. Uses the current strokeStyle. */
function dateFigures(x, str, h) {
  const t = DATE.stroke, u = h - t;                       // stroke, and the height between centre lines
  const widths = [...str].map(ch => (ch === '1' ? DATE.one : DATE.wide) * h - t);
  const gap = DATE.gap * h + t;                           // between centre-line boxes
  const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
  x.save();
  x.translate(-total / 2, -u / 2);
  x.lineWidth = t / u; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 3;
  [...str].forEach((ch, i) => {
    const w = widths[i] / u, half = t / u / 2;
    x.save();
    x.scale(u, u);
    x.beginPath(); x.rect(-half, -half, w + 2 * half, 1 + 2 * half); x.clip();   // joints are cut off at the figure's box
    x.beginPath();
    FIG[ch](x, w);
    x.stroke();
    x.restore();
    x.translate(widths[i] + gap, 0);
  });
  x.restore();
  return total + t;
}

// ---------------------------------------------------------------------------------------------
// the painter

/** Draws the print and the date scale in millimetres, +Y up, for one palette. */
function paintDial(x, pal) {
  // ground: the face clear (colour) or black (surface); the ring's ivory from PAINT_R0 out to the canvas's corners
  x.save();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, x.canvas.width, x.canvas.height);
  if (pal.face) { x.fillStyle = pal.face; x.fillRect(0, 0, x.canvas.width, x.canvas.height); }
  x.restore();
  x.fillStyle = pal.ring;
  x.beginPath();
  x.rect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.arc(0, 0, PAINT_R0, 0, TAU);
  x.fill('evenodd');

  // --- the date scale on the ring
  if (pal.foot) {
    // the line where the ring stands on the face
    x.strokeStyle = pal.foot; x.lineWidth = 0.07; x.lineCap = 'butt';
    x.beginPath(); x.arc(0, 0, D.dialR + 0.035, 0, TAU); x.stroke();
  }
  x.strokeStyle = pal.tick; x.lineWidth = DATE.tickW; x.lineCap = 'round';
  for (let n = 1; n <= 31; n++) {
    const deg = dateAngle(n) + 180 / 31;
    const a = polar(DATE.tickR0 + DATE.tickW / 2, deg), b = polar(DATE.tickR1 - DATE.tickW / 2, deg);
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
  }
  for (let n = 1; n <= 31; n++) {
    x.strokeStyle = dateRed(n) ? pal.dateRed : pal.dateBlue;
    onCircle(x, D.dateR, dateAngle(n), () => dateFigures(x, String(n), D.dateH), dateFlipped(n));
  }

  // --- the print on the face
  x.fillStyle = pal.navy; x.strokeStyle = pal.navy; x.lineCap = 'butt';
  // minute track: two circles, a stroke across at every minute, a block at every five
  x.lineWidth = TRACK.line;
  for (const r of [D.trackR0, D.trackR1]) { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
  for (let i = 0; i < 60; i++) {
    onCircle(x, 0, i * 6, () => {
      if (i % 5 === 0) x.fillRect(-TRACK.blockW / 2, TRACK.blockR0, TRACK.blockW, TRACK.blockR1 - TRACK.blockR0);
      else x.fillRect(-TRACK.stroke / 2, D.trackR0, TRACK.stroke, D.trackR1 - D.trackR0);
    });
  }
  // bars at 3 and 9 along the radius, at 6 across; the triangle at 12 pointing at the centre
  softRect(x, BAR.r0, -BAR.w / 2, BAR.r1, BAR.w / 2, BAR.corner);
  softRect(x, -BAR.r1, -BAR.w / 2, -BAR.r0, BAR.w / 2, BAR.corner);
  softRect(x, -BAR.sixHalf, BAR.sixY0, BAR.sixHalf, BAR.sixY1, BAR.corner);
  poly(x, roundPoly([[0, TRIANGLE.apexR], [TRIANGLE.half, TRIANGLE.baseR], [-TRIANGLE.half, TRIANGLE.baseR]], TRIANGLE.corner, 5));
  x.fill();
  // hour numerals
  for (const [ch, box] of NUMERAL_BOXES) glyphInBox(x, ch, NUMERAL_WEIGHT, box.map(mm));
  x.save(); x.scale(REN, REN); drawnNumerals(x); x.restore();
  // the maker's name
  for (const [ch, x0, x1] of FARER.boxes) glyphInBox(x, ch, FARER.weight, [mm(x0), FARER.y0, mm(x1), FARER.y1]);
  farerA(x);
  // the depth rating, and SWISS MADE along the track
  word(x, '150m 492ft', { ...DEPTH, squeeze: 1.12 });
  for (const [text, deg, width] of SWISS.words) {
    arcLetters(x, text, SWISS.r, deg, SWISS.cap, { weight: SWISS.weight, fit: width, inward: true });
  }
  // the model's name, in the scale's blue
  x.fillStyle = pal.blue;
  word(x, 'UNIVERSAL', UNIVERSAL);
}

/** For the checking tools: the two canvases as painted, with nothing built. */
export async function dialCanvases(size = 4096) {
  await fontsReady();
  const colour = mmSoftCanvas(size, HALF), surface = mmSoftCanvas(size / 2, HALF);
  paintDial(colour.x, COLOUR);
  paintDial(surface.x, SURFACE);
  return { colour: colour.c, surface: surface.c, half: HALF };
}

const WEIGHTS = [...new Set([NUMERAL_WEIGHT, FARER.weight, UNIVERSAL.weight, DEPTH.weight, SWISS.weight])];
async function fontsReady() {
  if (!document.fonts) return true;
  await Promise.all(WEIGHTS.map(w => document.fonts.load(`${w} 40px Jost`)));
  return WEIGHTS.every(w => document.fonts.check(`${w} 40px Jost`));
}

// ---------------------------------------------------------------------------------------------
// surface maps made from numbers

function dataTexture(data, size, { repeat = false } = {}) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Pack slopes (rise along U, rise along V) into a normal map's pixel. */
function packNormal(d, k, su, sv) {
  // flat ground, which is most of both maps: no root to take
  if (su === 0 && sv === 0) { d[k] = 128; d[k + 1] = 128; d[k + 2] = 255; d[k + 3] = 255; return; }
  const l = Math.hypot(su, sv, 1);
  d[k] = Math.round(127.5 - 127.5 * su / l);
  d[k + 1] = Math.round(127.5 - 127.5 * sv / l);
  d[k + 2] = Math.round(127.5 + 127.5 / l);
  d[k + 3] = 255;
}

/** The face's grain: a tile of fine random pits with a broader, shallower unevenness under them. */
function grainMap(size = 512) {
  const r = rng(40150492), n = size * size;
  const blur = (src, reach) => {
    const out = new Float32Array(n), tmp = new Float32Array(n), w = 2 * reach + 1;
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      let s = 0;
      for (let k = -reach; k <= reach; k++) s += src[j * size + ((i + k + size) % size)];
      tmp[j * size + i] = s / w;
    }
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      let s = 0;
      for (let k = -reach; k <= reach; k++) s += tmp[((j + k + size) % size) * size + i];
      out[j * size + i] = s / w;
    }
    return out;
  };
  const noise = () => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = r() - 0.5; return a; };
  const fine = blur(noise(), 1), broad = blur(noise(), 4);
  const H = (i, j) => { const k = ((j + size) % size) * size + ((i + size) % size); return fine[k] * 3 + broad[k] * 4; };
  const d = new Uint8Array(n * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    packNormal(d, (j * size + i) * 4, (H(i + 1, j) - H(i - 1, j)) * 0.5, (H(i, j + 1) - H(i, j - 1)) * 0.5);
  }
  return dataTexture(d, size, { repeat: true });
}

const INK_RISE = 1.6;    // how steeply the ink's edge stands, in map pixels
const RING_RISE = 4.2;   // the same for the ring's sunk strokes

/**
 * The relief of print and ring as one normal map, from the surface canvas: on the face the ink stands proud with a
 * soft shoulder; on the ring the strokes between the dates are sunk and the figures stand a little. The two are
 * worked out apart, so no slope appears where the one meets the other. Row 0 is the bottom, as the UVs run.
 */
function reliefMap(surface) {
  const size = surface.size, src = surface.x.getImageData(0, 0, size, size).data, n = size * size;
  const split = PAINT_R0 * surface.k, mid = size / 2;
  let h = new Float32Array(n);
  const ring = new Uint8Array(n), over = (split + 2) ** 2, under = (split - 2) ** 2;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      // the squares are compared, which needs no root; only a point all but on a line takes the distance itself
      const k = j * size + i, dx = i + 0.5 - mid, dy = j + 0.5 - mid, q = dx * dx + dy * dy;
      if (Math.abs(q - over) < 1e-6 || Math.abs(q - under) < 1e-6) {
        const rr = Math.hypot(dx, dy);
        ring[k] = rr > split + 2 ? 1 : rr < split - 2 ? 0 : 2;
      } else ring[k] = q > over ? 1 : q < under ? 0 : 2;
      h[k] = ring[k] === 1 ? (src[k * 4] / 255) * RING_RISE : ring[k] === 0 ? (src[k * 4 + 1] / 255) * INK_RISE : 0;
    }
  }
  // a 3 by 3 blur rounds the shoulders
  const tmp = new Float32Array(n), out = new Float32Array(n);
  for (let j = 0; j < size; j++) for (let i = 1; i < size - 1; i++) { const k = j * size + i; tmp[k] = (h[k - 1] + h[k] + h[k + 1]) / 3; }
  for (let j = 1; j < size - 1; j++) for (let i = 0; i < size; i++) { const k = j * size + i; out[k] = (tmp[k - size] + tmp[k] + tmp[k + size]) / 3; }
  h = out;
  const d = new Uint8Array(n * 4);
  for (let j = 0; j < size; j++) {
    const cj = size - 1 - j;     // the canvas's row for this row of the map
    for (let i = 0; i < size; i++) {
      const k = cj * size + i;
      let su = 0, sv = 0;
      if (i > 1 && i < size - 2 && cj > 1 && cj < size - 2 && ring[k] !== 2
        && ring[k - 2] === ring[k] && ring[k + 2] === ring[k] && ring[k - 2 * size] === ring[k] && ring[k + 2 * size] === ring[k]) {
        su = (h[k + 1] - h[k - 1]) * 0.5;
        sv = (h[k - size] - h[k + size]) * 0.5;   // up the map is up the canvas
      }
      packNormal(d, (j * size + i) * 4, su, sv);
    }
  }
  return dataTexture(d, size);
}

// ---------------------------------------------------------------------------------------------
// geometry

/** The sloped ring: a cone on the dims' radii and heights, its UVs planar over the canvas. */
function ringGeo() {
  const P = [], N = [], idx = [];
  const nr = -Math.sin(RING_LEAN * DEG), nz = Math.cos(RING_LEAN * DEG);
  for (let k = 0; k <= SEGS; k++) {
    const a = TAU * k / SEGS, c = Math.cos(a), s = Math.sin(a);
    P.push(D.dialR * c, D.dialR * s, ringZ(D.dialR), D.ringR1 * c, D.ringR1 * s, ringZ(D.ringR1));
    N.push(nr * c, nr * s, nz, nr * c, nr * s, nz);
    if (k < SEGS) { const i = 2 * k; idx.push(i, i + 1, i + 3, i, i + 3, i + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(idx);
  return planarUV(g, HALF);
}

/**
 * The arrow: apex up, a V cut into its foot. Its outline is not convex, so the kit's bevelPlate (which fans its top
 * from one corner) would fill the V: the top is cut into triangles by ear clipping here, and the shoulder runs from
 * the outline at the face up to the same outline drawn in by `bevel`.
 */
function emblemGeo() {
  const e = EMBLEM, z0 = D.dialZ - 0.004, z1 = D.dialZ + e.rise;
  const P = [[0, e.apexY], [-e.half, e.footY], [0, e.notchY], [e.half, e.footY]];   // anticlockwise from above
  const n = P.length;
  // each edge moved in by the bevel, and the corners where neighbours then meet
  const lines = P.map((a, i) => {
    const b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l;
    return { x: a[0] - dy * e.bevel, y: a[1] + dx * e.bevel, dx, dy };
  });
  const Q = P.map((_, i) => {
    const a = lines[(i + n - 1) % n], b = lines[i];
    const t = ((b.x - a.x) * b.dy - (b.y - a.y) * b.dx) / (a.dx * b.dy - a.dy * b.dx);
    return [a.x + a.dx * t, a.y + a.dy * t];
  });
  const pos = [];
  const tri = (a, b, c) => {
    // wound so that the face looks up
    const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
    for (const v of up ? [a, b, c] : [a, c, b]) pos.push(v[0], v[1], v[2]);
  };
  const low = P.map(v => [v[0], v[1], z0]), high = Q.map(v => [v[0], v[1], z1]);
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(Q.map(v => new THREE.Vector2(v[0], v[1])), [])) tri(high[a], high[b], high[c]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(low[i], low[j], high[j]);
    tri(low[i], high[j], high[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();     // not indexed: every face keeps its own normal, so the shoulders stay crisp
  return g;
}

const triangles = (object) => {
  let n = 0;
  object.traverse(o => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return n;
};

// ---------------------------------------------------------------------------------------------

export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const warn = (text) => report.warnings.push(`dial: ${text}`);
  const aniso = M.maxAniso || 1;
  const size = Math.min(4096, renderer.capabilities.maxTextureSize);

  if (!(await fontsReady())) warn('Jost is not loaded, the lettering fell back to another face');

  const colour = mmSoftCanvas(size, HALF), surface = mmSoftCanvas(size / 2, HALF);
  paintDial(colour.x, COLOUR);
  paintDial(surface.x, SURFACE);

  // checks on the canvas: the ink arrived, the face is clear, and the scale runs the right way round
  {
    const at = (xm, ym) => colour.x.getImageData(Math.round(size / 2 + xm * colour.k), Math.round(size / 2 - ym * colour.k), 1, 1).data;
    const tri = at(0, (TRIANGLE.apexR + TRIANGLE.baseR) / 2 + 0.5), clear = at(0, 2.5);
    if (tri[3] < 250 || tri[0] + tri[1] + tri[2] > 200) warn('the print did not reach the canvas (the triangle reads blank)');
    if (clear[3] !== 0) warn('the face is not clear on the print layer');
    const inkNear = (n) => {
      const p = polar(D.dateR, dateAngle(n)), w = Math.round(0.9 * colour.k);
      const d = colour.x.getImageData(Math.round(size / 2 + p[0] * colour.k) - w, Math.round(size / 2 - p[1] * colour.k) - w, 2 * w, 2 * w).data;
      let red = 0, blue = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i] > 150 && d[i + 2] < 60) red++; else if (d[i + 2] > 110 && d[i] < 60) blue++; }
      return { red, blue };
    };
    const a = inkNear(30), b = inkNear(3);
    if (!(a.red > 50 && a.blue === 0 && b.blue > 50 && b.red === 0)) warn('the date scale is mirrored or miscoloured (30 should be red left of 12, 3 blue right of it)');
  }

  const map = canvasTexture(colour.c, aniso);
  const relief = reliefMap(surface);
  relief.anisotropy = aniso;
  const grain = grainMap();
  grain.anisotropy = aniso;
  grain.repeat.set(1 / GRAIN_TILE, 1 / GRAIN_TILE);

  // the flat face: lume. Its own material, with the glow's colour and strength copied from the finish.
  const faceMat = F.dialLume.clone();
  faceMat.name = 'pembroke dial face (lume)';
  faceMat.userData = { ...F.dialLume.userData, lume: { ...F.dialLume.userData.lume } };
  faceMat.normalMap = grain;
  faceMat.normalScale = new THREE.Vector2(0.3, 0.3);
  const face = new THREE.Mesh(flatRing(0, FACE_R, D.dialZ, { segs: SEGS }), faceMat);
  face.name = 'dial face';
  face.receiveShadow = true;
  // Night. The kit's halo is made for small lume parts: it draws the lume alone, blurs it and adds it over the frame.
  // A whole face of lume would lay its halo over its own print (the ink read 85% as bright as the face, and the
  // face went cyan). So the face glows by its own light only and keeps out of the halo's pass: there the kit dresses
  // every mesh in a plain material that is not its own, and in that dress the face draws nothing.
  face.onBeforeRender = (r, s, c, geometry, material) => { geometry.setDrawRange(0, material === faceMat ? Infinity : 0); };
  face.onAfterRender = (r, s, c, geometry) => { geometry.setDrawRange(0, Infinity); };

  // the print: clear but for the ink, which carries no lume
  const printMat = F.navyPrint.clone();
  printMat.name = 'pembroke dial print';
  printMat.userData = {};
  printMat.color.set('#ffffff');
  printMat.map = map;
  printMat.transparent = true;
  printMat.depthWrite = false;
  printMat.polygonOffset = true;          // so the layer never fights the face 0.025 under it, however far the camera
  printMat.polygonOffsetFactor = -1;
  printMat.polygonOffsetUnits = -2;
  printMat.normalMap = relief;
  printMat.normalScale = new THREE.Vector2(1, 1);
  const print = new THREE.Mesh(planarUV(flatRing(0, PRINT_R, D.dialZ + PRINT_LIFT, { segs: SEGS }), HALF), printMat);
  print.name = 'dial print';
  print.receiveShadow = true;
  print.renderOrder = 1;

  // the arrow: paint a touch darker and yellower than the face, raised
  const emblemMat = F.ringPaint.clone();
  emblemMat.name = 'pembroke dial emblem';
  emblemMat.userData = {};
  emblemMat.color.set(EMBLEM.colour);
  emblemMat.roughness = EMBLEM.roughness;
  const emblem = new THREE.Mesh(emblemGeo(), emblemMat);
  emblem.name = 'dial emblem';
  emblem.receiveShadow = true;

  // the sloped ring and its scale
  const ringMat = F.ringPaint.clone();
  ringMat.name = 'pembroke date ring';
  ringMat.userData = {};
  ringMat.color.set('#ffffff');
  ringMat.map = map;
  ringMat.normalMap = relief;
  ringMat.normalScale = new THREE.Vector2(1, 1);
  const ring = new THREE.Mesh(ringGeo(), ringMat);
  ring.name = 'date ring';
  ring.receiveShadow = true;

  // the closure: a shelf out from the ring's top edge, a wall down and a floor, so nothing shows past the ring
  const dark = M.gasket.clone();
  dark.name = 'pembroke dial closure';
  dark.side = THREE.DoubleSide;
  const closure = new THREE.Mesh(merge([
    lathe([[[D.ringR1, D.ringZ1], [CLOSE_R, D.ringZ1], [CLOSE_R, CLOSE_Z]]], { segs: SEGS }),
    flatRing(0, CLOSE_R, CLOSE_Z, { segs: SEGS, down: true }),
  ]), dark);
  closure.name = 'dial closure';

  group.add(face, print, emblem, ring, closure);

  // checks on what was built
  const lit = [];
  group.traverse((o) => {
    if (!o.isMesh) return;
    if (/crystal|glass|lens/i.test(o.name)) warn(`a mesh is named "${o.name}"`);
    if (o.material.userData && o.material.userData.lume) lit.push(o.name);
  });
  if (lit.length !== 1 || lit[0] !== 'dial face') warn(`lume is carried by ${lit.join(', ') || 'nothing'}, not by the face alone`);
  const lume = faceMat.userData.lume;
  if (!lume || lume.color === undefined || lume.strength === undefined) warn('the face lost its lume colour and strength');
  if (FACE_R - D.dialR < 0.2) warn('the face does not run 0.2 under the ring\'s foot');
  if (PRINT_R >= PAINT_R0 || PRINT_R < TRACK.blockR1 || PAINT_R0 >= D.dialR) warn('the print layer does not end between the track and the ring\'s ground');
  if (PRINT_LIFT < 0.02 || PRINT_LIFT > 0.03) warn('the print layer is not 0.02 to 0.03 above the face');
  if (D.ringZ1 > D.gasketZ || CLOSE_R >= D.bezelInnerR || CLOSE_Z < D.caseTop) warn('the closure leaves its room under the gasket and inside the bezel');
  const px = size / (2 * HALF);
  if (px < 100) warn(`the print has only ${px.toFixed(0)} pixels to the millimetre`);
  const count = triangles(group);
  if (count > 20000) warn(`${count} triangles, over the 20,000 allowed`);
  report.dial = {
    texture: size, surface: size / 2, pixelsPerMm: +px.toFixed(0), triangles: count,
    lume: lit, renderScale: +REN.toFixed(4),
    printLift: PRINT_LIFT, ringLean: +RING_LEAN.toFixed(1), closure: { r: CLOSE_R, z: CLOSE_Z },
  };
  return { group };
}
