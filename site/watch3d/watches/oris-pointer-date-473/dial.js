// The dial: a brushed flange, the matte lagoon blue face, white print, twelve lume wedges in the minute rail and eleven
// thick printed hour figures. Everything on the face is real geometry, print included (0.022 high), so no edge blurs close up;
// the only texture is a tile of fine grain.
//
// Letterforms are this file's own outlines. The hour figures were measured on the maker's picture turned straight (each lies
// within 0.01 to 0.02 mm of the printed edge there, 0.04 at worst), and the small lettering and the dates, a rounded geometric face of one
// stroke width with rounded ends, are drawn as the middle lines of strokes. Jost was set beside them and is visibly off: square
// ends, sharp points on W, N and A, another bar on the G, a slanted flag on the 1. All in mm. The lettering is fitted where it
// stands, so dims.js's sizes for BIG CROWN, 5 DAYS, the dates' height and SWISS MADE's height are not read here.
// Shortcuts: many small letters are several strokes laid over each other at one height, not one outline; the hour figures'
// tops are flat, where the real lume is very slightly uneven.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, gridGeo, lathe, merge, polyArea, rng, xform } from '../../kit/geo.js';
import { studioLight } from './finish.js';
import { D, dialAt, dateAngle, dateFlipped, NUMERALS } from './dims.js';
import { orisAt } from './emblem.js';

const FRAME = D.triFrame.map(w => w / 2), LUME = D.triLume.map(w => w / 2);   // a wedge is a white printed frame with the lume lying in it
const INK = 0.022, INK_EDGE = 0.012;            // [E] height of the print over the face, and its rounded edge
const RISE = 0.1, SOFT = 0.055;                 // [E] height of the hour figures and the rounding of their top edge
const WEDGE_RISE = 0.055;                       // [E]
const GRAIN = 3.2, SEGS = 240;                  // mm a tile of the grain covers; steps round the dial

// ------------------------------------------------------------------------------------------------------------- outlines
/** A path of points [x, y] and curves [x1, y1, x2, y2, x, y] as points, n to a curve. One more number after either is stroke()'s cut. */
export function trace(cmd, n = 16) {
  const P = [];
  for (const c of cmd) {
    if (c.length < 6) { P.push(c); continue; }
    const [x1, y1, x2, y2, x3, y3] = c, [x0, y0] = P[P.length - 1];
    for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t; P.push([a * x0 + b * x1 + d * x2 + e * x3, a * y0 + b * y1 + d * y2 + e * y3]); }
    if (c.length > 6) P[P.length - 1].push(c[6]);
  }
  return P;
}
const oval = (cx, cy, rx, ry, kx = 0.5523, ky = kx) => [[cx + rx, cy], [cx + rx, cy + ky * ry, cx + kx * rx, cy + ry, cx, cy + ry], [cx - kx * rx, cy + ry, cx - rx, cy + ky * ry, cx - rx, cy],
  [cx - rx, cy - ky * ry, cx - kx * rx, cy - ry, cx, cy - ry], [cx + kx * rx, cy - ry, cx + rx, cy - ky * ry, cx + rx, cy]];

/** A closed outline, anticlockwise (or clockwise), without repeated points. */
function wound(poly, ccw = true) {
  const out = [];
  for (const p of poly) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4) out.push(p); }
  if (Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= 1e-4) out.pop();
  if ((polyArea(out) > 0) !== ccw) out.reverse();
  return out;
}
/** Rounds the corners of an outline: outward ones by r (rSharp where it turns by more than 100 degrees), inward ones by rIn. Curves already smooth are left alone. */
export function soften(poly, r, rIn = r, steps = 5, rSharp = r) {
  const P = wound(poly), n = P.length, turn = [], corner = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], p = P[i], b = P[(i + 1) % n], ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
    turn.push(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)); if (Math.abs(turn[i]) > 22 * DEG) corner.push(i);
  }
  if (!corner.length) return P;
  // the line between two corners, cut back at both ends to where the rounding starts
  const m = corner.length, runs = corner.map((c, k) => { const e = corner[(k + 1) % m], R = [P[c]]; for (let i = (c + 1) % n; ; i = (i + 1) % n) { R.push(P[i]); if (i === e) break; } return R; });
  const length = (R) => { let l = 0; for (let i = 1; i < R.length; i++) l += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); return l; };
  const back = corner.map((c, k) => { const t = Math.abs(turn[c]), want = (turn[c] < 0 ? rIn : t > 100 * DEG ? rSharp : r) * Math.tan(Math.min(t, 150 * DEG) / 2); return Math.min(want, 0.46 * length(runs[k]), 0.46 * length(runs[(k + m - 1) % m])); });
  const trim = (R, d) => { let i = 1; for (; i < R.length - 1; i++) { const l = Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); if (l > d) break; d -= l; } const a = R[i - 1], b = R[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = d / l; return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ...R.slice(i)]; };
  const cut = runs.map((R, k) => trim(trim(R, back[k]).reverse(), back[(k + 1) % m]).reverse());
  const out = [];
  corner.forEach((c, k) => {
    const from = cut[(k + m - 1) % m], a = from[from.length - 1], b = cut[k][0], p = P[c], t = Math.abs(turn[c]), h = back[k] > 1e-6 ? (4 / 3) * Math.tan(t / 4) / Math.tan(t / 2) : 0;
    const q = trace([a, [a[0] + (p[0] - a[0]) * h, a[1] + (p[1] - a[1]) * h, b[0] + (p[0] - b[0]) * h, b[1] + (p[1] - b[1]) * h, ...b]], steps);
    out.push(...q, ...cut[k].slice(1, -1));
  });
  return wound(out);
}
/**
 * A stroke w wide along a middle line, as { outer, holes }: its ends cut square with rounded corners; a closed line makes a ring.
 * Where the line turns sharply its sides meet in a point; a point [x, y, cut] cuts that off flat, cut widths out from the line.
 */
