// Face of the Rolex GMT-Master II "Sprite", ref. 126720VTNR (m126720vtnr-0001):
// - Gloss black lacquer dial plate (z = D.dialZ, r = D.dialR) with a real 9 o'clock rounded-rectangular date
//   aperture cutout, beveled dark-lacquer inner wall, and recessed dynamic matte white date wheel updated by tick(date).
// - All-white dial print (printed coronet, ROLEX serif capitals, OYSTER PERPETUAL DATE, white GMT-MASTER II with
//   connected serif Roman II, SUPERLATIVE CHRONOMETER, OFFICIALLY CERTIFIED, 59-tick minute track, SWISS [coronet] MADE).
// - 11 applied 18k white-gold (M.rhodium) hour markers with recessed Chromalight (M.lume) fills: inverted triangle at 12,
//   8 round dots at 1, 2, 4, 5, 7, 8, 10, 11, rectangular batons at 3 and 6, NO marker at 9.
// - Engraved sloped rehaut (coronet at 12, ROLEXROLEX... aligned to minutes 1..25 & 35..59, blank 6 o'clock serial zone)
//   with leaned shading normals so it mirrors the studio rather than reading as a black gap.
//
// Units are millimetres; dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X, 9 o'clock (date) is -X.
// Measured directly on front.png (47.95 px/mm, centre 1984.35, 2953.44) and dial-macro.jpg, scaled by 1.045x
// (D.dialR 13.95 / front.png visible dialR 13.35) so every dial proportion stays locked to D.dialR, D.rehautR,
// D.trackR0/R1, D.dotR, D.markerR1, D.dateX and the hand lengths in dims.js.
import * as THREE from '../../vendor/three.module.js';
import { TAU } from '../../kit/geo.js';
import { DEG, letters, arcLetters } from '../../kit/type.js';
import { D } from './dims.js';
import { PALETTE } from './finish.js';
import { coronetShapes } from './coronet.js';

const HIGH = D.markerTop - D.dialZ;   // 0.45 mm: height of applied marker rims above dial plate
const HALF = D.dialR + 0.08;          // half-extent of dial canvas textures in mm

// ---------------------------------------------------------------------------------------------------------------
// Local dial print & layout figures measured on front.png (scaled * 1.045 to D.dialR = 13.95) and dial-macro.jpg.
// ---------------------------------------------------------------------------------------------------------------

// NOT IN DIMS: printed white coronet below 12 triangle (front.png: y=6.17, h=2.06, w=1.79 -> *1.045).
// Leaves a ~0.99 mm black gap below the 12 triangle tip (y = 8.45), matching front.png and dial-macro.jpg.
const TOP_CORONET = { y: 6.45, h: 2.02, w: 1.76 };

// NOT IN DIMS: ROLEX serif capitals (front.png: y=4.44, cap=1.00, w=6.78 -> *1.045).
const ROLEX = {
  cap: 1.04, y: 4.64, width: 7.05,
  glyphs: [['R', 0], ['O', 1.50], ['L', 2.94], ['E', 4.21], ['X', 5.51]],
};

// NOT IN DIMS: single-line secondary text lines in Jost (front.png -> *1.045).
const TOP_SUB = { text: 'OYSTER PERPETUAL DATE', cap: 0.62, y: 3.45, width: 11.55, weight: 500, track: 0.08 };
const GMT_LINE = { prefix: 'GMT-MASTER ', cap: 0.70, y: -4.22, width: 7.20, weight: 500, track: 0.06 };
const BOT_LINES = [
  { text: 'SUPERLATIVE CHRONOMETER', cap: 0.54, y: -5.30, width: 8.90, weight: 450, track: 0.06 },
  { text: 'OFFICIALLY CERTIFIED', cap: 0.52, y: -6.12, width: 6.95, weight: 450, track: 0.06 },
];

// NOT IN DIMS: 6 o'clock SWISS [coronet] MADE curved along outer dial rim, tops inward (front.png -> *1.045).
const EDGE = {
  r: 13.52, cap: 0.36, weight: 600,
  words: [['SWISS', 188.0, 2.28], ['MADE', 172.0, 2.28]],
  coronet: { r: 13.44, h: 0.72, w: 0.68 },
};

// NOT IN DIMS: minute track tick widths & short ticks clearing SWISS (31, 32) and MADE (28, 29) on front.png.
const TRACK = { w: 0.10, hourW: 0.18, hourIn: 0.06, shortR1: 13.26, shortIndices: new Set([28, 29, 31, 32]) };

// NOT IN DIMS: 9 o'clock date aperture corner radius, recess depth, and numeral sizing.
const DATE_APERTURE = {
  corner: 0.32,
  bevelIn: 0.11,
  wallBottom: -0.28,
  cardZ: -0.22,
  cardPad: 0.45,
  digitH: 2.46,
};

// NOT IN DIMS: applied 12 triangle & 3/6 baton geometry (measured on front.png -> *1.045, outer edge aligned to D.markerR1).
const TRI = { base: 12.68, tipY: 8.45, half: 1.88, corner: 0.12, tip: 0.11, rim: 0.26 };
const BATON = { r0: 8.75, r1: D.markerR1, half: 0.975, corner: 0.12, rim: 0.24 };
const DOT = { r: D.dotR, radius: D.dotDiam / 2, rim: 0.24, segs: 56 };

// Surface canvas encoding: green channel = roughness (gloss lacquer 0.10 vs matte white print 0.59).
const SURFACE = { bg: 'rgb(0,26,0)', ink: 'rgb(0,150,0)' };

// ---------------------------------------------------------------------------------------------------------------
// 2D canvas helpers: software canvas (willReadFrequently), ROLEX serif outlines, coronet with hollow oval base,
// custom connected-serif Roman II, and Jost fitted lines.
// ---------------------------------------------------------------------------------------------------------------

function softCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, x: c.getContext('2d', { willReadFrequently: true }) };
}

function fillPoly(x, pts) {
  x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
  x.closePath();
  x.fill();
}

