// The dial of the 126233-0017: a champagne sunray with black printing, the applied gold coronet, the date window and
// its disc, the plate that closes the case underneath, and the engraved steel rehaut. Read off the maker's front
// picture [F] (45.61 px a mm) and the maker's picture of the bare dial [O] (32.52 px a mm).
// Nothing on this dial glows.
import * as THREE from '../../vendor/three.module.js';
import { onCircle, polar } from '../../kit/type.js';
import { rng, xform } from '../../kit/geo.js';
import { coronetSolid, drawCoronet } from './coronet.js';
import { D } from './dims.js';

const TAU = Math.PI * 2;
const HALF = 14.05;               // the dial's canvas reaches this far from the centre, just past the plate
const PLATE_R = 14.0;             // the plate runs 0.15 under the foot of the rehaut
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------------------------------------
// The sans letters: Rolex's own, not on the page's font. Each is a few pen lines in a box 1 by 1, from the middle of
// the pen at one edge to its middle at the other. The pen is wider across than it is tall, as in the real letters. Lines
// that run past the box are cut off square by it.

const LO = -0.6, HI = 1.6;
/** Points on a slightly squared ellipse, from angle a0 to a1 in degrees (0 is right, 90 is up). */
function oval(cx, cy, rx, ry, a0, a1, p = 2.25, n = 30) {
  const out = [], f = (v) => Math.sign(v) * Math.abs(v) ** (2 / p);
  for (let i = 0; i <= n; i++) {
    const a = lerp(a0, a1, i / n) * Math.PI / 180;
    out.push([cx + rx * f(Math.cos(a)), cy + ry * f(Math.sin(a))]);
  }
  return out;
}
/** Points along joined cubic curves: a start, then [c1, c2, end] for each. */
function curve(from, ...parts) {
  const out = [from];
  let a = from;
  for (const [b, c, d] of parts) {
    for (let i = 1; i <= 14; i++) {
      const t = i / 14, s = 1 - t;
      out.push([0, 1].map(k => s * s * s * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t * t * t * d[k]));
    }
    a = d;
  }
  return out;
}
const STEM = [[0, LO], [0, HI]];
const S_CURVE = curve([0.96, 0.79], [[0.88, 0.93], [0.72, 1], [0.5, 1]], [[0.2, 1], [0.04, 0.88], [0.04, 0.745]],
  [[0.04, 0.58], [0.25, 0.555], [0.5, 0.52]], [[0.8, 0.48], [1, 0.43], [1, 0.26]], [[1, 0.09], [0.78, 0], [0.5, 0]], [[0.25, 0], [0.07, 0.07], [0, 0.225]]);
const bowl = (low, c) => [[0, 1], ...oval(c, (1 + low) / 2, 1 - c, (1 - low) / 2, 90, -90), [0, low]];
const SANS = {
  O: [oval(0.5, 0.5, 0.5, 0.5, 0, 360, 2.25, 60)],
  C: [oval(0.54, 0.5, 0.54, 0.5, 44, 316)],
  S: [S_CURVE],
  U: [[[0, HI], ...oval(0.5, 0.4, 0.5, 0.4, 180, 360), [1, HI]]],
  J: [[[0.3, 1], [1, 1], ...oval(0.5, 0.38, 0.5, 0.38, 360, 180), [0, 0.42]]],
  D: [STEM, [[0, 1], ...oval(0.42, 0.5, 0.58, 0.5, 90, -90), [0, 0]]],
  P: [STEM, bowl(0.42, 0.62)],
  R: [STEM, bowl(0.42, 0.6).map(([u, v]) => [u * 0.965, v]), [[0.5, 0.46], [1.0, 0], [1.6, -0.55]]],
  E: [STEM, [[0, 1], [0.95, 1]], [[0, 0.53], [0.72, 0.53]], [[0, 0], [HI, 0]]],
  F: [STEM, [[0, 1], [HI, 1]], [[0, 0.51], [0.78, 0.51]]],
  T: [[[LO, 1], [HI, 1]], [[0.5, 1], [0.5, LO]]],
  L: [STEM, [[0, 0], [HI, 0]]],
  I: [[[0.5, LO], [0.5, HI]]],
  H: [STEM, [[1, LO], [1, HI]], [[0, 0.52], [1, 0.52]]],
  N: [STEM, [[1, LO], [1, HI]], [[0, 1], [1, 0]]],
  M: [STEM, [[1, LO], [1, HI]], [[0, 1], [0.5, 0.26], [1, 1]]],
  A: [[[-0.126, -0.3], [0.42, 1], [0.58, 1], [1.126, -0.3]], [[0.14, 0.33], [0.86, 0.33]]],
  V: [[[-0.15, 1.3], [0.5, 0], [1.15, 1.3]]],
  Y: [[[-0.27, 1.3], [0.5, 0.44], [1.27, 1.3]], [[0.5, 0.46], [0.5, LO]]],
  W: [[[-0.075, 1.3], [0.25, 0], [0.5, 0.94], [0.75, 0], [1.075, 1.3]]],
};
// The date's figures, in the same way. 28 is on [F]; 26, 17 and 1 are on the photographs; the rest follow from them.
const SIX = curve([0.93, 0.8], [[0.86, 0.93], [0.72, 1], [0.54, 1]], [[0.18, 1], [0, 0.8], [0, 0.44]], [[0, 0.14], [0.2, 0], [0.5, 0]],
  [[0.8, 0], [1, 0.12], [1, 0.31]], [[1, 0.5], [0.8, 0.61], [0.52, 0.61]], [[0.27, 0.61], [0.06, 0.52], [0.01, 0.36]]);