function stroke(line, w) {
  let L = trace(line, 12); const n0 = L.length, shut = Math.hypot(L[0][0] - L[n0 - 1][0], L[0][1] - L[n0 - 1][1]) < 1e-6; if (shut) L = L.slice(0, -1);
  const n = L.length, side = [[], []];
  L.forEach((p, i) => {
    const a = shut || i ? L[(i + n - 1) % n] : null, b = shut || i < n - 1 ? L[(i + 1) % n] : null, unit = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; };
    const d = a ? unit(a, p) : unit(p, b), e = b ? unit(p, b) : d, turn = Math.atan2(d[0] * e[1] - d[1] * e[0], d[0] * e[0] + d[1] * e[1]), half = turn / 2;
    const m = [-(d[1] + e[1]), d[0] + e[0]], l = Math.hypot(...m) || 1, reach = w / 2 / Math.cos(half);    // the way the two sides meet, and how far out
    [1, -1].forEach((k, j) => {
      const out = [k * m[0] / l, k * m[1] / l], cut = (p[2] ?? 9) * w;
      if (k * turn > 0 || reach <= cut) { side[j].push([p[0] + out[0] * reach, p[1] + out[1] * reach]); return; }
      const wide = (reach - cut) / Math.tan(Math.abs(half)) * Math.sign(k), x = m[1] / l, y = -m[0] / l;             // the point's end, cut across
      for (const q of [-1, 1]) side[j].push([p[0] + out[0] * cut + q * Math.abs(wide) * x, p[1] + out[1] * cut + q * Math.abs(wide) * y]);
    });
  });
  const [left, right] = side;
  if (!shut) return { outer: soften([...right, ...left.reverse()], w * 0.3, w * 0.1, 4, w * 0.14), holes: [] };
  return Math.abs(polyArea(left)) > Math.abs(polyArea(right)) ? { outer: wound(left), holes: [wound(right)] } : { outer: wound(right), holes: [wound(left)] };
}
const moved = (shape, at) => ({ outer: shape.outer.map(at), holes: shape.holes.map(h => h.map(at)) });

// ---------------------------------------------------------------------------------------------------------- hour figures
// Centred as NUMERALS centres them. first: the outline; the rest: its holes.
// Flat figures read 2.49 to 2.51 tall and round ones up to 2.65 (D.numeralH 2.46, and 0.05 more each way).
const TWO = [[[-0.955, -1.284], [0.96, -1.284], [0.96, -0.711], [-0.143, -0.711], [-0.143, -0.62], [0.03, -0.505, 0.38, -0.41, 0.61, -0.24], [0.81, -0.095, 0.967, 0.11, 0.967, 0.45],
  [0.967, 0.93, 0.6, 1.278, 0.03, 1.278], [-0.54, 1.278, -0.942, 0.9, -0.942, 0.393], [-0.942, 0.26, -0.91, 0.14, -0.84, 0.05], [-0.313, 0.239], [-0.36, 0.47, -0.25, 0.689, 0.015, 0.689],
  [0.19, 0.689, 0.318, 0.56, 0.318, 0.392], [0.318, 0.235, 0.18, 0.136, -0.1, 0.01], [-0.67, -0.246, -0.955, -0.6, -0.955, -1.284]]];
