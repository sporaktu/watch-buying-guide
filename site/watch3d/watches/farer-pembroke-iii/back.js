// Farer Pembroke III: the solid screw-in case back. Everything below z = 0 inside D.backR.
//
// Built facing +Z, as if it were a dial, inside a group turned half a turn about the 12-6 axis: the lettering is
// then drawn the way it is read, and reads correctly from behind with 12 o'clock up.
//
// What the pictures show (Farer's straight view of a steel back, its slanted view of the Pembroke's, and one reviewer's own photograph of
// the Midnight's, 31 December 2026):
//   - a flat face brushed in circles, a sloped rim round it, and six tool slots milled level into the rim with frosted floors;
//   - one line of lettering round the face, tops outward, reading clockwise, leaving the foot of the back plain;
//   - in the middle, inside a sunk circle, the motto, a mountain and the sea. Mountain and sea are sunk and frosted. The mountain's four
//     shaded faces, FARER and the lines of the waves stand in them at the face's own height, and the sky is the face itself: the circles
//     of its brushing run on over all of these.
// Nothing is filled with colour. What is cut is the same steel with a matt grain: lighter than the brushed face where that mirrors
// something dark, and darker where it mirrors a light.
// The back screws in, so where it comes to rest against the lugs differs from watch to watch; here the engraving is set upright.
import * as THREE from '../../vendor/three.module.js';
import { TAU, gridGeo, lathe } from '../../kit/geo.js';
import { D } from './dims.js';

const H = -D.backZ;        // the face, in this file's frame (+Z is out of the back)
const TUCK = 0.25;         // how far the edge wall reaches up into the mid-case
const RM = D.backDiscR;    // the sunk circle round the picture

// NOT IN DIMS: the flat face's edge, read on Farer's straight view, and the fall of the sloped rim outside it [E].
const RF = 16.4, RIM_DROP = 0.65;
// six slots, 60 degrees apart, one of them over the top of the engraving
const NOTCHES = D.backNotches;
// NOT IN DIMS: one slot: its width and where its inner end stands, both read on the same view, and its depth below the face, which is such that
// its level floor comes out through the slope 0.2 inside the plate's edge, as there.
const NOTCH_W = 2.1, NOTCH_R0 = 17.1, NOTCH_DEPTH = 0.6;
// The lettering, in mm and clock degrees in the engraving's own upright frame, read word by word off Farer's straight view.
const TEXT_R = 13.45, TEXT_CAP = 0.97, TEXT_LINE = 0.175;
const WORDS = [['FD3.1-042', 223.1, 257.1], ['BRITISH', 264.2, 288.3], ['DESIGN', 291.4, 314.7], ['SWISS', 321.4, 341.2], ['MADE', 344.1, 362.5], ['SAPPHIRE', 366.4, 397.6], ['GLASS', 40.3, 60.8], ['316L', 68.5, 81.9], ['ST/STL', 84.8, 107.2], ['15ATM', 111.7, 132.1]];
const DOTS = [261.1, 317.8, 64.4, 109.4], DOT_R = 0.28;
const MOTTO_R = 8.9, MOTTO_CAP = 0.95, MOTTO = [['ON', -64.9, -50.4], ['LAND', -43.3, -13.2], ['AND', -6.4, 16.8], ['WATER', 23.8, 63.9]];
const NAME = [['F', -0.469, -0.386], ['A', -0.292, -0.167], ['R', -0.061, 0.036], ['E', 0.158, 0.242], ['R', 0.353, 0.452]], NAME_Y = [-0.015, 0.107];   // in parts of RM