// Own serif capital outlines for ROLEX (unit cap height, left edge and baseline at origin, +Y up).
const T = 0.105;
function rolexGlyph(x, ch) {
  const box = (x0, y0, x1, y1) => x.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (ch === 'R') {
    box(0.118, 0, 0.338, 1);
    box(0, 0, 0.46, T); box(0, 1 - T, 0.34, 1);
    x.beginPath();
    x.moveTo(0.3, 1); x.lineTo(0.72, 1); x.bezierCurveTo(0.95, 1, 1.1, 0.9, 1.1, 0.725);
    x.bezierCurveTo(1.1, 0.55, 0.95, 0.44, 0.72, 0.44); x.lineTo(0.3, 0.44); x.closePath();
    x.moveTo(0.338, 1 - T); x.lineTo(0.66, 1 - T); x.bezierCurveTo(0.8, 1 - T, 0.875, 0.85, 0.875, 0.725);
    x.bezierCurveTo(0.875, 0.6, 0.8, 0.44 + T, 0.66, 0.44 + T); x.lineTo(0.338, 0.44 + T); x.closePath();
    x.fill('evenodd');
    fillPoly(x, [[0.6, 0.47], [0.815, 0.47], [1.07, T * 0.5], [0.86, T * 0.5]]);
    box(0.8, 0, 1.21, T);
  } else if (ch === 'O') {
    x.beginPath();
    x.ellipse(0.56, 0.5, 0.56, 0.515, 0, 0, TAU);
    x.ellipse(0.56, 0.5, 0.345, 0.43, 0, 0, TAU);
    x.fill('evenodd');
  } else if (ch === 'L') {
    box(0.12, 0, 0.34, 1);
    box(0, 1 - T, 0.46, 1);
    box(0, 0, 1.06, T);
    fillPoly(x, [[0.9, 0], [0.985, 0.36], [1.06, 0.36], [1.06, 0]]);
  } else if (ch === 'E') {
    box(0.074, 0, 0.3, 1);
    box(0, 1 - T, 1.0, 1); box(0, 0, 1.09, T);
    fillPoly(x, [[0.86, 1], [0.935, 0.66], [1.0, 0.66], [1.0, 1]]);
    fillPoly(x, [[0.93, 0], [1.015, 0.36], [1.09, 0.36], [1.09, 0]]);
    box(0.25, 0.5 - T / 2, 0.77, 0.5 + T / 2);
    box(0.705, 0.37, 0.77, 0.63);
  } else if (ch === 'X') {
    fillPoly(x, [[0.07, 1], [0.33, 1], [1.13, 0], [0.87, 0]]);
    fillPoly(x, [[0.115, 0], [0.305, 0], [1.085, 1], [0.895, 1]]);
    box(0, 1 - T, 0.42, 1); box(0.78, 1 - T, 1.21, 1);
    box(0, 0, 0.42, T); box(0.78, 0, 1.21, T);
  }
}

// Five-pointed coronet squeezed horizontally from coronet.js to width `w` while keeping the five balls circular.
function coronet(h, w) {
  const s = coronetShapes(h, 0, 0, 24);
  let x0 = Infinity, x1 = -Infinity;
  for (const poly of s) for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }
  const k = w / (x1 - x0);
  const sq = (poly) => poly.map(([px, py]) => [px * k, py]);
  const out = { prongs: [], balls: [], band: sq(s[10]), jewel: sq(s[11]), k };
  for (let i = 0; i < 5; i++) {
    out.prongs.push(sq(s[2 * i]));
    const ball = s[2 * i + 1];
    let cx = 0, cy = 0;
    for (const p of ball) { cx += p[0]; cy += p[1]; }
    cx /= ball.length; cy /= ball.length;
    const r = Math.hypot(ball[0][0] - cx, ball[0][1] - cy);
    out.balls.push([cx * k, cy, r * Math.sqrt(k)]);
  }
  return out;
}

// Fill the coronet. When `hollowBase` is true (printed dial coronet), the base oval is drawn as an open ring
// matching front.png and dial-macro.jpg, using `bg` for the inner opening so both colour and roughness stay exact.
function fillCoronet(x, h, w, bg = null, ink = null) {
  const c = coronet(h, w);
  for (const p of [...c.prongs, c.band]) fillPoly(x, p);
  for (const [cx, cy, r] of c.balls) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
  if (bg && ink) {
    // Open oval base ring matching front.png and dial-macro.jpg
    x.beginPath();
    x.ellipse(0, -0.395 * h, 0.255 * w, 0.095 * h, 0, 0, TAU);
    x.fillStyle = ink;
    x.fill();
    x.beginPath();
    x.ellipse(0, -0.395 * h, 0.165 * w, 0.056 * h, 0, 0, TAU);
    x.fillStyle = bg;
    x.fill();
    x.fillStyle = ink;
  } else {
    fillPoly(x, c.jewel);
  }
}

/** Fit a Jost line to its measured width by sideways scaling with fixed tracking. */
function setLine(x, L) {
  x.font = `${L.weight} ${(L.cap / 0.7) * 100}px Jost`;
  const chars = [...L.text];
  const sum = chars.reduce((s, ch) => s + x.measureText(ch).width / 100, 0);
  const sx = (L.width - (chars.length - 1) * L.track * L.cap) / sum;
  x.save();
  x.translate(0, L.y);
  x.scale(sx, 1);
  letters(x, L.text, L.cap, { weight: L.weight, fit: L.width / sx });
  x.restore();
  return sx;
}

/**
 * Draw `GMT-MASTER II` centred at y = L.y, total width L.width:
 * `GMT-MASTER ` in Jost 500 + custom Roman numeral `II` with continuous top and bottom horizontal serif bars
 * spanning both vertical stems (verified on front.png and dial-macro.jpg).
 */
