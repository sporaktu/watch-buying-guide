// The Tank Française's dials: a silvered plate brushed from 12 to 6 (27 and 30.5 mm) or in rays (21.2 mm), three shallow frames cut into it, the
// minute marks and the words printed in black, and the Roman numerals as pieces of metal set on it, flat and polished with rolled edges.
//
// Each numeral is put together from straight strokes and small feet; united() joins them into one outline, and that is raised as a plate. How far
// a place lies from the outline is painted into the same picture as the print (green: the outline 1, 0.1 mm away 0), and the shader rolls
// the edges by it and lays a soft shade round the metal's foot. The metal mirrors one broad light over the watch's upper left, as in the maker's
// pictures: up there its edges flash, down on the right they are nearly black, and the flat top keeps its tone.
import * as THREE from '../../vendor/three.module.js';
import { merge, roundPoly } from '../../kit/geo.js';
import { plate as blank } from '../../kit/finishes.js';
import { roundCorners } from '../../kit/link.js';
import { sans } from './lettering.js';
import { drawName, drawSign, drawSwiss } from './numerals.js';
import { widest } from './finish.js';

const { PI, sin, cos, abs, sign, min, max, hypot } = Math, f = (v) => v.toFixed(5);

/**
 * NOT IN DIMS: everything on the dials [R], mm from the middle, x to 3 o'clock, y to 12. Read off the maker's macros (WSTA0129-4, WSTA0105-3, WSTA0067-6),
 * each first laid flat on its twelve hour blocks (0.01 mm left over); then every stroke fitted to the picture by least squares, about 0.02 mm good.
 *   lines    the middle lines of the feet, [inner, outer], on the four sides; foot: how thick a foot is
 *   strokes  [side, ...]: four figures: a thick stroke [u, u at the inner line, u, u at the outer]; three: a thin one [u inner, u outer, width];
 *            eight: a V, [u inner, u outer] of the thick stroke's far and near edge and of the thin one's outer and inner edge; else a drawn piece
 *   serifs   from u to u: [those on the inner line, those on the outer]
 *   grooves  half sizes of the three frames and the round of their corners; gap: where the outermost is open for SWISS MADE; beside: at the date
 *   track    half sizes of the middle line of the marks; hour, minute: [width, length along the way out]; quarter: how wide at 12, 3, 6 and 9
 *   name, swiss, sign   as in numerals.js
 */