// Farer's letters: one round-ended line of even width. Each is a list of strokes in a box one wide and one tall, measured between the
// middles of its outer strokes: two numbers move on in a straight line, six in a curve. WIDE: a letter's whole width in parts of its height.
const GLYPHS = {
  A: [[0, 0, 0.5, 1, 1, 0], [0.15, 0.3, 0.85, 0.3]], B: [[0, 0, 0, 1, 0.5, 1, [0.96, 1, 0.96, 0.53, 0.5, 0.53], 0, 0.53], [0.5, 0.53, [1.14, 0.53, 1.14, 0, 0.5, 0], 0, 0]],
  D: [[0, 0, 0, 1, 0.42, 1, [0.8, 1, 1, 0.78, 1, 0.5], [1, 0.22, 0.8, 0, 0.42, 0], 0, 0]], E: [[1, 1, 0, 1, 0, 0, 1, 0], [0, 0.51, 0.88, 0.51]], F: [[1, 1, 0, 1, 0, 0], [0, 0.5, 0.88, 0.5]],
  G: [[0.94, 0.82, [0.84, 0.94, 0.7, 1, 0.53, 1], [0.2, 1, 0, 0.77, 0, 0.5], [0, 0.22, 0.2, 0, 0.53, 0], [0.72, 0, 0.88, 0.07, 1, 0.18], 1, 0.46, 0.58, 0.46]],
  H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], I: [[0, 0, 0, 1]], L: [[0, 1, 0, 0, 1, 0]], M: [[0, 0, 0, 1, 0.5, 0.32, 1, 1, 1, 0]], N: [[0, 0, 0, 1, 1, 0, 1, 1]],
  O: [[0.5, 1, [0.776, 1, 1, 0.776, 1, 0.5], [1, 0.224, 0.776, 0, 0.5, 0], [0.224, 0, 0, 0.224, 0, 0.5], [0, 0.776, 0.224, 1, 0.5, 1]]],
  P: [[0, 0, 0, 1, 0.5, 1, [1.16, 1, 1.16, 0.38, 0.5, 0.38], 0, 0.38]], R: [[0, 0, 0, 1, 0.5, 1, [1.14, 1, 1.14, 0.41, 0.5, 0.41], 0, 0.41], [0.55, 0.41, 1, 0]],
  S: [[0.93, 0.85, [0.82, 0.95, 0.68, 1, 0.5, 1], [0.22, 1, 0.05, 0.89, 0.05, 0.74], [0.05, 0.58, 0.2, 0.55, 0.5, 0.5], [0.8, 0.45, 1, 0.41, 1, 0.26], [1, 0.1, 0.8, 0, 0.53, 0], [0.32, 0, 0.14, 0.05, 0, 0.17]]],
  T: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]], W: [[0, 1, 0.26, 0, 0.5, 1, 0.74, 0, 1, 1]], '/': [[0, -0.1, 1, 1.1]], '-': [[0, 0.42, 1, 0.42]], '.': [[0, 0, 0, 0.02]],
  0: [[0.5, 1, [0.84, 1, 1, 0.78, 1, 0.5], [1, 0.22, 0.84, 0, 0.5, 0], [0.16, 0, 0, 0.22, 0, 0.5], [0, 0.78, 0.16, 1, 0.5, 1]]], 1: [[0, 0.9, 1, 1, 1, 0]],
  2: [[0.03, 0.77, [0.1, 0.92, 0.28, 1, 0.5, 1], [0.78, 1, 0.95, 0.87, 0.95, 0.7], [0.95, 0.54, 0.84, 0.44, 0.66, 0.3], 0.2, 0, 1, 0]], 3: [[0.06, 1, 0.94, 1, 0.46, 0.6, [0.82, 0.6, 1, 0.48, 1, 0.3], [1, 0.11, 0.78, 0, 0.5, 0], [0.28, 0, 0.1, 0.07, 0, 0.18]]],
  4: [[0.78, 0, 0.78, 1, 0, 0.27, 1, 0.27]], 5: [[0.92, 1, 0.15, 1, 0.08, 0.55, [0.2, 0.6, 0.34, 0.62, 0.48, 0.62], [0.8, 0.62, 1, 0.5, 1, 0.31], [1, 0.11, 0.78, 0, 0.48, 0], [0.28, 0, 0.12, 0.06, 0, 0.16]]],
  6: [[0.88, 0.88, [0.78, 0.96, 0.66, 1, 0.54, 1], [0.2, 1, 0, 0.76, 0, 0.38], [0, 0.15, 0.2, 0, 0.5, 0], [0.8, 0, 1, 0.13, 1, 0.32], [1, 0.5, 0.8, 0.62, 0.52, 0.62], [0.26, 0.62, 0.05, 0.52, 0.01, 0.34]]],
};
const WIDE = { A: 1.03, B: 0.8, D: 0.88, E: 0.71, F: 0.68, G: 0.9, H: 0.83, I: 0.21, L: 0.68, M: 1.08, N: 0.88, O: 1.03, P: 0.76, R: 0.76, S: 0.72, T: 0.77, W: 1.33, '/': 0.6, '-': 0.5, '.': 0.21, 0: 0.83, 1: 0.34, 2: 0.73, 3: 0.75, 4: 0.95, 5: 0.64, 6: 0.75 };
// Farer's own A, in the name only: a bent bar that does not lie level
const NAME_A = [[0, 0, 0.52, 1, 1, 0], [0.24, 0.34, 0.5, 0.42, 0.82, 0.2]];

