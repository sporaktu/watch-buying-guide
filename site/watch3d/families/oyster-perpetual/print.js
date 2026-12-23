// The dial's letters as this model's own drawings, and the relief an engraving is lit by: for the dial, the rehaut and the
// engraved wall of the case. One for all sizes; where each letter stands is the size's own (dial.js).
import { TAU } from '../../kit/geo.js';

// ROLEX, drawn in units of its cap height: [width, draw]. Heavy stems and thin slabs with round ends, as measured on the
// maker's front picture: stems 0.25 of the cap, slabs 0.13.
const STEM = 0.245, SLAB = 0.13, FOOT = SLAB / 2, HEAD = 1 - SLAB / 2;
/** Lines joined end to end, `w` thick, with round ends and corners. */
function rule(x, w, ...pts) {
  x.lineWidth = w; x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
  x.stroke();
}
/** A slab from its outer left to its outer right end. */
const slab = (x, a, b, y) => rule(x, SLAB, [a + SLAB / 2, y], [b - SLAB / 2, y]);
const stem = (x, mid) => { x.fillRect(mid - STEM / 2, FOOT, STEM, 1 - SLAB); };
/** The pointed serif at the end of an arm: from the arm at height y, `up` tall, its outer edge at `right`. */
function beak(x, right, y, up) {
  x.lineWidth = 0.07; x.beginPath();
  x.moveTo(right - 0.3, y); x.quadraticCurveTo(right - 0.15, y + up * 0.25, right - 0.115, y + up * 0.86);
  x.lineTo(right - 0.035, y + up * 0.86); x.lineTo(right - 0.035, y); x.closePath();
  x.fill(); x.stroke();
}
export const SERIF = {
  R: [1.256, (x) => {
    x.beginPath();
    x.moveTo(0.2, 1); x.lineTo(0.8, 1); x.bezierCurveTo(1.08, 1, 1.2, 0.87, 1.2, 0.69); x.bezierCurveTo(1.2, 0.5, 1.06, 0.385, 0.8, 0.385); x.lineTo(0.2, 0.385); x.closePath();
    x.moveTo(0.3, 0.855); x.lineTo(0.74, 0.855); x.bezierCurveTo(0.88, 0.855, 0.945, 0.79, 0.945, 0.695); x.bezierCurveTo(0.945, 0.59, 0.88, 0.53, 0.74, 0.53); x.lineTo(0.3, 0.53); x.closePath();
    x.fill('evenodd');
    stem(x, 0.245); slab(x, 0, 0.5, HEAD); slab(x, 0, 0.48, FOOT); slab(x, 0.78, 1.256, FOOT);
    x.beginPath(); x.moveTo(0.66, 0.42); x.lineTo(0.94, 0.42); x.quadraticCurveTo(1.02, 0.25, 1.16, 0.1); x.lineTo(0.87, 0.08); x.closePath(); x.fill();
  }],
  O: [1.152, (x) => {
    x.beginPath(); x.ellipse(0.576, 0.5, 0.576, 0.52, 0, 0, TAU); x.ellipse(0.576, 0.5, 0.335, 0.385, 0, 0, TAU); x.fill('evenodd');
  }],
  L: [1.028, (x) => { stem(x, 0.25); slab(x, 0.02, 0.48, HEAD); slab(x, 0, 1.0, FOOT); beak(x, 1.028, FOOT, 0.27); }],
  E: [1.13, (x) => {
    stem(x, 0.21); slab(x, 0, 1.09, HEAD); slab(x, 0, 1.11, FOOT); beak(x, 1.13, FOOT, 0.27); beak(x, 1.108, HEAD, -0.27);
    rule(x, 0.145, [0.25, 0.51], [0.68, 0.51]);
    x.lineWidth = 0.08; x.beginPath(); x.moveTo(0.62, 0.51); x.quadraticCurveTo(0.7, 0.55, 0.73, 0.62); x.lineTo(0.77, 0.62); x.lineTo(0.77, 0.4); x.lineTo(0.73, 0.4); x.quadraticCurveTo(0.7, 0.47, 0.62, 0.51); x.closePath(); x.fill(); x.stroke();
  }],
  X: [1.232, (x) => {
    slab(x, 0, 0.47, HEAD); slab(x, 0.83, 1.232, HEAD); slab(x, 0.01, 0.45, FOOT); slab(x, 0.76, 1.232, FOOT);
    x.lineCap = 'butt'; rule(x, 0.205, [0.255, 0.89], [0.965, 0.11]); rule(x, 0.15, [0.255, 0.11], [0.975, 0.89]); x.lineCap = 'round';
  }],
};
/** One slab-serif letter between x0 and x1, its foot at y0 and `cap` tall. */
export function serif(x, ch, x0, x1, y0, cap) {
  const [w, draw] = SERIF[ch];
  x.save();
  x.translate(x0, y0); x.scale((x1 - x0) / w, cap);
  x.strokeStyle = x.fillStyle; x.lineCap = x.lineJoin = 'round';
  draw(x);
  x.restore();
}