const DIALS = {
  '21-2': {
    foot: 0.125, lines: { top: [4.611, 6.360], right: [4.569, 6.299], bot: [-4.614, -6.342], left: [-4.640, -6.370] },
    strokes: {
      XII: ['top', [-0.51, 0.03, -1.42, -0.86], [0.17, 0.64, 0.17, 0.65], [0.89, 1.36, 0.9, 1.36], [-1.43, 0.01, 0.12]],
      I: ['top', [2.51, 3.06, 3.44, 3.96]],
      II: ['right', [2.81, 3.36, 3.8, 4.35], [1.98, 2.53, 2.97, 3.52]],
      III: ['right', [0.49, 0.97, 0.48, 0.97], [-0.24, 0.25, -0.24, 0.25], [-0.95, -0.47, -0.96, -0.47]],
      IIII: ['right', [-2.32, -1.73, -3.31, -2.71], [-3.14, -2.56, -4.13, -3.55], [-3.97, -3.39, -4.96, -4.39], [-4.81, -4.22, -5.78, -5.23]],
      V: ['bot', [2.44, 4.21, 1.71, 3.51, 2.37, 2.53, 2.51, 2.65]],
      VI: ['bot', [-0.92, -0.45, -0.91, -0.44], [0.36, 1.07, 0.03, 0.49, 0.3, -0.37, 0.45, -0.24]],
      VII: ['bot', [-4.05, -3.48, -5.04, -4.48], [-3.22, -2.66, -4.22, -3.66], [-1.94, -2.1, -2.42, -2.58, -2.01, -3.6, -1.8, -3.4]],
      VIII: ['left', [-2.27, -1.71, -3.26, -2.7], [-3.09, -2.55, -4.08, -3.52], [-3.92, -3.37, -4.91, -4.34], [-4.64, -6.25, -4.13, -5.54, -4.59, -4.91, -4.86, -5.04]],
      IX: ['left', [-0.97, -0.49, -0.96, -0.49], [0.49, 1.03, -0.43, 0.12], [-0.38, 1.03, 0.17]],
      X: ['left', [3.03, 3.51, 2.88, 3.36]],
      XI: ['top', [-3.52, -2.76, -5.47, -4.71], [-2.59, -2, -3.58, -3], [-4.44, -3.76, 0.12]],
    },
    serifs: {
      top: [[[-4.7, -4.15], [-3.78, -1.82], [-1.66, -1.14], [-0.76, 1.6], [2.26, 3.27]], [[-5.64, -4.43], [-4.09, -2.74], [-1.64, -0.61], [-0.29, 1.61], [3.13, 4.18]]],
      right: [[[1.79, 3.59], [-1.19, 1.21], [-5.04, -1.52]], [[2.75, 4.6], [-1.2, 1.25], [-6, -2.44]]],
      bot: [[[-4.3, -2.44], [-1.15, -0.21]], [[-5.24, -3.19], [-2.82, -1.86], [-1.17, -0.04], [0.28, 1.27], [2.29, 2.85], [3.27, 4.39]]],
      left: [[[2.82, 3.73], [0.29, 1.28], [-1.2, -0.09], [-4.18, -1.48]], [[2.64, 3.6], [0.76, 1.34], [-1.22, 0.41], [-5.17, -2.42], [-6.45, -5.32]]],
    },
    grooves: { frames: [[4.21, 4.235], [3.36, 3.35], [6.73, 6.78]], corner: 0.17, gap: [-1.83, 1.75] },
    track: { x: 3.77, y: 3.785, hour: [0.36, 0.38], quarter: 0.36, minute: [0.065, 0.3], round: 0.06 },
    name: [-2.53, 2.51, 1.89, 0.555], swiss: [-1.47, 1.51, -6.9, 0.28, 0.052],
    // in the X: its thin stroke is only two printed stubs, and between them stands CAR over the thick stroke and TIER under it
    sign: { cap: 0.165, wide: 0.86, bolder: 0.012, from: [-5.994, 4.043], to: [-4.84, 2.385], at: [0, 0.21, 0.445, 1.49, 1.647, 1.804, 2.02] },
    stubs: [[[-6.33, 4.735], [-6.33, 4.145], 0.115], [[-4.6, 2.35], [-4.59, 1.83], 0.135]],
    fills: [[[-6.32, 4.5], [-6.28, 4.5], [-6.1, 4.3], [-6.1, 4.23], [-6.15, 4.2], [-6.24, 4.25], [-6.32, 4.25]], [[-4.6, 2.3], [-4.66, 2.27], [-4.74, 2.2], [-4.66, 2], [-4.6, 1.95]]],
  },
  '27': {
    foot: 0.165, lines: { top: [6.107, 8.373], right: [6.036, 8.284], bot: [-6.052, -8.299], left: [-6.073, -8.328] },
    strokes: {
      XII: ['top', [-0.65, 0.16, -1.86, -1.05], [0.23, 0.96, 0.23, 0.95], [1.12, 1.85, 1.12, 1.82], [-1.79, 0.05, 0.27]],
      I: ['top', [3.06, 3.92, 4.38, 5.21]],
      II: ['right', [3.7, 4.54, 5.03, 5.86], [2.64, 3.48, 3.96, 4.79]],
      III: ['right', [0.63, 1.34, 0.63, 1.34], [-0.3, 0.41, -0.3, 0.41], [-1.21, -0.52, -1.21, -0.52]],
      IIII: ['right', [-3, -2.2, -4.3, -3.52], [-4.04, -3.26, -5.35, -4.58], [-5.1, -4.32, -6.4, -5.63], [-6.14, -5.37, -7.45, -6.69]],
      V: ['bot', [3.65, 5.98, 2.91, 4.98, 3.47, 3.65, 3.67, 3.88]],
      VI: ['bot', [-1.31, -0.59, -1.31, -0.58], [0.51, 1.44, -0.08, 0.67, 0.33, -0.56, 0.58, -0.28]],
      VII: ['bot', [-5.32, -4.46, -6.61, -5.76], [-4.25, -3.42, -5.54, -4.7], [[-3.33, -6.86], [-3.22, -6.98], [-3.17, -6.98], [-3.31, -8.31], [-2.53, -8.31], [-2.45, -5.87]]],
      VIII: ['left', [-3, -2.15, -4.31, -3.48], [-4.07, -3.23, -5.39, -4.56], [-5.13, -4.3, -6.46, -5.63], [-6.12, -8.38, -5.21, -7.39, -5.95, -6.4, -6.23, -6.62]],
      IX: ['left', [-1.3, -0.6, -1.3, -0.61], [0.69, 1.52, -0.53, 0.29], [-0.46, 1.4, 0.22]],
      X: ['left', [3.93, 4.64, 3.74, 4.43], [2.63, 5.85, 0.22]],
      XI: ['top', [-4.55, -3.5, -7.14, -6.1], [-3.46, -2.64, -4.74, -3.93], [-5.75, -4.88, 0.25]],
    },
    serifs: {
      top: [[[-6.11, -5.38], [-4.85, -2.38], [-2.12, -1.37], [-0.94, 2.12], [2.82, 4.21]], [[-7.33, -5.79], [-5.26, -3.65], [-2.1, -0.78], [-0.35, 2.09], [4.11, 5.46]]],
      right: [[[2.39, 4.81], [-1.5, 1.61], [-6.45, -1.95]], [[3.67, 6.07], [-1.5, 1.6], [-7.71, -3.24]]],
      bot: [[[-5.6, -3.18], [-1.57, -0.33]], [[-6.86, -4.11], [-3.6, -2.33], [-1.58, -0.03], [0.39, 1.7], [3.41, 4.12], [4.65, 6.18]]],
      left: [[[3.65, 4.89], [2.3, 3.06], [0.41, 1.74], [-1.58, -0.08], [-5.41, -1.94]], [[5.43, 6.19], [3.44, 4.72], [1, 1.74], [-1.59, 0.57], [-6.85, -3.19], [-8.49, -7.08]]],
    },
    grooves: { frames: [[5.555, 5.585], [4.455, 4.48], [8.71, 8.83]], corner: 0.17, gap: [-2.3, 2.43] },
    track: { x: 5.01, y: 5.04, hour: [0.36, 0.38], quarter: 0.4, minute: [0.046, 0.35], round: 0.02 },
    name: [-2.97, 2.97, 2.755, 0.65], swiss: [-1.93, 1.95, -9, 0.29, 0.05],
    sign: { cap: 0.165, wide: 0.86, bolder: 0, from: [-4.225, -8.025], to: [-3.405, -7.12], at: [0, 0.212, 0.439, 0.653, 0.81, 0.977, 1.22] },
  },
  '30-5': {
    foot: 0.18, lines: { top: [6.735, 9.337], right: [6.752, 9.343], bot: [-6.682, -9.296], left: [-6.749, -9.399] },
    strokes: {
      XII: ['top', [-0.76, 0.12, -2.16, -1.25], [0.25, 1.04, 0.22, 1.04], [1.26, 2.04, 1.25, 2.04], [-2.03, 0, 0.23]],
      I: ['top', [3.47, 4.33, 5, 5.84]],
      II: ['right', [4.07, 4.88, 5.43, 6.33], [2.97, 3.76, 4.36, 5.19]],
      III: ['right', [0.68, 1.39, 0.68, 1.39], [-0.35, 0.39, -0.32, 0.39], [-1.34, -0.61, -1.34, -0.61]],
      IIII: ['right', [-3.31, -2.44, -4.8, -3.94], [-4.48, -3.6, -5.97, -5.11], [-5.66, -4.77, -7.13, -6.28], [-6.81, -5.94, -8.3, -7.44]],
      V: ['bot', [4, 6.74, 2.91, 5.65, 3.84, 4.1, 4.12, 4.33]],
      VI: ['bot', [-1.39, -0.61, -1.38, -0.6], [0.6, 1.68, 0.01, 0.76, 0.48, -0.56, 0.83, -0.31]],
      VII: ['bot', [-5.82, -5.03, -7.33, -6.43], [-4.52, -3.75, -6.03, -5.24], [[-3.7, -7.68], [-3.6, -7.79], [-3.54, -7.79], [-3.66, -9.31], [-2.78, -9.31], [-2.7, -6.61]]],
      VIII: ['left', [-3.24, -2.38, -4.78, -3.91], [-4.42, -3.56, -5.95, -5.08], [-5.59, -4.72, -7.12, -6.26], [-6.78, -9.28, -5.95, -8.29, -6.69, -7.19, -7.02, -7.39]],
      IX: ['left', [-1.46, -0.7, -1.47, -0.68], [0.73, 1.55, -0.67, 0.32], [-0.56, 1.6, 0.26]],
      X: ['left', [4.47, 5.21, 4.24, 5], [2.95, 6.66, 0.24]],
      XI: ['top', [-5.1, -3.95, -8.06, -6.91], [-3.81, -2.92, -5.35, -4.45], [-6.5, -5.51, 0.24]],
    },
    serifs: {
      top: [[[-6.8, -6.16], [-5.46, -2.64], [-2.39, -1.72], [-1.07, 2.38], [3.19, 4.7]], [[-8.29, -6.54], [-5.83, -4.1], [-2.43, -0.92], [-0.33, 2.36], [4.62, 6.13]]],
      right: [[[2.6, 5.25], [-7.13, -2.15]], [[4.02, 6.68], [-1.66, 1.73], [-8.56, -3.58]]],
      bot: [[[-6.17, -3.46], [-1.71, -0.28]], [[-7.62, -4.62], [-3.99, -2.54], [-1.72, -0.06], [0.5, 2], [3.9, 4.52], [5.24, 6.96]]],
      left: [[[4.18, 5.52], [2.73, 3.4], [0.38, 1.86], [-1.76, -0.19], [-5.92, -2.08]], [[6.25, 6.94], [3.91, 5.31], [1.23, 1.91], [-1.79, 0.56], [-7.57, -3.52], [-9.32, -7.82]]],
    },
    short: { III: 8.2 },      // [R] beside the date: the III is shorter and stands on a bar of its own, flush with its strokes
    grooves: { frames: [[6.21, 6.2], [4.93, 4.94], [9.82, 9.85]], corner: 0.17, gap: [-2.65, 2.85], beside: [-1.66, 1.78] },
    track: { x: 5.59, y: 5.575, hour: [0.385, 0.43], quarter: 0.45, minute: [0.046, 0.4], round: 0.04, skip: [13, 14, 15, 16, 17] },
    name: [-3.38, 3.4, 2.935, 0.7], swiss: [-2.37, 2.37, -10.05, 0.35, 0.055], auto: { left: -2.704, foot: -4, cap: 0.4375, pen: 0.04 },
    sign: { cap: 0.185, wide: 0.86, bolder: 0, from: [-4.767, -8.976], to: [-3.839, -7.964], at: [0, 0.224, 0.476, 0.74, 0.906, 1.11, 1.373] },
    date: { x: 6.84, y: 0.03, frame: [1.155, 1.015], hole: [0.82, 0.7], slope: 0.22, disc: 0.36, digit: [0.58, 0.85, 0.15], one: 0.155, gap: 0.11 },
  },
};
const ROLL = 0.1, WINDOW = 0.07;      // [R] the edge of the metal is rolled over so far; half the width of a groove
/** The figures of the dial that fits this case. */
export const dialOf = (D) => Object.values(DIALS).reduce((a, b) => (abs(b.grooves.frames[2][0] - D.openX) < abs(a.grooves.frames[2][0] - D.openX) ? b : a));

