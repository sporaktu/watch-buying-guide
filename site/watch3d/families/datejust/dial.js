// The dial of the Datejust 41, in any of its 22 faces (faces.js says what each is like): the plate and its print, the applied batons with
// sunk lume, the applied coronet, the date window with its white disc, the engraved rehaut and the ledge under the crystal's edge.
// Numerals, set stones and their tracks are in roman.js and diamonds.js, which load only for a face that wears them.
// The white dial with batons (126300-0005) came first and is painted by paintDial(); all the others by paintPlan() and groundOf().
// Print was measured on N, the maker's bare dial, and checked on F, its front picture. Both are tilted a few degrees, so
// each picture's own scale was first fitted to its 46 minute marks (N: 30.26 px a mm across, 30.05 up; F: 45.84, 45.58).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, arc, roundPoly, xform, bevelPlate, merge } from '../../kit/geo.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { coronetSolid, drawCoronet } from './coronet.js';
import { faceOf } from './faces.js';
import { PRINT, WHITE } from './finish.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  const PLATE_R = D.dialR + 0.15;   // the plate runs on under the foot of the rehaut
  const HALF = PLATE_R + 0.02;      // half the painted canvas, mm

  // ---------------------------------------------------------------------------------------------------------------- print
  // ROLEX, each letter's outline in the dial's own millimetres, read point by point off N at 800 pixels a mm.
  const ROLEX_FOOT = 6.203, ROLEX_CAP = 0.81;
  const ROLEX = {
    R: { x: [-2.756, -1.757], d: 'M-2.725 7.013L-2.02 7.013C-1.9 7.013 -1.797 6.91 -1.797 6.775C-1.797 6.66 -1.86 6.575 -1.965 6.532C-2 6.517 -2.022 6.507 -2.024 6.487C-2.022 6.465 -1.975 6.41 -1.935 6.365C-1.895 6.32 -1.87 6.305 -1.8 6.279Q-1.757 6.264 -1.757 6.236Q-1.759 6.203 -1.79 6.203'
      + 'L-2.078 6.203Q-2.108 6.205 -2.109 6.234Q-2.109 6.256 -2.088 6.272C-2.066 6.29 -2.066 6.31 -2.078 6.334C-2.1 6.38 -2.155 6.455 -2.19 6.497Q-2.208 6.517 -2.235 6.517L-2.45 6.517Q-2.484 6.517 -2.484 6.484L-2.484 6.352C-2.484 6.312 -2.455 6.297 -2.41 6.276Q-2.379 6.262 -2.379 6.236Q-2.379 6.203 -2.412 6.203'
      + 'L-2.722 6.203Q-2.756 6.204 -2.756 6.236Q-2.756 6.26 -2.728 6.273C-2.678 6.294 -2.645 6.312 -2.645 6.35L-2.645 6.866C-2.645 6.906 -2.68 6.922 -2.728 6.942Q-2.756 6.955 -2.756 6.98Q-2.756 7.012 -2.725 7.013Z'
      + 'M-2.484 6.876L-2.484 6.65Q-2.484 6.62 -2.454 6.62L-2.115 6.62C-2.02 6.62 -1.966 6.685 -1.966 6.767C-1.966 6.85 -2.02 6.906 -2.115 6.906L-2.454 6.906Q-2.484 6.906 -2.484 6.876Z' },
    O: { x: [-1.522, -0.618], d: 'M-1.07 7.033C-0.815 7.033 -0.618 6.852 -0.618 6.606C-0.618 6.36 -0.815 6.179 -1.07 6.179C-1.325 6.179 -1.522 6.36 -1.522 6.606C-1.522 6.852 -1.325 7.033 -1.07 7.033Z'
      + 'M-1.066 6.957C-1.23 6.957 -1.354 6.803 -1.354 6.608C-1.354 6.413 -1.23 6.262 -1.066 6.262C-0.902 6.262 -0.777 6.413 -0.777 6.608C-0.777 6.803 -0.902 6.957 -1.066 6.957Z' },
    L: { x: [-0.346, 0.472], d: 'M-0.314 7.013L0 7.013Q.031 7.012 .031 6.978Q.031 6.95 .004 6.938C-.04 6.918 -.069 6.9 -.069 6.862L-.069 6.325Q-.069 6.292 -.036 6.292L.24 6.292C.31 6.292 .35 6.342 .384 6.412Q.4 6.45 .427 6.45Q.472 6.448 .472 6.405L.472 6.255Q.472 6.203 .42 6.203'
      + 'L-.314 6.203Q-.346 6.204 -.346 6.238Q-.346 6.262 -.32 6.273C-.27 6.292 -.238 6.312 -.238 6.35L-.238 6.862C-.238 6.902 -.27 6.92 -.318 6.94Q-.346 6.952 -.346 6.978Q-.346 7.012 -.314 7.013Z' },
    E: { x: [0.686, 1.59], d: 'M.717 7.013L1.512 7.013Q1.566 7.01 1.566 6.95L1.566 6.805Q1.566 6.766 1.527 6.765Q1.5 6.766 1.484 6.793C1.44 6.865 1.415 6.917 1.33 6.917L.95 6.917Q.919 6.917 .919 6.886L.919 6.705Q.919 6.675 .95 6.675L1.165 6.675C1.205 6.675 1.222 6.693 1.24 6.72Q1.255 6.744 1.284 6.744Q1.324 6.742 1.324 6.703'
      + 'L1.324 6.54Q1.324 6.502 1.288 6.5Q1.262 6.5 1.244 6.522C1.225 6.545 1.205 6.561 1.165 6.561L.95 6.561Q.919 6.561 .919 6.53L.919 6.32Q.919 6.289 .95 6.289L1.34 6.289C1.43 6.289 1.46 6.35 1.494 6.42Q1.51 6.452 1.536 6.452Q1.59 6.45 1.59 6.405L1.59 6.262Q1.59 6.203 1.53 6.203'
      + 'L.717 6.203Q.686 6.204 .686 6.236Q.686 6.258 .708 6.27C.745 6.29 .76 6.31 .76 6.35L.76 6.866C.76 6.906 .745 6.925 .708 6.945Q.686 6.958 .686 6.98Q.686 7.012 .717 7.013Z' },
    X: { x: [1.752, 2.75], d: 'M1.784 7.013L2.09 7.013Q2.12 7.012 2.12 6.978Q2.12 6.953 2.096 6.938C2.05 6.912 2.043 6.892 2.07 6.86L2.225 6.695Q2.262 6.66 2.297 6.697L2.47 6.87C2.5 6.9 2.5 6.92 2.468 6.94Q2.447 6.955 2.447 6.98Q2.447 7.012 2.477 7.013L2.72 7.013Q2.75 7.012 2.75 6.978Q2.75 6.953 2.724 6.94C2.67 6.915 2.64 6.89 2.6 6.845L2.372 6.614Q2.35 6.59 2.372 6.564'
      + 'L2.56 6.368C2.61 6.318 2.65 6.295 2.72 6.274Q2.75 6.262 2.75 6.236Q2.75 6.204 2.72 6.203L2.422 6.203Q2.391 6.204 2.391 6.236Q2.391 6.256 2.402 6.274C2.415 6.297 2.41 6.318 2.39 6.34L2.27 6.462Q2.25 6.482 2.23 6.462L2.095 6.334C2.066 6.308 2.066 6.288 2.088 6.268Q2.102 6.254 2.102 6.234Q2.1 6.204 2.072 6.203'
      + 'L1.784 6.203Q1.754 6.204 1.754 6.236Q1.754 6.262 1.78 6.274C1.86 6.292 1.9 6.3 1.955 6.348L2.15 6.55Q2.172 6.576 2.15 6.602L1.905 6.853C1.86 6.9 1.83 6.92 1.776 6.942Q1.752 6.955 1.752 6.98Q1.752 7.012 1.784 7.013Z' },
  };

  // The plain letters as pen lines in a box 1 by 1, from the middle of the pen at one edge to its middle at the other. Width
  // comes from the measured edges and the pen from the measured line, so a stretched letter keeps its weight.
  const SANS = {
    A: 'M0 0L.42 1L.58 1L1 0M.15 .31L.85 .31',
    C: 'M.97 .78C.9 .92 .75 1 .54 1C.2 1 0 .81 0 .5C0 .19 .2 0 .54 0C.75 0 .9 .08 .97 .22',
    D: 'M0 0L0 1L.4 1C.78 1 1 .82 1 .5C1 .18 .78 0 .4 0Z',
    E: 'M.96 1L0 1L0 0L1 0M0 .555L.87 .555',
    e: 'M.96 1L0 1L0 0L1 0M0 .555L.7 .555',   // DATEJUST's E, with a shorter middle bar [R, N]
    F: 'M1 1L0 1L0 0M0 .55L.87 .55',
    H: 'M0 0L0 1M1 0L1 1M0 .55L1 .55',
    I: 'M.5 0L.5 1',
    J: 'M.3 1L1 1L1 .39C1 .14 .8 0 .5 0C.2 0 0 .14 0 .42',
    L: 'M0 1L0 0L1 0',
    M: 'M0 0L0 1L.5 .27L1 1L1 0',
    N: 'M0 0L0 1L1 0L1 1',
    O: 'M.5 1.012C.81 1.012 1 .82 1 .5C1 .18 .81 -.012 .5 -.012C.19 -.012 0 .18 0 .5C0 .82 .19 1.012 .5 1.012Z',
    P: 'M0 0L0 1L.6 1C.86 1 1 .89 1 .71C1 .52 .86 .415 .6 .415L0 .415',
    R: 'M0 0L0 1L.6 1C.84 1 .97 .89 .97 .71C.97 .52 .84 .41 .6 .41L0 .41M.5 .41L1 0',
    S: 'M.95 .79C.87 .93 .71 1.01 .5 1.01C.21 1.01 .04 .9 .04 .75C.04 .58 .24 .555 .5 .515C.79 .47 1 .42 1 .255C1 .09 .78 -.01 .5 -.01C.25 -.01 .07 .07 0 .22',
    T: 'M0 1L1 1M.5 1L.5 0',
    U: 'M0 1L0 .4C0 .13 .2 -.01 .5 -.01C.8 -.01 1 .13 1 .4L1 1',
    V: 'M0 1L.46 0L.54 0L1 1',
    W: 'M0 1L.25 0L.5 .93L.75 0L1 1',
    Y: 'M0 1L.5 .44L1 1M.5 .44L.5 0',
  };
  /** Pen lines in the box x0 to x1 by y0 to y1, the pen `pv` wide in upright strokes and `ph` tall in level ones. */
  function pen(x, lines, x0, x1, y0, y1, pv, ph, cap = 'round') {
    const p = new Path2D(), a = (x1 - x0 - pv) / pv, d = (y1 - y0 - ph) / ph;
    p.addPath(new Path2D(lines), { a, b: 0, c: 0, d, e: x0 / pv + 0.5, f: y0 / ph + 0.5 });
    x.save();
    x.scale(pv, ph);
    x.lineWidth = 1; x.lineCap = cap; x.lineJoin = 'miter'; x.miterLimit = 1.6;
    x.stroke(p);
    x.restore();
  }
  // NOT IN DIMS: the four plain lines: left and right edge of each letter, mm, measured on N.
  const LINES = size.own('dial', 'LINES', [
    { text: 'OYSTERPERPETUAL', y: [5.24, 5.856], pv: 0.104, ph: 0.08, at: [-5.048, -4.504, -4.44, -3.884, -3.748, -3.212, -3.072, -2.564, -2.412, -1.932, -1.768, -1.208, -0.772, -0.192, -0.096, 0.38,
      0.548, 1.112, 1.24, 1.82, 1.908, 2.392, 2.52, 3.024, 3.148, 3.704, 3.824, 4.468, 4.612, 5.044] },
    { text: 'DATeJUST', y: [4.244, 4.902], pv: 0.104, ph: 0.089, at: [-3.28, -2.556, -2.44, -1.608, -1.604, -0.928, -0.768, -0.108, 0.044, 0.68, 0.884, 1.604, 1.776, 2.48, 2.604, 3.292] },
    { text: 'SUPERLATIVECHRONOMETER', y: [-6.084, -5.568], pv: 0.064, ph: 0.068, at: [-4.3, -4.0, -3.916, -3.608, -3.508, -3.2, -3.104, -2.832, -2.704, -2.408, -2.316, -2.068, -1.984, -1.628, -1.6, -1.316,
      -1.224, -1.16, -1.072, -0.732, -0.64, -0.372, -0.072, 0.224, 0.328, 0.656, 0.76, 1.056, 1.144, 1.444, 1.568, 1.888, 1.984, 2.296, 2.404, 2.768, 2.876, 3.156, 3.236, 3.52, 3.616, 3.888, 4.016, 4.316] },
    { text: 'OFFICIALLYCERTIFIED', y: [-6.84, -6.324], pv: 0.064, ph: 0.068, at: [-3.308, -3.0, -2.892, -2.628, -2.508, -2.244, -2.12, -2.056, -1.956, -1.66, -1.552, -1.484, -1.392, -1.036, -0.936, -0.7, -0.6, -0.352,
      -0.292, 0.02, 0.3, 0.596, 0.7, 0.976, 1.104, 1.4, 1.472, 1.764, 1.852, 1.916, 2.04, 2.3, 2.42, 2.492, 2.604, 2.872, 3.0, 3.316] },
  ]);
  // NOT IN DIMS: SWISS and MADE stand on the circle r 14.36 with their feet outward: edges along r 14.2, positive toward 3 o'clock [R, N].
  const EDGE = size.own('dial', 'EDGE', { text: 'SWISSMADE', r: 14.2, foot: 14.362, cap: 0.312, pv: 0.068, ph: 0.058,
    at: [-2.59, -2.224, -2.19, -1.692, -1.634, -1.562, -1.49, -1.124, -1.07, -0.696, 0.69, 1.16, 1.224, 1.672, 1.748, 2.16, 2.232, 2.58] });
  const EDGE_CORONET = size.own('dial', 'EDGE_CORONET', { x: -0.008, y: -14.207, h: 0.64, wide: 1.12 });   // [R] N: 0.64 tall and 0.67 across, a little fuller than the applied one

  // The figures of the minute track: pen lines in mm from the middle of the figure, 0 at the foot. Third number: corner radius.
  const FIG_PEN = 0.083, FIG_R = size.own('dial', 'FIG_R', 13.8);      // NOT IN DIMS: [R] N: line width, and the radius the figures stand on
  const FIGURE = size.own('dial', 'FIGURE', {
    0: { closed: 1, p: [[-0.387, 0.042, 0.21], [0.387, 0.042, 0.21], [0.387, 0.722, 0.21], [-0.387, 0.722, 0.21]] },
    1: { p: [[-0.165, 0.49], [0.075, 0.715, 0.03], [0.165, 0.722, 0.01], [0.165, 0.042]] },
    2: { p: [[-0.41, 0.535], [-0.4, 0.735, 0.17], [0.375, 0.735, 0.17], [0.365, 0.4, 0.16], [-0.39, 0.265, 0.17], [-0.4, 0.045, 0.01], [0.41, 0.045]] },
    3: { p: [[-0.4, 0.535], [-0.395, 0.735, 0.17], [0.365, 0.735, 0.17], [0.365, 0.412, 0.12], [0.24, 0.412]], q: [[-0.1, 0.412], [0.25, 0.412, 0.1], [0.4, 0.34, 0.12], [0.4, 0.042, 0.2], [-0.385, 0.042, 0.19], [-0.41, 0.22]] },
    4: { p: [[0.21, 0.042], [0.21, 0.715, 0.01], [-0.04, 0.715, 0.03], [-0.41, 0.37, 0.05], [-0.41, 0.215, 0.01], [0.41, 0.225]] },
    5: { p: [[0.36, 0.725], [-0.36, 0.725, 0.01], [-0.36, 0.405, 0.01], [-0.23, 0.42, 0.1], [-0.17, 0.45, 0.08], [0.37, 0.45, 0.19], [0.37, 0.042, 0.19], [-0.33, 0.042, 0.13], [-0.375, 0.17]] },
    6: { p: [[0.355, 0.6], [0.29, 0.715, 0.1], [-0.37, 0.715, 0.16], [-0.37, 0.042, 0.18], [0.37, 0.042, 0.17], [0.37, 0.39, 0.13], [-0.37, 0.39]] },
  });
  /** One figure, its foot on y = 0, the middle of its width at x = 0. */
  function figure(x, ch) {
    const g = FIGURE[ch];
    x.lineWidth = FIG_PEN; x.lineCap = 'round'; x.lineJoin = 'round';
    for (const p of [g.p, g.q].filter(Boolean)) {
      const n = p.length;
      x.beginPath();
      if (g.closed) {
        x.moveTo((p[0][0] + p[1][0]) / 2, p[0][1]);
        for (let i = 1; i <= n; i++) x.arcTo(p[i % n][0], p[i % n][1], p[(i + 1) % n][0], p[(i + 1) % n][1], p[i % n][2]);
        x.closePath();
      } else {
        x.moveTo(p[0][0], p[0][1]);
        for (let i = 1; i < n - 1; i++) x.arcTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i][2]);
        x.lineTo(p[n - 1][0], p[n - 1][1]);
      }
      x.stroke();
    }
  }
  // Which figure stands where: [minute, then each figure and the middle of its width], the mean of N and F (they differ by
  // up to 0.08). There is no 30: SWISS, a coronet and MADE stand between the marks 28 and 32, and the marks 29 and 31 are left out.
  const TRACK = size.own('dial', 'TRACK', [[5, '5', 0.02], [10, '1', -0.562, '0', 0.282], [15, '1', -0.578, '5', 0.238], [20, '2', -0.514, '0', 0.457], [25, '2', -0.5, '5', 0.474],
    [35, '3', -0.496, '5', 0.515], [40, '4', -0.464, '0', 0.494], [45, '4', -0.512, '5', 0.455], [50, '5', -0.49, '0', 0.526], [55, '5', -0.474, '5', 0.53], [60, '6', -0.504, '0', 0.53]]);
  const MARKS = Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5 && i !== 29 && i !== 31);
  const MARK_W = size.own('dial', 'MARK_W', 0.082);     // NOT IN DIMS: the minute marks' width, [R] N 0.080 and F 0.085
  // A size whose baton dials have a broad bar at each five in place of the figures: { w, round } (the 36). The 41 has none.
  const FIVE = size.own('dial', 'FIVE', null);
  // ROLEX is drawn as the 41's letters; another size's print stretches them: across, up, and where the foot stands.
  const ROLEX_FIT = size.own('dial', 'ROLEX_FIT', { sx: 1, sy: 1, foot: ROLEX_FOOT });

  const HOURS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11];
  const CREST_HOLE = size.own('dial', 'CREST_HOLE', [9.8, 0.5, 0.21]);     // the coronet's opening on the white dial: height, half axes
  const BATON_L = D.batonR1 - D.batonR0, BATON_R = (D.batonR0 + D.batonR1) / 2;
  const BATONS = { hours: HOURS, r0: D.batonR0, r1: D.batonR1, w: D.batonW, lume0: D.lumeR0, lume1: D.lumeR1, lumeW: D.lumeW };
  // A layout: `bars`, the lumed batons; `crest`, the coronet's foot and top; `raise`, how far ROLEX to DATEJUST stand above their place on
  // the baton dials; `track(x, tools)`, what is printed at the edge; `outlines`, the plan of its own markers, polygons in mm; `make`, their meshes.
  const LAYOUT = {
    baton: async () => ({ bars: BATONS, crest: [D.crestY0, D.crestY1], raise: 0, track: FIVE ? fiveTrack : minuteTrack }),
    roman: async () => size.part((await import('./roman.js')).default).roman,
    'green-roman': async () => size.part((await import('./roman.js')).default).greenRoman,
    'roman-set': async () => size.part((await import('./roman.js')).default).romanSet,
    diamonds: async () => size.part((await import('./diamonds.js')).default).diamonds,
  };

  /** The minute marks and, at the fives, a broad bar each: SWISS MADE stands where the one at 30 would be. */
  function fiveTrack(x) {
    minuteMarks(x);
    for (let m = 0; m < 60; m += 5) if (m !== 30) onCircle(x, 0, m * 6, () => {
      x.beginPath(); x.roundRect(-FIVE.w / 2, D.trackR0, FIVE.w, D.trackR1 - D.trackR0, FIVE.round); x.fill();
    });
  }
  function minuteMarks(x) {
    x.lineCap = 'round'; x.lineWidth = MARK_W;
    for (const i of MARKS) {
      const s = Math.sin(i * 6 * DEG), q = Math.cos(i * 6 * DEG), a = D.trackR0 + MARK_W / 2, b = D.trackR1 - MARK_W / 2;
      x.beginPath(); x.moveTo(a * s, a * q); x.lineTo(b * s, b * q); x.stroke();
    }
  }
  /** The baton dials' track: a mark for each minute and a figure at the fives. */
  function minuteTrack(x) {
    minuteMarks(x);
    for (const [minute, ...set] of TRACK) onCircle(x, FIG_R, minute * 6, () => {
      for (let i = 0; i < set.length; i += 2) { x.save(); x.translate(set[i + 1], 0); figure(x, set[i]); x.restore(); }
    });
  }
  /** Two fine circles with a bar at each minute, a wider one at the fives, open or closed off from 28 to 32 for SWISS MADE. */
  function railroad(x, { inner, outer, line, bar, five = bar, skip = [], open = false }) {
    const from = -78 * DEG, to = 258 * DEG, e = bar / 2 / outer;     // 28 and 32 minutes, as angles from 3 o'clock
    x.lineCap = 'butt'; x.lineWidth = line;
    x.beginPath(); x.arc(0, 0, inner, from - e, to + e); x.stroke();
    x.beginPath(); if (open) x.arc(0, 0, outer, 0, TAU); else x.arc(0, 0, outer, from - e, to + e); x.stroke();
    for (let m = 0; m < 60; m++) {
      if ((m > 28 && m < 32) || skip.includes(m)) continue;
      x.lineWidth = m % 5 ? bar : five;
      const s = Math.sin(m * 6 * DEG), q = Math.cos(m * 6 * DEG);
      x.beginPath(); x.moveTo(inner * s, inner * q); x.lineTo(outer * s, outer * q); x.stroke();
    }
  }
  /** Everything printed, in the fill and line colour that is set. */
  function paintPrint(x, lay) {
    (lay.track || minuteTrack)(x, { railroad });
    x.save(); x.translate(0, lay.raise);
    x.translate(0, ROLEX_FIT.foot); x.scale(ROLEX_FIT.sx, ROLEX_FIT.sy); x.translate(0, -ROLEX_FOOT);
    for (const { d } of Object.values(ROLEX)) x.fill(new Path2D(d), 'evenodd');
    x.restore();
    for (const L of LINES) {
      const up = L.y[0] > 0 ? lay.raise : 0;
      [...L.text].forEach((ch, i) => pen(x, SANS[ch], L.at[2 * i], L.at[2 * i + 1], L.y[0] + up, L.y[1] + up, L.pv * (lay.thin || 1), L.ph * (lay.thin || 1)));
    }
    [...EDGE.text].forEach((ch, i) => {
      const mid = (EDGE.at[2 * i] + EDGE.at[2 * i + 1]) / 2, half = (EDGE.at[2 * i + 1] - EDGE.at[2 * i]) / 2;
      x.save(); x.rotate(mid / EDGE.r); x.translate(0, -EDGE.foot);
      pen(x, SANS[ch], -half, half, 0, EDGE.cap, EDGE.pv, EDGE.ph);
      x.restore();
    });
    x.save(); x.translate(EDGE_CORONET.x, EDGE_CORONET.y); x.scale(EDGE_CORONET.wide, 1); drawCoronet(x, 0, 0, EDGE_CORONET.h); x.restore();
  }

  /** The white dial: lacquer, print and the soft shade round what stands on it. One canvas, in the dial's own millimetres. */
  function paintDial(size, lay) {
    const { c, x, k } = mmCanvas(size, HALF);
    x.fillStyle = WHITE; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);

    // Shades are a little brown, against the cool lacquer and lens, and pale, for crispPrint() deepens them.
    // the corner at the foot of the rehaut [R, F: 249 at r 14.8, 205 at 14.9]
    const rim = x.createRadialGradient(0, 0, D.dialR - 0.32, 0, 0, D.dialR);
    rim.addColorStop(0, 'rgba(46,42,37,0)'); rim.addColorStop(0.6, 'rgba(46,42,37,0.03)'); rim.addColorStop(1, 'rgba(46,42,37,0.19)');
    x.fillStyle = rim; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    // contact shade under the markers and the coronet: a tight one all round and a wider one below, as on F
    const cast = (draw, blur, dy, alpha) => {
      x.save();
      x.shadowColor = `rgba(36,32,28,${alpha})`; x.shadowBlur = blur * k; x.shadowOffsetY = dy * k;
      x.fillStyle = '#000';
      draw();
      x.restore();
    };
    const crestY = (D.crestY0 + D.crestY1) / 2, crestH = D.crestY1 - D.crestY0;
    for (const [blur, dy, alpha] of [[0.13, 0.02, 0.38], [0.42, 0.13, 0.23]]) {
      for (const h of HOURS) onCircle(x, BATON_R, h * 30, () => cast(() => x.fillRect(-D.batonW / 2 + 0.02, -BATON_L / 2 + 0.02, D.batonW - 0.04, BATON_L - 0.04), blur, dy, alpha));
      cast(() => drawCoronet(x, 0, crestY, crestH), blur * 0.8, dy * 0.8, alpha);
    }
    // what the rehaut mirrors of them: grey frames and white lume, the paint under the parts themselves
    x.fillStyle = '#a9abae';
    drawCoronet(x, 0, crestY, crestH);
    for (const h of HOURS) onCircle(x, BATON_R, h * 30, () => {
      x.fillStyle = '#a9abae'; x.fillRect(-D.batonW / 2 + 0.02, -BATON_L / 2 + 0.02, D.batonW - 0.04, BATON_L - 0.04);
      x.fillStyle = WHITE; x.fillRect(-D.lumeW / 2, D.lumeR0 - BATON_R, D.lumeW, D.lumeR1 - D.lumeR0);
    });
    x.fillStyle = WHITE;                    // the ground shows through the coronet's opening
    x.beginPath(); x.ellipse(0, ...CREST_HOLE, 0, 0, TAU); x.fill();

    // the sides of the date window: the upper one turns from the light, the left one a little, the lower two stay white [R, F]
    const wx = D.dateHalfX, wy = D.dateHalfY, ix = D.dateInX, iy = D.dateInY;
    x.save();
    x.translate(D.dateX, 0);
    for (const [ax, ay, bx, by, far, near, q] of [[0, wy, 0, iy, 0, 0.27, [-wx, wy, wx, wy, ix, iy, -ix, iy]], [-wx, 0, -ix, 0, 0, 0.17, [-wx, -wy, -wx, wy, -ix, iy, -ix, -iy]],
      [wx, 0, ix, 0, 0, 0.07, [wx, -wy, wx, wy, ix, iy, ix, -iy]], [0, -wy, 0, -iy, 0, 0.05, [-wx, -wy, wx, -wy, ix, -iy, -ix, -iy]]]) {
      const g = x.createLinearGradient(ax, ay, bx, by);
      g.addColorStop(0, `rgba(64,54,42,${far})`); g.addColorStop(0.45, `rgba(64,54,42,${(near * 0.22).toFixed(3)})`); g.addColorStop(1, `rgba(64,54,42,${near})`);
      x.fillStyle = g; x.beginPath();
      for (let i = 0; i < 8; i += 2) x[i ? 'lineTo' : 'moveTo'](q[i], q[i + 1]);
      x.fill();
    }
    x.restore();

    x.fillStyle = x.strokeStyle = PRINT;
    paintPrint(x, lay);
    return c;
  }

  /**
   * Any other dial: not its colours but what the shader needs to lay them on, one thing to a channel, 255 for none of it. Red is print,
   * green the shade round what stands on the dial, blue the markers themselves, which only the rehaut mirrors.
   */
  const SHADE = [[0.12, 0.02, 0.8], [0.42, 0.13, 0.36]];         // [E] blur, drop and strength of the two shades round a marker
  function paintPlan(size, lay, face) {
    const { c, x, k } = mmCanvas(size, HALF), [y0, y1] = lay.crest, crestY = (y0 + y1) / 2, crestH = y1 - y0;
    x.fillStyle = '#fff'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    const bars = (grow, lume) => {
      const B = lay.bars; if (!B) return;
      for (const h of B.hours) onCircle(x, 0, h * 30, () => (lume ? x.fillRect(-B.lumeW / 2, B.lume0, B.lumeW, B.lume1 - B.lume0) : x.fillRect(-B.w / 2 - grow, B.r0 - grow, B.w + 2 * grow, B.r1 - B.r0 + 2 * grow)));
    };
    const own = () => { for (const set of lay.outlines || []) { x.beginPath(); for (const p of set) { p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.closePath(); } x.fill(); } };

    x.globalCompositeOperation = 'multiply';
    const rim = x.createRadialGradient(0, 0, D.dialR - 0.32, 0, 0, D.dialR);
    rim.addColorStop(0, 'rgba(255,0,255,0)'); rim.addColorStop(0.6, 'rgba(255,0,255,0.04)'); rim.addColorStop(1, 'rgba(255,0,255,0.26)');
    x.fillStyle = rim; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    for (const [blur, dy, alpha] of SHADE) {
      x.save();
      x.shadowColor = `rgba(255,0,255,${alpha})`; x.shadowBlur = blur * k; x.shadowOffsetY = dy * k;
      x.fillStyle = '#ff00ff';
      bars(-0.02); own(); drawCoronet(x, 0, crestY, crestH);
      x.restore();
    }
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#ffff50'; bars(-0.02); own(); drawCoronet(x, 0, crestY, crestH);
    x.fillStyle = '#ffff00'; bars(0, true);
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, y0 + 0.128 * crestH, 0.136 * crestH, 0.057 * crestH, 0, 0, TAU); x.fill();

    x.globalCompositeOperation = 'multiply';
    if (face.frame === 'soft' && !face.within) {      // the rolled sides of the window, as paintDial() has them
      const wx = D.dateHalfX, wy = D.dateHalfY, ix = D.dateInX, iy = D.dateInY;
      x.save(); x.translate(D.dateX, 0);
      for (const [ax, ay, bx, by, near, q] of [[0, wy, 0, iy, 0.34, [-wx, wy, wx, wy, ix, iy, -ix, iy]], [-wx, 0, -ix, 0, 0.22, [-wx, -wy, -wx, wy, -ix, iy, -ix, -iy]],
        [wx, 0, ix, 0, 0.1, [wx, -wy, wx, wy, ix, iy, ix, -iy]], [0, -wy, 0, -iy, 0.07, [-wx, -wy, wx, -wy, ix, -iy, -ix, -iy]]]) {
        const g = x.createLinearGradient(ax, ay, bx, by);
        g.addColorStop(0, 'rgba(255,0,255,0)'); g.addColorStop(0.45, `rgba(255,0,255,${(near * 0.22).toFixed(3)})`); g.addColorStop(1, `rgba(255,0,255,${near})`);
        x.fillStyle = g; x.beginPath();
        for (let i = 0; i < 8; i += 2) x[i ? 'lineTo' : 'moveTo'](q[i], q[i + 1]);
        x.fill();
      }
      x.restore();
    }
    x.fillStyle = x.strokeStyle = '#00ffff';
    paintPrint(x, lay);
    return c;
  }

  // ------------------------------------------------------------------------------------------------------------- geometry
  /** Collects triangles, each corner with its own normal. Corners are given anticlockwise as seen from outside. */
  function mesher() {
    const P = [], N = [], T = [];
    let tag = 0;
    const tri = (a, b, c, na, nb = na, nc = na) => {
      for (const [p, n] of [[a, na], [b, nb], [c, nc]]) { const l = Math.hypot(...n); P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); T.push(tag); }
    };
    return {
      tag: (v) => { tag = v; },
      tri, quad: (a, b, c, d, na, nb = na, nc = na, nd = na) => { tri(a, b, c, na, nb, nc); tri(a, c, d, na, nc, nd); },
      geometry(half = 1) {
        const g = new THREE.BufferGeometry(), uv = new Float32Array(P.length / 3 * 2);
        for (let i = 0; i < P.length / 3; i++) { uv[2 * i] = 0.5 + P[3 * i] / (2 * half); uv[2 * i + 1] = 0.5 + P[3 * i + 1] / (2 * half); }
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        if (T.some(Boolean)) g.setAttribute('facet', new THREE.Float32BufferAttribute(T, 1));
        return g;
      },
    };
  }
  const box = (hx, hy, r, steps = 6) => roundPoly([[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]], r, steps);
  /** The flat face between an outline and the holes in it, looking up. */
  function face(m, z, outline, ...holes) {
    const V = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), all = [outline, ...holes].flat();
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V(outline), holes.map(h => V(h).reverse()))) {
      // reversed holes are numbered backward
      const at = (i) => { let k = i; for (const l of [outline, ...holes]) { if (k < l.length) return l === outline ? l[k] : l[l.length - 1 - k]; k -= l.length; } return all[i]; };
      const [p, q, r] = [at(a), at(b), at(c)];
      const up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
      m.tri([...p.slice(0, 2), z], [...(up ? q : r).slice(0, 2), z], [...(up ? r : q).slice(0, 2), z], [0, 0, 1]);
    }
  }

  const DISC_Z = D.dialZ - D.dateDepth - 0.07;
  /**
   * The plate with its window. The window's side rolls over from the flat dial, steeper and steeper, to a crisp foot; or, on the sunray
   * dials, it is cut as a frame of four flat faces that meet in sharp mitres [R, the bare dials].
   */
  function plateGeometry(frame = 'soft') {
    const m = mesher(), z = D.dialZ, at = (l) => l.map(([x, y]) => [x + D.dateX, y]);
    const ring = Array.from({ length: 220 }, (_, i) => [PLATE_R * Math.cos(TAU * i / 220), PLATE_R * Math.sin(TAU * i / 220)]);
    const inner = box(D.dateInX, D.dateInY, 0.1), outer = box(D.dateHalfX, D.dateHalfY, frame === 'bevel' ? 0.03 : 0.42), n = inner.length;
    face(m, z, ring, at(outer));
    const END = 72 * DEG, rows = [];
    if (frame === 'bevel') {
      const wide = [D.dateHalfX - D.dateInX, D.dateHalfY - D.dateInY], low = z - D.dateDepth;
      rows.push(inner.map((p, j) => ({ p: [D.dateX + outer[j][0], outer[j][1], z] })), inner.map((p) => ({ p: [D.dateX + p[0], p[1], low] })));
      for (let j = 0; j < n; j++) {
        const [a, b, c, d] = [rows[0][j].p, rows[0][(j + 1) % n].p, rows[1][(j + 1) % n].p, rows[1][j].p], ex = b[1] - a[1], ey = a[0] - b[0], side = Math.abs(ex) > Math.abs(ey) ? 0 : 1;
        m.quad(a, b, c, d, side ? [0, -Math.sign(ey) * D.dateDepth / wide[1], 1] : [-Math.sign(ex) * D.dateDepth / wide[0], 0, 1]);
      }
    } else for (let i = 0; i <= 12; i++) {
      const a = END * i / 12, s = Math.sin(a) / Math.sin(END), drop = (1 - Math.cos(a)) / (1 - Math.cos(END));
      rows.push(inner.map((p, j) => {
        const q = outer[j], ex = q[0] - p[0], ey = q[1] - p[1], reach = Math.hypot(ex, ey);
        const slope = i ? D.dateDepth / reach * Math.tan(a) * Math.sin(END) / (1 - Math.cos(END)) : 0;
        return { p: [D.dateX + q[0] - ex * s, q[1] - ey * s, z - D.dateDepth * drop], n: [-ex / reach * slope, -ey / reach * slope, 1] };
      }));
    }
    if (frame !== 'bevel') for (let i = 1; i < rows.length; i++) for (let j = 0; j < n; j++) {
      const [a, b, c, d] = [rows[i - 1][j], rows[i - 1][(j + 1) % n], rows[i][(j + 1) % n], rows[i][j]];
      m.quad(a.p, b.p, c.p, d.p, a.n, b.n, c.n, d.n);
    }
    const foot = rows.at(-1);               // the thin wall below the slope, down past the disc
    for (let j = 0; j < n; j++) {
      const a = foot[j].p, b = foot[(j + 1) % n].p, w = [a[1] - b[1], b[0] - a[0], 0];
      m.quad(a, b, [b[0], b[1], DISC_Z - 0.03], [a[0], a[1], DISC_Z - 0.03], w);
    }
    return m.geometry(HALF);
  }

  // A baton's section [R, F and the dealer's three-quarter picture e]: upright walls, a broad facet along each long side, square
  // ends with a hair bevel, a narrow flat top, and the lume a little below it.
  // NOT IN DIMS: the facet is 0.15 to 0.17 wide in plan on F; on picture e facet and wall show as 25 to 35, which gives its drop.
  const FACET = 0.15, FACET_DROP = 0.13;
  const NIP = 0.04, LUME_SUNK = 0.05, LUME_CORNER = 0.09;
  function batons(B) {
    const gold = mesher(), lume = mesher(), top = D.markerTop, z0 = D.dialZ - 0.04, W = B.w / 2, L = (B.r1 - B.r0) / 2, middle = (B.r0 + B.r1) / 2;
    const tilt = Math.atan2(FACET, FACET_DROP), side = (t) => [Math.cos(t), 0, Math.sin(t)], end = (t) => [0, Math.cos(t), Math.sin(t)];
    const w = (z) => W - FACET * Math.max(0, (z - top + FACET_DROP) / FACET_DROP);
    const l = (z) => L - Math.max(0, z - top + NIP);
    const hole = box(B.lumeW / 2, (B.lume1 - B.lume0) / 2, LUME_CORNER), sunk = box(B.lumeW / 2 - 0.03, (B.lume1 - B.lume0) / 2 - 0.03, LUME_CORNER - 0.03);
    const off = (B.lume0 + B.lume1) / 2 - middle, slide = (o) => o.map(([a, b]) => [a, b + off]);
    const [H, S] = [slide(hole), slide(sunk)], zl = top - LUME_SUNK, bend = top - FACET_DROP;
    for (const h of B.hours) {
      const c = Math.cos(h * 30 * DEG), s = Math.sin(h * 30 * DEG);
      const at = ([a, b, z]) => [a * c + (b + middle) * s, -a * s + (b + middle) * c, z], dir = ([a, b, z]) => [a * c + b * s, -a * s + b * c, z];
      const g = { tri: (p, q, r, n) => gold.tri(at(p), at(q), at(r), dir(n)) }, u = { tri: (p, q, r, n) => lume.tri(at(p), at(q), at(r), dir(n)) };
      let facet = false;
      const band = (za, zb, na, nb, long) => {
        for (const e of [1, -1]) {
          const a = long ? [e * w(za), -e * l(za), za] : [e * w(za), e * l(za), za], b = long ? [e * w(za), e * l(za), za] : [-e * w(za), e * l(za), za];
          const d = long ? [e * w(zb), -e * l(zb), zb] : [e * w(zb), e * l(zb), zb], f = long ? [e * w(zb), e * l(zb), zb] : [-e * w(zb), e * l(zb), zb];
          gold.tag(facet ? e : 0);
          const turn = (n) => dir([e * n[0], e * n[1], n[2]]);
          gold.quad(at(a), at(b), at(f), at(d), turn(na), turn(na), turn(nb), turn(nb));
        }
      };
      // each step ends at the same heights on the sides and the ends, so the corners meet
      band(z0, bend, side(0), side(0), true); band(z0, bend, end(0), end(0)); band(bend, top - NIP, end(0), end(0));
      facet = true;
      band(bend, top - NIP, side(tilt), side(tilt), true); band(top - NIP, top, side(tilt), side(tilt), true);
      facet = false;
      band(top - NIP, top, end(45 * DEG), end(45 * DEG));
      gold.tag(0);
      face(g, top, [[-w(top), -l(top)], [w(top), -l(top)], [w(top), l(top)], [-w(top), l(top)]], H);
      for (let j = 0, n = H.length; j < n; j++) {       // the opening's thin bright lip
        const [a, b, p, q] = [H[j], H[(j + 1) % n], S[(j + 1) % n], S[j]], e = [a[1] - b[1], b[0] - a[0]], k = Math.hypot(...e) || 1;
        if (Math.hypot(...e) < 1e-9) continue;
        gold.quad(at([...a, top]), at([...b, top]), at([...p, zl - 0.01]), at([...q, zl - 0.01]), dir([0.45 * e[0] / k, 0.45 * e[1] / k, 1]));
      }
      face(u, zl, S);
    }
    return { gold: gold.geometry(), lume: lume.geometry() };
  }

  // On F each baton has one long facet white and the other dark: the white one looks toward 11 o'clock, all round the dial [R]. In
  // the studio both mirror the same grey for much of the day, and a white-gold frame is lost on a white dial. So the two are made
  // to differ, as finish.js does for the hands, and change places with them when the watch is tipped far to 12 or to 6.
  function twoFacets(gold) {
    const m = gold.clone(), before = gold.onBeforeCompile, key = gold.customProgramCacheKey(), vary = 'varying float vFacet; varying vec2 vFacetOut;\n';
    m.onBeforeCompile = (s, renderer) => {
      s.vertexShader = `attribute float facet;\n${vary}${s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vFacet = facet; vFacetOut = normalize( normal.xy + vec2( 1e-6 ) );`)}`;
      s.fragmentShader = vary + s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
        if ( abs( vFacet ) > 0.5 ) {
          vec3 eye = inverseTransformDirection( normalize( vViewPosition ), viewMatrix );
          float lit = ( dot( vFacetOut, vec2( - 0.5, 0.866 ) ) + 0.16 * vFacet ) * cos( 2.7 * dot( eye.xy, vec2( - 0.34, 0.94 ) ) );
          vec3 light = diffuseColor.rgb * envMapIntensity;
          outgoingLight = mix( min( outgoingLight, 0.035 * light ), max( outgoingLight, 1.25 * light ), smoothstep( - 0.16, 0.16, lit ) );
        }
      #endif
      #include <opaque_fragment>`);
      before.call(m, s, renderer);          // a gold frame's colour goes over the two tones
    };
    m.customProgramCacheKey = () => `${key}|dj41 baton facets`;
    return m;
  }

  /**
   * Applied metal cut in flat faces, for numerals and stones' settings. In the studio their flat tops all mirror one grey patch and are lost
   * on the dial, so each face takes part of its tone from a plain room of its own, `room`: GLSL for the brightness of the direction `d` it
   * mirrors (+Z out of the dial, +Y to 12), as rooms.js does for the case. `share` is how much. The room stands still as the watch turns.
   */
  function relief(gold, { room, share, name }) {
    const m = gold.clone(), before = gold.onBeforeCompile, key = gold.customProgramCacheKey(), vary = 'varying vec3 vCut;\n';
    m.onBeforeCompile = (s, renderer) => {
      s.vertexShader = vary + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = ( modelMatrix * vec4( normal, 0.0 ) ).xyz;');
      s.fragmentShader = `${vary}float cutRoom( vec3 d ) { ${room} }\n${s.fragmentShader.replace('#include <opaque_fragment>', `
        #ifdef USE_ENVMAP
          float drawn = ${share.toFixed(3)} * smoothstep( 0.1, 0.45, envMapIntensity );   // the display case has lamps of its own to flash in: there the metal mirrors them
          outgoingLight = mix( outgoingLight, diffuseColor.rgb * envMapIntensity * cutRoom( reflect( - inverseTransformDirection( geometryViewDir, viewMatrix ), normalize( vCut ) ) ), drawn );
        #endif
        #include <opaque_fragment>`)}`;
      before.call(m, s, renderer);
    };
    m.customProgramCacheKey = () => `${key}|dj41 relief ${name}`;
    return m;
  }

  /** The coronet's room: its top is pale, its flanks bright toward 11 and black toward 5 [R]. */
  const CREST_ROOM = 'float side = dot( d.xy, vec2( - 0.34, 0.94 ) ); return mix( mix( 0.06, 1.25, smoothstep( - 0.45, 0.4, side ) ), 0.98 + 0.25 * side, smoothstep( 0.55, 0.85, d.z ) );';

  // ------------------------------------------------------------------------------------------------------------- the date
  // The date's figures as pen lines in a box 1 by 1, with the width in heights of 1.25 mm. 2 and 8 are drawn after F (its window
  // is 425 pixels wide, they are 162 and 177); the others follow them [E]: no large picture of them was found.
  const S6 = 'M.93 .8C.86 .93 .73 1 .54 1C.18 1 0 .79 0 .45C0 .15 .2 0 .5 0C.8 0 1 .12 1 .31C1 .5 .8 .61 .52 .61C.33 .61 .17 .56 .05 .46';
  const DATE = {
    0: [0.94, 'M.5 1C.84 1 1 .84 1 .5C1 .16 .84 0 .5 0C.16 0 0 .16 0 .5C0 .84 .16 1 .5 1Z'],
    1: [0.44, 'M0 .74C.45 .78 .8 .87 .95 1L1 1L1 0'],
    2: [0.884, 'M.02 .61C.03 .86 .2 1 .52 1C.81 1 .98 .88 .98 .71C.98 .51 .8 .44 .5 .33C.2 .22 .02 .18 0 0L1 0L1 .1'],
    3: [0.884, 'M.05 .77C.1 .92 .25 1 .5 1C.78 1 .94 .9 .94 .765C.94 .62 .76 .54 .4 .54C.8 .54 1 .46 1 .28C1 .1 .8 0 .5 0C.22 0 .05 .08 0 .25'],
    4: [0.95, 'M.76 0L.76 1L.7 1L0 .3L0 .25L1 .25'],
    5: [0.884, 'M.92 1L.16 1L.09 .48C.22 .59 .36 .63 .52 .63C.82 .63 1 .5 1 .32C1 .12 .8 0 .5 0C.22 0 .05 .08 0 .23'],
    6: [0.92, S6],
    7: [0.86, 'M0 1L1 1L1 .97C.72 .7 .45 .4 .32 0'],
    8: [0.966, 'M.5 1C.78 1 .93 .9 .93 .77C.93 .63 .78 .53 .5 .53C.22 .53 .07 .63 .07 .77C.07 .9 .22 1 .5 1ZM.5 .53C.82 .53 1 .43 1 .265C1 .1 .82 0 .5 0C.18 0 0 .1 0 .265C0 .43 .18 .53 .5 .53Z'],
    9: [0.92, S6],
  };
  const DATE_PV = 0.2, DATE_PH = 0.176, DATE_GAP = 0.105;   // NOT IN DIMS: [R] F through the lens, 0.34, 0.30 and 0.18, over 1.7
  const DISC = { w: 3.3, h: 2.2, ground: '#e3e6ea' };   // NOT IN DIMS: the ground, [R] F: 236 beside a dial of 252; a touch cool, as the studio's light is warm here
  function paintDate(c, day) {
    const x = c.getContext('2d'), k = c.width / DISC.w, H = D.dateH;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = DISC.ground; x.fillRect(0, 0, c.width, c.height);
    // what the upper and the left side of the window keep from the light
    const shade = (x0, y0, x1, y1, alpha) => {
      const g = x.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, `rgba(48,42,34,${alpha})`); g.addColorStop(0.35, `rgba(48,42,34,${alpha * 0.38})`); g.addColorStop(1, 'rgba(48,42,34,0)');
      x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    };
    const top = k * (DISC.h / 2 - D.dateInY), left = k * (DISC.w / 2 - D.dateInX);
    shade(0, top, 0, top + 0.34 * k, 0.5); shade(left, 0, left + 0.2 * k, 0, 0.3);
    shade(c.width - left, 0, c.width - left - 0.1 * k, 0, 0.16); shade(0, c.height - top, 0, c.height - top - 0.07 * k, 0.12);
    x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
    x.strokeStyle = '#0b0b0b';
    const set = [...String(day)].map(q => [q, DATE[q][0] * H, DATE[q][1]]);
    let at = -(set.reduce((s, q) => s + q[1], 0) + DATE_GAP * (set.length - 1)) / 2;
    for (const [q, w, lines] of set) {
      x.save();
      if (q === '9') { x.translate(2 * at + w, 0); x.scale(-1, -1); }   // a 6 turned over
      pen(x, lines, at, at + w, -H / 2, H / 2, DATE_PV, DATE_PH, 'square');
      x.restore();
      at += w + DATE_GAP;
    }
  }

  // -------------------------------------------------------------------------------------------------------------- rehaut
  // One letter to a minute with its top outward, a coronet at 12 [R, F: counted all round]. F shows nothing from 26 to 34, where
  // the real watch has its serial number, which no picture shows: left plain.
  const RING = Array.from({ length: 60 }, (_, i) => (i === 0 ? '*' : i <= 25 ? 'ROLEX'[(i - 1) % 5] : i >= 35 ? 'ROLEX'[i % 5] : ' '));
  const CELLS = ' *ROLEX', CELL = [288, 288];
  // How much of the dial's light the wall and its letters send back, judged against F: there the wall is darkest at 11 (80 to 94 of
  // 255) and palest at 5 (190 to 208), 125 to 145 between, and the letters are near 130 all round.
  const MIRROR = [0.6, 0.36], FROST = 0.47;
  // On F the wall is the same neutral grey round every dial, white, black or blue: 135 to 153 of 255 on average, and alike from hour to hour [R, ten
  // fronts]. So round a coloured dial it mirrors a pale ground too, with a trace of the dial's own tone and of its print.
  const NEUTRAL = 0.9, OWN = { dial: 0.1, print: 0.25 };
  const WALL = Math.hypot(D.rehautR - D.dialR, D.rehautZ - D.dialZ), CELL_MM = TAU * (D.dialR + D.rehautR) / 2 / 60;
  // Seen from above, the polished wall mirrors the dial at its foot, minute marks and all: that is why it is grey on F and not
  // black. The studio knows nothing of the dial, so the wall follows its own reflection down to the painted plan. The letters are
  // frosted and mirror nothing: one even grey, lighter than the wall at 12 and darker than it at 4, as on F.
  function mirrorsDial(m, plan, ground = null) {
    const vary = `varying vec3 vWall; varying vec3 vWallN; varying vec3 vWallEye;\n${ground ? 'varying vec3 vWallLamp;\n' : ''}`;
    const across = (2 * HALF).toFixed(4), white = `texture2D( uPlan, 0.5 + hit / ${across}, 3.4 ).rgb`;
    m.onBeforeCompile = (s) => {
      s.uniforms.uPlan = { value: plan };
      if (ground) Object.assign(s.uniforms, ground.uniforms);
      s.vertexShader = vary + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vWall = position; vWallN = normal; vWallEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz;${ground ? `\nvWallLamp = ( vec4( ${LAMP}, 0.0 ) * modelMatrix ).xyz;` : ''}`);
      s.fragmentShader = `uniform sampler2D uPlan;\n${vary}${ground ? ground.glsl : ''}${s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #ifdef USE_ENVMAP
          {
            vec3 ray = reflect( normalize( vWall - vWallEye ), normalize( vWallN ) );
            float drop = min( ( ${D.dialZ.toFixed(3)} - vWall.z ) / min( ray.z, - 1e-3 ), 40.0 );
            vec2 hit = vWall.xy + ray.xy * max( drop, 0.0 );
            vec3 above = normalize( ( viewMatrix * vec4( 0.0, 0.0, 1.0, 0.0 ) ).xyz ), daylight = getIBLIrradiance( above ) * RECIPROCAL_PI;
            // what lies farther than the dial's edge is the wall across it, a middle grey
            ${ground ? `vec4 there = texture2D( uPlan, 0.5 + hit / ${across}, 3.4 );
          vec3 dialThere = mix( sent( groundAt( hit, normalize( hit + 1e-4 ), - ray, vWallLamp ) ), vec3( ${DAY} ), 0.85 * ( 1.0 - there.b ) ) * there.g / ${DAY};
          dialThere = mix( mix( vec3( ${NEUTRAL.toFixed(3)} ), dialThere, ${OWN.dial.toFixed(3)} ), uInk / ${DAY}, ${OWN.print.toFixed(3)} * ( 1.0 - there.r ) );` : ''}
            vec3 seen = mix( ${ground ? 'dialThere' : white}, vec3( 0.42 ), smoothstep( ${(D.dialR - 0.15).toFixed(3)}, ${(D.dialR + 0.35).toFixed(3)}, length( hit ) ) );
            float cut = 1.0 - smoothstep( 0.5, 0.95, texture2D( bumpMap, vBumpMapUv ).r );
            float shut = 0.62 + 0.38 * smoothstep( 0.0, 0.5, vWall.z - ${D.dialZ.toFixed(3)} );       // the corner at the foot
            vec3 down = diffuseColor.rgb * daylight * seen * ( ${MIRROR[0].toFixed(3)} - ${MIRROR[1].toFixed(3)} * dot( normalize( vWall.xy ), vec2( - 0.42, 0.907 ) ) ) * shut;
            vec3 polish = mix( reflectedLight.indirectSpecular, down, smoothstep( 0.06, - 0.06, ray.z ) * 0.86 );
            reflectedLight.indirectSpecular = mix( polish, diffuseColor.rgb * daylight * ${FROST.toFixed(3)}, cut );
            reflectedLight.directSpecular *= 0.35;
          }
        #endif`)}`;
    };
    m.customProgramCacheKey = () => (ground ? `dj41 rehaut ${ground.name}` : 'dj41 rehaut');
    return m;
  }
  /** One cell to each character. Red is height, green roughness: the letters are cut in and frosted, the ground is polished. */
  function engraving() {
    const [w, h] = CELL, c = document.createElement('canvas');
    c.width = w * CELLS.length; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = 'rgb(255,46,0)'; x.fillRect(0, 0, c.width, h);
    x.fillStyle = 'rgb(120,118,0)';
    [...CELLS].forEach((ch, i) => {
      if (ch === ' ') return;
      x.setTransform(w / CELL_MM, 0, 0, -h / WALL, (i + 0.5) * w, h * 0.5);
      if (ch === '*') { x.scale(0.95, 1); drawCoronet(x, 0, 0.02, 0.98 * size.own('dial', 'RING_LETTER', 0.8) / 0.8); return; }   // [R] F: 0.84 wide, 0.98 up the wall
      const L = ROLEX[ch], s = size.own('dial', 'RING_LETTER', 0.8) / ROLEX_CAP;     // [R] F: 0.8 up the wall on the 41
      x.scale(s, s); x.translate(-(L.x[0] + L.x[1]) / 2, -ROLEX_FOOT - ROLEX_CAP / 2);
      x.fill(new Path2D(L.d), 'evenodd');
    });
    return c;
  }
  function rehautGeometry(per = 6, rows = 4) {
    const P = [], N = [], U = [], I = [], dr = D.rehautR - D.dialR, dz = D.rehautZ - D.dialZ;
    for (let m = 0; m < 60; m++) {
      const cell = CELLS.indexOf(RING[m]), base = P.length / 3;
      for (let i = 0; i <= per; i++) {
        const a = (m - 0.5 + i / per) * 6 * DEG, s = Math.sin(a), c = Math.cos(a);
        for (let j = 0; j <= rows; j++) {
          const t = j / rows, r = D.dialR + dr * t;
          P.push(r * s, r * c, j ? D.dialZ + dz * t : D.dialZ - 0.04);
          N.push(-dz / WALL * s, -dz / WALL * c, dr / WALL);
          U.push((cell + 0.01 + 0.98 * i / per) / CELLS.length, 0.004 + 0.992 * t);
        }
      }
      for (let i = 0; i < per; i++) for (let j = 0; j < rows; j++) {
        const a = base + i * (rows + 1) + j, b = a + rows + 1;
        I.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    return g;
  }
  /** The rounded lip on top of the rehaut (the thin bright line on F), a low step, and the pale ring out to the bezel. */
  function ledgeGeometry() {
    const r = D.rehautR, z = D.rehautZ, lip = 0.04, step = r + 0.34;
    return lathe([
      [[D.ledgeR, D.ledgeZ], [step + 0.03, z + 0.09]], [[step + 0.03, z + 0.09], [step, z + 0.02]],
      [[step, z + 0.02], [r + 2 * lip, z - 0.01]], arc(r + lip, z - 0.01, lip, 0, 200 * DEG, 10),
    ], { segs: 240 });
  }

  // --------------------------------------------------------------------------------------------------------------- build
  // The studio's lamps are warm: plain white came out as 248, 244, 240. This brings the lacquer to a neutral white, as on F.
  const COOL = new THREE.Color(0.985, 1.02, 1.06);

  /** A copy of a finish with its shader hook, which three.js leaves behind when it clones. */
  const copyOf = (m) => Object.assign(m.clone(), { onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey });

  /** From afar a thin black line is averaged with the white beside it, in light, and comes out pale: here it keeps its black. */
  function crispPrint(m) {
    const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, renderer) => {
      before.call(m, s, renderer);
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      vec3 ground = vec3( ${new THREE.Color(WHITE).toArray().map(v => v.toFixed(4)).join(', ')} );
      diffuseColor.rgb *= ground * pow( texture2D( map, vMapUv, - 0.8 ).rgb / ground, vec3( 1.5 ) );`);
    };
    m.customProgramCacheKey = () => `${key}|dj41 print`;
    return m;
  }

  // The other dials. Their colours are Rolex's own, read off its pictures, so the shader is told what must be seen and works back from it:
  // through the stage's tone curve (three's Neutral) and through the light that falls on a matt white dial by day, DAY.
  const DAY = '1.630';                      // [R] that light, from the white dial with numerals and the middle of the ombré one, which agree within 1%
  // The lamp the brushed dials mirror stands at the upper left, so the pale fans run to 1:30 and to 7:30 as on Rolex's fronts, which are seen from 6.2
  // degrees under square on. It stands near: that bends both fans toward it (`bend`), leaves its own side of the dial lighter (`side`) and lays a weak
  // glare there (`glare`), all three counted at the dial's edge. Half of a fan's light is its narrow core, five times as steep as the rest (`core`).
  // One set of figures for all 19 brushed dials, fitted to about 8,500 spots on the fronts [R].
  const LAMP = 'vec3( -0.5236, 0.6896, 0.5 )';
  const NEAR = { bend: 0.24, side: 0.2, glare: 0.12, core: 5 };
  // The bezel's edge throws a shadow on the dial, a sickle from 10 to 1 on Rolex's fronts: `r` the edge, `high` over the dial, `key` the way to the
  // light [R, off nine fronts: the shadow's edge is a circle of 17.55 set 4.05 off the middle]. In it a brushed dial keeps 0.2 of its light, a
  // lacquered one 0.62 and the print 0.45. The approved white dial was made without it and stays so.
  const RIM = size.own('dial', 'RIM', { r: 17.55, high: 3, key: 'vec3( -0.3135, 0.740, 0.595 )', brushed: 0.2, lacquer: 0.62, ink: 0.45 });
  const STROKE = { lean: 0.04, tone: 0.32 }; // [E] how much one stroke of the brushing turns from the next, and differs in tone
  const OMBRE = size.own('dial', 'OMBRE', [4.5, 8.6, 13.8]);           // [R] the green is even out to the first radius, half way at the second, black from the third
  const OMBRE_LOW = size.own('dial', 'OMBRE_LOW', 0.33);                   // [R] its middle lies this much under the dial's, mm

  /** The light that has to leave a surface for the screen to show a linear colour: three's Neutral tone curve turned back. White is out of reach, it stops at 247 of 255. */
  const SENT = `vec3 sent( vec3 c ) {
    float top = max( c.r, max( c.g, c.b ) );
    if ( top > 0.76 ) {
      float seen = min( top, 0.93 ), peak = 0.0576 / ( 1.0 - seen ) + 0.52, grey = 1.0 - 1.0 / ( 0.15 * ( peak - seen ) + 1.0 );
      c = max( ( c * seen / top - seen * grey ) / ( 1.0 - grey ), 0.0 ) * peak / seen;
    }
    float low = min( c.r, min( c.g, c.b ) );
    return c + ( low < 0.04 ? sqrt( low / 6.25 ) - low : 0.04 );
  }`;
  /** The same for a colour named here. */
  function sent(hex) {
    let c = new THREE.Color(hex).toArray();
    const top = Math.max(...c);
    if (top > 0.76) {
      const seen = Math.min(top, 0.93), peak = 0.0576 / (1 - seen) + 0.52, grey = 1 - 1 / (0.15 * (peak - seen) + 1);
      c = c.map((v) => Math.max((v * seen / top - seen * grey) / (1 - grey), 0) * peak / seen);
    }
    const low = Math.min(...c), add = low < 0.04 ? Math.sqrt(low / 6.25) - low : 0.04;
    return new THREE.Color(...c.map((v) => v + add));
  }

  // The ground's colour, as it is seen, at a point `at` of the dial (mm; `ray` is the way there from the middle), seen from `eye` under `lamp`, all along
  // the dial's axes. Sunray: the dial is brushed in rays, and a groove mirrors a lamp when it lies square to the way half between lamp and
  // eye. So there are two pale fans, across that way, and they swing round as the watch turns. Their width does not grow as the lamp
  // comes to stand in the mirror, where a real dial would flash white all over. The eye is taken from the dial's centre: Rolex's pictures are shot
  // from afar, and from close by the way to it would bend both fans once more.
  const GROUND = {
    sunray: `uniform vec3 uDark; uniform vec3 uPale; uniform float uFan;
    vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
      vec2 lean = normalize( eye + lamp ).xy;
      float out_ = min( length( at ) / ${D.dialR.toFixed(2)}, 1.0 ), toward = dot( lean, ray ) / max( length( lean ), 0.12 ), across = toward - ${NEAR.bend.toFixed(3)} * out_;
      float square_ = pow( max( 1e-5, 1.0 - across * across ), uFan ), fan = 0.5 * square_ + 0.5 * pow( square_, ${NEAR.core.toFixed(1)} );
      fan += ${NEAR.glare.toFixed(3)} * out_ * pow( max( toward, 0.0 ), 2.0 );
      return mix( uDark, uPale, fan ) * ( 1.0 + ${NEAR.side.toFixed(3)} * out_ * toward );
    }`,
    ombre: `uniform vec3 uGround; uniform vec3 uHalf; uniform vec3 uEdge;
    vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
      float far = length( at + vec2( 0.0, ${OMBRE_LOW.toFixed(2)} ) );
      float a = clamp( ( far - ${OMBRE[0].toFixed(2)} ) / ${(OMBRE[1] - OMBRE[0]).toFixed(2)}, 0.0, 1.0 ), b = clamp( ( far - ${OMBRE[1].toFixed(2)} ) / ${(OMBRE[2] - OMBRE[1]).toFixed(2)}, 0.0, 1.0 );
      return mix( mix( uGround, uHalf, pow( a, 1.5 ) ), uEdge, 1.0 - pow( 1.0 - b, 1.7 ) );       // [R] the two powers
    }`,
    lacquer: `uniform vec3 uGround;
    vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) { return uGround; }`,
    // Mother-of-pearl: pearlMap()'s clouds, each lighting up and dying down on its own as the light and the eye move over it.
    pearl: `uniform vec3 uGround; uniform sampler2D uPearl;
    vec3 groundAt( vec2 at, vec2 ray, vec3 eye, vec3 lamp ) {
      vec3 p = texture2D( uPearl, at / ${(2 * HALF).toFixed(4)} + 0.5 ).rgb;
      vec2 lean = normalize( eye + lamp ).xy;
      float shine = sin( 31.0 * p.r + 19.0 * p.g + 11.0 * lean.x + 7.0 * lean.y );
      return uGround * ( 2.0 * p ) * ( 1.0 + 0.09 * shine );
    }`,
  };

  /**
   * Mother-of-pearl as data, drawn once with a fixed seed: soft clouds of white with faint grey, pink and green, flat along the shell's growth.
   * Half grey is the ground's own colour; the shares are read by eye off 126234-0019 [E].
   */
  let pearl = null;
  function pearlMap() {
    if (pearl) return pearl;
    const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d');
    let seed = 126234;
    const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, S, S);
    const TINTS = [[150, 150, 150], [145, 146, 148], [108, 111, 114], [140, 122, 126], [113, 133, 123], [134, 134, 126]];
    for (const [count, size_, alpha] of [[70, 200, 0.5], [260, 85, 0.26], [350, 40, 0.1]]) for (let i = 0; i < count; i++) {
      const [r, g, b] = TINTS[Math.floor(next() * TINTS.length)], w = size_ * (0.5 + next());
      x.save(); x.translate(next() * S, next() * S); x.rotate(-0.35 + 0.5 * (next() - 0.5)); x.scale(1, 0.45);
      // a scallop: thickest at its upper edge, which stays crisp, and fading below
      const fade = x.createRadialGradient(0, w * 0.45, w * 0.1, 0, w * 0.2, w);
      fade.addColorStop(0, `rgba(${r},${g},${b},0)`); fade.addColorStop(0.68, `rgba(${r},${g},${b},${alpha})`); fade.addColorStop(1, `rgba(${r},${g},${b},0)`);
      x.fillStyle = fade; x.beginPath(); x.arc(0, w * 0.2, w, 0, TAU); x.fill();
      x.restore();
    }
    pearl = new THREE.CanvasTexture(c);
    pearl.colorSpace = THREE.NoColorSpace;
    return pearl;
  }
  // The strokes of the brushing, three sizes of them: as wide at the edge as in the middle (their number doubles outward, one count fading into
  // the next) and a mm or two long, each starting where it likes. Strokes finer than a screen dot fade out.
  const BRUSHED = `
  float chance( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 43.7 ); }
  float stroke( float id, float level, float far, float longer ) {
    float s = far / longer + 7.0 * chance( vec2( id, level * 31.0 + longer ) ), i = floor( s );
    return mix( chance( vec2( id + 0.5, i + level * 57.0 ) ), chance( vec2( id + 0.5, i + 1.0 + level * 57.0 ) ), smoothstep( 0.0, 1.0, s - i ) ) - 0.5;
  }
  float strokes( float turn, float far, float wide, float longer, float dot_ ) {
    float level = log2( max( far, 0.4 ) * 6.2832 / wide ), low = floor( level ), up = level - low, sum = 0.0;
    for ( int u = 0; u < 2; u ++ ) {
      float at = low + float( u ), n = floor( exp2( at ) + 0.5 ), p = turn * n, i = floor( p );
      sum += mix( stroke( mod( i, n ), at, far, longer ), stroke( mod( i + 1.0, n ), at, far, longer ), smoothstep( 0.0, 1.0, p - i ) ) * ( u == 0 ? 1.0 - up : up );
    }
    return sum * ( 1.0 - smoothstep( 0.45, 1.3, dot_ / wide ) );
  }`;

  /** A face's ground for the shaders: its name, its GLSL and the colours that go with it. */
  function groundOf(face) {
    const uniforms = { uInk: { value: sent(face.print) } };
    for (const [name, key] of [['uDark', 'dark'], ['uPale', 'pale'], ['uGround', 'ground'], ['uHalf', 'half'], ['uEdge', 'edge'], ['uWithin', 'within']]) if (face[key]) uniforms[name] = { value: new THREE.Color(face[key]) };
    if (face.fan) uniforms.uFan = { value: face.fan };
    if (face.finish === 'pearl') uniforms.uPearl = { value: pearlMap() };
    if (face.finish === 'pearl') uniforms.uFrame = { value: new THREE.Color(face.metal) };
    return { name: `${face.finish} ${face.within ? 'within' : ''}`, uniforms, glsl: `uniform vec3 uInk;\n${face.finish === 'pearl' ? 'uniform vec3 uFrame;\n' : ''}${SENT}\n${GROUND[face.finish]}\n` };
  }

  /** The plate of any dial but the white one: `plan` is paintPlan()'s. It has no gloss of its own: that washed a tipped dial out, and the crystal has some. */
  function plateOf(F, face, ground, plan) {
    const m = F.lacquer.clone(), sunray = face.finish === 'sunray', dark = new THREE.Color(face.print).g < 0.2;
    Object.assign(m, { map: plan, clearcoat: 0, specularIntensity: 0, roughness: 1 });
    const vary = 'varying vec3 vDialX; varying vec3 vDialY; varying vec3 vDialN; varying vec3 vDialEye;\n';
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, ground.uniforms);
      s.vertexShader = vary + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vDialX = ( modelMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz; vDialY = ( modelMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz; vDialN = normal;
      vDialEye = cameraPosition - ( modelMatrix * vec4( 0.0, 0.0, ${D.dialZ.toFixed(2)}, 1.0 ) ).xyz;`);
      s.fragmentShader = `${vary}${ground.glsl}${face.within ? 'uniform vec3 uWithin;\n' : ''}${sunray ? BRUSHED : ''}\n${s.fragmentShader
      .replace('#include <map_fragment>', 'vec4 plan = texture2D( map, vMapUv, - 0.8 );')
      .replace('#include <opaque_fragment>', `{
          vec2 at = ( vMapUv - 0.5 ) * ${(2 * HALF).toFixed(4)}, ray = normalize( at + 1e-4 );
          float far = length( at ), dots = length( fwidth( at ) ) * 0.7071;
          vec3 dialZ = cross( vDialX, vDialY ), look = normalize( vDialEye ), lamp = ${LAMP};
          vec3 eye = vec3( dot( look, vDialX ), dot( look, vDialY ), dot( look, dialZ ) );
          lamp = vec3( dot( lamp, vDialX ), dot( lamp, vDialY ), dot( lamp, dialZ ) );
          vec3 facing = normalize( vDialN );
          float cut = 1.0 - smoothstep( 0.9, 0.985, facing.z );       // the sides of the date window
          ${sunray ? `
        float turn = atan( at.y, at.x ) / 6.2832 + 0.5;
        float brush = 0.7 * strokes( turn, far, 0.035, 0.8, dots ) + 0.3 * strokes( turn, far, 0.06, 1.3, dots ) + 0.16 * strokes( turn, far, 0.15, 4.0, dots );
        vec3 tone = groundAt( at, normalize( ray + vec2( - ray.y, ray.x ) * brush * ${STROKE.lean.toFixed(3)} ), eye, lamp ) * ( 1.0 + ${STROKE.tone.toFixed(3)} * brush );
        // its frame: the upper and the lower side are pale, the lower more, the left and the right one dark [R]
        tone = mix( tone, mix( uDark, uPale, facing.z < 0.2 ? 0.1 : 0.12 + 0.9 * abs( facing.y ) + 0.25 * facing.y ), cut );` : `
        vec3 tone = groundAt( at, ray, eye, lamp );
        ${face.within ? 'tone = mix( tone, uWithin * ( 0.75 - 0.35 * facing.y ), cut * abs( facing.y ) );' : ''}
        ${face.finish === 'pearl' ? 'tone = mix( tone, uFrame * ( facing.z < 0.2 ? 0.2 : 0.35 + 0.8 * abs( facing.y ) + 0.2 * facing.y ), cut );     // the window has a frame of the metal' : ''}`}
          vec3 key = ${RIM.key};
          key = vec3( dot( key, vDialX ), dot( key, vDialY ), dot( key, dialZ ) );
          float rim = smoothstep( -0.16, 0.16, length( at + key.xy / max( key.z, 0.25 ) * ${RIM.high.toFixed(1)} ) - ${RIM.r.toFixed(2)} );
          tone *= 1.0 - ${(1 - (face.finish === 'sunray' || face.finish === 'ombre' ? RIM.brushed : RIM.lacquer)).toFixed(3)} * rim;
          // The light on a matt white dial, which has the hands' shadows and the night in it, over that of the day.
          float lit = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) / ${DAY};
          // The ink lies over the brushing. A thin dark line, averaged in light with the ground beside it, would come out pale.
          outgoingLight = mix( uInk * ( 1.0 - ${(1 - RIM.ink).toFixed(3)} * rim ), sent( tone ) * plan.g, pow( plan.r, ${dark ? '1.5' : '1.0'} ) ) * lit;
        }
        #include <opaque_fragment>`)}`;
    };
    m.customProgramCacheKey = () => `dj41 dial ${ground.name} ${dark}`;       // a ground's name begins with its finish
    return m;
  }

  async function buildDial({ M, F, renderer, report, model }) {
    const face = faceOf(model), made = await LAYOUT[face.set ? 'roman-set' : face.layout](), first = !model || model.dial === 'white';
    const lay = face.finish === 'pearl' ? { ...made, track: () => {}, thin: 0.85 } : made;    // mother-of-pearl: no track, and a finer print [R] 126234-0019
    const group = new THREE.Group(), began = performance.now();
    const add = (g, mat, name, cast = false) => {
      const o = new THREE.Mesh(g, mat);
      o.name = name; o.castShadow = cast; o.receiveShadow = true;
      group.add(o);
      return o;
    };
    const texture = (c, colour) => {
      const t = new THREE.CanvasTexture(c);
      t.anisotropy = M.maxAniso; t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return t;
    };

    const size = Math.min(4096, renderer.capabilities.maxTextureSize), ground = first ? null : groundOf(face);
    const plan = first ? texture(paintDial(size, lay), true) : texture(paintPlan(size, lay, face), false);
    const lacquer = first ? crispPrint(copyOf(F.lacquer)) : plateOf(F, face, ground, plan);
    lacquer.map = plan;
    lacquer.color.copy(COOL);
    add(plateGeometry(face.frame), lacquer, 'dial plate');
    const painted = performance.now() - began;

    // the frames throw a shadow but take none: the shadow map is too coarse for faces 0.15 wide and left teeth on them
    if (lay.bars) {
      const { gold, lume } = batons(lay.bars);
      add(gold, twoFacets(F.gold), 'marker frames', true).receiveShadow = false;
      add(lume, F.lume, 'marker lume').receiveShadow = false;
    }
    // paint(hex): the colour a matt part needs to be seen as `hex`
    const paint = (hex) => sent(hex).multiplyScalar(1 / Number(DAY));
    // a fourth entry: where each copy of the geometry stands (set stones, drawn as instances)
    for (const [geo, mat, name, at] of lay.make ? lay.make({ M, F, relief, paint, face }) : []) {
      const o = add(geo, mat, name, true);
      o.receiveShadow = false;
      if (!at) continue;
      const many = new THREE.InstancedMesh(geo, mat, at.length);
      at.forEach((m, i) => many.setMatrixAt(i, m));
      many.name = name; many.castShadow = true;
      group.remove(o); group.add(many);
    }
    // coronetSolid's balls stand up to 0.083 over its flat top, so its top is set lower by that.
    const [y0, y1] = lay.crest, crest = coronetSolid({ h: y1 - y0, z0: D.dialZ - 0.02, z1: D.markerTop - 0.085 });
    add(xform(crest, { t: [0, (y0 + y1) / 2, 0] }), first ? F.gold : relief(F.gold, { room: CREST_ROOM, share: 0.75, name: 'coronet' }), 'coronet', true).receiveShadow = false;

    if (face.finish === 'pearl') {
      // [R] 126234-0019: on mother-of-pearl the window stands in a low frame of the case's metal
      const box = (hx, hy) => [[D.dateX - hx, -hy], [D.dateX + hx, -hy], [D.dateX + hx, hy], [D.dateX - hx, hy]];
      const a = box(D.dateInX + 0.1, D.dateInY + 0.1), b = box(D.dateHalfX + 0.08, D.dateHalfY + 0.08);
      const sides = [0, 1, 2, 3].map((i) => bevelPlate([b[i], b[(i + 1) % 4], a[(i + 1) % 4], a[i]], D.dialZ - 0.02, D.dialZ + 0.13, 0.07));
      add(merge(sides), F.gold, 'date frame', true).receiveShadow = false;
    }

    const page = document.createElement('canvas');
    page.width = 1056; page.height = 704;
    const dates = texture(page, true), disc = add(new THREE.PlaneGeometry(DISC.w, DISC.h), new THREE.MeshStandardMaterial({ map: dates, roughness: 0.75, metalness: 0 }), 'date disc');
    disc.position.set(D.dateX, 0, DISC_Z);
    disc.userData.plainBeside = DISC.ground;

    const wall = mirrorsDial(F.rehaut.clone(), plan, ground);
    wall.roughness = 1;
    wall.roughnessMap = wall.bumpMap = texture(engraving());
    wall.bumpScale = 0.3;
    add(rehautGeometry(), wall, 'rehaut');
    const pale = F.rehaut.clone();          // satin and pale, 190 to 210 on F
    pale.metalness = 0.5; pale.roughness = 0.45; pale.color.set(0xb4b8bc);
    add(ledgeGeometry(), pale, 'ledge').userData.noLens = true;   // it meets the top of the rehaut, which lens.js leaves where it is

    let day = 0;
    const tick = (date) => {
      if (date.getDate() === day) return;
      day = date.getDate();
      paintDate(page, day);
      dates.needsUpdate = true;
    };
    tick(new Date());

    let triangles = 0, top = -Infinity;
    group.traverse((o) => { if (o.geometry) triangles += (o.geometry.index || o.geometry.attributes.position).count / 3; });
    for (const o of group.children) if (/marker|coronet/.test(o.name)) { o.geometry.computeBoundingBox(); top = Math.max(top, o.geometry.boundingBox.max.z); }
    report.dial = { face: (model && model.dial) || 'white', triangles, meshes: group.children.length, paintMs: Math.round(painted), ms: Math.round(performance.now() - began), minuteMarks: MARKS.length, top: +top.toFixed(3) };
    if (MARKS.length !== 46) report.warnings.push(`dial: ${MARKS.length} minute marks, not 46`);
    if (top > D.hourZ - 0.25 + 1e-6) report.warnings.push(`dial: the markers reach ${top.toFixed(3)}, too near the hour hand`);
    return { group, tick };
  }

  return { buildDial };
};