function setGmtMasterII(x, L) {
  const II_W = 0.76 * L.cap; // natural width of Roman II
  x.font = `${L.weight} ${(L.cap / 0.7) * 100}px Jost`;
  const chars = [...L.prefix];
  const charSum = chars.reduce((s, ch) => s + x.measureText(ch).width / 100, 0);
  const trackTotal = chars.length * L.track * L.cap;
  const naturalTotal = charSum + trackTotal + II_W;
  const sx = (L.width - trackTotal) / (charSum + II_W);

  const prefixW = (charSum * sx) + (chars.length - 1) * L.track * L.cap;
  const iiW = II_W * sx;
  const gapAfterPrefix = L.track * L.cap;
  const totalW = prefixW + gapAfterPrefix + iiW;
  const x0 = -totalW / 2;

  // Draw `GMT-MASTER `
  x.save();
  x.translate(x0 + prefixW / 2, L.y);
  x.scale(sx, 1);
  letters(x, L.prefix, L.cap, { weight: L.weight, fit: prefixW / sx });
  x.restore();

  // Draw Roman numeral `II` with continuous top & bottom horizontal serif bars
  x.save();
  x.translate(x0 + prefixW + gapAfterPrefix, L.y - L.cap / 2);
  x.scale(sx * L.cap, L.cap);
  const barT = 0.102;
  const stemW = 0.145;
  x.fillRect(0.0, 1.0 - barT, 0.76, barT);          // continuous top serif bar
  x.fillRect(0.0, 0.0, 0.76, barT);                 // continuous bottom serif bar
  x.fillRect(0.135, 0.0, stemW, 1.0);               // left I stem
  x.fillRect(0.76 - 0.135 - stemW, 0.0, stemW, 1.0);// right I stem
  x.restore();

  return sx;
}

/** Paint the complete dial print onto a mm-unit canvas (+Y up, origin at dial centre). */
function paintDial(x, bg, ink) {
  x.fillStyle = bg;
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = ink;

  // 59 radial minute ticks (skipping 30 where the 6 o'clock coronet sits).
  // Ticks 28, 29, 31, 32 are shortened to clear SWISS and MADE; 44, 45, 46 at 9 o'clock stay full length.
  let lines = 0;
  for (let i = 0; i < 60; i++) {
    if (i === 30) continue;
    const hour = i % 5 === 0;
    const short = TRACK.shortIndices.has(i);
    const w = hour ? TRACK.hourW : TRACK.w;
    const r0 = D.trackR0 - (hour ? TRACK.hourIn : 0);
    const r1 = short ? TRACK.shortR1 : D.trackR1;
    x.save();
    x.rotate(-i * 6 * DEG);
    x.fillRect(-w / 2, r0, w, r1 - r0);
    x.restore();
    lines++;
  }

  // Bottom rim: SWISS [coronet] MADE
  x.save();
  x.translate(0, -EDGE.coronet.r);
  fillCoronet(x, EDGE.coronet.h, EDGE.coronet.w);
  x.restore();
  for (const [text, deg, len] of EDGE.words) {
    arcLetters(x, text, EDGE.r, deg, EDGE.cap, { weight: EDGE.weight, fit: len, inward: true });
  }

  // Top half: printed coronet (flat white ink with hollow oval base), ROLEX, OYSTER PERPETUAL DATE
  x.save();
  x.translate(0, TOP_CORONET.y);
  fillCoronet(x, TOP_CORONET.h, TOP_CORONET.w, bg, ink);
  x.restore();

  for (const [ch, gx] of ROLEX.glyphs) {
    x.save();
    x.translate(-ROLEX.width / 2 + gx * ROLEX.cap, ROLEX.y - ROLEX.cap / 2);
    x.scale(ROLEX.cap, ROLEX.cap);
    rolexGlyph(x, ch);
    x.restore();
  }

  const squeeze = {
    topSub: setLine(x, TOP_SUB),
    gmtLine: setGmtMasterII(x, GMT_LINE),
    bot: BOT_LINES.map(L => setLine(x, L)),
  };
  return { lines, squeeze };
}

function dialCanvas(size, bg, ink) {
  const { c, x } = softCanvas(size, size);
  const k = size / (2 * HALF);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  const info = paintDial(x, bg, ink);
  return { c, x, k, info };
}

// ---------------------------------------------------------------------------------------------------------------
// Dynamic 9 o'clock date card painter (Rolex-style bold rounded numerals, cached by day of month).
// ---------------------------------------------------------------------------------------------------------------

// Bespoke smooth bold Rolex-style date numerals in a unit-height box [0..w] x [0..1] (+Y up).
const DATE_GLYPH_W = { 0: 0.64, 1: 0.44, 2: 0.62, 3: 0.62, 4: 0.64, 5: 0.62, 6: 0.64, 7: 0.60, 8: 0.64, 9: 0.64 };