// ------------------------------------------------------------------------------------------------ outlines

const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const within = (p, x, y) => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; return odd; };
const cross = ([a, b], [c, d]) => { const [ex, ey, gx, gy] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]], t = ((c[0] - a[0]) * gy - (c[1] - a[1]) * gx) / (ex * gy - ey * gx); return [a[0] + ex * t, a[1] + ey * t]; };

/** The strokes and feet of a dial as plain polygons, all turning anticlockwise. */
function pieces({ lines, foot, strokes, serifs, short = {} }) {
  const out = [], add = (p) => out.push(area(p) < 0 ? p.reverse() : p), side = (on) => on === 'left' || on === 'right';
  for (const [name, [on, ...list]] of Object.entries(strokes)) {
    const [q0, q1] = lines[on], way = sign(q1), at = (u, q) => (side(on) ? [q, u] : [u, q]), start = short[name] ? short[name] + way * foot * 0.4 : q0;
    for (const p of list) {
      if (Array.isArray(p[0])) add(p.map((c) => [...c]));
      else if (p.length === 4) add([at(p[0], start), at(p[1], start), at(p[3], q1), at(p[2], q1)]);
      else if (p.length === 3) { const h = p[2] / 2 * hypot(1, (p[1] - p[0]) / (q1 - q0)); add([at(p[0] - h, q0), at(p[0] + h, q0), at(p[1] + h, q1), at(p[1] - h, q1)]); }
      else { const [far, close, outer, inner] = [0, 2, 4, 6].map((i) => [at(p[i], q0), at(p[i + 1], q1)]); add([cross(far, outer), far[1], close[1], cross(close, inner), inner[1], outer[1]]); }
    }
    if (short[name]) { const u = list.flat(), a = short[name], b = a + way * foot * 0.8; add([at(min(...u) - 0.004, a), at(max(...u) + 0.004, a), at(max(...u) + 0.004, b), at(min(...u) - 0.004, b)]); }
  }
  for (const on of Object.keys(serifs)) serifs[on].forEach((row, k) => { const q = lines[on][k], h = foot / 2, at = (u, v) => (side(on) ? [v, u] : [u, v]); for (const [a, b] of row) add([at(a, q - h), at(b, q - h), at(b, q + h), at(a, q + h)]); });
  return out;
}