const FIGURE = {
  1: [[[-0.312, 1.236], [-0.312, -1.254], [0.312, -1.254], [0.312, 1.236]]],
  2: TWO,
  3: [[[-0.431, 0.442], [-0.345, 0.61, -0.19, 0.719, 0.01, 0.719], [0.17, 0.719, 0.282, 0.62, 0.282, 0.478], [0.282, 0.33, 0.17, 0.252, 0.02, 0.25], [-0.177, 0.236], [-0.177, -0.228], [0, -0.228],
    [0.18, -0.228, 0.304, -0.33, 0.304, -0.492], [0.304, -0.64, 0.18, -0.738, 0, -0.738], [-0.2, -0.738, -0.36, -0.62, -0.444, -0.437], [-0.942, -0.632], [-0.8, -1.06, -0.45, -1.327, 0, -1.327],
    [0.57, -1.327, 0.962, -1.0, 0.962, -0.545], [0.962, -0.28, 0.86, -0.09, 0.676, 0.04], [0.84, 0.15, 0.933, 0.34, 0.933, 0.57], [0.933, 1.0, 0.55, 1.308, 0.002, 1.308], [-0.45, 1.308, -0.8, 1.05, -0.928, 0.626]]],
  4: [[[-0.022, 1.256], [-1.003, -0.4], [-1.003, -0.86], [0.187, -0.86], [0.187, -1.247], [0.81, -1.247], [0.81, -0.86], [1.043, -0.86], [1.043, -0.321], [0.81, -0.321], [0.81, 1.256]],
    [[0.17, 0.4], [0.17, -0.311], [-0.2, -0.311], [-0.262, -0.222], [0.088, 0.4]]],
  5: [[[-0.908, 1.269], [-0.908, -0.103], [-0.409, -0.231], [-0.32, -0.135, -0.2, -0.085, -0.05, -0.085], [0.16, -0.085, 0.318, -0.205, 0.318, -0.394], [0.318, -0.58, 0.16, -0.708, -0.07, -0.708],
    [-0.24, -0.708, -0.37, -0.63, -0.448, -0.48], [-0.946, -0.692], [-0.82, -1.07, -0.48, -1.302, -0.03, -1.302], [0.55, -1.302, 0.964, -0.93, 0.964, -0.39], [0.964, 0.13, 0.57, 0.48, 0.01, 0.48],
    [-0.1, 0.48, -0.2, 0.472, -0.292, 0.45], [-0.292, 0.711], [0.85, 0.711], [0.85, 1.269]]],
  7: [[[-0.914, 1.235], [-0.914, 0.652], [0.229, 0.652], [-0.61, -1.272], [0.101, -1.272], [0.842, 0.582], [0.9, 0.72, 0.925, 0.85, 0.925, 1.0], [0.925, 1.235]]],
  8: [[[0.005, 1.318], [-0.55, 1.318, -0.948, 1.0, -0.948, 0.565], [-0.948, 0.35, -0.85, 0.16, -0.672, 0.034], [-0.875, -0.09, -0.989, -0.28, -0.989, -0.515], [-0.989, -1.0, -0.59, -1.334, 0.005, -1.334],
    [0.6, -1.334, 1.003, -1.0, 1.003, -0.51], [1.003, -0.28, 0.89, -0.09, 0.686, 0.036], [0.86, 0.16, 0.95, 0.36, 0.95, 0.575], [0.95, 1.0, 0.55, 1.318, 0.005, 1.318]],
  oval(0.014, 0.53, 0.313, 0.254), oval(0.013, -0.517, 0.355, 0.289)],
  9: [[[0.01, 1.268], [-0.56, 1.268, -0.969, 0.87, -0.969, 0.35], [-0.969, -0.2, -0.56, -0.565, 0.02, -0.56], [0.045, -0.612], [-0.452, -1.278], [0.314, -1.278], [0.705, -0.604], [0.88, -0.3, 0.989, -0.03, 0.989, 0.34],
    [0.989, 0.87, 0.58, 1.268, 0.01, 1.268]], oval(0.01, 0.352, 0.364, 0.35)],
  0: [oval(-0.013, 0, 1.057, 1.32, 0.56, 0.58), oval(-0.002, -0.003, 0.384, 0.725, 0.72, 0.62)],
};
const barAt = (cx, cy, w) => ({ glyph: [[[-w / 2, 1.25], [-w / 2, -1.25], [w / 2, -1.25], [w / 2, 1.25]]], at: [cx, cy] });
// A two-figure hour is a bar 0.6 wide and a second figure.
const HOUR = {
  10: [barAt(-1.184, -0.007, 0.59), { glyph: FIGURE[0], at: [0.48, 0] }],
  11: [barAt(-0.502, -0.007, 0.6), barAt(0.502, -0.007, 0.6)],
  12: [barAt(-1.1, -0.037, 0.595), { glyph: TWO, at: [0.49, 0] }],
};

