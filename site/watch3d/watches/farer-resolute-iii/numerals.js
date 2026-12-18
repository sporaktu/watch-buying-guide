// The twelve applied numerals, 1 to 12, all upright: Farer's "Lumicast" blocks. Each is a solid block of pale
// ice-blue lume standing on the dial, with its top face printed matt black a little inside the block's edge; so by day
// a black numeral shows a fine pale rim and pale walls, and in the dark only the rim and the walls glow.
// Every figure's black face is an outline traced from the front picture (research file, "front"), and its block is
// that outline grown by RIM. The 10, 11 and 12 are two blocks each.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, polyArea } from '../../kit/geo.js';
import { D } from './dims.js';

const RIM = 0.11;          // the block stands out this far all round its black face (3 px on the picture) [E]
const CAP_LIFT = 0.025;    // the black face is this far over the block's top, so the two never shimmer
const CAP_FOOT = 0.01;     // ...and its upright edge starts this far down inside the block
const EDGE = 0.05;         // radius of the block's rounded top edge [E]
const EDGE_ROWS = 3;       // strips across that rounded edge
const SINK = 0.02;         // how far the block's foot goes into the dial, so that no light shows under it
const STEP = 0.05;         // longest step along a curve, mm
const FLAT = 0.0015;       // a point nearer than this to the line between its neighbours is left out
// Corner radii [E]: the end of a stroke and an inside corner where two strokes meet, on the black face and on the block.
const CAP_END = 0.035, CAP_NOTCH = 0.05, BLOCK_END = 0.08, BLOCK_NOTCH = 0.025;
const TRACK_CLEAR = 0.15;  // a block must stop this far short of the minute track
const HOUR_SWEEP = 9.5;    // the hour hand's length from its pivot, as measured on the picture (dims.js's hourLen
                           // said 9.8 when this was written); it passes lower than the blocks' tops...
const HAND_CLEAR = 0.1;    // ...so a block must stay this far outside its sweep
const RIM_LEAST = 0.05;    // the least pale rim allowed anywhere round a black face