const FIGURE = {
  0: { w: 1.12, s: [oval(0.5, 0.5, 0.5, 0.5, 0, 360, 2.2, 60)] },
  1: { w: 0.5, s: [[[1, LO], [1, 1.02], [0.72, 0.9], [-0.4, 0.72]]] },
  2: { w: 1.06, s: [[...curve([0.02, 0.59], [[0.02, 0.86], [0.2, 1], [0.52, 1]], [[0.8, 1], [0.98, 0.87], [0.98, 0.7]],
    [[0.98, 0.5], [0.8, 0.44], [0.5, 0.33]], [[0.2, 0.22], [0.02, 0.18], [0, 0]]), [1, 0], [1, 0.12]]] },
  3: { w: 1.06, s: [curve([0.05, 0.77], [[0.1, 0.92], [0.25, 1], [0.5, 1]], [[0.78, 1], [0.94, 0.9], [0.94, 0.765]], [[0.94, 0.62], [0.76, 0.54], [0.4, 0.54]]),
    curve([0.4, 0.54], [[0.8, 0.54], [1, 0.46], [1, 0.28]], [[1, 0.1], [0.8, 0], [0.5, 0]], [[0.22, 0], [0.05, 0.08], [0, 0.25]])] },
  4: { w: 1.15, s: [[[0.76, LO], [0.76, 1], [0, 0.27], [HI, 0.27]]] },
  5: { w: 1.06, s: [[[0.92, 1], [0.16, 1], [0.09, 0.43]], [...curve([0.09, 0.5], [[0.22, 0.59], [0.36, 0.63], [0.52, 0.63]], [[0.82, 0.63], [1, 0.5], [1, 0.32]],
    [[1, 0.12], [0.8, 0], [0.5, 0]], [[0.22, 0], [0.05, 0.08], [0, 0.23]])]] },
  6: { w: 1.1, s: [SIX] },
  7: { w: 1.03, s: [[[LO, 1], [1, 1], [0.34, 0], [-0.05, -0.6]]] },
  8: { w: 1.13, s: [oval(0.5, 0.765, 0.43, 0.235, 0, 360, 2.2, 48), oval(0.5, 0.265, 0.5, 0.265, 0, 360, 2.2, 48)] },
  9: { w: 1.1, s: [SIX.map(([u, v]) => [1 - u, 1 - v])] },
};

/** Pen lines `s` in the box from x0 to x1 and y0 to y1; the pen is pv across and ph up. Uses strokeStyle. */
function pen(x, s, x0, x1, y0, y1, pv, ph) {
  const r = 0.22 * ph;
  x.save();
  x.beginPath(); x.roundRect(x0, y0, x1 - x0, y1 - y0, r); x.clip();
  x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 8; x.lineWidth = 1;
  for (const pts of s) {
    x.beginPath();
    pts.forEach(([u, v], i) => x[i ? 'lineTo' : 'moveTo'](x0 + pv / 2 + u * (x1 - x0 - pv), y0 + ph / 2 + v * (y1 - y0 - ph)));
    if (Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 1e-6) x.closePath();   // a ring: no seam
    x.save(); x.scale(pv, ph); x.stroke(); x.restore();
  }
  x.restore();
}

// The printed lines: the left and right edge of every letter, mm, measured on [F] against [O], then centred.
const LINES = [
  { cap: 0.68, y: 5.65, pv: 0.097, ph: 0.076, text: 'OYSTERPERPETUAL', at: [-5.49, -4.9, -4.85, -4.22, -4.09, -3.5, -3.35, -2.8, -2.63, -2.1, -1.93, -1.31, -0.84, -0.21, -0.11, 0.42,
    0.6, 1.2, 1.35, 1.98, 2.08, 2.6, 2.75, 3.29, 3.43, 4.03, 4.15, 4.86, 5.03, 5.49] },
  { cap: 0.72, y: 4.67, pv: 0.121, ph: 0.09, text: 'DATEJUST', at: [-3.55, -2.74, -2.68, -1.74, -1.73, -0.99, -0.83, -0.09, 0.02, 0.76, 0.95, 1.76, 1.91, 2.69, 2.83, 3.55] },
  { cap: 0.57, y: -5.73, pv: 0.057, ph: 0.049, text: 'SUPERLATIVECHRONOMETER', at: [-4.33, -4.03, -3.95, -3.64, -3.53, -3.23, -3.13, -2.86, -2.73, -2.44, -2.33, -2.08, -2.02, -1.65, -1.63, -1.34,
    -1.25, -1.18, -1.1, -0.74, -0.67, -0.39, -0.08, 0.22, 0.32, 0.64, 0.75, 1.06, 1.13, 1.45, 1.56, 1.88, 1.98, 2.3, 2.4, 2.78, 2.88, 3.16, 3.25, 3.54, 3.62, 3.91, 4.02, 4.33] },
  { cap: 0.55, y: -6.51, pv: 0.057, ph: 0.049, text: 'OFFICIALLYCERTIFIED', at: [-3.33, -3.03, -2.92, -2.66, -2.53, -2.28, -2.14, -2.07, -1.98, -1.68, -1.58, -1.5, -1.41, -1.05, -0.96, -0.7, -0.62, -0.36, -0.32, 0.01,
    0.28, 0.59, 0.68, 0.97, 1.08, 1.39, 1.47, 1.76, 1.84, 1.92, 2.03, 2.3, 2.41, 2.49, 2.6, 2.88, 3.0, 3.33] },
];
// SWISS and MADE: [letter, degrees clockwise from 12, width], measured on [F] at 274 px a mm.
const SWISS = [['S', 190.1, 0.375], ['W', 187.9, 0.5], ['I', 186.45, 0.075], ['S', 185.15, 0.365], ['S', 183.3, 0.375],
  ['M', 176.3, 0.46], ['A', 173.95, 0.47], ['D', 171.75, 0.42], ['E', 169.65, 0.345]];