// ------------------------------------------------------------------------------------------------------- small lettering
// Middle lines of strokes; a stroke is [width, path]. The lines of text are placed as measured, so the spacing is the dial's.
const ends = (w, ...lines) => lines.map(l => [w, l]);
const BIG_CROWN = [
  ...ends(0.185, [[-2.668, 3.925], [-2.668, 4.572]], [[-2.013, 3.925], [-2.013, 4.572]], [[-0.085, 3.925], [-0.085, 4.572]], [[2.262, 3.925], [2.262, 4.572]], [[2.682, 3.925], [2.682, 4.572]]),
  // B
  ...ends(0.15, [[-2.7, 4.501], [-2.44, 4.501], [-2.345, 4.501, -2.297, 4.45, -2.297, 4.38], [-2.297, 4.31, -2.345, 4.262, -2.44, 4.262], [-2.7, 4.262]],
    [[-2.7, 4.262], [-2.42, 4.262], [-2.32, 4.262, -2.262, 4.205, -2.262, 4.13], [-2.262, 4.05, -2.32, 3.996, -2.42, 3.996], [-2.7, 3.996]]),
  // G, C, O
  ...ends(0.18, [[-1.3, 4.427], [-1.345, 4.475, -1.42, 4.501, -1.51, 4.501], [-1.665, 4.501, -1.768, 4.39, -1.768, 4.247], [-1.768, 4.1, -1.665, 3.993, -1.51, 3.993], [-1.4, 3.993, -1.315, 4.03, -1.287, 4.095], [-1.287, 4.227], [-1.535, 4.227]],
    [[-0.262, 4.445], [-0.33, 4.49, -0.42, 4.511, -0.52, 4.511], [-0.675, 4.511, -0.785, 4.395, -0.785, 4.248], [-0.785, 4.1, -0.675, 3.985, -0.52, 3.985], [-0.42, 3.985, -0.33, 4.006, -0.262, 4.055]],
    [[0.805, 4.51], [0.65, 4.51, 0.54, 4.395, 0.54, 4.243], [0.54, 4.091, 0.65, 3.976, 0.805, 3.976], [0.96, 3.976, 1.07, 4.091, 1.07, 4.243], [1.07, 4.395, 0.96, 4.51, 0.805, 4.51]]),
  // R
  ...ends(0.155, [[-0.12, 4.498], [0.16, 4.498], [0.26, 4.498, 0.315, 4.44, 0.315, 4.355], [0.315, 4.27, 0.26, 4.208, 0.16, 4.208], [-0.12, 4.208]]), ...ends(0.185, [[0.12, 4.25], [0.363, 3.918]]),
  // W, N
  ...ends(0.18, [[1.232, 4.568], [1.434, 3.985, 0.36], [1.638, 4.505, 0.36], [1.842, 3.985, 0.36], [2.043, 4.568]], [[2.25, 4.53], [2.694, 3.968]]),
];
const FIVE_DAYS = [
  ...ends(0.133, [[-1.13, 3.362], [-1.452, 3.362], [-1.458, 3.08]], [[0.0, 2.955], [0.392, 2.955]]),
  ...ends(0.14, [[-1.46, 3.147], [-1.36, 3.147], [-1.24, 3.147, -1.162, 3.09, -1.162, 2.995], [-1.162, 2.905, -1.23, 2.845, -1.325, 2.845], [-1.4, 2.845, -1.46, 2.865, -1.512, 2.905]],
    [[-0.7, 3.352], [-0.5, 3.352], [-0.325, 3.352, -0.212, 3.26, -0.212, 3.11], [-0.212, 2.96, -0.325, 2.868, -0.5, 2.868], [-0.7, 2.868]],
    [[1.5, 3.315], [1.45, 3.35, 1.385, 3.37, 1.31, 3.37], [1.21, 3.37, 1.155, 3.315, 1.155, 3.245], [1.155, 3.15, 1.24, 3.135, 1.33, 3.1], [1.43, 3.063, 1.5, 3.045, 1.5, 2.96], [1.5, 2.885, 1.425, 2.845, 1.325, 2.845], [1.24, 2.845, 1.165, 2.865, 1.105, 2.91]]),
  ...ends(0.153, [[-0.665, 2.8], [-0.665, 3.42]], [[-0.075, 2.8], [0.196, 3.365, 0.36], [0.467, 2.8]], [[0.505, 3.415], [0.77, 3.1]], [[1.018, 3.415], [0.752, 3.1]], [[0.761, 2.8], [0.761, 3.15]]),
];
const S = [[0.17, 0.19], [0.12, 0.235, 0.06, 0.255, -0.01, 0.255], [-0.105, 0.255, -0.165, 0.21, -0.165, 0.14], [-0.165, 0.045, -0.07, 0.02, 0.01, -0.01], [0.1, -0.044, 0.16, -0.075, 0.16, -0.145], [0.16, -0.215, 0.095, -0.255, 0, -0.255], [-0.08, -0.255, -0.15, -0.23, -0.205, -0.18]];
const LETTER = {
  S: [S], I: [[[0, -0.3], [0, 0.3]]],
  W: [[[-0.39, 0.295], [-0.182, -0.262, 0.4], [0, 0.262, 0.4], [0.182, -0.262, 0.4], [0.39, 0.295]]],
  M: [[[-0.24, -0.3], [-0.24, 0.3]], [[-0.25, 0.275], [0, -0.055, 0.45], [0.25, 0.275]], [[0.24, -0.3], [0.24, 0.3]]],
  A: [[[-0.262, -0.3], [0, 0.262, 0.4], [0.262, -0.3]], [[-0.195, -0.125], [0.195, -0.125]]],
  D: [[[-0.215, -0.3], [-0.215, 0.3]], [[-0.25, 0.25], [-0.02, 0.25], [0.12, 0.25, 0.215, 0.15, 0.215, 0], [0.215, -0.15, 0.12, -0.25, -0.02, -0.25], [-0.25, -0.25]]],
  E: [[[-0.187, -0.3], [-0.187, 0.3]], [[-0.22, 0.25], [0.187, 0.25]], [[-0.22, 0.01], [0.15, 0.01]], [[-0.22, -0.25], [0.19, -0.25]]],
};
// each letter's middle along the arc, from the middle of its word
const SWISS = [['S', -1.07], ['W', -0.375], ['I', 0.2], ['S', 0.575], ['S', 1.09]], MADE = [['M', -0.94], ['A', -0.255], ['D', 0.405], ['E', 1.03]];
const DIGIT = {
  0: [[[0, 0.473], [-0.19, 0.473, -0.3, 0.27, -0.3, 0.008], [-0.3, -0.255, -0.19, -0.457, 0, -0.457], [0.19, -0.457, 0.3, -0.255, 0.3, 0.008], [0.3, 0.27, 0.19, 0.473, 0, 0.473]]],
  1: [[[0, -0.51], [0, 0.518]], [[-0.198, 0.428], [-0.14, 0.45, -0.08, 0.455, 0.02, 0.455]]],
  2: [[[-0.302, 0.195], [-0.28, 0.385, -0.15, 0.481, 0, 0.481], [0.145, 0.481, 0.245, 0.375, 0.245, 0.245], [0.245, 0.05, 0.06, -0.07, -0.266, -0.443, 0.75], [0.312, -0.443]]],
  3: [[[-0.247, 0.285], [-0.2, 0.41, -0.11, 0.481, 0.005, 0.481], [0.13, 0.481, 0.23, 0.395, 0.23, 0.265], [0.23, 0.14, 0.13, 0.058, -0.045, 0.058]],
    [[-0.045, 0.058], [0.17, 0.058, 0.295, -0.055, 0.295, -0.2], [0.295, -0.35, 0.17, -0.457, 0.01, -0.457], [-0.14, -0.457, -0.25, -0.36, -0.278, -0.212]]],
  4: [[[0.168, -0.51], [0.168, 0.43, 0.7], [-0.1, 0.0525]], [[0.03, 0.2356], [-0.292, -0.218, 0.6], [0.33, -0.218]]],
  5: [[[0.32, 0.45], [-0.087, 0.45], [-0.158, 0.025]], [[-0.16, 0.055], [-0.11, 0.09, -0.06, 0.1, -0.02, 0.1], [0.15, 0.1, 0.275, -0.02, 0.275, -0.185], [0.275, -0.355, 0.14, -0.475, -0.025, -0.475], [-0.15, -0.475, -0.25, -0.4, -0.278, -0.26]]],
  6: [[[0, 0.035], [-0.143, 0.035, -0.257, -0.078, -0.257, -0.22], [-0.257, -0.362, -0.143, -0.475, 0, -0.475], [0.143, -0.475, 0.257, -0.362, 0.257, -0.22], [0.257, -0.078, 0.143, 0.035, 0, 0.035]], [[0.142, 0.5], [-0.222, -0.09]]],
  7: [[[-0.313, 0.448], [0.262, 0.448, 0.75], [-0.245, -0.525]]],
  8: [[[0, 0.448], [-0.13, 0.448, -0.232, 0.355, -0.232, 0.24], [-0.232, 0.125, -0.13, 0.033, 0, 0.033], [0.13, 0.033, 0.232, 0.125, 0.232, 0.24], [0.232, 0.355, 0.13, 0.448, 0, 0.448]],
    [[0, 0.033], [-0.156, 0.033, -0.282, -0.08, -0.282, -0.222], [-0.282, -0.365, -0.156, -0.478, 0, -0.478], [0.156, -0.478, 0.282, -0.365, 0.282, -0.222], [0.282, -0.08, 0.156, 0.033, 0, 0.033]]],
};
DIGIT[9] = DIGIT[6].map(line => line.map(p => p.map(v => -v)));      // the same figure turned over
// Middle of the tens and the ones of a pair, by the tens figure; a pair with a 1 stands closer or wider as measured.
const PAIR = (t, o) => (t === 1 ? (o === 1 ? [-0.32, 0.39] : [-0.47, 0.21]) : t === 2 ? (o === 1 ? [-0.27, 0.47] : [-0.4, 0.38]) : o === 1 ? [-0.3, 0.46] : [-0.43, 0.36]);
const DATE_W = 0.128, SWISS_W = 0.1;