// The black faces, mm, each about the middle of its own box, traced from the picture at 25.77 px/mm. A figure is a
// list of outlines: the first is its outside, the rest its counters. Every outline is listed anticlockwise as points
// [x, y, kind]: kind 0 is a point on a smooth curve, 1 a sharp corner at the end of a stroke, 2 a sharp inside corner
// where two strokes meet. The 1 is the one at one o'clock, the 2 the one in the 12 (the 2 at two o'clock is under the
// minute hand in the picture), the 0 the one in the 10.
const FIGURES = {
  1: [[
    [-0.517, 1.317, 1], [-0.517, 0.829, 1], [0.02, 1.06, 2], [0.02, -1.72, 1], [0.507, -1.699, 1], [0.507, 1.714, 1],
    [0.285, 1.715, 0], [-0.036, 1.603, 0], [-0.339, 1.432, 0],
  ]],
  2: [[
    [-1.009, 1.006, 1], [-0.828, 0.914, 0], [-0.791, 0.9, 0], [-0.611, 0.838, 1], [-0.5, 1.018, 0],
    [-0.296, 1.203, 0], [-0.041, 1.275, 0], [0.224, 1.209, 0], [0.425, 1.023, 0], [0.52, 0.777, 0],
    [0.489, 0.508, 0], [0.38, 0.265, 0], [0.215, 0.042, 0], [0.033, -0.17, 0], [-0.144, -0.372, 0],
    [-0.326, -0.583, 0], [-0.513, -0.791, 0], [-0.692, -0.992, 0], [-0.877, -1.202, 0], [-1.011, -1.357, 1],
    [-1.011, -1.727, 1], [-0.804, -1.721, 0], [-0.535, -1.72, 0], [-0.266, -1.719, 0], [-0.007, -1.719, 0],
    [0.257, -1.725, 0], [0.526, -1.721, 0], [0.795, -1.72, 0], [1.001, -1.713, 1], [1.001, -1.249, 1],
    [-0.263, -1.249, 2], [-0.098, -1.041, 0], [0.075, -0.835, 0], [0.261, -0.626, 0], [0.437, -0.422, 0],
    [0.613, -0.22, 0], [0.779, -0.01, 0], [0.912, 0.234, 0], [0.996, 0.488, 0], [1.015, 0.756, 0], [0.977, 1.03, 0],
    [0.853, 1.266, 0], [0.679, 1.469, 0], [0.458, 1.618, 0], [0.2, 1.715, 0], [-0.065, 1.736, 0], [-0.332, 1.714, 0],
    [-0.579, 1.608, 0], [-0.79, 1.428, 0], [-0.932, 1.201, 0],
  ]],
  3: [[
    [-0.982, 1.725, 1], [-0.982, 1.275, 1], [0.184, 1.275, 2], [-0.522, 0.406, 1], [-0.522, 0.13, 1],
    [-0.307, 0.141, 0], [-0.028, 0.133, 0], [0.223, 0.045, 0], [0.438, -0.132, 0], [0.571, -0.372, 0],
    [0.601, -0.637, 0], [0.517, -0.897, 0], [0.35, -1.106, 0], [0.11, -1.241, 0], [-0.161, -1.284, 0],
    [-0.422, -1.231, 0], [-0.656, -1.084, 0], [-0.791, -0.938, 1], [-1.14, -1.178, 1], [-1.012, -1.353, 0],
    [-0.809, -1.542, 0], [-0.552, -1.668, 0], [-0.283, -1.735, 0], [0.004, -1.745, 0], [0.277, -1.696, 0],
    [0.541, -1.588, 0], [0.763, -1.42, 0], [0.937, -1.192, 0], [1.048, -0.939, 0], [1.096, -0.654, 0],
    [1.069, -0.377, 0], [0.991, -0.103, 0], [0.847, 0.132, 0], [0.639, 0.332, 0], [0.403, 0.481, 0],
    [0.206, 0.58, 2], [0.355, 0.755, 0], [0.567, 0.994, 0], [0.785, 1.238, 0], [0.934, 1.509, 0], [0.962, 1.727, 1],
    [0.735, 1.732, 0], [0.436, 1.747, 0], [0.138, 1.732, 0], [-0.171, 1.732, 0], [-0.471, 1.731, 0],
    [-0.771, 1.726, 0],
  ]],
  4: [[
    [0.47, 1.681, 1], [0.346, 1.545, 0], [0.171, 1.33, 0], [-0.002, 1.111, 0], [-0.167, 0.887, 0],
    [-0.337, 0.668, 0], [-0.51, 0.448, 0], [-0.683, 0.228, 0], [-0.854, 0.009, 0], [-1.029, -0.208, 0],
    [-1.198, -0.429, 0], [-1.294, -0.684, 0], [-1.293, -0.887, 1], [0.325, -0.887, 2], [0.325, -1.694, 1],
    [0.779, -1.694, 1], [0.779, -0.895, 2], [1.29, -0.858, 1], [1.29, -0.437, 1], [0.786, -0.437, 2],
    [0.781, -0.221, 0], [0.779, 0.068, 0], [0.774, 0.347, 0], [0.778, 0.635, 0], [0.78, 0.915, 0], [0.778, 1.194, 0],
    [0.77, 1.483, 0], [0.755, 1.699, 1],
  ], [
    [-0.597, -0.43, 2], [0.321, -0.43, 2], [0.321, 0.744, 2], [0.13, 0.523, 0], [-0.074, 0.278, 0],
    [-0.27, 0.027, 0], [-0.462, -0.227, 0],
  ]],
  5: [[
    [-0.679, 1.664, 1], [-0.735, 1.46, 0], [-0.779, 1.144, 0], [-0.821, 0.838, 0], [-0.871, 0.535, 0],
    [-0.91, 0.219, 0], [-0.935, 0.002, 1], [-0.635, -0.022, 1], [-0.418, 0.081, 0], [-0.158, 0.139, 0],
    [0.105, 0.097, 0], [0.328, -0.046, 0], [0.493, -0.253, 0], [0.554, -0.513, 0], [0.514, -0.764, 0],
    [0.388, -0.998, 0], [0.181, -1.163, 0], [-0.077, -1.234, 0], [-0.341, -1.208, 0], [-0.573, -1.079, 0],
    [-0.748, -0.951, 1], [-1.056, -1.218, 1], [-0.912, -1.378, 0], [-0.688, -1.543, 0], [-0.417, -1.641, 0],
    [-0.141, -1.672, 0], [0.137, -1.645, 0], [0.399, -1.559, 0], [0.639, -1.4, 0], [0.822, -1.189, 0],
    [0.948, -0.942, 0], [1.003, -0.671, 0], [1, -0.393, 0], [0.933, -0.113, 0], [0.793, 0.126, 0], [0.603, 0.33, 0],
    [0.364, 0.469, 0], [0.092, 0.558, 0], [-0.184, 0.585, 0], [-0.414, 0.571, 2], [-0.303, 1.227, 2],
    [0.819, 1.227, 1], [0.819, 1.664, 1],
  ]],
  6: [[
    [0.056, 1.729, 1], [-0.061, 1.561, 0], [-0.216, 1.33, 0], [-0.379, 1.091, 0], [-0.53, 0.858, 0],
    [-0.681, 0.628, 0], [-0.848, 0.394, 0], [-0.985, 0.152, 0], [-1.102, -0.097, 0], [-1.187, -0.371, 0],
    [-1.195, -0.65, 0], [-1.146, -0.934, 0], [-1.042, -1.188, 0], [-0.869, -1.404, 0], [-0.64, -1.577, 0],
    [-0.384, -1.68, 0], [-0.113, -1.732, 0], [0.176, -1.722, 0], [0.444, -1.654, 0], [0.689, -1.525, 0],
    [0.908, -1.34, 0], [1.055, -1.104, 0], [1.15, -0.834, 0], [1.187, -0.56, 0], [1.149, -0.285, 0],
    [1.058, -0.012, 0], [0.904, 0.219, 0], [0.686, 0.393, 0], [0.43, 0.525, 0], [0.165, 0.605, 0],
    [-0.044, 0.657, 2], [0.569, 1.729, 1],
  ], [
    [-0.249, 0.11, 0], [-0.479, -0.022, 0], [-0.63, -0.251, 0], [-0.684, -0.513, 0], [-0.648, -0.777, 0],
    [-0.507, -1.014, 0], [-0.297, -1.178, 0], [-0.039, -1.243, 0], [0.226, -1.207, 0], [0.464, -1.064, 0],
    [0.624, -0.853, 0], [0.678, -0.594, 0], [0.632, -0.322, 0], [0.491, -0.097, 0], [0.28, 0.063, 0],
    [0.016, 0.141, 0],
  ]],
  7: [[
    [-1.074, 1.663, 1], [-1.074, 1.188, 1], [0.469, 1.188, 2], [0.361, 0.961, 0], [0.245, 0.72, 0], [0.13, 0.479, 0],
    [0.004, 0.232, 0], [-0.12, -0.005, 0], [-0.237, -0.247, 0], [-0.358, -0.485, 0], [-0.476, -0.725, 0],
    [-0.597, -0.975, 0], [-0.72, -1.213, 0], [-0.839, -1.452, 0], [-0.947, -1.652, 1], [-0.388, -1.652, 1],
    [-0.31, -1.466, 0], [-0.192, -1.226, 0], [-0.067, -0.978, 0], [0.049, -0.737, 0], [0.165, -0.496, 0],
    [0.284, -0.26, 0], [0.412, -0.014, 0], [0.529, 0.225, 0], [0.651, 0.464, 0], [0.767, 0.705, 0],
    [0.885, 0.944, 0], [1.009, 1.193, 0], [1.078, 1.445, 0], [1.081, 1.663, 1],
  ]],
  8: [[
    [-0.661, 0.225, 2], [-0.818, 0.083, 0], [-1.005, -0.123, 0], [-1.113, -0.367, 0], [-1.158, -0.64, 0],
    [-1.125, -0.915, 0], [-1.032, -1.176, 0], [-0.874, -1.392, 0], [-0.655, -1.559, 0], [-0.401, -1.673, 0],
    [-0.13, -1.73, 0], [0.136, -1.737, 0], [0.407, -1.675, 0], [0.661, -1.566, 0], [0.874, -1.388, 0],
    [1.036, -1.174, 0], [1.133, -0.915, 0], [1.158, -0.638, 0], [1.119, -0.362, 0], [1.002, -0.122, 0],
    [0.815, 0.084, 0], [0.653, 0.225, 2], [0.776, 0.394, 0], [0.895, 0.643, 0], [0.93, 0.917, 0], [0.881, 1.191, 0],
    [0.738, 1.428, 0], [0.53, 1.611, 0], [0.278, 1.722, 0], [0.001, 1.746, 0], [-0.267, 1.723, 0], [-0.52, 1.613, 0],
    [-0.732, 1.432, 0], [-0.872, 1.195, 0], [-0.926, 0.923, 0], [-0.899, 0.646, 0], [-0.782, 0.395, 0],
  ], [
    [-0.244, -0.069, 0], [-0.474, -0.22, 0], [-0.628, -0.436, 0], [-0.679, -0.705, 0], [-0.589, -0.956, 0],
    [-0.396, -1.149, 0], [-0.146, -1.267, 0], [0.12, -1.272, 0], [0.378, -1.173, 0], [0.581, -0.999, 0],
    [0.69, -0.746, 0], [0.658, -0.475, 0], [0.521, -0.245, 0], [0.291, -0.094, 0], [0.031, -0.04, 0],
  ], [
    [-0.163, 1.289, 0], [-0.386, 1.114, 0], [-0.469, 0.844, 0], [-0.352, 0.59, 0], [-0.109, 0.439, 0],
    [0.161, 0.457, 0], [0.391, 0.624, 0], [0.473, 0.893, 0], [0.362, 1.151, 0], [0.12, 1.301, 0],
  ]],
  9: [[
    [0.066, -0.627, 2], [-0.538, -1.703, 1], [-0.034, -1.723, 1], [0.081, -1.541, 0], [0.23, -1.306, 0],
    [0.381, -1.073, 0], [0.53, -0.838, 0], [0.674, -0.611, 0], [0.828, -0.381, 0], [0.961, -0.137, 0],
    [1.073, 0.116, 0], [1.143, 0.386, 0], [1.158, 0.664, 0], [1.106, 0.936, 0], [0.993, 1.177, 0], [0.824, 1.397, 0],
    [0.604, 1.564, 0], [0.346, 1.665, 0], [0.071, 1.713, 0], [-0.205, 1.695, 0], [-0.473, 1.623, 0],
    [-0.71, 1.503, 0], [-0.91, 1.313, 0], [-1.053, 1.076, 0], [-1.142, 0.813, 0], [-1.162, 0.535, 0],
    [-1.13, 0.26, 0], [-1.033, 0, 0], [-0.879, -0.22, 0], [-0.665, -0.399, 0], [-0.417, -0.523, 0],
    [-0.149, -0.59, 0],
  ], [
    [-0.147, 1.262, 0], [-0.398, 1.146, 0], [-0.588, 0.944, 0], [-0.675, 0.672, 0], [-0.661, 0.396, 0],
    [-0.552, 0.142, 0], [-0.35, -0.048, 0], [-0.089, -0.14, 0], [0.197, -0.133, 0], [0.453, -0.025, 0],
    [0.629, 0.185, 0], [0.713, 0.448, 0], [0.706, 0.726, 0], [0.594, 0.976, 0], [0.385, 1.174, 0], [0.127, 1.273, 0],
  ]],
  0: [[
    [-0.15, 1.745, 0], [-0.418, 1.674, 0], [-0.655, 1.53, 0], [-0.844, 1.326, 0], [-0.969, 1.082, 0],
    [-1.064, 0.822, 0], [-1.131, 0.555, 0], [-1.157, 0.277, 0], [-1.17, -0.002, 0], [-1.153, -0.29, 0],
    [-1.128, -0.568, 0], [-1.063, -0.838, 0], [-0.969, -1.098, 0], [-0.833, -1.34, 0], [-0.642, -1.542, 0],
    [-0.4, -1.678, 0], [-0.132, -1.743, 0], [0.146, -1.742, 0], [0.414, -1.679, 0], [0.652, -1.538, 0],
    [0.84, -1.334, 0], [0.97, -1.088, 0], [1.068, -0.829, 0], [1.133, -0.558, 0], [1.153, -0.28, 0],
    [1.164, -0.005, 0], [1.152, 0.281, 0], [1.112, 0.556, 0], [1.061, 0.83, 0], [0.964, 1.088, 0], [0.828, 1.33, 0],
    [0.635, 1.53, 0], [0.397, 1.671, 0], [0.127, 1.735, 0],
  ], [
    [-0.138, 1.274, 0], [-0.378, 1.124, 0], [-0.54, 0.9, 0], [-0.637, 0.63, 0], [-0.679, 0.356, 0],
    [-0.694, 0.068, 0], [-0.681, -0.21, 0], [-0.667, -0.499, 0], [-0.609, -0.771, 0], [-0.479, -1.027, 0],
    [-0.284, -1.221, 0], [-0.012, -1.302, 0], [0.251, -1.228, 0], [0.455, -1.027, 0], [0.585, -0.782, 0],
    [0.651, -0.504, 0], [0.682, -0.226, 0], [0.688, 0.064, 0], [0.678, 0.342, 0], [0.636, 0.627, 0],
    [0.546, 0.891, 0], [0.382, 1.127, 0], [0.146, 1.269, 0],
  ]],
};