// ROLEX, letter by letter in outline, 1 high, traced over [F] enlarged 24 times: flared serifs eased into the stems.
const ROLEX = {
  R: 'M.03 1L.86 1C1.07 1 1.185 .86 1.185 .69C1.185 .54 1.08 .42 .915 .385C.95 .28 1.03 .17 1.11 .115C1.15 .095 1.2 .085 1.235 .07Q1.255 .055 1.24 .025Q1.225 0 1.2 0L.83 0Q.8 0 .79 .03Q.785 .06 .81 .075C.86 .09 .86 .13 .84 .17C.8 .25 .75 .32 .715 .365Q.695 .395 .65 .395L.345 .395L.345 .15C.345 .11 .37 .1 .44 .08Q.465 .065 .455 .03Q.445 0 .42 0L.03 0Q.005 0 0 .03Q-.005 .06 .02 .075C.09 .095 .11 .11 .11 .15L.11 .85C.11 .89 .09 .905 .02 .925Q-.005 .94 0 .97Q.005 1 .03 1Z'
    + 'M.345 .85L.345 .515L.77 .515C.89 .515 .955 .6 .955 .7C.955 .81 .89 .885 .77 .885L.38 .885Q.345 .885 .345 .85Z',
  O: 'M.58 1.015C.9 1.015 1.16 .8 1.16 .5C1.16 .2 .9 -.015 .58 -.015C.26 -.015 0 .2 0 .5C0 .8 .26 1.015 .58 1.015ZM.58 .92C.38 .92 .22 .75 .22 .5C.22 .25 .38 .08 .58 .08C.78 .08 .94 .25 .94 .5C.94 .75 .78 .92 .58 .92Z',
  L: 'M.03 1L.42 1Q.445 1 .455 .97Q.46 .94 .435 .925C.37 .905 .35 .89 .35 .85L.35 .14Q.35 .105 .385 .105L.7 .105C.82 .105 .87 .16 .92 .255Q.935 .285 .96 .285Q1 .285 1 .25L1 .06Q1 0 .94 0L.03 0Q.005 0 0 .03Q-.005 .06 .02 .075C.09 .095 .115 .11 .115 .15L.115 .85C.115 .89 .09 .905 .02 .925Q-.005 .94 0 .97Q.005 1 .03 1Z',
  E: 'M.03 1L1.045 1Q1.09 1 1.09 .955L1.09 .75Q1.09 .7 1.045 .7Q1.01 .7 .995 .735C.95 .84 .89 .89 .79 .89L.335 .89Q.305 .89 .305 .86L.305 .605Q.305 .575 .335 .575L.61 .575C.66 .575 .68 .59 .695 .62Q.705 .65 .74 .65Q.785 .65 .785 .61L.785 .425Q.785 .385 .74 .385Q.705 .385 .695 .41C.68 .445 .66 .46 .61 .46L.335 .46Q.305 .46 .305 .43L.305 .14Q.305 .105 .34 .105L.82 .105C.93 .105 .98 .16 1.035 .255Q1.05 .285 1.075 .285Q1.12 .285 1.12 .25L1.12 .06Q1.12 0 1.06 0L.03 0Q.005 0 0 .03Q-.005 .06 .02 .075C.065 .095 .075 .11 .075 .15L.075 .85C.075 .89 .065 .905 .02 .925Q-.005 .94 0 .97Q.005 1 .03 1Z',
  X: 'M.03 1L.42 1Q.445 1 .45 .97Q.455 .945 .43 .925C.39 .9 .38 .88 .41 .845L.645 .59L.875 .84C.91 .88 .91 .905 .88 .92Q.86 .935 .865 .965Q.87 1 .9 1L1.2 1Q1.23 1 1.235 .97Q1.235 .945 1.21 .93C1.15 .91 1.12 .89 1.08 .845L.755 .495L1.06 .15C1.1 .11 1.14 .09 1.21 .075Q1.235 .06 1.235 .03Q1.23 0 1.2 0L.83 0Q.8 0 .795 .03Q.79 .055 .815 .075C.85 .095 .845 .12 .82 .155L.585 .405L.375 .16C.345 .12 .35 .1 .4 .075Q.425 .06 .42 .03Q.415 0 .39 0L.04 0Q.015 0 .01 .03Q.005 .055 .03 .07C.12 .1 .17 .13 .21 .175L.48 .47L.145 .84C.1 .885 .07 .91 .02 .93Q-.005 .945 0 .97Q.005 1 .03 1Z',
};
const ROLEX_AT = [['R', -2.605], ['O', -1.45], ['L', -0.325], ['E', 0.64], ['X', 1.66]];   // left edges, mm
const ROLEX_CAP = 0.76;

// ---------------------------------------------------------------------------------------------
// The canvas of the dial. Red is the metal left bare (0 is ink), green is the light that reaches it (soft contact
// shadows). One picture for both the colour and the finish, so the print cannot drift from its own surface.

const INK = 'rgb(0,255,255)', dim = (v) => `rgb(255,${Math.round(255 * v)},255)`;
const TICK_GAP = [168, 192];