/** All that the polygons cover together, as closed lines with the metal on their left: borders anticlockwise, holes clockwise. No two edges may lie on one another. */
export function united(polygons) {
  const kept = [];
  polygons.forEach((p, i) => p.forEach((a, k) => {
    const b = p[(k + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], cuts = [0, 1];
    polygons.forEach((q, j) => { if (j !== i) q.forEach((c, m) => {
      const d = q[(m + 1) % q.length], ex = d[0] - c[0], ey = d[1] - c[1], w = dx * ey - dy * ex; if (abs(w) < 1e-12) return;
      const t = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / w, u = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / w; if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t);
    }); });
    cuts.sort((s, t) => s - t);
    for (let n = 0; n + 1 < cuts.length; n++) { const [s, t] = [cuts[n], cuts[n + 1]], m = (s + t) / 2; if (t - s > 1e-9 && !polygons.some((q, j) => j !== i && within(q, a[0] + dx * m, a[1] + dy * m))) kept.push([[a[0] + dx * s, a[1] + dy * s], [a[0] + dx * t, a[1] + dy * t]]); }
  }));
  const lines = [];
  while (kept.length) {
    const [a, b] = kept.pop(), line = [a]; let end = b;
    while (hypot(end[0] - a[0], end[1] - a[1]) > 1e-6) {
      const i = kept.findIndex(([c]) => hypot(c[0] - end[0], c[1] - end[1]) < 1e-6); if (i < 0) throw new Error(`an outline is open at ${end.map((v) => v.toFixed(3))}`);
      line.push(end); [[, end]] = kept.splice(i, 1);
    }
    lines.push(line);
  }
  return lines;
}

/** Corners rounded as the maker's are: the feet's ends nearly half round, sharp points a little blunt, a soft fillet where strokes meet. */
function softened(line, foot) {
  const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1]); let p = line.filter((a, i) => far(a, line[(i + line.length - 1) % line.length]) > 0.012);
  const turn = (i) => { const n = p.length, a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n]; return Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])); };
  p = p.filter((_, i) => abs(turn(i)) > 0.03);
  return roundCorners(p.map((b, i) => { const t = turn(i), n = p.length, room = 0.46 * min(far(b, p[(i + n - 1) % n]), far(b, p[(i + 1) % n])); return [...b, min(t > 0 ? (t > 2 ? 0.05 : 0.44 * foot) : 0.4 * foot, room / Math.tan(abs(t) / 2)), max(2, Math.ceil(abs(t) / 0.4))]; }));
}

/** The numerals of a dial: [{ border, holes }]. */
export function numerals(set) {
  const all = united(pieces(set)).map((l) => softened(l, set.foot)), holes = all.filter((l) => area(l) < 0);
  return all.filter((l) => area(l) > 0).map((border) => ({ border, holes: holes.filter((h) => within(border, ...h[0])) }));
}

// ------------------------------------------------------------------------------------------------ the painted picture

const trace = (x, p) => { p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };

/** The minute marks: each along its own way out from the middle, cut level with the side it stands on. */
function marks(x, { x: tx, y: ty, hour, quarter, minute, round, skip = [] }) {
  x.lineJoin = 'round'; x.lineWidth = round;
  for (let m = 0; m < 60; m++) {
    if (skip.includes(m)) continue;
    const a = m * PI / 30, s = sin(a), c = cos(a), level = ty * abs(s) <= tx * abs(c), [wide, long] = m % 15 === 0 ? [quarter, hour[1]] : m % 5 ? minute : hour, h = (wide - round) / 2, l = (long - round) / 2;
    const end = (d, k) => { const r = level ? ((ty + d) * sign(c) + k * s) / c : ((tx + d) * sign(s) - k * c) / s; return [r * s + k * c, r * c - k * s]; };
    x.beginPath(); trace(x, [end(-l, -h), end(-l, h), end(l, h), end(l, -h)]); x.fill(); x.stroke();
  }
}

// AUTOMATIC in thin wide capitals [R] WSTA0067-6: [where it begins in mm, its strokes in cap heights]
const AUTO = [[-2.704, 'A'], [-1.999, 'U'], [-1.365, 'T'], [-0.767, 'O'], [-0.004, 'M'], [0.737, 'A'], [1.321, 'T'], [1.982, 'I'], [2.192, 'C']], THIN = {
  A: [[0, 0], [0.5, 1], [0.75, 1], [1.26, 0], null, [0.19, 0.38], [1.07, 0.38]], U: [[0, 1], [0, 0.42], [0.04, 0.2], [0.16, 0.06], [0.34, 0], [0.68, 0], [0.86, 0.06], [0.98, 0.2], [1.02, 0.42], [1.02, 1]],
  T: [[0, 1], [1.1, 1], null, [0.55, 1], [0.55, 0]], M: [[0, 0], [0, 1], [0.59, 0.27], [1.17, 1], [1.17, 0]], I: [[0, 0], [0, 1]],
  O: Array.from({ length: 41 }, (_, i) => [0.585 + 0.585 * cos(i * PI / 20), 0.5 + 0.53 * sin(i * PI / 20)]), C: Array.from({ length: 31 }, (_, i) => { const a = (38 + 284 * i / 30) * PI / 180; return [0.6 + 0.6 * cos(a), 0.5 + 0.53 * sin(a)]; }),
};
function automatic(x, { left, foot, cap, pen }) {
  x.lineWidth = pen; x.lineCap = 'butt'; x.lineJoin = 'round'; x.beginPath(); const h = cap - pen;
  for (const [at, ch] of AUTO) { let on = false; for (const p of THIN[ch]) { if (!p) { on = false; continue; } x[on ? 'lineTo' : 'moveTo'](at - AUTO[0][0] + left + p[0] * h, foot + pen / 2 + p[1] * h); on = true; } }
  x.stroke();
}