function strokeDateDigit(x, ch) {
  x.beginPath();
  if (ch === '0') {
    x.moveTo(0.32, 0.99);
    x.bezierCurveTo(0.56, 0.99, 0.62, 0.78, 0.62, 0.50);
    x.bezierCurveTo(0.62, 0.22, 0.56, 0.01, 0.32, 0.01);
    x.bezierCurveTo(0.08, 0.01, 0.02, 0.22, 0.02, 0.50);
    x.bezierCurveTo(0.02, 0.78, 0.08, 0.99, 0.32, 0.99);
    x.closePath();
  } else if (ch === '1') {
    x.moveTo(0.08, 0.78);
    x.lineTo(0.30, 0.98);
    x.lineTo(0.30, 0.02);
    x.moveTo(0.10, 0.02);
    x.lineTo(0.46, 0.02);
  } else if (ch === '2') {
    x.moveTo(0.05, 0.74);
    x.bezierCurveTo(0.06, 0.96, 0.22, 0.99, 0.34, 0.99);
    x.bezierCurveTo(0.50, 0.99, 0.60, 0.90, 0.60, 0.74);
    x.bezierCurveTo(0.60, 0.56, 0.46, 0.44, 0.24, 0.24);
    x.lineTo(0.04, 0.03);
    x.lineTo(0.61, 0.03);
  } else if (ch === '3') {
    x.moveTo(0.06, 0.80);
    x.bezierCurveTo(0.10, 0.96, 0.22, 0.99, 0.34, 0.99);
    x.bezierCurveTo(0.50, 0.99, 0.58, 0.90, 0.58, 0.76);
    x.bezierCurveTo(0.58, 0.61, 0.47, 0.54, 0.28, 0.53);
    x.bezierCurveTo(0.49, 0.52, 0.60, 0.42, 0.60, 0.26);
    x.bezierCurveTo(0.60, 0.09, 0.48, 0.01, 0.32, 0.01);
    x.bezierCurveTo(0.16, 0.01, 0.06, 0.08, 0.03, 0.20);
  } else if (ch === '4') {
    x.moveTo(0.45, 0.02);
    x.lineTo(0.45, 0.98);
    x.lineTo(0.03, 0.30);
    x.lineTo(0.62, 0.30);
  } else if (ch === '5') {
    x.moveTo(0.56, 0.97);
    x.lineTo(0.11, 0.97);
    x.lineTo(0.07, 0.55);
    x.bezierCurveTo(0.15, 0.63, 0.25, 0.66, 0.35, 0.66);
    x.bezierCurveTo(0.52, 0.66, 0.60, 0.53, 0.60, 0.33);
    x.bezierCurveTo(0.60, 0.11, 0.48, 0.01, 0.31, 0.01);
    x.bezierCurveTo(0.16, 0.01, 0.06, 0.09, 0.04, 0.21);
  } else if (ch === '6') {
    x.moveTo(0.55, 0.87);
    x.bezierCurveTo(0.50, 0.97, 0.40, 0.99, 0.32, 0.99);
    x.bezierCurveTo(0.11, 0.99, 0.03, 0.77, 0.03, 0.46);
    x.bezierCurveTo(0.03, 0.16, 0.14, 0.01, 0.33, 0.01);
    x.bezierCurveTo(0.51, 0.01, 0.61, 0.14, 0.61, 0.32);
    x.bezierCurveTo(0.61, 0.50, 0.50, 0.60, 0.33, 0.60);
    x.bezierCurveTo(0.18, 0.60, 0.07, 0.50, 0.04, 0.37);
  } else if (ch === '7') {
    x.moveTo(0.04, 0.97);
    x.lineTo(0.59, 0.97);
    x.bezierCurveTo(0.45, 0.70, 0.28, 0.36, 0.20, 0.02);
  } else if (ch === '8') {
    // Upper loop
    x.moveTo(0.32, 0.99);
    x.bezierCurveTo(0.49, 0.99, 0.57, 0.90, 0.57, 0.76);
    x.bezierCurveTo(0.57, 0.62, 0.48, 0.54, 0.32, 0.54);
    x.bezierCurveTo(0.16, 0.54, 0.07, 0.62, 0.07, 0.76);
    x.bezierCurveTo(0.07, 0.90, 0.15, 0.99, 0.32, 0.99);
    x.closePath();
    x.stroke();
    // Lower loop
    x.beginPath();
    x.moveTo(0.32, 0.54);
    x.bezierCurveTo(0.52, 0.54, 0.61, 0.43, 0.61, 0.27);
    x.bezierCurveTo(0.61, 0.10, 0.50, 0.01, 0.32, 0.01);
    x.bezierCurveTo(0.14, 0.01, 0.03, 0.10, 0.03, 0.27);
    x.bezierCurveTo(0.03, 0.43, 0.12, 0.54, 0.32, 0.54);
    x.closePath();
  } else if (ch === '9') {
    x.moveTo(0.09, 0.13);
    x.bezierCurveTo(0.14, 0.03, 0.24, 0.01, 0.32, 0.01);
    x.bezierCurveTo(0.53, 0.01, 0.61, 0.23, 0.61, 0.54);
    x.bezierCurveTo(0.61, 0.84, 0.50, 0.99, 0.31, 0.99);
    x.bezierCurveTo(0.13, 0.99, 0.03, 0.86, 0.03, 0.68);
    x.bezierCurveTo(0.03, 0.50, 0.14, 0.40, 0.31, 0.40);
    x.bezierCurveTo(0.46, 0.40, 0.57, 0.50, 0.60, 0.63);
  }
  x.stroke();
}

function paintDateCard(x, size, cardW, cardH, day) {
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = PALETTE.dateBg;
  x.fillRect(0, 0, size, size);

  // Subtle drop shadow cast by the recessed dial aperture lip onto the matte white date disc
  const ax0 = ((cardW - D.dateW) / 2 / cardW) * size;
  const ax1 = ((cardW + D.dateW) / 2 / cardW) * size;
  const ay0 = ((cardH - D.dateH) / 2 / cardH) * size;
  const ay1 = ((cardH + D.dateH) / 2 / cardH) * size;
  const sTop = x.createLinearGradient(0, ay0, 0, ay0 + 0.14 * (ay1 - ay0));
  sTop.addColorStop(0, 'rgba(0,0,0,0.28)'); sTop.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = sTop; x.fillRect(ax0, ay0, ax1 - ax0, 0.14 * (ay1 - ay0));

  const sLeft = x.createLinearGradient(ax0, 0, ax0 + 0.11 * (ax1 - ax0), 0);
  sLeft.addColorStop(0, 'rgba(0,0,0,0.22)'); sLeft.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = sLeft; x.fillRect(ax0, ay0, 0.11 * (ax1 - ax0), ay1 - ay0);

  const sBot = x.createLinearGradient(0, ay1, 0, ay1 - 0.08 * (ay1 - ay0));
  sBot.addColorStop(0, 'rgba(0,0,0,0.12)'); sBot.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = sBot; x.fillRect(ax0, ay1 - 0.08 * (ay1 - ay0), ax1 - ax0, 0.08 * (ay1 - ay0));

  const sRight = x.createLinearGradient(ax1, 0, ax1 - 0.08 * (ax1 - ax0), 0);
  sRight.addColorStop(0, 'rgba(0,0,0,0.12)'); sRight.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = sRight; x.fillRect(ax1 - 0.08 * (ax1 - ax0), ay0, 0.08 * (ax1 - ax0), ay1 - ay0);

  // Draw the day number centred in mm coordinates (+Y up)
  const kx = size / cardW, ky = size / cardH;
  x.setTransform(kx, 0, 0, -ky, size / 2, size / 2);

  const str = String(Math.max(1, Math.min(31, Math.round(day))));
  const chars = [...str];
  const gap = 0.15;
  const h = DATE_APERTURE.digitH;
  const squeeze = chars.length === 2 ? 0.98 : 1.02;
  const totalU = chars.reduce((s, ch) => s + (DATE_GLYPH_W[ch] || 0.62) * squeeze, 0) + gap * (chars.length - 1);

  x.strokeStyle = PALETTE.dateInk;
  x.lineWidth = 0.148;
  x.lineJoin = 'round';
  x.lineCap = 'round';
  x.save();
  x.scale(h, h);
  x.translate(-totalU / 2, -0.5);
  for (const ch of chars) {
    const w = DATE_GLYPH_W[ch] || 0.62;
    x.save();
    x.scale(squeeze, 1);
    strokeDateDigit(x, ch);
    x.restore();
    x.translate(w * squeeze + gap, 0);
  }
  x.restore();
}