// The picture, traced on the same view turned upright, in parts of RM about its middle.
const RIDGE = [
  [-0.969, 0.023], [-0.939, 0.035], [-0.9, 0.056], [-0.861, 0.082], [-0.8, 0.132], [-0.739, 0.177], [-0.7, 0.203], [-0.656, 0.241], [-0.6, 0.285], [-0.575, 0.306],
  [-0.544, 0.31], [-0.5, 0.288], [-0.442, 0.26], [-0.428, 0.266], [-0.4, 0.291], [-0.367, 0.313], [-0.322, 0.331], [-0.3, 0.346], [-0.233, 0.402], [-0.167, 0.463],
  [-0.147, 0.484], [-0.1, 0.497], [-0.069, 0.507], [0.006, 0.563], [0.044, 0.541], [0.1, 0.513], [0.147, 0.503], [0.172, 0.488], [0.228, 0.441], [0.267, 0.43],
  [0.3, 0.422], [0.406, 0.422], [0.428, 0.41], [0.461, 0.371], [0.5, 0.327], [0.544, 0.291], [0.603, 0.232], [0.622, 0.224], [0.656, 0.229], [0.694, 0.232],
  [0.711, 0.227], [0.739, 0.199], [0.772, 0.16], [0.8, 0.135], [0.85, 0.094], [0.9, 0.056], [0.961, 0.021],
];
const FACES = [
  [[0.019, 0.51], [0.0, 0.494], [-0.022, 0.469], [-0.039, 0.435], [-0.056, 0.407], [-0.078, 0.363], [-0.1, 0.33], [-0.119, 0.306], [-0.131, 0.303], [-0.14, 0.313], [-0.138, 0.335], [-0.122, 0.369], [-0.114, 0.394], [-0.118, 0.416], [-0.131, 0.435], [-0.144, 0.436], [-0.167, 0.427], [-0.189, 0.407], [-0.222, 0.38], [-0.256, 0.349], [-0.294, 0.327], [-0.333, 0.305], [-0.361, 0.28], [-0.389, 0.249], [-0.406, 0.23], [-0.419, 0.213], [-0.414, 0.206], [-0.389, 0.223], [-0.356, 0.238], [-0.322, 0.246], [-0.311, 0.235], [-0.3, 0.221], [-0.286, 0.213], [-0.272, 0.219], [-0.25, 0.244], [-0.228, 0.266], [-0.206, 0.285], [-0.201, 0.269], [-0.201, 0.224], [-0.203, 0.202], [-0.211, 0.18], [-0.207, 0.166], [-0.189, 0.174], [-0.167, 0.194], [-0.144, 0.213], [-0.1, 0.241], [-0.056, 0.266], [-0.017, 0.302], [0.0, 0.324], [0.014, 0.355], [0.025, 0.385], [0.036, 0.405], [0.053, 0.41], [0.072, 0.41], [0.1, 0.415], [0.114, 0.417], [0.133, 0.43], [0.161, 0.444], [0.161, 0.451], [0.15, 0.452], [0.106, 0.451], [0.094, 0.457], [0.061, 0.482], [0.025, 0.51]],
  [[0.289, 0.385], [0.322, 0.39], [0.372, 0.394], [0.419, 0.39], [0.423, 0.384], [0.411, 0.357], [0.403, 0.332], [0.404, 0.305], [0.417, 0.28], [0.433, 0.252], [0.456, 0.219], [0.478, 0.185], [0.494, 0.157], [0.481, 0.16], [0.456, 0.185], [0.433, 0.21], [0.406, 0.241], [0.372, 0.279], [0.338, 0.31], [0.33, 0.288], [0.317, 0.307], [0.297, 0.341], [0.279, 0.374]],
  [[-0.614, 0.229], [-0.639, 0.219], [-0.661, 0.202], [-0.681, 0.177], [-0.694, 0.152], [-0.711, 0.141], [-0.733, 0.124], [-0.761, 0.094], [-0.789, 0.069], [-0.819, 0.049], [-0.806, 0.046], [-0.767, 0.052], [-0.722, 0.063], [-0.673, 0.073], [-0.683, 0.055], [-0.694, 0.041], [-0.683, 0.038], [-0.644, 0.049], [-0.606, 0.063], [-0.586, 0.074], [-0.578, 0.091], [-0.578, 0.119], [-0.586, 0.141], [-0.603, 0.166], [-0.614, 0.185], [-0.616, 0.207]],
  [[0.703, 0.195], [0.683, 0.19], [0.669, 0.18], [0.666, 0.17], [0.678, 0.155], [0.711, 0.127], [0.744, 0.099], [0.783, 0.069], [0.786, 0.071], [0.767, 0.102], [0.744, 0.127], [0.728, 0.146], [0.719, 0.163], [0.718, 0.182]],
];
const SWELL = [
  [0.0107, [[-1, -0.03], [-0.95, -0.03], [-0.8, -0.034], [-0.6, -0.0385], [-0.4, -0.037], [-0.3, -0.0366], [-0.1, -0.039], [0, -0.039], [0.1, -0.0366], [0.3, -0.038], [0.4, -0.0384], [0.57, -0.0284], [0.75, -0.0327], [0.9, -0.027], [1, -0.027]]],
  [0.0107, [[-1, -0.057], [-0.95, -0.057], [-0.85, -0.0545], [-0.7, -0.06], [-0.5, -0.057], [-0.4, -0.055], [-0.3, -0.057], [-0.1, -0.0556], [0, -0.059], [0.3, -0.059], [0.4, -0.0584], [0.6, -0.057], [0.8, -0.0527], [1, -0.0527]]],
  [0.0107, [[-1, -0.08], [-0.95, -0.08], [-0.8, -0.075], [-0.6, -0.086], [-0.42, -0.079], [-0.3, -0.0824], [-0.18, -0.076], [0, -0.083], [0.18, -0.077], [0.38, -0.084], [0.55, -0.0806], [0.8, -0.077], [0.9, -0.0734], [1, -0.077]]],
  [0.0112, [[-1, -0.105], [-0.95, -0.105], [-0.8, -0.099], [-0.62, -0.108], [-0.35, -0.104], [-0.25, -0.101], [0, -0.113], [0.2, -0.1106], [0.35, -0.107], [0.57, -0.1116], [0.8, -0.103], [0.9, -0.102], [1, -0.105]]],
  [0.0146, [[-1, -0.132], [-0.95, -0.132], [-0.85, -0.13], [-0.67, -0.134], [-0.5, -0.1295], [-0.36, -0.1435], [-0.2, -0.135], [0, -0.1527], [0.1, -0.1495], [0.25, -0.1327], [0.35, -0.131], [0.5, -0.14], [0.62, -0.143], [0.8, -0.129], [0.9, -0.1245], [1, -0.127]]],
  [0.0146, [[-1, -0.159], [-0.9, -0.159], [-0.75, -0.177], [-0.7, -0.179], [-0.56, -0.169], [-0.4, -0.1845], [-0.25, -0.177], [-0.1, -0.1877], [0, -0.1906], [0.17, -0.1756], [0.3, -0.181], [0.4, -0.183], [0.5, -0.181], [0.6, -0.1727], [0.7, -0.1627], [0.8, -0.1727], [0.94, -0.177], [1, -0.177]]],
];
const WAVES = [
  [0.0133, [[-0.978, -0.225], null, [-0.739, -0.215], [-0.567, -0.236], [-0.406, -0.219], [-0.2, -0.237], [0.022, -0.22], [0.2, -0.237], [0.389, -0.219], [0.533, -0.237], [0.739, -0.215], null, [0.978, -0.236]]],
  [0.0167, [[-0.967, -0.278], null, [-0.833, -0.256], [-0.656, -0.281], [-0.483, -0.263], [-0.311, -0.28], [-0.142, -0.265], [0.067, -0.29], [0.3, -0.264], [0.511, -0.28], [0.689, -0.261], [0.844, -0.278], [0.956, -0.285]]],
  [0.0178, [[-0.944, -0.331], [-0.822, -0.325], [-0.739, -0.309], [-0.583, -0.347], [-0.42, -0.315], [-0.211, -0.354], [-0.011, -0.333], [0.211, -0.354], [0.45, -0.316], [0.6, -0.339], [0.756, -0.306], [0.844, -0.321], [0.956, -0.327]]],
  [0.0178, [[-0.922, -0.409], null, [-0.8, -0.38], [-0.578, -0.409], [-0.347, -0.383], [-0.1, -0.43], [0.15, -0.395], [0.367, -0.413], [0.611, -0.387], [0.778, -0.401], [0.933, -0.398]]],
  [0.0244, [[-0.889, -0.498], null, [-0.647, -0.45], [-0.333, -0.518], [-0.031, -0.474], [0.228, -0.516], [0.494, -0.465], [0.689, -0.498], [0.889, -0.456]]],
  [0.0267, [[-0.789, -0.645], [-0.578, -0.615], [-0.417, -0.57], [-0.056, -0.654], [0.309, -0.584], [0.556, -0.644], [0.833, -0.587]]],
  [0.0267, [[-0.644, -0.791], [-0.278, -0.774], [0.0, -0.718], [0.3, -0.778], [0.667, -0.769]]],
];
const RIM = 0.967;       // the mountain and the sea end here, a narrow brushed rim inside the circle
const CIRCLE = 0.033;     // the circle's width

