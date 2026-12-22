// The CASIO wordmark, drawn from looking at it: the applied letters on the dial (Casio's front picture enlarged 14 times, 323
// px to a capital), and the same letters on the case back and the clasp. Plain numbers, no three.js.
// Units: the capital is 1 high, the baseline is y = 0. Each corner is [x, y, radius].
import { roundPoly } from '../../kit/geo.js';

const V = 0.27, H = 0.22;   // [R] the upright and the level strokes

const C = (w = 1.15) => ({ w, outline: [[w, 0.40, 0.03], [w - V, 0.40, 0.03], [w - V, H, 0.06], [V, H, 0.10], [V, 1 - H, 0.10], [w - V, 1 - H, 0.06], [w - V, 0.60, 0.03], [w, 0.60, 0.03], [w, 1, 0.30], [0, 1, 0.30], [0, 0, 0.30], [w, 0, 0.30]], holes: [] });
const A = (w = 1.14) => ({ w, outline: [[0, 0, 0.02], [0.295, 0, 0.02], [0.375, 0.205, 0.02], [w - 0.375, 0.205, 0.02], [w - 0.295, 0, 0.02], [w, 0, 0.02], [w - 0.365, 1, 0.08], [0.365, 1, 0.08]], holes: [[[0.45, 0.40, 0.02], [w - 0.45, 0.40, 0.02], [w - 0.535, 0.76, 0.03], [0.535, 0.76, 0.03]]] });
const S = (w = 1.10) => ({ w, outline: [[w, 0.69, 0.03], [w - V, 0.69, 0.03], [w - V, 1 - H, 0.05], [V, 1 - H, 0.08], [V, 0.61, 0.08], [w, 0.61, 0.27], [w, 0, 0.29], [0, 0, 0.29], [0, 0.31, 0.03], [V, 0.31, 0.03], [V, H, 0.05], [w - V, H, 0.08], [w - V, 0.39, 0.08], [0, 0.39, 0.27], [0, 1, 0.29], [w, 1, 0.29]], holes: [] });
const I = (w = 0.29) => ({ w, outline: [[0, 0, 0.02], [w, 0, 0.02], [w, 1, 0.02], [0, 1, 0.02]], holes: [] });
const O = (w = 1.21) => ({ w, outline: [[0, 0, 0.32], [w, 0, 0.32], [w, 1, 0.32], [0, 1, 0.32]], holes: [[[V, H, 0.11], [w - V, H, 0.11], [w - V, 1 - H, 0.11], [V, 1 - H, 0.11]]] });
const GAPS = [0.05, 0.045, 0.115, 0.115];   // [R] between the letters

/**
 * The word at a capital height `cap` (mm), its middle at (0, 0): { width, letters: [{ outline, holes }] }, every line a closed
 * list of [x, y]. width: what the word measures across; pass `fit` to stretch it to a width read off a picture.
 */
export function casio(cap, { fit = 0, steps = 6 } = {}) {
  const set = [C(), A(), S(), I(), O()], full = set.reduce((s, l) => s + l.w, 0) + GAPS.reduce((a, b) => a + b, 0);
  const kx = fit ? fit / full : cap;
  let x = -full / 2;
  const letters = set.map((l, i) => {
    const at = x; x += l.w + (GAPS[i] || 0);
    const line = (pts) => roundPoly(pts, 0, steps).map(([u, v]) => [(u + at) * kx, (v - 0.5) * cap]);
    return { outline: line(l.outline), holes: l.holes.map(line) };
  });
  return { width: full * kx, letters };
}
/** The word as one path on a canvas whose unit is the millimetre with y up (kit/type.js's mmCanvas), filled with `fill`. */
export function paintCasio(x, cap, { fit = 0, fill = '#000' } = {}) {
  x.fillStyle = fill;
  for (const { outline, holes } of casio(cap, { fit }).letters) {
    x.beginPath();
    for (const line of [outline, ...holes]) { line.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.closePath(); }
    x.fill('evenodd');
  }
}