// Where the middle of each numeral's box (of its black face) is, and the figures in it with the x of each one's
// middle within the box. Measured on the picture about the dial's own centre, (1023.2, 1009.7) px there (the middle
// of opposite dashes of the minute track, and of the 12 and the 6), not the middle of the case; so these are not on
// dims.js's numeralR as it was when this was written (13.2) but nearer 12.6, and not on one radius: the wide 10 and 11
// sit further in, the 3 and the 9 further out. Of the 2 only the foot shows in the picture; it is placed by that.
const NUMERALS = [
  { hour: 12, at: [0, 12.55], figures: [['1', -1.27], ['2', 0.778]] },
  { hour: 1, at: [6.63, 10.71], figures: [['1', 0]] },
  { hour: 2, at: [11.35, 5.98], figures: [['2', 0]] },
  { hour: 3, at: [13.15, 0], figures: [['3', 0]] },
  { hour: 4, at: [11.06, -6.16], figures: [['4', 0]] },
  { hour: 5, at: [6.61, -10.68], figures: [['5', 0]] },
  { hour: 6, at: [0, -12.54], figures: [['6', 0]] },
  { hour: 7, at: [-6.28, -10.65], figures: [['7', 0]] },
  { hour: 8, at: [-11.13, -6.12], figures: [['8', 0]] },
  { hour: 9, at: [-12.99, 0], figures: [['9', 0]] },
  { hour: 10, at: [-10.33, 6.16], figures: [['1', -1.357], ['0', 0.697]] },
  { hour: 11, at: [-6.17, 10.74], figures: [['1', -0.811], ['1', 0.812]] },
];

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/**
 * One closed outline from runs of points that meet at corners. Each run is { radius, pts }: pts go from one corner to
 * the next, both included, and radius is that of the corner the run starts at. Every corner is rounded to its radius.
 */