const HALF = D.backR + 0.2;      // the canvases reach this far, mm
const CUT = 0.07;                 // how deep the cuts go, mm [E]. Their walls, in the height map, are about 0.07 wide, as the thin dark lines on Farer's view are

/** A millimetre canvas (+Y up) drawn by the processor: the graphics card's canvas came back blank on this machine. */
function mmCanvas(size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * HALF);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2); x.lineCap = x.lineJoin = 'round';
  return { c, x, k };
}
const texture = (canvas, srgb, aniso) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; return t; };

/** A seeded generator, so the grain is the same on every load. */
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Strokes of a letter, its box w wide and h tall between the middles of its outer lines, from x0, y0. */
function strokes(x, glyph, x0, y0, w, h) {
  const X = (v) => x0 + v * w, Y = (v) => y0 + v * h;
  for (const g of glyph) {
    x.beginPath(); x.moveTo(X(g[0]), Y(g[1]));
    for (let i = 2; i < g.length; i++) {
      if (Array.isArray(g[i])) { const c = g[i]; x.bezierCurveTo(X(c[0]), Y(c[1]), X(c[2]), Y(c[3]), X(c[4]), Y(c[5])); } else { x.lineTo(X(g[i]), Y(g[i + 1])); i++; }
    }
    x.stroke();
  }
}
/** A word round the circle r, tops outward, from the clock angle a to b, its letters set apart evenly. Gives the space between them, mm. full: the height its widths go by, for a finer line down the middle of the same strokes. */
function word(x, text, r, a, b, cap, line, full = cap) {
  const rad = Math.PI / 180, wide = [...text].map((c) => WIDE[c] * full - (full - cap)), gap = ((b - a) * rad * r - wide.reduce((p, q) => p + q, 0)) / (text.length - 1);
  let at = a * rad * r; x.lineWidth = line;
  [...text].forEach((c, i) => {
    x.save(); x.rotate(-(at + wide[i] / 2) / r); strokes(x, GLYPHS[c], -(wide[i] - line) / 2, r - (cap - line) / 2, wide[i] - line, cap - line); x.restore();
    at += wide[i] + gap;
  });
  return gap;
}
const poly = (x, pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0] * RM, p[1] * RM) : x.moveTo(p[0] * RM, p[1] * RM))); };