function paintDial(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  // Drawn in software: on the graphics card a canvas this size has come out blank after large fills.
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * HALF);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  x.fillStyle = '#fff'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.globalCompositeOperation = 'multiply';

  // shade in the corner at the foot of the rehaut
  const g = x.createRadialGradient(0, 0, D.dialR - 0.7, 0, 0, D.dialR);
  g.addColorStop(0, dim(1)); g.addColorStop(0.55, dim(0.95)); g.addColorStop(1, dim(0.74));
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, HALF, 0, TAU); x.arc(0, 0, D.dialR - 0.7, 0, TAU, true); x.fill();
  // shade under the applied coronet: tight all round, and a softer one towards the lower right as on [F]
  const h = D.crestY1 - D.crestY0, cy = (D.crestY0 + D.crestY1) / 2;
  for (const [dx, dy, wide, v] of [[0, 0, 0.035, 0.7], [0, 0, 0.1, 0.88], [0.05, -0.06, 0.07, 0.8], [0.08, -0.1, 0.14, 0.86], [0.1, -0.13, 0.24, 0.92]]) {
    x.fillStyle = x.strokeStyle = dim(v); x.lineWidth = 2 * wide; x.lineJoin = 'round';
    drawCoronet(x, dx, cy + dy, h);
    x.stroke();
  }

  // the window's sloping sides: the upper and left ones turn away from the light
  const [wx, wy, ix, iy] = [D.dateHalfX, D.dateHalfY, D.dateInX, D.dateInY];
  for (const [v, ...q] of [[0.6, -wx, wy, wx, wy, ix, iy, -ix, iy], [0.74, -wx, -wy, -wx, wy, -ix, iy, -ix, -iy], [0.93, wx, -wy, wx, wy, ix, iy, ix, -iy]]) {
    x.fillStyle = dim(v); x.beginPath();
    for (let i = 0; i < 8; i += 2) x[i ? 'lineTo' : 'moveTo'](D.dateX + q[i], q[i + 1]);
    x.fill();
  }

  x.strokeStyle = x.fillStyle = INK;
  // the minute track: two rings with a mark each minute between them, the fives thicker, open round SWISS MADE
  const a0 = (90 - TICK_GAP[0]) * Math.PI / 180, a1 = (90 - TICK_GAP[1]) * Math.PI / 180 + TAU;
  x.lineWidth = 0.068;
  for (const r of [D.trackR0, D.trackR1]) { x.beginPath(); x.arc(0, 0, r, a0, a1); x.stroke(); }
  for (let i = 0; i < 60; i++) {
    const deg = i * 6;
    if (deg > TICK_GAP[0] && deg < TICK_GAP[1]) continue;
    const a = polar(D.trackR0 - 0.031, deg), b = polar(D.trackR1 + 0.031, deg);
    x.lineWidth = i % 5 ? 0.066 : 0.15;
    x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke();
  }

  for (const [ch, left] of ROLEX_AT) {
    x.save(); x.translate(left, 6.645 - ROLEX_CAP / 2); x.scale(ROLEX_CAP, ROLEX_CAP);
    x.fill(new Path2D(ROLEX[ch]), 'evenodd'); x.restore();
  }
  for (const L of LINES) [...L.text].forEach((ch, i) => pen(x, SANS[ch], L.at[2 * i], L.at[2 * i + 1], L.y - L.cap / 2, L.y + L.cap / 2, L.pv, L.ph));
  for (const [ch, deg, w] of SWISS) onCircle(x, 13.04, deg, () => pen(x, SANS[ch], -w / 2, w / 2, -0.165, 0.165, 0.08, 0.063), true);
  drawCoronet(x, 0, -13.04, 0.64);

  x.globalCompositeOperation = 'source-over';
  /** The share of ink in a box of the dial, mm. */
  const ink = (x0, y0, x1, y1) => {
    const d = x.getImageData(Math.round(size / 2 + k * x0), Math.round(size / 2 - k * y1), Math.max(1, Math.round(k * (x1 - x0))), Math.max(1, Math.round(k * (y1 - y0)))).data;
    let n = 0; for (let i = 0; i < d.length; i += 4) n += 255 - d[i];
    return n / 255 / (d.length / 4);
  };
  return { c, ink };
}

/**
 * How the dial is brushed, as a picture the shader reads. Red and green are the direction across the brushing (it turns
 * with the angle), each fine ray leaning a little its own way; blue is how strongly it is brushed (none on the sandy
 * bevel of the date window); alpha is each ray's own brightness. Rays are about 0.03 mm wide at every distance from the
 * centre and up to a few mm long, and nothing in them repeats.
 */