function joined(runs) {
  const length = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]); return s; };
  // How far back from each corner its rounding starts: radius / tan(half the corner's angle), within the runs' lengths.
  const m = runs.length;
  runs.forEach((run, k) => {
    const prev = runs[(k + m - 1) % m].pts, here = run.pts;
    const c = here[0], a = prev[prev.length - 2], b = here[1];
    const ua = [(a[0] - c[0]) / dist(a, c), (a[1] - c[1]) / dist(a, c)], ub = [(b[0] - c[0]) / dist(b, c), (b[1] - c[1]) / dist(b, c)];
    const half = Math.acos(Math.min(1, Math.max(-1, ua[0] * ub[0] + ua[1] * ub[1]))) / 2;
    run.lead = Math.min(run.radius / Math.tan(half), 0.45 * length(prev), 0.45 * length(here));
  });
  /** The part of a run left when `d0` is cut from its start and `d1` from its end. */
  const trim = (pts, d0, d1) => {
    const cut = (list, d) => {
      let i = 1, left = d;
      while (i < list.length - 1 && dist(list[i - 1], list[i]) <= left) { left -= dist(list[i - 1], list[i]); i++; }
      const a = list[i - 1], b = list[i], t = left / dist(a, b);
      return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ...list.slice(i)];
    };
    return cut(cut(pts, d0).reverse(), d1).reverse();
  };
  const out = [];
  for (let k = 0; k < m; k++) {
    const run = runs[k], next = runs[(k + 1) % m];
    const kept = trim(run.pts, run.lead, next.lead);
    out.push(...kept);
    // Round the corner at the end of this run: a true arc, tangent to both runs where they were cut back.
    const a = kept[kept.length - 1], c = next.pts[0], b = trim(next.pts, next.lead, 0)[0];
    const la = dist(a, c), lb = dist(b, c), l = Math.min(la, lb);
    const ua = [(a[0] - c[0]) / la, (a[1] - c[1]) / la], ub = [(b[0] - c[0]) / lb, (b[1] - c[1]) / lb];
    const half = Math.acos(Math.min(1, Math.max(-1, ua[0] * ub[0] + ua[1] * ub[1]))) / 2;
    const bl = Math.hypot(ua[0] + ub[0], ua[1] + ub[1]);
    if (bl < 1e-6 || half < 1e-3) continue;
    const reach = l / Math.cos(half), radius = l * Math.tan(half);
    const o = [c[0] + (ua[0] + ub[0]) / bl * reach, c[1] + (ua[1] + ub[1]) / bl * reach];
    const a0 = Math.atan2(c[1] + ua[1] * l - o[1], c[0] + ua[0] * l - o[0]);
    let sweep = Math.atan2(c[1] + ub[1] * l - o[1], c[0] + ub[0] * l - o[0]) - a0;
    if (sweep > Math.PI) sweep -= TAU;
    if (sweep < -Math.PI) sweep += TAU;
    // Steps of under 30 degrees, so the rounding shades as one smooth turn.
    const steps = Math.max(Math.ceil(Math.abs(sweep) / (28 * DEG)), Math.ceil(Math.abs(sweep) * radius / (STEP * 0.4)));
    for (let k2 = 1; k2 < steps; k2++) {
      const t = a0 + sweep * k2 / steps;
      out.push([o[0] + radius * Math.cos(t), o[1] + radius * Math.sin(t)]);
    }
  }
  return out;
}