/** All that is cut into the face, in one tone: what stands in it is taken out again. Gives the least space between two letters, mm. */
function paintCuts(x) {
  let least = 9; x.fillStyle = x.strokeStyle = '#fff';
  for (const [t, a, b] of WORDS) least = Math.min(least, word(x, t, TEXT_R, a, b, TEXT_CAP, TEXT_LINE));
  // the code is cut after the rest, by another tool: two thin lines for each stroke and a shallow floor between them
  x.save(); x.globalCompositeOperation = 'destination-out'; x.strokeStyle = 'rgba(0,0,0,0.6)'; { const [t, a, b] = WORDS[0], rad = Math.PI / 180, in_ = (TEXT_LINE - 0.09) / 2 / TEXT_R / rad; word(x, t, TEXT_R, a + in_, b - in_, TEXT_CAP - 0.11, 0.09, TEXT_CAP); } x.restore();
  for (const a of DOTS) { const t = a * Math.PI / 180; x.beginPath(); x.arc(TEXT_R * Math.sin(t), TEXT_R * Math.cos(t), DOT_R, 0, TAU); x.fill(); }
  for (const [t, a, b] of MOTTO) least = Math.min(least, word(x, t, MOTTO_R, a, b, MOTTO_CAP, 0.185));
  x.lineWidth = CIRCLE * RM; x.beginPath(); x.arc(0, 0, RM, 0, TAU); x.stroke();
  // the ground of the mountain and the sea
  const R0 = RIM * RM, a0 = Math.atan2(RIDGE[0][1], RIDGE[0][0]), a1 = Math.atan2(RIDGE.at(-1)[1], RIDGE.at(-1)[0]);
  poly(x, RIDGE); x.arc(0, 0, R0, a1, a0 - TAU, true); x.closePath(); x.fill();
  // what stands in it
  x.save(); x.globalCompositeOperation = 'destination-out';
  for (const f of FACES) { poly(x, f); x.closePath(); x.fill(); }
  x.lineWidth = 0.19;
  for (const [c, a, b] of NAME) strokes(x, c === 'A' ? NAME_A : GLYPHS[c], a * RM + 0.095, NAME_Y[0] * RM + 0.095, (b - a) * RM - 0.19, (NAME_Y[1] - NAME_Y[0]) * RM - 0.19);
  x.beginPath(); x.arc(0, 0, R0 + 0.03, 0, TAU); x.clip(); x.lineJoin = 'miter';
  for (const [w, p] of SWELL) {        // the still water: a smooth line through the points
    x.lineWidth = w * RM; x.beginPath(); x.moveTo(p[0][0] * RM, p[0][1] * RM);
    for (let i = 0; i + 1 < p.length; i++) { const q = p[i - 1] || p[i], a = p[i], b = p[i + 1], c = p[i + 2] || b; x.bezierCurveTo((a[0] + (b[0] - q[0]) / 6) * RM, (a[1] + (b[1] - q[1]) / 6) * RM, (b[0] - (c[0] - a[0]) / 6) * RM, (b[1] - (c[1] - a[1]) / 6) * RM, b[0] * RM, b[1] * RM); }
    x.stroke();
  }
  for (const [w, p] of WAVES) {        // the waves: round from one crest to the next, by way of the trough between
    x.lineWidth = w * RM; x.beginPath(); x.moveTo(p[0][0] * RM, p[0][1] * RM);
    for (let i = 2; i < p.length; i += 2) { const a = p[i - 2], t = p[i - 1], b = p[i]; if (!t) x.lineTo(b[0] * RM, b[1] * RM); else x.quadraticCurveTo((2 * t[0] - (a[0] + b[0]) / 2) * RM, (2 * t[1] - (a[1] + b[1]) / 2) * RM, b[0] * RM, b[1] * RM); }
    x.stroke();
  }
  x.restore();
  return least;
}
/** The floors of the tool slots: frosted like the cuts, but their depth is in the shapes. */
function paintSlots(x) {
  for (let i = 0; i < NOTCHES; i++) { x.save(); x.rotate(i * TAU / NOTCHES); x.fillRect(-NOTCH_W / 2, NOTCH_R0, NOTCH_W, D.backR + 0.2 - NOTCH_R0); x.restore(); }
}