/** Red: the print. Green: how near the numerals' outline is. */
function paint(set, outlines, w, h, k) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
  x.beginPath(); for (const { border, holes } of outlines) for (const p of [border, ...holes]) trace(x, p);
  x.lineJoin = 'round'; const n = Math.ceil(ROLL * k);
  for (let i = 0; i < n; i++) { const near_ = (i + 0.5) / n; x.strokeStyle = `rgb(0,${Math.round(255 * near_)},0)`; x.lineWidth = 2 * ROLL * (1 - i / n); x.stroke(); }
  x.globalCompositeOperation = 'lighter'; x.fillStyle = x.strokeStyle = '#f00';
  marks(x, set.track); drawName(x, set); drawSwiss(x, set); drawSign(x, set); if (set.auto) automatic(x, set.auto);
  for (const [a, b, wide] of set.stubs || []) { x.lineCap = 'round'; x.lineWidth = wide; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); }
  x.lineJoin = 'round'; x.lineWidth = 0.03; for (const p of set.fills || []) { x.beginPath(); trace(x, p); x.fill(); x.stroke(); }
  return c;
}

// ------------------------------------------------------------------------------------------------ the light

/** Puts lines into three.js's own shader; a line it no longer has is an error, not a silent miss. */
function hook(m, key, { uniforms, head, swaps }) {
  const put = (src, [from, to]) => { if (!src.includes(from)) throw new Error(`the page's shader has no ${from}`); return src.replace(from, () => to); };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = [['void main() {', 'varying vec3 vAt, vFace, vAcross, vUp, vOut;\nvoid main() {'], ['#include <begin_vertex>', `#include <begin_vertex>
  vAt = position; vFace = normal; vAcross = ( modelViewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz; vUp = ( modelViewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz; vOut = ( modelViewMatrix * vec4( 0.0, 0.0, 1.0, 0.0 ) ).xyz;`]].reduce(put, s.vertexShader);
    s.fragmentShader = [['void main() {', `${HEAD}${head}\nvoid main() {`], ...swaps].reduce(put, s.fragmentShader);
  };
  m.customProgramCacheKey = () => `tank française ${key}`;
  m.userData.sparkle = { room: 'soft', strength: 1 };       // the display case gives matt parts half its room; the dial takes all of it
  return m;
}

const HEAD = `
varying vec3 vAt, vFace, vAcross, vUp, vOut;
uniform sampler2D uPaint; uniform vec2 uSize; uniform float uDots; uniform vec3 uGround;
const vec3 LIGHT = vec3( 0.2126, 0.7152, 0.0722 );
// the light that must leave a surface for the screen to show the colour c: the page's Neutral tone curve turned back
vec3 sent( vec3 c ) {
  float top = max( c.r, max( c.g, c.b ) );
  if ( top > 0.76 ) c *= ( 0.0576 / ( 1.0 - min( top, 0.97 ) ) + 0.52 ) / top;
  float low = min( c.r, min( c.g, c.b ) );
  return c + ( low < 0.04 ? sqrt( max( low, 0.0 ) / 6.25 ) - low : 0.04 );
}
/** A direction of the page, or one seen from the eye, in the dial's own frame. */
vec3 ours( vec3 v ) { return vec3( dot( v, normalize( vAcross ) ), dot( v, normalize( vUp ) ), dot( v, normalize( vOut ) ) ); }
vec3 lamp( float side ) { return ours( normalize( ( viewMatrix * vec4( -70.0 * side, 89.0, 122.0, 0.0 ) ).xyz ) ); }      // the page's key lamp, kit/stage.js, and its fellow on the right
float chance( ivec2 p ) {
  uvec2 v = uvec2( p ) * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v ^= v >> 16u;
  return float( v.x ) / 4294967296.0 - 0.5;
}
/** Grain \`wide\` mm across; finer than the screen's dots it fades. */
float grain( vec2 at, float wide, float dots ) {
  vec2 p = at / wide, i = floor( p ), t = smoothstep( 0.0, 1.0, p - i ); ivec2 n = ivec2( i );
  return mix( mix( chance( n ), chance( n + ivec2( 1, 0 ) ), t.x ), mix( chance( n + ivec2( 0, 1 ) ), chance( n + ivec2( 1, 1 ) ), t.x ), t.y ) * ( 1.0 - smoothstep( 0.6, 1.8, dots / wide ) );
}`;
// how much light falls here: 1 on a white matt dial by day; the hands' shadows are deeper than the page's lamps leave them [R]
const DAY = 1.59, DAY_CASE = 1.57, LIT = `
  float day = ${f(DAY)};
  #ifdef USE_ENVMAP
    day = mix( day, ${f(DAY_CASE)}, step( envMapIntensity, 0.6 ) );      // the display case
  #endif
  float lit = pow( min( dot( totalDiffuse, LIGHT ) / day, 1.03 ), 1.35 );`;
const AT = `
  vec2 at = vAt.xy, dx = dFdx( at ), dy = dFdy( at ), spot = at / uSize + 0.5;
  float dots = max( max( length( dx ), length( dy ) ), 1e-4 );`;