/**
 * A dense closed outline from an outline of smooth points and corners. Between corners the curve is a centripetal
 * Catmull-Rom spline through the smooth points; each corner is rounded to the radius of its kind (radii[kind]).
 */
function trace(outline, radii) {
  const n = outline.length;
  const first = outline.findIndex(p => p[2] > 0);
  // The stretch from point i to the next: straight between two corners, otherwise a span of the spline.
  const span = (i) => {
    const p1 = outline[i], p2 = outline[(i + 1) % n];
    if (p1[2] > 0 && p2[2] > 0) return [[p1[0], p1[1]]];
    const before = outline[(i + n - 1) % n], after = outline[(i + 2) % n];
    const p0 = p1[2] > 0 ? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]] : before;
    const p3 = p2[2] > 0 ? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]] : after;
    const t0 = 0, t1 = t0 + Math.sqrt(dist(p0, p1)), t2 = t1 + Math.sqrt(dist(p1, p2)), t3 = t2 + Math.sqrt(dist(p2, p3));
    const mix = (a, b, ta, tb, t) => [(a[0] * (tb - t) + b[0] * (t - ta)) / (tb - ta), (a[1] * (tb - t) + b[1] * (t - ta)) / (tb - ta)];
    const steps = Math.max(2, Math.ceil(dist(p1, p2) / STEP)), out = [];
    for (let k = 0; k < steps; k++) {
      const t = t1 + (t2 - t1) * k / steps;
      const a1 = mix(p0, p1, t0, t1, t), a2 = mix(p1, p2, t1, t2, t), a3 = mix(p2, p3, t2, t3, t);
      out.push(mix(mix(a1, a2, t0, t2, t), mix(a2, a3, t1, t3, t), t1, t2, t));
    }
    return out;
  };
  if (first < 0) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(...span(i));
    return out;
  }
  // The runs from each corner to the next, both corner points included.
  const runs = [];
  for (let k = 0, i = first; k < n; k++, i = (i + 1) % n) {
    if (outline[i][2] > 0) runs.push({ radius: radii[outline[i][2]], pts: [] });
    runs[runs.length - 1].pts.push(...span(i));
    const next = outline[(i + 1) % n];
    if (next[2] > 0) runs[runs.length - 1].pts.push([next[0], next[1]]);
  }
  return joined(runs);
}