let space = 0;
/** Two canvases laid flat over the whole back. data: red is height (white the face), green is roughness as a share of the material's. colour: the steel's own, lighter where it is frosted. */
function engraving(aniso, most = 4096) {
  // most: the widest texture the page takes, 2048 on a phone, where more would only be thrown away
  const size = Math.min(4096, most), half = Math.min(2048, size), cuts = mmCanvas(size), rough = mmCanvas(size), low = mmCanvas(half), colour = mmCanvas(half), rand = rng(7);
  space = paintCuts(cuts.x);
  const flat = (x, style) => { x.fillStyle = style; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF); }, raw = (x, draw) => { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); draw(); x.restore(); };
  /** A canvas of the cuts' shape filled by draw(x). */
  const inCuts = (draw) => { const l = mmCanvas(half); raw(l.x, () => l.x.drawImage(cuts.c, 0, 0, half, half)); l.x.globalCompositeOperation = 'source-atop'; draw(l.x); return l.c; };
  // the brushing, in short fine circles over everything that stands at the face's height
  flat(rough.x, 'rgb(0,90,0)'); flat(colour.x, '#c9cacd'); flat(low.x, 'rgb(250,0,0)');
  for (let i = 0; i < 12000; i++) {
    const r = HALF * Math.sqrt(0.002 + 0.998 * rand()), a = TAU * rand(), len = (0.12 + 0.5 * rand()) * Math.min(3, 10 / r), up = rand() < 0.5, w = 0.01 + 0.018 * rand();
    for (const [x, tone] of [[rough.x, up ? 'rgba(0,70,0,0.5)' : 'rgba(0,112,0,0.5)'], [colour.x, up ? 'rgba(255,255,255,0.12)' : 'rgba(40,44,50,0.09)']]) { x.strokeStyle = tone; x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, a, a + len); x.stroke(); }
  }
  // what is frosted: a matt grain, lighter than the brushed steel. One small tile of it is drawn and laid over and over: speck by speck it took a fifth of a second
  const grain = (x, base, tones, step) => {
    const t = document.createElement('canvas'), px = Math.max(1, step * x.canvas.width / (2 * HALF)), side = t.width = t.height = x.canvas.width / 8, g = t.getContext('2d', { willReadFrequently: true });
    g.fillStyle = base; g.fillRect(0, 0, side, side);
    for (let i = 0; i < 4200; i++) { g.fillStyle = tones[i % tones.length]; g.fillRect(rand() * side, rand() * side, px, px); }
    raw(x, () => { x.fillStyle = x.createPattern(t, 'repeat'); x.fillRect(0, 0, x.canvas.width, x.canvas.height); });
  };
  const deep = inCuts((x) => grain(x, 'rgb(20,0,0)', ['rgb(44,0,0)', 'rgb(4,0,0)'], 0.05));
  cuts.x.fillStyle = '#fff'; paintSlots(cuts.x);           // the slots' floors are frosted too, but their depth is in the shapes
  const pale = inCuts((x) => grain(x, '#f1f1f2', ['#f6f6f7', '#e9e9ea'], 0.04));
  cuts.x.globalCompositeOperation = 'source-atop'; grain(cuts.x, 'rgb(0,244,0)', ['rgb(0,255,0)', 'rgb(0,226,0)'], 0.03);
  raw(rough.x, () => rough.x.drawImage(cuts.c, 0, 0)); raw(colour.x, () => colour.x.drawImage(pale, 0, 0));
  // the heights, with a soft edge that makes the cuts' walls
  raw(low.x, () => { low.x.filter = 'blur(1.8px)'; low.x.drawImage(deep, 0, 0); low.x.filter = 'none'; });
  raw(rough.x, () => { rough.x.globalCompositeOperation = 'lighter'; rough.x.drawImage(low.c, 0, 0, size, size); });
  for (const c of [cuts.c, low.c, deep, pale]) c.width = c.height = 0;      // a phone has little room for canvases: these give theirs back at once
  return { map: texture(colour.c, true, aniso), data: texture(rough.c, false, aniso) };
}