// The ground's own tone, from \`at\` (mm from the middle) and \`dots\` (mm a dot of the screen).
const PATTERN = {
  // hair lines from 12 to 6. Seen square to them they are light; tipped along them they darken, and never bleach
  brushed: `
    vec3 h = normalize( eye + lamp( 1.0 ) ); float along = h.y / h.z - 0.309;
    tone *= mix( 0.8, 1.0, exp( -5.0 * along * along ) );
    tone *= 1.0 + uGrain * ( 1.15 * grain( vec2( at.x, at.y * 0.05 ), 0.017, dots ) + 0.55 * grain( vec2( at.x + 3.7, at.y * 0.09 ), 0.034, dots ) + 0.18 * grain( vec2( at.x + 9.1, at.y * 0.04 ), 0.1, dots ) + 1.15 * grain( at + 5.3, 0.021, dots ) );`,
  // rays from the middle: light where they lie square to a lamp. Two lamps make the four bright fans of WSTA0129-4, at 45, 130, 225 and 310 degrees
  sunray: `
    float far = max( length( at ), 1e-3 ), turn = atan( at.x, at.y ); vec2 out_ = at / far; vec3 a = normalize( eye + lamp( 1.0 ) ), b = normalize( eye + lamp( -1.0 ) );
    float p = dot( out_, a.xy ) / a.z, q = dot( out_, b.xy ) / b.z, wide = dots * 6.0 / max( far, 1.0 ),
      hair = grain( vec2( turn * 6.0, far * 0.045 ), 0.018, wide ) + 0.5 * grain( vec2( turn * 6.0 + 5.0, far * 0.07 ), 0.036, wide ) + 0.18 * grain( vec2( turn * 6.0 + 11.0, far * 0.03 ), 0.1, wide );
    float sheer = exp( -p * p / 0.038 ) + 0.94 * exp( -q * q / 0.038 ) + 0.1 * out_.x * out_.x; sheer = clamp( sheer / ( 1.0 + 0.12 * sheer ) + 1.1 * uGrain * hair, 0.0, 1.05 );
    tone = mix( sqrt( uShade ), sqrt( uLight ), sheer ); tone *= tone; tone *= 1.0 + uGrain * ( 0.6 * hair + 1.3 * grain( at + 5.3, 0.021, dots ) );`,
};
const GRAIN = { brushed: 0.26, 'brushed-date': 0.18, sunray: 0.24, 'sunray-gold': 0.28 };      // [R] the macros: 9, 6, 10 and 12 steps of 255 from dot to dot
// The frames [R] the macros, against the ground: the groove's floor where it runs up and down and where it runs across, its edge turned from the lamp, its edge turned to it
// in tones of the screen, hence the power below
const FRAME = { brushed: [0.97, 0.86, 0.7, 1.05], 'brushed-date': [1.03, 1.04, 0.92, 1.06], sunray: [1.02, 1.05, 0.86, 1.08], 'sunray-gold': [1, 1, 0.88, 1.05] };
// how wide the print's edge is rolled: the 21.2's is thick and soft, the others' thin
const THICK = { sunray: 0.07, 'sunray-gold': 0.07 };

/** The dial's plate: brushing, frames, print and the shade at the numerals' foot. The slopes round the date have no brushing. */
function groundOf(paint_, dots, [w, h], face, set, id) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }), color = (c) => ({ value: new THREE.Color(c) }), { frames, corner, gap, beside } = set.grooves;
  return hook(m, `ground ${face.pattern}`, {
    uniforms: { uPaint: { value: paint_ }, uSize: { value: new THREE.Vector2(w, h) }, uDots: { value: dots }, uGround: color(face.ground), uLight: color(face.light ?? face.ground), uShade: color(face.shade ?? face.ground), uInk: color(face.ink), uCut: color(face.groove ?? face.ground), uFloor: { value: face.groove === undefined ? 0 : 1 },
      uGrain: { value: GRAIN[id] }, uFrame: { value: new THREE.Vector4(...FRAME[id].map((v) => v ** 2.2)) }, uThick: { value: THICK[id] ?? 0.018 }, uFrames: { value: frames.map((v) => new THREE.Vector2(...v)) }, uGap: { value: new THREE.Vector4(...gap, ...(beside || [9, 9])) } },
    head: `
uniform vec3 uLight, uShade, uInk, uCut; uniform float uGrain, uFloor, uThick; uniform vec4 uFrame; uniform vec2 uFrames[ 3 ]; uniform vec4 uGap;`,
    swaps: [
      ['#include <roughnessmap_fragment>', `${AT}
  float roughnessFactor = 1.0;`],
      ['#include <opaque_fragment>', `{
  ${LIT}
  vec3 eye = ours( normalize( vViewPosition ) ), key = lamp( 1.0 ), tone = uGround;
  if ( vFace.z > 0.98 ) {
    {${PATTERN[face.pattern]}
    }
    // the frames: round grooves, one side of each in shade and the other in light
    for ( int i = 0; i < 3; i ++ ) {
      vec2 q = abs( at ) - uFrames[ i ] + ${f(corner)}, o = max( q, 0.0 ); float d = length( o ) + min( max( q.x, q.y ), 0.0 ) - ${f(corner)}, w = max( ${f(WINDOW)}, 0.8 * dots ), g = d / w; if ( abs( g ) > 1.6 ) continue;
      vec2 away = q.x > 0.0 && q.y > 0.0 ? normalize( o ) : q.x > q.y ? vec2( 1.0, 0.0 ) : vec2( 0.0, 1.0 ); away *= vec2( at.x < 0.0 ? -1.0 : 1.0, at.y < 0.0 ? -1.0 : 1.0 );
      float open_ = 0.0, soft = max( 0.04, dots );
      if ( i == 2 && at.y < 0.0 && q.y > q.x ) open_ = smoothstep( uGap.x - soft, uGap.x, at.x ) * ( 1.0 - smoothstep( uGap.y, uGap.y + soft, at.x ) );
      if ( i == 0 && at.x > 0.0 && q.x > q.y ) open_ = smoothstep( uGap.z - soft, uGap.z, at.y ) * ( 1.0 - smoothstep( uGap.w, uGap.w + soft, at.y ) );
      float in_ = ( 1.0 - smoothstep( 1.0 - 0.6 * dots / w, 1.0 + 0.9 * dots / w, abs( g ) ) ) * ( 1.0 - open_ ) * min( ${f(WINDOW)} / w, 1.0 );
      float side_ = -sign( g ) * dot( away, key.xy ) / 0.68, rim = smoothstep( 0.45, 0.75, abs( g ) ), cross_ = abs( away.y );       // the wall leans back towards the middle of the groove
      vec3 floor_ = mix( tone * mix( uFrame.x, uFrame.y, cross_ ), uCut, uFloor * 0.85 );
      tone = mix( tone, min( floor_ * mix( 1.0, side_ > 0.0 ? mix( 1.0, uFrame.w, side_ ) : mix( 1.0, uFrame.z, min( -1.4 * side_, 1.0 ) ), rim ), vec3( 0.93 ) ), in_ );
    }
  } else { lit = sqrt( lit ); tone *= 1.0 + 0.5 * max( dot( vFace.xy, key.xy ), 0.0 ); }       // the slopes of the date's frame: little darker than the dial on the shaded side, a little lighter on the other [R]
  vec4 dab = textureGrad( uPaint, spot, 0.7 * dx / uSize, 0.7 * dy / uSize );
  // the print stands up a little: its edges shine where they face the lamp
  float e = max( uThick * 0.6, dots ), lod = log2( max( uThick * 1.2, dots ) * uDots );
  vec2 slope = vec2( textureLod( uPaint, spot + vec2( e, 0.0 ) / uSize, lod ).r - textureLod( uPaint, spot - vec2( e, 0.0 ) / uSize, lod ).r, textureLod( uPaint, spot + vec2( 0.0, e ) / uSize, lod ).r - textureLod( uPaint, spot - vec2( 0.0, e ) / uSize, lod ).r );
  float shine = smoothstep( 0.12, 0.6, -dot( slope, normalize( key.xy + 1e-4 ) ) ) * ( 1.0 - smoothstep( 0.03, 0.08, dots ) );
  float foot = vFace.z > 0.98 ? textureLod( uPaint, spot, max( log2( dots * uDots ), 0.0 ) ).g : 0.0;
  vec3 ground = tone * lit * ( 1.0 - 0.34 * foot * foot );
  outgoingLight = sent( mix( ground, uInk * lit + 0.15 * shine * lit, dab.r ) );
}
#include <opaque_fragment>`],
    ],
  });
}