// The sans lines: letters as centre lines in a unit box, stroked at the line's own weight, so stretching a letter to its
// measured width never changes how thick it is. 'M' move, 'L' lines, 'C' curves.
const S = [['M', 0.97, 0.8], ['C', 0.9, 0.96, 0.7, 1, 0.5, 1], ['C', 0.22, 1, 0.05, 0.9, 0.05, 0.75], ['C', 0.05, 0.42, 1, 0.62, 1, 0.26], ['C', 1, 0.08, 0.8, 0, 0.5, 0], ['C', 0.25, 0, 0.06, 0.06, 0, 0.23]];
const BOWL = [['M', 0, 0], ['L', 0, 1, 0.58, 1], ['C', 0.86, 1, 1, 0.9, 1, 0.72], ['C', 1, 0.53, 0.86, 0.43, 0.58, 0.43], ['L', 0, 0.43]];
const SANS = {
  A: [['M', 0, 0], ['L', 0.5, 1, 1, 0], ['M', 0.17, 0.29], ['L', 0.83, 0.29]],
  C: [['M', 1, 0.76], ['C', 0.97, 0.92, 0.8, 1, 0.53, 1], ['C', 0.18, 1, 0, 0.86, 0, 0.62], ['L', 0, 0.38], ['C', 0, 0.14, 0.18, 0, 0.53, 0], ['C', 0.8, 0, 0.97, 0.08, 1, 0.24]],
  D: [['M', 0, 0], ['L', 0, 1, 0.42, 1], ['C', 0.82, 1, 1, 0.82, 1, 0.5], ['C', 1, 0.18, 0.82, 0, 0.42, 0], ['L', 0, 0]],
  E: [['M', 1, 1], ['L', 0, 1, 0, 0, 1, 0], ['M', 0, 0.51], ['L', 0.88, 0.51]],
  F: [['M', 1, 1], ['L', 0, 1, 0, 0], ['M', 0, 0.48], ['L', 0.86, 0.48]],
  G: [['M', 1, 0.78], ['C', 0.95, 0.93, 0.78, 1, 0.53, 1], ['C', 0.18, 1, 0, 0.86, 0, 0.62], ['L', 0, 0.38], ['C', 0, 0.14, 0.18, 0, 0.53, 0], ['C', 0.8, 0, 1, 0.08, 1, 0.3], ['L', 1, 0.46, 0.56, 0.46]],
  H: [['M', 0, 0], ['L', 0, 1], ['M', 1, 0], ['L', 1, 1], ['M', 0, 0.5], ['L', 1, 0.5]],
  I: [['M', 0.5, 0], ['L', 0.5, 1]],
  L: [['M', 0, 1], ['L', 0, 0, 1, 0]],
  M: [['M', 0, 0], ['L', 0, 1, 0.5, 0.27, 1, 1, 1, 0]],
  N: [['M', 0, 0], ['L', 0, 1, 1, 0, 1, 1]],
  O: [['M', 0.5, 1], ['C', 0.16, 1, 0, 0.84, 0, 0.6], ['L', 0, 0.4], ['C', 0, 0.16, 0.16, 0, 0.5, 0], ['C', 0.84, 0, 1, 0.16, 1, 0.4], ['L', 1, 0.6], ['C', 1, 0.84, 0.84, 1, 0.5, 1]],
  P: BOWL,
  R: [...BOWL, ['M', 0.56, 0.43], ['L', 1, 0]],
  S,
  T: [['M', 0, 1], ['L', 1, 1], ['M', 0.5, 1], ['L', 0.5, 0]],
  U: [['M', 0, 1], ['L', 0, 0.36], ['C', 0, 0.12, 0.18, 0, 0.5, 0], ['C', 0.82, 0, 1, 0.12, 1, 0.36], ['L', 1, 1]],
  V: [['M', 0, 1], ['L', 0.5, 0, 1, 1]],
  W: [['M', 0, 1], ['L', 0.25, 0, 0.5, 0.95, 0.75, 0, 1, 1]],
  Y: [['M', 0, 1], ['L', 0.5, 0.45, 1, 1], ['M', 0.5, 0.45], ['L', 0.5, 0]],
  // the round noughts of 100 YEARS (dial.js), wider than the engraver's
  o: [['M', 0.5, 1], ['C', 0.79, 1, 1, 0.79, 1, 0.5], ['C', 1, 0.21, 0.79, 0, 0.5, 0], ['C', 0.21, 0, 0, 0.21, 0, 0.5], ['C', 0, 0.79, 0.21, 1, 0.5, 1]],
  // only for the engraving between the lugs (case.js): its 3 has a flat top
  X: [['M', 0, 1], ['L', 1, 0], ['M', 1, 1], ['L', 0, 0]],
  '.': [['M', 0.5, 0], ['L', 0.5, 0.001]],
  0: [['M', 0.5, 1], ['C', 0.16, 1, 0, 0.84, 0, 0.6], ['L', 0, 0.4], ['C', 0, 0.16, 0.16, 0, 0.5, 0], ['C', 0.84, 0, 1, 0.16, 1, 0.4], ['L', 1, 0.6], ['C', 1, 0.84, 0.84, 1, 0.5, 1]],
  1: [['M', 0.1, 0.76], ['L', 0.55, 1, 0.55, 0]],
  2: [['M', 0, 0.76], ['C', 0, 0.92, 0.2, 1, 0.5, 1], ['C', 0.8, 1, 1, 0.9, 1, 0.72], ['C', 1, 0.48, 0.4, 0.3, 0, 0], ['L', 1, 0]],
  3: [['M', 0.05, 1], ['L', 0.95, 1, 0.45, 0.6], ['C', 0.8, 0.6, 1, 0.5, 1, 0.3], ['C', 1, 0.1, 0.8, 0, 0.5, 0], ['C', 0.2, 0, 0.03, 0.08, 0, 0.22]],
  4: [['M', 0.72, 0], ['L', 0.72, 1, 0, 0.3, 1, 0.3]],
  6: [['M', 0.92, 0.84], ['C', 0.82, 0.96, 0.7, 1, 0.53, 1], ['C', 0.16, 1, 0, 0.76, 0, 0.4], ['L', 0, 0.34], ['C', 0, 0.11, 0.18, 0, 0.5, 0], ['C', 0.82, 0, 1, 0.11, 1, 0.31], ['C', 1, 0.52, 0.82, 0.62, 0.5, 0.62], ['C', 0.24, 0.62, 0.05, 0.52, 0, 0.36]],
};
/** One sans letter with its ink from x0 to x1 and y0 to y0 + cap, `w` thick, its corners a little rounded. */
export function sans(x, ch, x0, x1, y0, cap, w) {
  const ax = x0 + w / 2, ay = y0 + w / 2, sx = x1 - x0 - w, sy = cap - w, soft = w * 0.3;
  const X = (u) => ax + u * sx, Y = (v) => ay + v * sy;
  const path = new Path2D();
  for (const [op, ...n] of SANS[ch]) {
    if (op === 'M') path.moveTo(X(n[0]), Y(n[1]));
    else if (op === 'L') for (let i = 0; i < n.length; i += 2) path.lineTo(X(n[i]), Y(n[i + 1]));
    else path.bezierCurveTo(X(n[0]), Y(n[1]), X(n[2]), Y(n[3]), X(n[4]), Y(n[5]));
  }
  x.save();
  x.strokeStyle = x.fillStyle; x.lineCap = 'square'; x.lineJoin = 'round'; x.lineWidth = w - 2 * soft;
  for (let i = 0; i < 8; i++) {
    x.save(); x.translate(soft * Math.cos(i * TAU / 8), soft * Math.sin(i * TAU / 8)); x.stroke(path); x.restore();
  }
  x.restore();
}