function brushMap(size) {
  const N = 1 << 16, rand = rng(1260), a = new Float32Array(N), b = new Float32Array(N);
  for (let i = 0; i < N; i++) { a[i] = rand() + rand() - 1; b[i] = rand() + rand() - 1; }
  const data = new Uint8Array(size * size * 4), step = 2 * HALF / size, M = N - 1;
  const wx = D.dateHalfX + 0.02, wy = D.dateHalfY + 0.02, end = (D.dialR + 0.1) ** 2;
  // three sizes of ray; the count round the circle doubles with the radius, blended so no ring shows
  const SHARE = [0.6, 0.14, 0.04], PER = [1 / 1.3, 1 / 2.4, 1 / 5], FINE = [0.026, 0.07, 0.24].map(w => Math.log2(TAU / w));
  for (let j = 0, o = 0; j < size; j++) for (let i = 0; i < size; i++, o += 4) {
    const x = (i + 0.5) * step - HALF, y = (j + 0.5) * step - HALF, rr = x * x + y * y;
    if (rr > end) { data[o] = data[o + 1] = data[o + 3] = 127; data[o + 2] = 255; continue; }   // under the rehaut
    const r = Math.sqrt(rr) || 1e-3, t = Math.atan2(y, x) / TAU + 0.5, log = Math.log2(r > 0.35 ? r : 0.35);
    let lean = 0, tone = 0;
    for (let q = 0; q < 3; q++) {
      const lg = log + FINE[q], l0 = lg | 0, f = lg - l0, len = r * PER[q] + q * 7.3, c0 = len | 0, s = len - c0, w = SHARE[q];
      for (let u = 0; u < 2; u++) {
        const n = 1 << (l0 + u), p = t * n, i0 = p | 0, fp = p - i0, i1 = (i0 + 1) & (n - 1), wu = (u ? f : 1 - f) * w;
        const key = c0 * 7919 + (l0 + u) * 104729 + q * 15485863, m0 = wu * (1 - s), m1 = wu * s, e0 = 1 - fp;
        const h0 = (i0 + key) & M, h1 = (i1 + key) & M, h2 = (h0 + 7919) & M, h3 = (h1 + 7919) & M;
        lean += m0 * (a[h0] * e0 + a[h1] * fp) + m1 * (a[h2] * e0 + a[h3] * fp);
        tone += m0 * (b[h0] * e0 + b[h1] * fp) + m1 * (b[h2] * e0 + b[h3] * fp);
      }
    }
    const window = x - D.dateX < wx && D.dateX - x < wx && y < wy && -y < wy;
    const g = lean * 0.17, cg = 1 - g * g / 2, sg = g - g * g * g / 6, tx = -y / r, ty = x / r;
    const grain = a[(i * 131 + j * 7177) & M];
    data[o] = 127.5 + 127 * (tx * cg - ty * sg);
    data[o + 1] = 127.5 + 127 * (tx * sg + ty * cg);
    data[o + 2] = window ? 0 : r < 0.8 ? 318.75 * r : 255;
    data[o + 3] = Math.max(0, Math.min(255, 127.5 + (window ? 46 * grain : 150 * tone + 12 * grain)));
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

const CHAMPAGNE = new THREE.Color().setRGB(0.87, 0.574, 0.21);   // linear; the dark sectors' hue on [F] and [O]

// Where three.js takes the room's reflection, for a brushed and for a plain metal. buildDial() warns if either is gone.
const HOOK = { brushed: /vec3 iblRadiance = getIBLAnisotropyRadiance\([^;]*;/, plain: /vec3 iblRadiance = getIBLRadiance\([^;]*;/ };
const roomLight = (hook, code) => THREE.ShaderChunk.lights_fragment_maps.replace(hook, code);

/**
 * Champagne metal, brushed outwards from the centre. The kit's brushed finishes bend one reflection towards the brushing,
 * which seen square on is the same all round the dial, so no sectors show. Real grooves spread what they mirror into a
 * fan across themselves; here that fan is taken from the studio, ray by ray, and the sectors come and go by themselves.
 */
function sunray({ M, F, map, brush }) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 1, roughness: 0.34, anisotropy: 0.86, map, anisotropyMap: brush, envMapIntensity: 1,
  });
  const tone = { value: CHAMPAGNE }, inkC = { value: F.ink.color };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTone: tone, uInk: inkC });
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uTone; uniform vec3 uInk;')
      .replace('#include <map_fragment>', `
        // the plan is read four times inside each pixel, a level sharper than usual, so thin lines keep their edges
        vec2 across1 = dFdx( vMapUv ), across2 = dFdy( vMapUv );
        vec4 plan = 0.25 * ( texture2D( map, vMapUv + 0.125 * across1 + 0.375 * across2, -1.0 ) + texture2D( map, vMapUv - 0.125 * across1 - 0.375 * across2, -1.0 )
          + texture2D( map, vMapUv + 0.375 * across1 - 0.125 * across2, -1.0 ) + texture2D( map, vMapUv - 0.375 * across1 + 0.125 * across2, -1.0 ) );
        vec4 ray = texture2D( anisotropyMap, vAnisotropyMapUv );
        diffuseColor.rgb = uTone * ( 0.76 + 0.48 * ray.a );`)
      .replace('#include <lights_fragment_maps>', roomLight(HOOK.brushed, `
        vec3 iblRadiance = vec3( 0.0 );
        {
          float sum = 0.0;
          for ( int i = -6; i <= 6; i ++ ) {
            float t = float( i ) / 6.0, k = t * 0.78 * ray.b, w = 1.0 / ( 1.0 + 5.0 * t * t );
            iblRadiance += w * getIBLRadiance( geometryViewDir, normalize( geometryNormal + material.anisotropyT * k ), max( material.roughness, 0.3 ) );
            sum += w;
          }
          iblRadiance /= sum;
        }`))
      .replace('#include <opaque_fragment>', `
        // The studio's floor is darker than the room the maker lit this dial in: its dark sectors are lifted and made less
        // yellow, to about (195, 160, 104) on [F], read between the printed lines. The bright ones stay, and so does the night.
        float lit = outgoingLight.r;
        outgoingLight *= 1.0 + 0.36 * ( 1.0 - smoothstep( 0.15, 0.95, lit ) ) * smoothstep( 0.02, 0.12, lit );
        outgoingLight *= mix( vec3( 1.0, 1.05, 1.24 ), vec3( 1.0 ), smoothstep( 0.5, 1.1, lit ) );
        // where the sheen is strongest the clear lacquer over the gold whitens it, cream and not orange
        outgoingLight.gb += smoothstep( 0.45, 1.5, outgoingLight.r ) * outgoingLight.r * vec2( 0.15, 0.2 );
        outgoingLight *= plan.g;
        // The ink covers the finished metal and mirrors nothing. A line thinner than a pixel is averaged with the metal in
        // light, where half black still looks pale tan; the power weighs it as the eye does. Far off it is thickened a little.
        float texels = max( length( across1 ), length( across2 ) ) * float( textureSize( map, 0 ).x );
        float ink = min( 1.0, ( 1.0 - plan.r ) * ( 1.0 + 0.13 * clamp( log2( max( texels, 1.0 ) ), 0.0, 4.0 ) ) );
        outgoingLight = mix( uInk * min( 1.0, dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) ), outgoingLight, pow( 1.0 - ink, 2.2 ) );
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'datejust-36 sunray';
  return m;
}

// ---------------------------------------------------------------------------------------------
// The plate with its window, and the window's sloping sides, in one piece.

function plateGeometry() {
  const x0 = D.dateX - D.dateHalfX, x1 = D.dateX + D.dateHalfX, y1 = D.dateHalfY, z = D.dialZ;
  const rect = (dx, dy) => [[D.dateX - dx, -dy], [D.dateX + dx, -dy], [D.dateX + dx, dy], [D.dateX - dx, dy]];
  const shape = new THREE.Shape().absarc(0, 0, PLATE_R, 0, TAU);
  shape.holes.push(new THREE.Path().moveTo(x0, -y1).lineTo(x0, y1).lineTo(x1, y1).lineTo(x1, -y1).closePath());
  const flat = new THREE.ShapeGeometry(shape, 200).toNonIndexed(), p = [...flat.attributes.position.array], n = [];
  for (let i = 0; i < p.length; i += 3) { p[i + 2] = z; n.push(0, 0, 1); }
  // rim rounded over 0.03 (three steps), the slope, then a lip that goes down past the disc so no gap shows
  const lip = D.dateInX, lipY = D.dateInY, zb = z - D.dateDepth, e = 0.03;
  const rings = [[rect(D.dateHalfX, D.dateHalfY), z], [rect(D.dateHalfX - e, D.dateHalfY - e), z - 0.014], [rect(lip, lipY), zb], [rect(lip, lipY), DISC_Z - 0.03]];
  for (let q = 0; q < rings.length - 1; q++) {
    const [a, za] = rings[q], [b, zb2] = rings[q + 1];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, A = [...a[i], za], B = [...a[j], za], C = [...b[i], zb2], E = [...b[j], zb2];
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w);
      p.push(...A, ...B, ...C, ...B, ...E, ...C);
      for (let t = 0; t < 6; t++) n.push(w[0] / l, w[1] / l, w[2] / l);
    }
  }
  const uv = [];
  for (let i = 0; i < p.length; i += 3) uv.push(0.5 + p[i] / (2 * HALF), 0.5 + p[i + 1] / (2 * HALF));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// ---------------------------------------------------------------------------------------------
// The date disc: a white ring under the dial with 31 dates, turned about the dial's centre.

const DISC_Z = D.dialZ - D.dateDepth - 0.05;
const DAY = TAU / 31;
const COLS = 6, CELL_W = 2.5, CELL_H = 2.2;      // the picture holds 6 by 6 cells of this many mm
const FIG_H = 1.25, FIG_PV = 0.196, FIG_PH = 0.171, FIG_GAP = 0.11;

function dateAtlas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), cell = size / COLS;
  x.fillStyle = '#d2d0cb'; x.fillRect(0, 0, size, size);
  x.strokeStyle = '#050404';
  for (let d = 1; d <= 31; d++) {
    x.setTransform(cell / CELL_W, 0, 0, -cell / CELL_H, ((d - 1) % COLS + 0.5) * cell, (Math.floor((d - 1) / COLS) + 0.5) * cell);
    const f = [...String(d)].map(q => FIGURE[q]), w = f.reduce((s, q) => s + q.w, FIG_GAP * (f.length - 1));
    let at = -w / 2;
    for (const q of f) { pen(x, q.s, at, at + q.w, -FIG_H / 2, FIG_H / 2, FIG_PV, FIG_PH); at += q.w + FIG_GAP; }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function discGeometry() {
  const p = [], uv = [], radii = [7.6, D.dateX - 1.24, D.dateX + 1.24, 11.0];
  for (let d = 1; d <= 31; d++) {
    const mid = (d - 1) * DAY, cx = ((d - 1) % COLS + 0.5) / COLS, cy = 1 - (Math.floor((d - 1) / COLS) + 0.5) / COLS;
    for (let q = 0; q < 3; q++) {
      const pt = (r, s) => {
        p.push(r * Math.cos(mid + s * DAY / 2), r * Math.sin(mid + s * DAY / 2), 0);
        if (q === 1) uv.push(cx + (r * Math.cos(DAY / 2) - D.dateX) / CELL_W / COLS, cy + r * Math.sin(s * DAY / 2) / CELL_H / COLS);
        else uv.push(1 - 0.5 / COLS, 0.5 / COLS);     // a cell with nothing on it
      };
      const [a, b] = [radii[q], radii[q + 1]];
      pt(a, -1); pt(b, -1); pt(b, 1); pt(a, -1); pt(b, 1); pt(a, 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** White lacquer, with the soft shade the window's upper and left sides throw on it, which stays put as the disc turns. */
function discMaterial(map, turn) {
  const m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.72, metalness: 0, specularIntensity: 0.3 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTurn = turn;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTurn; varying vec2 vPlan;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPlan = mat2( cos( uTurn ), sin( uTurn ), - sin( uTurn ), cos( uTurn ) ) * position.xy;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlan;')
      .replace('#include <opaque_fragment>', `
        vec2 low = vec2( vPlan.x - ${(D.dateX - D.dateInX).toFixed(4)}, ${D.dateInY.toFixed(4)} - vPlan.y );
        vec2 high = vec2( ${(D.dateX + D.dateInX).toFixed(4)} - vPlan.x, vPlan.y + ${D.dateInY.toFixed(4)} );
        outgoingLight *= 1.0 - 0.42 * exp( - max( low.y, 0.0 ) / 0.15 ) - 0.26 * exp( - max( low.x, 0.0 ) / 0.11 )
          - 0.12 * exp( - max( high.x, 0.0 ) / 0.06 ) - 0.12 * exp( - max( high.y, 0.0 ) / 0.06 );
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'datejust-36 date disc';
  return m;
}