/** Moves a point set about its own middle to radius r at clock angle deg: tops outward, or to the centre when inward. */
const onDial = (r, deg, inward = false) => { const s = Math.sin(deg * DEG), c = Math.cos(deg * DEG), k = inward ? -1 : 1; return ([x, y]) => [r * s + k * (x * c + y * s), r * c + k * (-x * s + y * c)]; };

/** Every outline on the face, without three.js: the print, the lume wedges and the hour figures, each { outer, holes }. */
export function dialOutlines() {
  const print = [], put = (strokes, w, at) => { for (const line of strokes) print.push(moved(stroke(line, w), at)); };
  for (const [w, line] of [...BIG_CROWN, ...FIVE_DAYS]) print.push(stroke(line, w));
  for (const { outer, holes } of orisAt(D.orisCap, 0, D.orisY)) print.push({ outer: soften(outer, 0.05, 0.025), holes: holes.map(h => soften(h, 0.025, 0.05)) });
  // outward along the foot of the dial: SWISS left of 6, MADE right, both read with their heads to the centre
  for (const [word, mid] of [[SWISS, 180 + D.swissDeg], [MADE, 180 - D.swissDeg]]) for (const [ch, x] of word) put(LETTER[ch], SWISS_W, onDial(D.swissR, mid - x / D.swissR / DEG, true));
  for (let n = 1; n <= 31; n++) {
    const at = onDial(D.dateR, dateAngle(n), dateFlipped(n)), t = Math.floor(n / 10), o = n % 10;
    if (!t) { put(DIGIT[o], DATE_W, at); continue; }
    PAIR(t, o).forEach((x, i) => put(DIGIT[i ? o : t], DATE_W, ([a, b]) => at([a + x, b])));
  }
  // the rail's strokes, a wedge's white frame in place of every fifth; the small seconds' twelve
  const quad = (a, ra, b, rb) => [[-b, rb], [-a, ra], [a, ra], [b, rb]], wedges = [];
  for (let m = 0; m < 60; m++) {
    const at = onDial(0, m * 6), h = D.railStroke / 2;
    if (m % 5) { print.push({ outer: quad(h, D.railR0, h, D.railR1).map(at), holes: [] }); continue; }
    print.push({ outer: quad(FRAME[1], D.railR0, FRAME[0], D.railR1 - 0.03).map(at), holes: [] });
    wedges.push({ outer: soften(quad(LUME[1], D.railR0 + 0.045, LUME[0], D.railR1 - 0.035), 0.04).map(at), holes: [] });
  }
  for (let k = 0; k < 12; k++) { const at = onDial(0, k * 30), h = D.subLine / 2; print.push({ outer: quad(h, D.subR0, h, D.subR1).map(at).map(([x, y]) => [x, y + D.subY]), holes: [] }); }
  const figures = [];
  for (const [h, [cx, cy]] of Object.entries(NUMERALS)) for (const { glyph, at } of HOUR[h] || [{ glyph: FIGURE[h], at: [0, 0] }]) {
    const move = ([x, y]) => [cx + at[0] + x, cy + at[1] + y];
    figures.push({ hour: +h, outer: soften(trace(glyph[0]), 0.06, 0.03).map(move), holes: glyph.slice(1).map(g => soften(trace(g), 0.05, 0.05).map(move)) });
  }
  return { print, wedges, figures };
}