/**
 * An outline of smooth points and corners moved out by d, to the right of travel (so out of an anticlockwise outline
 * for d > 0): a smooth point along the normal of the curve through it, a corner to where its two sides, each moved
 * out by d, meet. Moving the points and not the finished curve keeps a small inside corner from folding over itself.
 */
function grown(outline, d) {
  const n = outline.length;
  const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  return outline.map((p, i) => {
    const a = outline[(i + n - 1) % n], b = outline[(i + 1) % n];
    if (p[2] > 0) {
      const u = unit(p[0] - a[0], p[1] - a[1]), v = unit(b[0] - p[0], b[1] - p[1]);
      const k = d / Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]);
      return [p[0] + (u[1] + v[1]) * k, p[1] - (u[0] + v[0]) * k, p[2]];
    }
    // the spline's own tangent at a smooth point
    const ta = Math.sqrt(dist(a, p)), tb = Math.sqrt(dist(p, b));
    const t = unit(
      (p[0] - a[0]) / ta - (b[0] - a[0]) / (ta + tb) + (b[0] - p[0]) / tb,
      (p[1] - a[1]) / ta - (b[1] - a[1]) / (ta + tb) + (b[1] - p[1]) / tb,
    );
    return [p[0] + t[1] * d, p[1] - t[0] * d, 0];
  });
}

/** A closed outline with the points left out that lie within FLAT of the line between the points kept. */
function thinned(pts) {
  const n = pts.length, out = [pts[0]];
  const off = (p, a, b) => Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / (dist(a, b) || 1);
  for (let a = 0; a < n;) {
    let k = a + 1;
    while (k < n && k - a < 10) {
      const A = pts[a], B = pts[(k + 1) % n];
      let ok = true;
      for (let j = a + 1; j <= k && ok; j++) ok = off(pts[j], A, B) < FLAT;
      if (!ok) break;
      k++;
    }
    if (k < n) out.push(pts[k]);
    a = k;
  }
  return out;
}