/**
 * Turns a canvas painted white on black (white is cut away) into the normal map of that cut. Each pass softens the walls,
 * until a thin stroke is one rounded groove; `deep` is how steep they are.
 */
export function cutNormals(x, w, h, passes, deep) {
  const px = x.getImageData(0, 0, w, h), src = px.data;
  let H = Float32Array.from({ length: w * h }, (_, i) => src[i * 4] / 255);
  for (let pass = 0; pass < passes; pass++) {
    const B = H.slice();
    for (let j = 2; j < h - 2; j++) for (let i = 2; i < w - 2; i++) {
      const k = j * w + i;
      B[k] = (H[k] * 2 + H[k - 1] + H[k + 1] + H[k - w] + H[k + w] + H[k - 2] + H[k + 2] + H[k - 2 * w] + H[k + 2 * w]) / 10;
    }
    H = B;
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, gx = i && i < w - 1 ? (H[k + 1] - H[k - 1]) * deep : 0, gy = j && j < h - 1 ? (H[k - w] - H[k + w]) * deep : 0;
    const l = Math.hypot(gx, gy, 1);   // cut in, so the slope is the drawing's own, not its reverse
    src[k * 4] = 127.5 + 127.5 * gx / l; src[k * 4 + 1] = 127.5 + 127.5 * gy / l; src[k * 4 + 2] = 127.5 + 127.5 / l; src[k * 4 + 3] = 255;
  }
  x.putImageData(px, 0, 0);
}