// ---------------------------------------------------------------------------------------------------------------
// Applied 18k white-gold Chromalight furniture & beveled date aperture wall (swept outlines + caps).
// ---------------------------------------------------------------------------------------------------------------

function outline(corners, tol = 0.0012) {
  const n = corners.length, parts = [];
  for (let i = 0; i < n; i++) {
    const a = corners[(i + n - 1) % n], p = corners[i], b = corners[(i + 1) % n];
    let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
    const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
    ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const phi = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    const half = Math.tan(Math.abs(phi) / 2);
    let r = p[2] || 0, t = r * half;
    const tmax = Math.min(lu, lv) * 0.5;
    if (t > tmax) { t = tmax; r = t / half; }
    const s = phi < 0 ? -1 : 1;
    const steps = r > 1e-6 ? Math.max(3, Math.ceil(Math.abs(phi) / (2 * Math.acos(1 - Math.min(0.5, tol / r))))) : 1;
    parts.push({ p, ux, uy, vx, vy, phi, r, s, steps, cx: p[0] - ux * t - s * uy * r, cy: p[1] - uy * t + s * ux * r });
  }
  return {
    at(d) {
      const P = [], N = [];
      for (const c of parts) {
        const m = 1 + (c.ux * c.vx + c.uy * c.vy);
        const mx = c.p[0] - d * (c.uy + c.vy) / m, my = c.p[1] + d * (c.ux + c.vx) / m;
        for (let k = 0; k <= c.steps; k++) {
          const th = c.phi * k / c.steps, co = Math.cos(th), si = Math.sin(th);
          const tx = c.ux * co - c.uy * si, ty = c.ux * si + c.uy * co;
          const nx = ty, ny = -tx;
          if (c.s > 0) {
            const rr = c.r - d;
            P.push(rr > 0 ? [c.cx + nx * rr, c.cy + ny * rr] : [mx, my]);
          } else {
            P.push([c.cx - nx * (c.r + d), c.cy - ny * (c.r + d)]);
          }
          N.push([nx, ny]);
        }
      }
      return { P, N };
    },
  };
}

/** Exact circular outline (anticlockwise, outward normals) for smooth round hour dots. */
function circleOutline(cx, cy, r, segs = DOT.segs) {
  return {
    at(d) {
      const rr = Math.max(1e-4, r - d);
      const P = [], N = [];
      for (let i = 0; i < segs; i++) {
        const a = (TAU * i) / segs, co = Math.cos(a), si = Math.sin(a);
        P.push([cx + rr * co, cy + rr * si]);
        N.push([co, si]);
      }
      return { P, N };
    },
  };
}

function mesher() {
  const pos = [], nor = [], idx = [];
  let top = -Infinity;
  return {
    sweep(o, profile) {
      const rings = profile.map(([d]) => o.at(d));
      const segN = [];
      for (let s = 0; s < profile.length - 1; s++) {
        const dd = profile[s + 1][0] - profile[s][0], dz = profile[s + 1][1] - profile[s][1], l = Math.hypot(dd, dz);
        segN.push([dz / l, dd / l]);
      }
      for (let s = 0; s < profile.length - 1; s++) {
        const base = pos.length / 3, cnt = rings[s].P.length;
        for (const e of [s, s + 1]) {
          let [a, b] = segN[s];
          const other = profile[e][2] ? segN[e === s ? s - 1 : s + 1] : null;
          if (other) { a += other[0]; b += other[1]; const l = Math.hypot(a, b); a /= l; b /= l; }
          const { P, N } = rings[e], z = profile[e][1];
          top = Math.max(top, z);
          for (let i = 0; i < cnt; i++) { pos.push(P[i][0], P[i][1], z); nor.push(N[i][0] * a, N[i][1] * a, b); }
        }
        for (let i = 0; i < cnt; i++) {
          const j = (i + 1) % cnt;
          idx.push(base + i, base + j, base + cnt + j, base + i, base + cnt + j, base + cnt + i);
        }
      }
    },
    cap(outlines, d, z) {
      const clean = (o) => {
        const pts = [];
        for (const p of o.at(d).P) {
          const q = pts[pts.length - 1];
          if (!q || Math.hypot(p[0] - q.x, p[1] - q.y) > 1e-5) pts.push(new THREE.Vector2(p[0], p[1]));
        }
        if (pts.length > 1 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-5) pts.pop();
        return pts;
      };
      const contour = clean(outlines[0]), holes = outlines.slice(1).map(clean);
      const all = contour.concat(...holes), base = pos.length / 3;
      for (const p of all) { pos.push(p.x, p.y, z); nor.push(0, 0, 1); }
      top = Math.max(top, z);
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, holes)) {
        const A = all[a], B = all[b], C = all[c];
        const up = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0;
        idx.push(base + a, base + (up ? b : c), base + (up ? c : b));
      }
    },
    get top() { return top; },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx);
      return g;
    },
  };
}

const place = (corners, cx, cy, turn = 0) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return corners.map(([x, y, r]) => [cx + x * c - y * s, cy + x * s + y * c, r]);
};

// Cross-section of the 18k white-gold marker surround: crisp vertical wall, rounded bevel shoulder,
// flat mirror rim, and inner bevel down into the Chromalight lume (recessed 0.06 mm below rim).
const surround = (rim) => [
  [0, -0.02], [0, HIGH - 0.10], [0.022, HIGH - 0.032, true], [0.07, HIGH, true],
  [rim - 0.09, HIGH, true], [rim - 0.062, HIGH - 0.012, true], [rim, HIGH - 0.075],
];
const LUME_DOWN = 0.060, LUME_IN = 0.018;