// ------------------------------------------------------------------------------------------------------------- geometry
/**
 * A plate with a rounded top edge and true normals: walls from `foot` up, the edge turned over by `ease`, a flat top `rise` high.
 *   base(x, y)   the surface it lies on, added to every height      floor   how far down the walls of the holes go
 *   lean(x, y)   sideways slope of the top's normal, for a hand whose top is very slightly domed      under   closes it below
 */
export function plate(outer, holes, { foot = -0.01, rise, ease, steps = 3, base = () => 0, floor = foot, lean = null, under = false, tile = 1 }) {
  const P = [], N = [], U = [], I = [], add = (x, y, z, a, b, c) => { P.push(x, y, z + base(x, y)); N.push(a, b, c); U.push(x / tile, y / tile); return P.length / 3 - 1; };
  const wall = (poly, ccw, low) => {
    const L = wound(poly, ccw), n = L.length, rows = [], nor = L.map((p, i) => {
      const a = L[(i + n - 1) % n], b = L[(i + 1) % n]; let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1]; const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); ux /= lu; uy /= lu; vx /= lv; vy /= lv;
      const l = Math.hypot(uy + vy, ux + vx) || 1, x = (uy + vy) / l, y = -(ux + vx) / l; return [x, y, 1 / Math.max(0.5, x * uy - y * ux)];
    });
    const row = (d, z, c, s) => rows.push(L.map((p, i) => {      // in the texture the wall is folded outwards, or the grain would run down it in ribs
      const k = add(p[0] - nor[i][0] * nor[i][2] * d, p[1] - nor[i][1] * nor[i][2] * d, z, nor[i][0] * c, nor[i][1] * c, s); U[k * 2] += nor[i][0] * (rise - z) / tile; U[k * 2 + 1] += nor[i][1] * (rise - z) / tile; return k;
    }));
    row(0, low, 1, 0);
    for (let k = 0; k <= steps; k++) { const f = Math.PI / 2 * k / steps; row(ease * (1 - Math.cos(f)), rise - ease + ease * Math.sin(f), Math.cos(f), Math.sin(f)); }
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(rows[r][i], rows[r][j], rows[r + 1][j], rows[r][i], rows[r + 1][j], rows[r + 1][i]); }
    return { L, top: rows[rows.length - 1].map(k => [P[k * 3], P[k * 3 + 1]]) };
  };
  const v2 = (p) => new THREE.Vector2(p[0], p[1]);
  const cap = (loops, z, up) => {
    const flat = loops.flat(), idx = flat.map(([x, y]) => { const s = up && lean ? lean(x, y) : 0, l = Math.hypot(s, 1); return add(x, y, z, s / l, 0, (up ? 1 : -1) / l); });
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(loops[0].map(v2), loops.slice(1).map(l => l.map(v2)))) {
      const A = flat[a], B = flat[b], C = flat[c], ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      if (ccw === up) I.push(idx[a], idx[b], idx[c]); else I.push(idx[a], idx[c], idx[b]);
    }
  };
  const out = wall(outer, true, foot), cut = holes.map(h => wall(h, false, floor));
  cap([out.top, ...cut.map(h => h.top)], rise, true);
  if (under) cap([out.L], foot, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}