/** True when the point is inside the closed outline. */
function within(p, pts) {
  let odd = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1])) odd = !odd;
  }
  return odd;
}

/** The distance from a point to the nearest place on a closed outline. */
function away(p, pts) {
  let best = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[j], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t));
  }
  return best;
}

/**
 * A figure's dense outlines, about the middle of its box: those of its black face and those of its block, each with
 * the outside anticlockwise and the counters clockwise; and the least and the most pale rim between the two
 * (the least is negative where the face is not inside the block at all).
 */
function figure(name) {
  const dense = (outline, i, radii) => { const pts = thinned(trace(outline, radii)); return i === 0 ? pts : pts.reverse(); };
  const cap = FIGURES[name].map((o, i) => dense(o, i, [0, CAP_END, CAP_NOTCH]));
  // Growing the block shrinks its counters.
  const block = FIGURES[name].map((o, i) => dense(grown(o, i === 0 ? RIM : -RIM), i, [0, BLOCK_END, BLOCK_NOTCH]));
  let least = Infinity, most = 0;
  for (const pts of cap) for (const p of pts) {
    const inside = within(p, block[0]) && !block.slice(1).some(hole => within(p, hole));
    const d = Math.min(...block.map(b => away(p, b))) * (inside ? 1 : -1);
    least = Math.min(least, d); most = Math.max(most, d);
  }
  let y0 = Infinity, y1 = -Infinity;
  for (const p of cap[0]) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  return { cap, block, least, most, height: y1 - y0 };
}

/**
 * Raise a set of outlines (outsides anticlockwise, counters clockwise, so the solid is on the left of each) into a
 * solid from z0 to z1: upright sides, a rounded edge of radius `edge` (none when 0), a flat top. Normals are those of
 * the true surface, so curved sides shade smoothly; only a real corner in the outline makes a crease.
 * Appends to the position and normal lists P and N.
 */
function raise(loops, z0, z1, edge, P, N) {
  const crease = Math.cos(35 * DEG);
  const tops = [];
  for (const pts of loops) {
    const n = pts.length;
    // Outward normal of each step (to the right of travel), then at each point the normal of the step arriving
    // and of the step leaving: the same unless the outline turns a real corner there.
    const stepN = pts.map((a, i) => { const b = pts[(i + 1) % n], l = dist(a, b) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    const arrive = [], leave = [], inset = [];
    for (let i = 0; i < n; i++) {
      const u = stepN[(i + n - 1) % n], v = stepN[i];
      const mx = u[0] + v[0], my = u[1] + v[1], ml = Math.hypot(mx, my) || 1;
      const mid = [mx / ml, my / ml], cos = u[0] * v[0] + u[1] * v[1];
      if (cos < crease) { arrive.push(u); leave.push(v); } else { arrive.push(mid); leave.push(mid); }
      // The direction the point moves in as the edge is rounded: along the bisector, further at a mitre.
      const k = 1 / Math.max(0.5, Math.sqrt((1 + cos) / 2));
      inset.push([mid[0] * k, mid[1] * k]);
    }
    // Rows up the side: the foot, then round the edge from upright to flat (or straight to the top).
    const rows = [{ d: 0, z: z0, c: 1, s: 0 }];
    if (edge > 0) {
      for (let k = 0; k <= EDGE_ROWS; k++) {
        const a = (Math.PI / 2) * k / EDGE_ROWS;
        rows.push({ d: edge * (1 - Math.cos(a)), z: z1 - edge + edge * Math.sin(a), c: Math.cos(a), s: Math.sin(a) });
      }
    } else rows.push({ d: 0, z: z1, c: 1, s: 0 });
    const put = (i, row, nor) => {
      P.push(pts[i][0] - inset[i][0] * row.d, pts[i][1] - inset[i][1] * row.d, row.z);
      N.push(nor[0] * row.c, nor[1] * row.c, row.s);
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (let k = 0; k + 1 < rows.length; k++) {
        const lo = rows[k], hi = rows[k + 1];
        put(i, lo, leave[i]); put(j, lo, arrive[j]); put(j, hi, arrive[j]);
        put(i, lo, leave[i]); put(j, hi, arrive[j]); put(i, hi, leave[i]);
      }
    }
    tops.push(pts.map((p, i) => [p[0] - inset[i][0] * edge, p[1] - inset[i][1] * edge]));
  }
  // The flat top: each outside with the counters that lie in it.
  const outsides = tops.filter(t => polyArea(t) > 0), counters = tops.filter(t => polyArea(t) <= 0);
  for (const outer of outsides) {
    const holes = counters.filter(h => within(h[0], outer));
    const all = [outer, ...holes].flat();
    const v2 = (list) => list.map(p => new THREE.Vector2(p[0], p[1]));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(outer), holes.map(v2))) {
      const A = all[a], B = all[b], C = all[c];
      const up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      for (const v of up ? [A, B, C] : [A, C, B]) { P.push(v[0], v[1], z1); N.push(0, 0, 1); }
    }
  }
}