function buildFurniture() {
  const metal = mesher(), lume = mesher();

  // 12 o'clock inverted triangle (sharp tip extended so rounded tip lands exactly at TRI.tipY)
  const halfAngle = Math.atan(TRI.half / (TRI.base - TRI.tipY));
  const sharpTipY = TRI.tipY - TRI.tip * (1 / Math.sin(halfAngle) - 1);
  const triO = outline([[-TRI.half, TRI.base, TRI.corner], [0, sharpTipY, TRI.tip], [TRI.half, TRI.base, TRI.corner]]);
  metal.sweep(triO, surround(TRI.rim));
  lume.cap([triO], TRI.rim - LUME_IN, HIGH - LUME_DOWN);

  // 8 round hour dots at 1, 2, 4, 5, 7, 8, 10, 11 o'clock
  const dotHours = [1, 2, 4, 5, 7, 8, 10, 11];
  for (const h of dotHours) {
    const a = h * 30 * DEG;
    const dotO = circleOutline(DOT.r * Math.sin(a), DOT.r * Math.cos(a), DOT.radius, DOT.segs);
    metal.sweep(dotO, surround(DOT.rim));
    lume.cap([dotO], DOT.rim - LUME_IN, HIGH - LUME_DOWN);
  }

  // 3 o'clock and 6 o'clock rectangular batons (NO marker at 9 o'clock — date window)
  const bar = [
    [-BATON.half, BATON.r0, BATON.corner],
    [BATON.half, BATON.r0, BATON.corner],
    [BATON.half, BATON.r1, BATON.corner],
    [-BATON.half, BATON.r1, BATON.corner],
  ];
  for (const h of [3, 6]) {
    const bO = outline(place(bar, 0, 0, -h * 30 * DEG));
    metal.sweep(bO, surround(BATON.rim));
    lume.cap([bO], BATON.rim - LUME_IN, HIGH - LUME_DOWN);
  }

  const sizes = {
    triangle12: { base: TRI.base, tip: TRI.tipY, width: 2 * TRI.half, rim: TRI.rim },
    dots: { count: dotHours.length, hours: dotHours, r: DOT.r, diameter: D.dotDiam, rim: DOT.rim },
    batons: { count: 2, hours: [3, 6], from: BATON.r0, to: BATON.r1, width: 2 * BATON.half, rim: BATON.rim },
    nineOClock: 'none (9 o\'clock date aperture)',
  };
  return { metal, lume, sizes };
}

/** Build the dial plate with a real rounded-rectangular hole at 9 o'clock for the date window. */
function buildDialPlateGeometry() {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, D.dialR + 0.04, 0, TAU, false);

  // Clockwise rounded-rectangle hole at (D.dateX, 0)
  const x0 = D.dateX - D.dateW / 2, x1 = D.dateX + D.dateW / 2;
  const y0 = -D.dateH / 2, y1 = D.dateH / 2;
  const r = DATE_APERTURE.corner;
  const hole = new THREE.Path();
  hole.moveTo(x0 + r, y1);
  hole.lineTo(x1 - r, y1);
  hole.absarc(x1 - r, y1 - r, r, Math.PI / 2, 0, true);
  hole.lineTo(x1, y0 + r);
  hole.absarc(x1 - r, y0 + r, r, 0, -Math.PI / 2, true);
  hole.lineTo(x0 + r, y0);
  hole.absarc(x0 + r, y0 + r, r, -Math.PI / 2, -Math.PI, true);
  hole.lineTo(x0, y1 - r);
  hole.absarc(x0 + r, y1 - r, r, Math.PI, Math.PI / 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ShapeGeometry(shape, 96);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, 0.5 + pos.getX(i) / (2 * HALF), 0.5 + pos.getY(i) / (2 * HALF));
  }
  return geo;
}

/** Crisp beveled dark-lacquer inner wall stepping down from the dial plate into the 9 o'clock date aperture. */
function buildDateBevelGeometry() {
  const x0 = D.dateX - D.dateW / 2, x1 = D.dateX + D.dateW / 2;
  const y0 = -D.dateH / 2, y1 = D.dateH / 2;
  const r = DATE_APERTURE.corner;
  // Anticlockwise loop of the hole boundary: at(d) moves inward into the aperture, normals point outward (into dial).
  // Use clockwise loop so normals point INWARD toward the date aperture centre!
  const cwCorners = [
    [x0, y1, r],
    [x1, y1, r],
    [x1, y0, r],
    [x0, y0, r],
  ];
  const o = outline(cwCorners);
  // For a clockwise outline, solid is on the left (outside = dial side), so positive d moves OUTWARD into dial,
  // and negative d moves INWARD into the aperture. Start at [0, 0] (meeting the dial hole rim) and slope inward & down.
  const b = DATE_APERTURE.bevelIn;
  const zBot = DATE_APERTURE.wallBottom;
  const m = mesher();
  m.sweep(o, [
    [-b, zBot],
    [-b, -0.09, true],
    [-0.03, -0.015, true],
    [0.0, 0.0],
  ]);
  return m.geometry();
}

// ---------------------------------------------------------------------------------------------------------------
// Engraved sloped rehaut (coronet at 12, ROLEXROLEX... at minutes 1..25 & 35..59, blank 6 o'clock serial zone).
// ---------------------------------------------------------------------------------------------------------------

// NOT IN DIMS: rehaut engraving sizing & strip height (256 px/row so the 2.12 mm slope fits cleanly with padding).
const REHAUT = { cap: 0.88, coronetH: 1.16, coronetW: 1.02 };
const STRIP_W = 4096, STRIP_ROW = 256;
const SLOPE = Math.hypot(D.rehautR - D.dialR, D.rehautZ - D.dialZ);
const STRIP_K = STRIP_W / (Math.PI * (D.dialR + D.rehautR) / 2);
const STRIP_PAD = (STRIP_ROW - SLOPE * STRIP_K) / 2;
const SEAM = -87; // seam between halves at 15.5 and 45.5 minutes (between letters)

function rehautItems() {
  const items = [{ deg: 0, kind: 'coronet' }];
  // Right half clockwise from 12: R at min 1 .. X at min 25
  for (let i = 1; i <= 25; i++) items.push({ deg: i * 6, kind: 'rolex', ch: 'ROLEX'[(i - 1) % 5] });
  // 6 o'clock serial zone (minutes 26..34): intentionally BLANK (Rule 5: no invented serial number)
  // Left half clockwise to 12: R at min 35 .. X at min 59 (just before coronet)
  for (let i = 35; i <= 59; i++) items.push({ deg: i * 6, kind: 'rolex', ch: 'ROLEX'[i % 5] });
  return items;
}