/** The numerals' metal. uGround is the tone of its flat top; row: the middle lines of the rows across and beside, and half their height; line: how
 *  much of the dark line at its foot shows on the lit side too [R] plain on the 27, hardly on the others. */
function metalOf(paint_, dots, [w, h], color, row, line) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  return hook(m, 'numerals', {
    uniforms: { uPaint: { value: paint_ }, uSize: { value: new THREE.Vector2(w, h) }, uDots: { value: dots }, uGround: { value: new THREE.Color(color) }, uRow: { value: new THREE.Vector3(...row) }, uFoot: { value: line } },
    head: `
uniform vec3 uRow; uniform float uFoot;`,
    swaps: [
      ['#include <roughnessmap_fragment>', `${AT}
  float roughnessFactor = 1.0;`],
      ['#include <opaque_fragment>', `{
  ${LIT}
  // the way to the outline and how near it is: there the metal is rolled over
  float e = max( 0.012, 0.8 * dots ), lod = max( log2( max( dots, 0.008 ) * uDots ), 0.0 ), g = textureLod( uPaint, spot, lod ).g;
  vec2 way = vec2( textureLod( uPaint, spot + vec2( e, 0.0 ) / uSize, lod ).g - textureLod( uPaint, spot - vec2( e, 0.0 ) / uSize, lod ).g, textureLod( uPaint, spot + vec2( 0.0, e ) / uSize, lod ).g - textureLod( uPaint, spot - vec2( 0.0, e ) / uSize, lod ).g ) * ${f(ROLL / 2)} / e;
  float sure = min( length( way ), 1.0 ), lean = 1.15 * g * smoothstep( 0.1, 0.8, sure ); vec2 to = way / max( length( way ), 1e-4 );
  // [R] in every numeral the tone falls from its upper edge to its lower one: its top is a little domed across the row
  vec2 dome = abs( at.y ) > uRow.y - uRow.z ? vec2( 0.0, at.y - sign( at.y ) * uRow.y ) : vec2( at.x - sign( at.x ) * uRow.x, 0.0 );
  vec3 n = normalize( vec3( to * sin( lean ) + 0.04 * clamp( dome / uRow.z, -1.0, 1.0 ), cos( lean ) ) ); if ( vFace.z < 0.1 ) n = normalize( vFace );
  vec3 eye = ours( normalize( vViewPosition ) ), key = lamp( 1.0 ), back = reflect( -eye, n );
  // one broad light round the lamp: the flat top lies on its slope, so the tone runs over the dial and goes as the watch turns
  float s = dot( back, key ), turn = dot( to, normalize( key.xy + 1e-4 ) ) * smoothstep( 0.1, 0.8, sure );
  float k = clamp( 1.0 + 1.9 * ( s - 0.733 ), 0.62, 1.22 );       // the flat never goes black, nor as light as the dial: the hours stay readable
  k = mix( k, 2.3, smoothstep( 0.05, 0.45, turn ) * smoothstep( 0.1, 0.35, g ) );       // the roll towards the lamp shines
  k = mix( k, 0.1, ( 1.0 - smoothstep( -0.4, 0.35, turn ) ) * smoothstep( 0.36, 0.62, g ) );       // the roll away from it mirrors the dark
  k *= mix( 1.0, 0.45, smoothstep( 0.8, 0.95, g ) * mix( 1.0, uFoot, smoothstep( 0.2, 0.5, turn ) ) );       // and right at the foot a dark line
  if ( vFace.z < 0.1 ) k = 0.3 + 0.5 * max( dot( vFace.xy, key.xy ), 0.0 );
  vec3 tone = min( uGround * k, vec3( 0.93 ) );
  outgoingLight = sent( tone * lit );
}
#include <opaque_fragment>`],
    ],
  });
}

// ------------------------------------------------------------------------------------------------ the parts