/** A printed circle, line centre r, w wide, lying on a face at height z. */
function circle(r, w, z) {
  const a = r - w / 2, b = r + w / 2, e = INK_EDGE;
  return lathe([[[b, z - 0.01], [b, z + INK - e], [b - e, z + INK]], [[b - e, z + INK], [a + e, z + INK]], [[a + e, z + INK], [a, z + INK - e], [a, z - 0.01]]], { segs: SEGS });
}

/** The matte face's grain: even fine pits over a broader, fainter unevenness, as a tile of slopes. */
function grainMap(aniso, size = 512) {
  const r = rng(4734065), n = size * size, w = (i) => (i + size) % size;
  const noise = (reach) => {
    let a = Float32Array.from({ length: n }, () => r() - 0.5); const k = 2 * reach + 1;
    for (const [dx, dy] of [[1, 0], [0, 1]]) { const b = new Float32Array(n); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let s = 0; for (let q = -reach; q <= reach; q++) s += a[w(y + q * dy) * size + w(x + q * dx)]; b[y * size + x] = s / k; } a = b; }
    return a;
  };
  const fine = noise(1), broad = noise(5), H = (x, y) => { const k = w(y) * size + w(x); return fine[k] * 4 + broad[k] * 3; }, d = new Uint8Array(n * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sx = H(x + 1, y) - H(x - 1, y), sy = H(x, y + 1) - H(x, y - 1), l = Math.hypot(sx, sy, 1), k = (y * size + x) * 4;
    d[k] = 127.5 - 127.5 * sx / l; d[k + 1] = 127.5 - 127.5 * sy / l; d[k + 2] = 127.5 + 127.5 / l; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}