function paintRehaut(x) {
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = 'rgb(255,46,0)';
  x.fillRect(0, 0, STRIP_W, 2 * STRIP_ROW);
  x.fillStyle = 'rgb(0,155,0)';
  const widths = { R: 1.21, O: 1.12, L: 1.06, E: 1.09, X: 1.21 };
  for (const it of rehautItems()) {
    const a = ((it.deg - SEAM) % 360 + 360) % 360, row = a < 180 ? 0 : 1;
    const px = (a - row * 180) / 180 * STRIP_W;
    const py = STRIP_ROW * (row + 1) - STRIP_PAD - (SLOPE / 2) * STRIP_K;
    x.setTransform(STRIP_K, 0, 0, -STRIP_K, px, py);
    if (it.kind === 'coronet') {
      fillCoronet(x, REHAUT.coronetH, REHAUT.coronetW);
    } else {
      x.translate(-widths[it.ch] * REHAUT.cap / 2, -REHAUT.cap / 2);
      x.scale(REHAUT.cap, REHAUT.cap);
      rolexGlyph(x, it.ch);
    }
  }
}

// Stated trick (same as explorer/dial.js): lean the rehaut shading normals back so the steep metal ring reflects
// the bright studio in front of the watch instead of the dark void behind it.
const LEAN = [56 * DEG, 72 * DEG];