/** Gives a material's height map its true slope, in mm on mm. three.js's own goes by the pixel of the screen, so the cuts flattened as one came closer; and the walls,
 *  which the cutter left smooth, take the room's light on one side and its dark on the other. Down in a cut they see a little less of it. */
function trueWalls(m) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <bumpmap_pars_fragment>', /* glsl */`
      uniform sampler2D bumpMap;\nuniform float bumpScale;\nfloat cutWall = 0.0;
      vec2 dHdxy_fwd() {
        vec2 dx = dFdx( vBumpMapUv ), dy = dFdy( vBumpMapUv );
        return 0.5 * bumpScale * vec2( texture2D( bumpMap, vBumpMapUv + dx ).x - texture2D( bumpMap, vBumpMapUv - dx ).x, texture2D( bumpMap, vBumpMapUv + dy ).x - texture2D( bumpMap, vBumpMapUv - dy ).x );
      }
      vec3 perturbNormalArb( vec3 at, vec3 n, vec2 dh, float facing ) {
        vec3 sx = dFdx( at ), sy = dFdy( at ), r1 = cross( sy, n ), r2 = cross( n, sx );
        float det = dot( sx, r1 ) * facing; vec3 rise = sign( det ) * ( dh.x * r1 + dh.y * r2 ) / max( abs( det ), 1e-9 );
        cutWall = smoothstep( 0.12, 0.7, length( rise ) ); return normalize( n - rise );
      }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      roughnessFactor = mix( roughnessFactor, 0.3, cutWall );`).replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { float open = 1.0 - 0.36 * cutWall; reflectedLight.indirectSpecular *= open; reflectedLight.indirectDiffuse *= open; reflectedLight.directSpecular *= open; reflectedLight.directDiffuse *= open; }`);
    if (!s.fragmentShader.includes('cutWall =')) console.error('back: the walls did not take');
  };
  m.customProgramCacheKey = () => 'pembroke back, true walls';
  return m;
}

/** Tangents that point outward, across the grain, which is the way a circular grain spreads its highlight. */
function outward(g) {
  const pos = g.attributes.position, tan = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) { const l = Math.hypot(pos.getX(i), pos.getY(i)) || 1; tan[i * 4] = pos.getX(i) / l; tan[i * 4 + 1] = pos.getY(i) / l; tan[i * 4 + 3] = 1; }
  g.setAttribute('tangent', new THREE.BufferAttribute(tan, 4));
  return g;
}

/**
 * The face outside the circle, the sloped rim and the tool slots, as one grid.
 * Rows are circles; columns near a slot keep a fixed distance from its centre line, so its sides are parallel, and
 * spread to plain spokes between slots. Walls are two columns (or rows) a hair apart with one more a hair beyond
 * on each side, so the normals the grid works out are the wall's on the wall and the floor's on the floor.
 */
function face() {
  const e = 0.004, w = NOTCH_W / 2, XB = 2.0, half = TAU / NOTCHES / 2, OUT = 15;
  const slope = RIM_DROP / (D.backR - RF), rBreak = RF + NOTCH_DEPTH / slope;
  const cols = [];
  for (let i = OUT; i >= 1; i--) cols.push({ t: -i / OUT });
  for (const xx of [-XB, -1.5, -w - 3 * e, -w - e, -w + e, -w + 3 * e, -0.5, 0, 0.5, w - 3 * e, w - e, w + e, w + 3 * e, 1.5, XB]) {
    cols.push({ x: xx, inside: Math.abs(xx) < w });
  }
  for (let i = 1; i < OUT; i++) cols.push({ t: i / OUT });
  const radii = [RM - 0.01, 11.6,      // it runs on a hair under the picture's disc, whose edge is straight from corner to corner
     13.0, 14.4, 15.6, RF - e, RF + e, 16.8, NOTCH_R0 - 3 * e, NOTCH_R0 - e, NOTCH_R0 + e, NOTCH_R0 + 3 * e, 17.6, 18.3, rBreak - e, rBreak + e, D.backR];
  const nc = cols.length, nj = nc * NOTCHES;
  const point = (i, j, out) => {
    const r = radii[i], c = cols[j % nc], sector = Math.floor(j / nc);
    let a;
    if (c.x !== undefined) a = Math.asin(c.x / r);
    else { const edge = Math.asin(XB / r); a = Math.sign(c.t) * (edge + (half - edge) * Math.abs(c.t)); }
    const phi = Math.PI / 2 + sector * 2 * half + a;
    let z = r <= RF ? H : H - (r - RF) * slope;
    if (c.inside && r > NOTCH_R0) z = Math.min(z, H - NOTCH_DEPTH);
    out[0] = r * Math.cos(phi); out[1] = r * Math.sin(phi); out[2] = z;
  };
  const p = [0, 0, 0];
  // nothing here works out occlusion: a slot's floor is darkened by hand, most at its closed end
  const shade = (i, j, out) => {
    const r = radii[i], inside = cols[j % nc].inside && r > NOTCH_R0;
    out[0] = out[1] = out[2] = inside ? 0.62 + 0.38 * Math.min(1, (r - NOTCH_R0) / (rBreak - NOTCH_R0)) : 1;
  };
  const g = gridGeo(radii.length, nj, point, (i, j, out) => {
    point(i, j % nj, p);
    out[0] = 0.5 + p[0] / (2 * HALF); out[1] = 0.5 + p[1] / (2 * HALF);
  }, { closedJ: true, color: shade });
  return { geo: outward(g), rBreak };
}