export async function buildDial({ M, F, report }) {
  const group = new THREE.Group(), warn = (text) => report.warnings.push(`dial: ${text}`);
  const add = (geo, mat, name, cast = false) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; group.add(m); return m; };
  const grain = grainMap(M.maxAniso || 8), grained = (mat, k) => { const m = mat.clone(); m.normalMap = grain; m.normalScale = new THREE.Vector2(k, k); return m; };
  const over = (x, y) => dialAt(Math.hypot(x, y)), { print, wedges, figures } = dialOutlines();

  // The face runs 0.15 under the flange's foot. Its colour is F.dial's alone; the grain only tilts the light.
  const radii = [0, 3, 6, 9, 12, D.dialEdgeR, 14.3, 14.6, 14.9, 15.2, 15.5, 15.75, D.dialR, D.dialR + 0.15];
  const ring = (i, j) => { const a = TAU * j / SEGS; return [radii[i] * Math.cos(a), radii[i] * Math.sin(a)]; };
  add(gridGeo(radii.length, SEGS, (i, j, o) => { const [x, y] = ring(i, j); o[0] = x; o[1] = y; o[2] = dialAt(radii[i]); }, (i, j, o) => { const [x, y] = ring(i, j); o[0] = x / GRAIN; o[1] = y / GRAIN; }, { closedJ: true }), studioLight(grained(F.dial, 0.25), 0.65), 'dial face');
  const edge = D.dialR + 0.15;
  add(lathe([[[0, D.dialUnder], [edge, D.dialUnder]], [[edge, D.dialUnder], [edge, dialAt(edge) - 0.005]]], { segs: 96 }), F.dark, 'dial underside');
  // the flange: a steep brushed wall, its grain running round, with a lip out under the crystal
  add(lathe([[[D.flangeR1 + 0.1, D.flangeZ1], [D.flangeR1, D.flangeZ1]], [[D.flangeR1, D.flangeZ1], [D.flangeR0, dialAt(D.flangeR0) - 0.1]]], { segs: SEGS }), M.brushed, 'dial flange', true);

  const ink = { rise: INK, ease: INK_EDGE, steps: 1, base: over };
  add(merge([
    ...print.map(({ outer, holes }) => plate(outer, holes, ink)),
    ...[D.railR0, D.railR1].map(r => circle(r, D.railLine, dialAt(r))),
    ...[D.subR0, D.subR1].map(r => xform(circle(r, D.subLine, D.dialZ), { t: [0, D.subY, 0] })),
  ]), F.print, 'dial print');
  add(merge(wedges.map(({ outer }) => plate(outer, [], { rise: WEDGE_RISE, ease: 0.03, base: over, tile: GRAIN }))), grained(F.wedge, 0.35), 'dial wedges');
  add(merge(figures.map(({ outer, holes }) => plate(outer, holes, { rise: RISE, ease: SOFT, steps: 4, base: over, tile: GRAIN }))), grained(F.numeral, 0.2), 'dial hour figures', true);

  // ---- checks
  let count = 0; group.traverse(o => { if (o.isMesh) count += o.geometry.index.count / 3; });
  if (count > 160000) warn(`${count} triangles, over the 160,000 allowed`);
  for (const f of figures) {
    const ys = f.outer.map(p => p[1]), rs = f.outer.map(p => Math.hypot(p[0], p[1])), tall = Math.max(...ys) - Math.min(...ys);
    if (Math.abs(tall - D.numeralH) > 0.22) warn(`a figure of hour ${f.hour} is ${tall.toFixed(2)} tall, not about ${D.numeralH}`);
    if (Math.max(...rs) > D.railR0 - 0.15) warn(`hour ${f.hour} touches the minute rail`);
  }
  if (new Set(figures.map(f => f.hour)).size !== 11 || wedges.length !== 12) warn('an hour figure or a wedge is missing');
  for (const { outer } of print) for (const p of outer) if (Math.hypot(p[0], p[1]) > D.dialR - 0.1) { warn('print runs off the face'); break; }
  if (D.dialZ + RISE > D.secZ - 0.05) warn('the hour figures reach the hands');
  report.dial = { triangles: count, print: print.length };
  return { group };
}