function rehautGeometry(per = 240, bands = 4) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let h = 0; h < 2; h++) {
    const base = pos.length / 3;
    for (let i = 0; i <= per; i++) {
      const a = (SEAM + 180 * h + 180 * i / per) * DEG, sa = Math.sin(a), ca = Math.cos(a);
      for (let j = 0; j <= bands; j++) {
        const f = j / bands;
        const r = D.dialR + (D.rehautR - D.dialR) * f;
        const e = LEAN[0] + (LEAN[1] - LEAN[0]) * f;
        pos.push(r * sa, r * ca, D.dialZ + (D.rehautZ - D.dialZ) * f);
        nor.push(-sa * Math.cos(e), -ca * Math.cos(e), Math.sin(e));
        uv.push(i / per, (h === 0 ? 0.5 : 0) + (STRIP_PAD + f * SLOPE * STRIP_K) / (2 * STRIP_ROW));
      }
    }
    for (let i = 0; i < per; i++) {
      for (let j = 0; j < bands; j++) {
        const p = base + i * (bands + 1) + j, q = p + bands + 1;
        idx.push(p, q, p + 1, q, q + 1, p + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------

export function buildDial({ M, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const warn = (msg) => { if (report) report.warnings.push(`dial: ${msg}`); };
  const tris = (g) => (g.index ? g.index.count / 3 : g.attributes.position.count / 3);
  const round = (v) => Math.round(v * 1000) / 1000;

  const jost = document.fonts.check('500 40px Jost') && document.fonts.check('700 40px Jost');
  if (!jost) warn('Jost is not loaded, so secondary dial print lines are in a fallback face');
  if (STRIP_PAD < 4) warn(`rehaut texture strip padding is too small (${round(STRIP_PAD)} px)`);

  // 1. Gloss black lacquer dial plate with real 9 o'clock date aperture cutout
  const size = Math.min(4096, renderer.capabilities.maxTextureSize);
  const colour = dialCanvas(size, PALETTE.dialBlack, PALETTE.dialInk);
  const surface = dialCanvas(Math.min(2048, size), SURFACE.bg, SURFACE.ink);

  // Verify the 15-minute (3 o'clock) tick actually painted onto the canvas
  const probe = colour.x.getImageData(Math.round(size / 2 + (D.trackR0 + 0.35) * colour.k), Math.round(size / 2), 1, 1).data;
  const printed = probe[0] > 128;
  if (!printed) warn('the print did not reach the dial canvas');
  if (colour.info.lines + 1 !== 60) warn(`the minute track has ${colour.info.lines + 1} places, not 60`);

  const map = new THREE.CanvasTexture(colour.c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = M.maxAniso;
  const rough = new THREE.CanvasTexture(surface.c);
  rough.anisotropy = M.maxAniso;

  const lacquer = new THREE.MeshPhysicalMaterial({
    name: 'dialLacquer',
    map,
    roughnessMap: rough,
    roughness: 1,
    metalness: 0,
    ior: 1.5,
    specularIntensity: 0.55,
  });

  const plateGeo = buildDialPlateGeometry();
  const plate = new THREE.Mesh(plateGeo, lacquer);
  plate.position.z = D.dialZ;
  plate.receiveShadow = true;
  plate.name = 'dialPlate';
  group.add(plate);

  // 2. Beveled dark-lacquer date aperture wall + recessed dynamic white date card at 9 o'clock
  const bevelMat = new THREE.MeshPhysicalMaterial({
    name: 'dateApertureBevel',
    color: '#060608',
    roughness: 0.26,
    metalness: 0.05,
    ior: 1.5,
    specularIntensity: 0.55,
  });
  const bevelGeo = buildDateBevelGeometry();
  const bevel = new THREE.Mesh(bevelGeo, bevelMat);
  bevel.position.z = D.dialZ;
  bevel.name = 'dateApertureBevel';
  group.add(bevel);

  const cardW = D.dateW + 2 * DATE_APERTURE.cardPad;
  const cardH = D.dateH + 2 * DATE_APERTURE.cardPad;
  const dateSize = 512;
  const dateCanvas = softCanvas(dateSize, dateSize);
  let lastDay = 26;
  paintDateCard(dateCanvas.x, dateSize, cardW, cardH, lastDay);
  const dateTex = new THREE.CanvasTexture(dateCanvas.c);
  dateTex.colorSpace = THREE.SRGBColorSpace;
  dateTex.anisotropy = M.maxAniso;
  const dateMat = new THREE.MeshStandardMaterial({
    name: 'dateWheel',
    map: dateTex,
    roughness: 0.72,
    metalness: 0,
  });
  const dateGeo = new THREE.PlaneGeometry(cardW, cardH);
  const dateCard = new THREE.Mesh(dateGeo, dateMat);
  dateCard.position.set(D.dateX, 0, D.dialZ + DATE_APERTURE.cardZ);
  dateCard.receiveShadow = true;
  dateCard.name = 'dateCard';
  group.add(dateCard);

  // 3. Applied 18k white-gold Chromalight hour markers (ONLY lumeGeo uses M.lume)
  const f = buildFurniture();
  const furniture = new THREE.Group();
  furniture.position.z = D.dialZ;
  furniture.name = 'dialFurniture';
  const metalGeo = f.metal.geometry(), lumeGeo = f.lume.geometry();
  const metal = new THREE.Mesh(metalGeo, M.rhodium);
  const lume = new THREE.Mesh(lumeGeo, M.lume);
  metal.name = 'hourMarkerSurrounds';
  lume.name = 'hourMarkerLume';
  metal.castShadow = metal.receiveShadow = true;
  lume.receiveShadow = true;
  furniture.add(metal, lume);
  group.add(furniture);

  const top = D.dialZ + Math.max(f.metal.top, f.lume.top);
  if (top > D.markerTop + 1e-6) warn(`applied markers stand to ${round(top)}, above D.markerTop ${D.markerTop}`);
  if (f.lume.top >= f.metal.top) warn('marker lume is not recessed below the rhodium rims');

  // 4. Engraved sloped rehaut + polished top lip
  const strip = softCanvas(STRIP_W, 2 * STRIP_ROW);
  paintRehaut(strip.x);
  const engraving = new THREE.CanvasTexture(strip.c);
  engraving.anisotropy = M.maxAniso;
  const ringMat = M.rehaut.clone();
  ringMat.name = 'rehaut';
  ringMat.roughnessMap = engraving;
  ringMat.roughness = 1;
  ringMat.bumpMap = engraving;
  ringMat.bumpScale = 0.15;
  const ringGeo = rehautGeometry();
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.name = 'rehaut';
  ring.receiveShadow = true;

  const lipGeo = new THREE.RingGeometry(D.rehautR - 0.02, D.rehautR + 0.14, 180, 1);
  const lip = new THREE.Mesh(lipGeo, M.polished);
  lip.position.z = D.rehautZ;
  lip.name = 'rehautLip';
  group.add(ring, lip);

  // Dynamic date update (cached by day-of-month, zero per-frame cost, deterministic when frozen)
  const tick = (date) => {
    if (!date) return;
    const day = date.getDate();
    if (day !== lastDay) {
      paintDateCard(dateCanvas.x, dateSize, cardW, cardH, day);
      dateTex.needsUpdate = true;
      lastDay = day;
    }
  };

  const dispose = () => {
    for (const g of [plateGeo, bevelGeo, dateGeo, metalGeo, lumeGeo, ringGeo, lipGeo]) g.dispose();
    for (const m of [lacquer, bevelMat, dateMat, ringMat]) m.dispose();
    for (const t of [map, rough, dateTex, engraving]) t.dispose();
  };

  const triCounts = {
    plate: tris(plateGeo),
    dateAperture: tris(bevelGeo) + tris(dateGeo),
    metal: tris(metalGeo),
    lume: tris(lumeGeo),
    rehaut: tris(ringGeo) + tris(lipGeo),
  };
  triCounts.total = triCounts.plate + triCounts.dateAperture + triCounts.metal + triCounts.lume + triCounts.rehaut;
  if (triCounts.total > 80000) warn(`dial triangle count ${triCounts.total} exceeds 80,000 budget`);

  if (report) {
    report.dial = {
      texture: {
        colour: size,
        surface: surface.c.width,
        pxPerMm: round(colour.k),
        dateCard: dateSize,
        rehaut: [STRIP_W, 2 * STRIP_ROW],
        rehautPxPerMm: round(STRIP_K),
      },
      print: [
        { text: '(printed coronet)', y: TOP_CORONET.y, height: TOP_CORONET.h, width: TOP_CORONET.w, hollowBase: true },
        { text: 'ROLEX', face: 'own serif outlines', cap: ROLEX.cap, y: ROLEX.y, width: ROLEX.width },
        { text: TOP_SUB.text, face: `Jost ${TOP_SUB.weight}`, cap: TOP_SUB.cap, y: TOP_SUB.y, width: TOP_SUB.width, squeeze: round(colour.info.squeeze.topSub) },
        { text: 'GMT-MASTER II', color: 'white', face: `Jost ${GMT_LINE.weight} + serif II`, cap: GMT_LINE.cap, y: GMT_LINE.y, width: GMT_LINE.width, squeeze: round(colour.info.squeeze.gmtLine) },
        ...BOT_LINES.map((L, i) => ({ text: L.text, face: `Jost ${L.weight}`, cap: L.cap, y: L.y, width: L.width, squeeze: round(colour.info.squeeze.bot[i]) })),
        ...EDGE.words.map(([text, deg, len]) => ({ text, face: `Jost ${EDGE.weight}`, cap: EDGE.cap, radius: EDGE.r, clockAngle: deg, width: len, tops: 'inward' })),
        { text: '(6h coronet)', radius: EDGE.coronet.r, clockAngle: 180, height: EDGE.coronet.h, width: EDGE.coronet.w },
      ],
      minuteMarks: {
        places: colour.info.lines + 1,
        lines: colour.info.lines,
        coronetAt: 30,
        short: [...TRACK.shortIndices],
        from: D.trackR0,
        to: D.trackR1,
        width: TRACK.w,
        hourWidth: TRACK.hourW,
        hourFrom: round(D.trackR0 - TRACK.hourIn),
        shortTo: TRACK.shortR1,
      },
      dateAperture: {
        x: D.dateX, y: 0, width: D.dateW, height: D.dateH, corner: DATE_APERTURE.corner,
        cardZ: round(D.dialZ + DATE_APERTURE.cardZ), dynamic: true,
      },
      markers: {
        ...f.sizes,
        top: round(top),
        lumeBelowRim: LUME_DOWN,
        lume: 'M.lume (Chromalight blue in night view)',
      },
      rehaut: {
        letters: 50,
        coronetAt: 0,
        serialZone: 'blank (minutes 26..34; Rule 5 no invented serial)',
        cap: REHAUT.cap,
        shadingLean: 'leaned back (56..72 deg) to mirror the studio (stated trick)',
      },
      triangles: triCounts,
      checks: { jost, printed, markersWithinTop: top <= D.markerTop + 1e-6, withinBudget: triCounts.total <= 80000 },
    };
  }

  return { group, tick, dispose };
}