function part(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export async function buildBack({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'back';
  const warn = msg => report.warnings.push(`back: ${msg}`);

  // the engraved face: its own steel, grained in circles, with the lettering and the picture sunk into it and frosted. The part inside the
  // circle is a mesh of its own, and the seam lies in the circle's floor
  const cut = engraving(M.maxAniso, renderer?.capabilities?.maxTextureSize || 4096), f = face();
  const steel = new THREE.MeshPhysicalMaterial({
    color: 0xeceef1, metalness: 1, roughness: 0.86, anisotropy: 0.55,
    map: cut.map, bumpMap: cut.data, bumpScale: CUT, roughnessMap: cut.data, vertexColors: true,
  });
  trueWalls(steel);
  group.add(part(f.geo, steel, 'back face'));
  // A fan of 160 from the very middle to its edge, which stands 0.002 over the face so that no crack shows: the wrist view lays the strap by these
  // corners (kit/wrist.js, measure), and with them elsewhere it lies a pixel or two off. The middle is a corner of its own for each slice, with the
  // slice's own grain: one corner for all would have no direction, and a grain without one turns the whole disc black
  const middle = new THREE.RingGeometry(0, RM, 160, 1), flatP = middle.attributes.position, flatU = middle.attributes.uv, n = 161;
  for (let i = 0; i < flatP.count; i++) { flatP.setZ(i, H + 0.002); flatU.setXY(i, 0.5 + flatP.getX(i) / (2 * HALF), 0.5 + flatP.getY(i) / (2 * HALF)); }
  middle.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3 * flatP.count).fill(1), 3));
  middle.setIndex(Array.from({ length: 160 }, (_, k) => [n + k, n + k + 1, k]).flat());
  outward(middle); const grainAt = middle.attributes.tangent; for (let k = 0; k < n; k++) grainAt.setXYZW(k, grainAt.getX(n + k), grainAt.getY(n + k), 0, 1);
  group.add(part(middle, steel, 'back picture'));
  for (const g of [f.geo, middle]) { const t = g.attributes.tangent; for (let i = 0; i < t.count; i++) if (!(Math.hypot(t.getX(i), t.getY(i)) > 0.9)) { warn('a corner of the face has no direction of grain: what it touches comes out black'); break; } }

  // the edge wall, up into the mid-case
  group.add(part(lathe([[[D.backR, -TUCK], [D.backR, H - RIM_DROP]]], { segs: 240 }), M.brushed, 'back edge'));

  // checks of its own
  let triangles = 0;
  group.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry;
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (/crystal|glass|lens/.test(o.name)) warn(`the mesh "${o.name}" is named like glass`);
  });
  if (triangles > 25000) warn(`${triangles} triangles, over the 25000 allowed`);
  if (!(f.rBreak < D.backR - 0.1)) warn('the tool slots run out past the rim');
  if (!(TEXT_R - TEXT_CAP / 2 > RM + 0.6 && TEXT_R + TEXT_CAP / 2 < NOTCH_R0 - 0.6)) warn('the lettering does not clear the disc and the slots');
  if (!(D.backR < D.caseEdgeR - 0.1)) warn('the back is wider than the mid-case allows');
  if (!(space > 0.03)) warn(`two letters of the engraving stand ${space.toFixed(2)} mm apart`);
  report.back = { triangles, notches: NOTCHES, ring: WORDS.map((w) => w[0]).join(' '), motto: MOTTO.map((w) => w[0]).join(' '), letterSpace: +space.toFixed(3) };

  // seen from behind, 3 o'clock is on the left: a half turn about the 12-6 axis puts the lettering right
  group.rotation.y = Math.PI;
  return { group };
}