export async function buildNumerals({ F, report }) {
  const group = new THREE.Group();
  group.name = 'numerals';

  const blockTop = D.numeralTop - CAP_LIFT;
  const shapes = {};
  const blockP = [], blockN = [], capP = [], capN = [];
  let rimLeast = Infinity, rimMost = 0, reachMost = 0, innerLeast = Infinity, radiusSum = 0;
  for (const numeral of NUMERALS) {
    const block = [], cap = [];
    for (const [name, x] of numeral.figures) {
      if (!shapes[name]) {
        const shape = shapes[name] = figure(name);
        rimLeast = Math.min(rimLeast, shape.least); rimMost = Math.max(rimMost, shape.most);
        if (shape.least < RIM_LEAST) report.warnings.push(`numerals: the black face of the figure ${name} is not inside its block (the least rim is ${shape.least.toFixed(3)})`);
      }
      const place = (loops) => loops.map(pts => pts.map(p => [p[0] + numeral.at[0] + x, p[1] + numeral.at[1]]));
      block.push(...place(shapes[name].block)); cap.push(...place(shapes[name].cap));
    }
    // No block may reach the minute track, or stand where the hour hand sweeps.
    let reach = 0, inner = Infinity;
    for (const pts of block) for (const p of pts) { const r = Math.hypot(p[0], p[1]); reach = Math.max(reach, r); inner = Math.min(inner, r); }
    if (reach > D.trackR0 - TRACK_CLEAR) report.warnings.push(`numerals: the ${numeral.hour} reaches r ${reach.toFixed(2)}, into the minute track (from ${D.trackR0})`);
    if (inner < HOUR_SWEEP + HAND_CLEAR) report.warnings.push(`numerals: the ${numeral.hour} comes in to r ${inner.toFixed(2)}, inside the hour hand's sweep (${HOUR_SWEEP})`);
    reachMost = Math.max(reachMost, reach); innerLeast = Math.min(innerLeast, inner);
    radiusSum += Math.hypot(numeral.at[0], numeral.at[1]);
    raise(block, D.dialZ - SINK, blockTop, EDGE, blockP, blockN);
    raise(cap, blockTop - CAP_FOOT, D.numeralTop, 0, capP, capN);
  }

  const solid = (name, P, N, material) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
    return geo;
  };
  const geos = [
    solid('numeral blocks', blockP, blockN, F.lumeBlock),   // the lume: its material carries userData.lume
    solid('numeral faces', capP, capN, F.ink),
  ];

  // What must agree with dims.js.
  const radius = radiusSum / NUMERALS.length, height = shapes[4].height;
  if (!F.lumeBlock.userData.lume) report.warnings.push('numerals: the block\'s finish carries no lume');
  if (blockTop - D.dialZ < 0.2) report.warnings.push(`numerals: the blocks stand only ${(blockTop - D.dialZ).toFixed(2)} over the dial`);
  if (Math.abs(height - D.numeralH) > 0.06) report.warnings.push(`numerals: the 4 is ${height.toFixed(2)} tall, dims.js says ${D.numeralH}`);
  if (Math.abs(radius - D.numeralR) > 0.25) report.warnings.push(`numerals: on the picture their boxes are centred on r ${radius.toFixed(2)} on average, dims.js says ${D.numeralR}`);
  report.numerals = {
    triangles: (blockP.length + capP.length) / 9, blocks: blockP.length / 9, faces: capP.length / 9,
    rim: [+rimLeast.toFixed(3), +rimMost.toFixed(3)], reach: +reachMost.toFixed(2), inner: +innerLeast.toFixed(2),
    radius: +radius.toFixed(2), height: +height.toFixed(2),
  };
  return { group, dispose() { for (const geo of geos) geo.dispose(); } };
}