/** One closed ring of quads from rounded rectangle to rounded rectangle: [half x, half y, corner, z], their faces turned to the eye. */
function ring(a, b, [cx, cy]) {
  const [p, q] = [a, b].map(([hx, hy, r]) => roundPoly([[hx, -hy], [hx, hy], [-hx, hy], [-hx, -hy]], r, 5)), P = [], N = [];
  p.forEach((_, i) => { const j = (i + 1) % p.length, v = [[...p[i], a[3]], [...p[j], a[3]], [...q[j], b[3]], [...q[i], b[3]]].map(([x, y, z]) => new THREE.Vector3(x + cx, y + cy, z));
    const n = v[1].clone().sub(v[0]).add(v[2].clone().sub(v[3])).cross(v[3].clone().sub(v[0]).add(v[2].clone().sub(v[1]))).normalize();
    for (const k of [0, 1, 2, 0, 2, 3]) { P.push(v[k].x, v[k].y, v[k].z); N.push(n.x, n.y, n.z); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
const bare = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(o.attributes)) if (n !== 'position' && n !== 'normal') o.deleteAttribute(n); return o; };

/** The date of the day on its disc: rounded black figures, the disc in shade under the window's upper and left edge. */
function disc({ hole, digit: [wide, tall, pen], one, gap }, face, aniso) {
  const c = document.createElement('canvas'), k = 300, W = 2 * hole[0] + 0.1, H = 2 * hole[1] + 0.1, map = new THREE.CanvasTexture(c); c.width = Math.round(W * k); c.height = Math.round(H * k); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
  const x = c.getContext('2d'), tone = new THREE.Color(face.ground).getStyle(), ink = new THREE.Color(face.ink).getStyle();
  const show = (day) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = tone; x.fillRect(0, 0, c.width, c.height);
    for (const [dx, dy, reach, dark] of [[0, 1, 0.4, 0.55], [1, 0, 0.4, 0.6], [-1, 0, 0.1, 0.3]]) { const g = x.createLinearGradient(dx < 0 ? c.width : 0, 0, dx * reach * k + (dx < 0 ? c.width : 0), dy * reach * k); g.addColorStop(0, `rgba(20,20,22,${dark})`); g.addColorStop(0.5, `rgba(20,20,22,${dark * 0.3})`); g.addColorStop(1, 'rgba(20,20,22,0)'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); }
    x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2); x.strokeStyle = ink; x.lineCap = 'round'; x.lineJoin = 'round';
    const list = [...String(day)], w = list.map((d) => (d === '1' ? one : wide)), all = w.reduce((s, v) => s + v, gap * (list.length - 1)); let at = -all / 2;
    list.forEach((d, i) => {
      if (d === '1') { x.lineWidth = one; x.beginPath(); x.moveTo(at + one / 2, -tall / 2 + one / 2); x.lineTo(at + one / 2, tall / 2 - one / 2); x.stroke(); }      // [R] a plain bar
      else { const spare = 0.1 * (tall - pen); sans(x, d, at + (wide + spare) / 2, -tall / 2, tall, wide + spare, pen / tall); }      // it leaves a tenth of the height free behind a letter
      at += w[i] + gap;
    });
    map.needsUpdate = true;
  };
  return { map, show, W, H };
}

export default (size) => ({
  buildDial({ face, model, renderer, report }) {
    const D = size.of(model), look = face(model), set = dialOf(D), group = new THREE.Group(), own = [], add = (name, g, m) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; own.push(g, m); group.add(o); return o; }; group.name = 'dial';
    const outlines = numerals(set), w = 2 * D.openX, h = 2 * D.openY, k = widest(renderer, 3072) / max(w, h), aniso = renderer ? min(16, renderer.capabilities.getMaxAnisotropy()) : 8;
    const paint_ = new THREE.CanvasTexture(paint(set, outlines, w, h, k)); own.push(paint_); paint_.format = THREE.RGFormat; paint_.colorSpace = THREE.NoColorSpace; paint_.anisotropy = aniso;

    // the plate, with the date's window in it: a sloping frame, then a short straight wall down to the disc
    const X = D.bezelX - 0.1, Y = D.bezelY - 0.1, top = D.dialTop, d = set.date, edge = roundPoly([[X, -Y], [X, Y], [-X, Y], [-X, -Y]], max(D.bezelR - 0.1, 0.1), 8);
    const cut = d ? [roundPoly([[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => [d.x + a * d.frame[0], d.y + b * d.frame[1]]), 0.03, 3)] : [];
    const sheet = blank(edge, { holes: cut, z0: top - D.dialT, z1: top, bevel: 0 }), parts = [sheet.top, sheet.edge];
    if (d) parts.push(ring([...d.frame, 0.03, top], [...d.hole, 0.09, top - d.slope], [d.x, d.y]), ring([...d.hole, 0.09, top - d.slope], [...d.hole, 0.09, top - d.disc - 0.02], [d.x, d.y]));
    add('dial plate', merge(parts.map(bare)), groundOf(paint_, k, [w, h], look, set, model.dial));

    // the numerals
    const raised = outlines.flatMap(({ border, holes }) => { const p = blank(border, { holes, z0: top - 0.02, z1: top + D.numT, bevel: 0.03, steps: 2 }); return [bare(p.top), bare(p.edge)]; });
    const metal = add('dial numerals', merge(raised), metalOf(paint_, k, [w, h], look.metal, [(set.lines.left[0] + set.lines.left[1]) / -2, (set.lines.top[0] + set.lines.top[1]) / 2, (set.lines.top[1] - set.lines.top[0] + set.foot) / 2], model.dial === 'brushed' ? 0.8 : 0.15)); metal.castShadow = true;

    let tick;
    if (d) {
      const date = disc(d, look, aniso), m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: date.map, roughness: 1, metalness: 0 }), g = new THREE.PlaneGeometry(date.W, date.H), deep = { value: 0 }; g.translate(d.x, d.y, top - d.disc); own.push(date.map);
      m.onBeforeRender = (_, scene) => { deep.value = scene.children.some((o) => o.name === 'wrist') ? 1 - THREE.MathUtils.smoothstep(m.envMap ? m.envMapIntensity : scene.environmentIntensity, 0.003, 0.06) : 0; };      // 1 where there is hardly any light at all, such as under a new moon
      add('date disc', g, hook(m, 'date', { uniforms: { uDeep: deep }, head: 'uniform float uDeep;', swaps: [['#include <opaque_fragment>', `{
  float day = ${f(DAY)};
  outgoingLight = diffuseColor.rgb * min( dot( totalDiffuse, LIGHT ) / max( dot( diffuseColor.rgb, LIGHT ), 1e-3 ) / day, 1.03 );
  outgoingLight = mix( sent( outgoingLight ), outgoingLight, uDeep );      // the page darkens deep shade once more, and in the dark the date must not escape it
}
#include <opaque_fragment>`]] }));
      let day = 0; tick = (now) => { const n = now.getDate(); if (n !== day) { day = n; date.show(n); if (report) report.date = n; } }; tick(new Date());
    }
    return { group, tick, dispose() { for (const o of own) o.dispose(); } };
  },
});