// ---------------------------------------------------------------------------------------------
// The rehaut: a polished steel wall from the dial up to the crystal, engraved ROLEX all round.

const WALL = Math.hypot(D.rehautR - D.dialR, D.rehautZ - D.dialZ), WALL_R = (D.rehautR + D.dialR) / 2;
const ENG = 0.79, ENG_AT = 0.42 * WALL;       // NOT IN DIMS: letters 0.79 high up the wall, their middle 42% of the way up
// The engraved letters are thinner than the printed ones, with plain slab serifs: pen lines in units of their height.
const ENGRAVED = {
  R: { w: 1.2, s: [[[0.2, 0], [0.2, 1]], [[0, 0], [0.42, 0]], [[0, 1], ...oval(0.7, 0.73, 0.3, 0.27, 90, -90), [0.2, 0.46]], [[0.58, 0.46], [0.94, 0.06], [1.0, 0], [1.2, 0]], [[0.8, 0], [1.0, 0]]] },
  O: { w: 1.12, s: [oval(0.56, 0.5, 0.56, 0.5, 0, 360, 2.1, 48)] },
  L: { w: 0.98, s: [[[0.2, 0], [0.2, 1]], [[0, 1], [0.42, 1]], [[0, 0], [0.98, 0], [0.98, 0.3]]] },
  E: { w: 1.04, s: [[[0.2, 0], [0.2, 1]], [[0, 1], [0.98, 1], [0.98, 0.72]], [[0.2, 0.52], [0.7, 0.52]], [[0.7, 0.4], [0.7, 0.64]], [[0, 0], [1.04, 0], [1.04, 0.3]]] },
  X: { w: 1.1, s: [[[0.17, 1], [0.93, 0]], [[0.93, 1], [0.17, 0]], [[0, 0], [0.38, 0]], [[0.72, 0], [1.1, 0]], [[0, 1], [0.38, 1]], [[0.72, 1], [1.1, 1]]] },
};

/** The wall as a picture, in two rows of half a turn each: `tone` for the letters and `bare` for the steel. */
function wallCanvas(width, bare, letter, streak) {
  const k = width / (Math.PI * WALL_R), row = Math.ceil(k * WALL) + 8, c = document.createElement('canvas');
  c.width = width; c.height = 2 * row;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = bare; x.fillRect(0, 0, width, 2 * row);
  const rand = rng(36);
  for (let i = 0; i < 700; i++) {               // the faint turning lines along the wall
    x.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '255,255,255'},${streak * rand()})`;
    x.fillRect(rand() * width * 1.2 - width * 0.2, rand() * 2 * row, width * (0.05 + 0.2 * rand()), 1);
  }
  x.strokeStyle = x.fillStyle = letter; x.lineCap = 'butt'; x.lineJoin = 'miter';
  for (let half = 0; half < 2; half++) {
    x.save();
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.beginPath(); x.rect(0, half * row, width, row); x.clip();
    const at = (deg, fn) => {
      x.setTransform(k, 0, 0, -k, k * WALL_R * (deg - 180 * half) * Math.PI / 180, (half + 1) * row - 4 - k * ENG_AT);
      fn();
    };
    for (const deg of [0, 360]) at(deg, () => drawCoronet(x, 0, 0.05, 0.92));
    for (let i = 1; i < 60; i++) {
      if (i > 25 && i < 35) continue;           // plain round 6, where the real ring carries the watch's own number
      const L = ENGRAVED['ROLEX'[i <= 25 ? (i - 1) % 5 : i % 5]];
      at(i * 6, () => {
        x.scale(ENG, ENG); x.translate(-L.w / 2, -0.5);
        for (const pts of L.s) {
          x.beginPath(); pts.forEach(([u, v], q) => x[q ? 'lineTo' : 'moveTo'](u, 0.045 + v * 0.91));
          x.save(); x.scale(0.15, 0.09); x.lineWidth = 1; x.stroke(); x.restore();
        }
      });
    }
    x.restore();
  }
  c.rowShare = { pad: 4 / (2 * row), wall: k * WALL / (2 * row) };
  return c;
}

/**
 * The rehaut's steel, on the kit's own. Seen from the front this wall mirrors the pale dial and its own far side, not the
 * room, and the studio's picture has only a dark floor there. So a reflection that goes down into the watch is turned back
 * up, as the dial would turn it, and is mixed with the soft light that fills the bowl: a pale silver, with a little of the
 * dial's gold low down. The cut letters are a little darker than the steel round them.
 */
function wallMaterial(M, map, surf) {
  const m = M.rehaut.clone();
  m.map = map; m.bumpMap = surf; m.bumpScale = 0.35; m.color.set(0xe8e4de);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vUpward; varying float vHigh;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vUpward = normalMatrix * vec3( 0.0, 0.0, 1.0 ); vHigh = position.z - ${D.dialZ.toFixed(3)};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vUpward; varying float vHigh;')
      .replace('#include <lights_fragment_maps>', roomLight(HOOK.plain, `
        vec3 iblRadiance;
        {
          vec3 up = normalize( vUpward ), back = reflect( - geometryViewDir, geometryNormal );
          float cut = 1.0 - texture2D( bumpMap, vBumpMapUv ).r, sunk = min( dot( back, up ), 0.0 );
          vec3 soft = getIBLRadiance( up, normalize( up + 0.25 * geometryNormal ), 0.9 );
          vec3 mirror = getIBLRadiance( back - 2.0 * sunk * up, back - 2.0 * sunk * up, 0.26 );
          mirror /= 1.0 + 0.55 * mirror.g;      // the bezel's far side shuts out part of the brightest light
          vec3 gold = mix( vec3( 1.0 ), vec3( ${CHAMPAGNE.toArray().map(v => v.toFixed(3)).join(', ')} ), 0.4 * exp( - vHigh / 0.3 ) );
          iblRadiance = 1.2 * gold * mix( mirror, soft, 0.5 ) * ( 1.0 - 0.36 * cut );
        }`));
  };
  m.customProgramCacheKey = () => 'datejust-36 rehaut';
  return m;
}

function wallGeometry({ pad, wall }) {
  const p = [], n = [], uv = [], idx = [], SEG = 180, dr = D.rehautR - D.dialR, dz = D.rehautZ - D.dialZ, l = Math.hypot(dr, dz);
  for (let half = 0; half < 2; half++) {
    const base = p.length / 3;
    for (let i = 0; i <= SEG; i++) {
      const a = Math.PI * (half + i / SEG), sx = Math.sin(a), sy = Math.cos(a);
      for (const [r, z, nr, nz, v] of [[D.dialR, D.dialZ, -dz / l, dr / l, 0], [D.rehautR, D.rehautZ, -dz / l, dr / l, 1], [D.rehautR, D.rehautZ, 0, 1, 1], [D.rehautR + 0.2, D.rehautZ, 0, 1, 1]]) {
        p.push(r * sx, r * sy, z); n.push(nr * sx, nr * sy, nz);
        uv.push(i / SEG, (half ? 0 : 0.5) + pad + wall * v);
      }
    }
    for (let i = 0; i < SEG; i++) for (const q of [0, 2]) {
      const a = base + 4 * i + q, b = a + 4;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------------------------------------

export function buildDial({ M, F, renderer, report }) {
  const warn = (t) => (report.warnings ||= []).push(`dial: ${t}`);
  const group = new THREE.Group(), aniso = M.maxAniso || 8, t0 = performance.now();
  const add = (g, m, name, extra = {}) => {
    const o = new THREE.Mesh(g, m);
    o.name = name; Object.assign(o.userData, extra); o.receiveShadow = true;
    group.add(o);
    return o;
  };
  const texture = (c, srgb = false) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso;
    return t;
  };

  for (const [k, h] of Object.entries(HOOK)) if (!h.test(THREE.ShaderChunk.lights_fragment_maps)) warn(`three.js no longer has the line the ${k} metal hooks into`);
  const max = renderer?.capabilities?.maxTextureSize ?? 4096;
  const { c, ink } = paintDial(Math.min(4096, max));
  // the R of ROLEX, the T of DATEJUST, the C of CERTIFIED, and bare metal beside them
  if (ink(-2.5, 6.4, -2.36, 6.9) < 0.8 || ink(-1.6, 4.92, -1.1, 5.0) < 0.6 || ink(0.27, -6.6, 0.37, -6.4) < 0.4 || ink(-3.6, 6.3, -2.8, 6.9) > 0.01) warn('the printing did not come out');
  const brush = brushMap(2048);
  brush.anisotropy = aniso;
  const face = add(plateGeometry(), sunray({ M, F, map: texture(c), brush }), 'dial face');

  const crest = add(xform(coronetSolid({ h: D.crestY1 - D.crestY0, z0: D.dialZ - 0.02, z1: D.crestTop }), { t: [0, (D.crestY0 + D.crestY1) / 2, 0] }), F.gold, 'coronet', { noLens: true });
  crest.castShadow = true;

  const turn = { value: 0 }, atlas = dateAtlas(2048);
  atlas.anisotropy = aniso;
  const disc = add(discGeometry(), discMaterial(atlas, turn), 'date disc', { plainBeside: '#d2d0cb' });
  disc.position.z = DISC_Z;

  const wide = Math.min(4096, max), tone = wallCanvas(wide, '#f0f1f3', '#ffffff', 0.05), surf = wallCanvas(wide, 'rgb(255,120,0)', 'rgb(0,235,0)', 0.1);
  add(wallGeometry(tone.rowShare), wallMaterial(M, texture(tone, true), texture(surf)), 'rehaut');

  add(new THREE.CircleGeometry(D.caseHoleR, 96), M.dark, 'dial underside', { noLens: true }).position.z = DISC_Z - 0.4;

  report.dial = { ms: Math.round(performance.now() - t0) };
  let day = 0;
  const tick = (date) => {
    const d = date.getDate();
    if (d === day) return;
    day = d;
    // NOT MEASURED: that the disc turns clockwise, so tomorrow waits above the window. No picture shows it.
    turn.value = disc.rotation.z = -(d - 1) * DAY;
  };
  return { group, tick };
}
