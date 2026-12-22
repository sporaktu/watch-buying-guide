// Flat shapes and turned pieces for the movement, all facing +Z in mm: outlines of bridges, teeth, springs and engraved letters.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, insetPoly } from '../../kit/geo.js';

export const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
export const from = (c, r, deg) => [c[0] + r * Math.cos(deg * DEG), c[1] + r * Math.sin(deg * DEG)];
export const move = (pts, c) => pts.map((p) => [p[0] + c[0], p[1] + c[1]]);
export const circle = (c, r, n = 48) => Array.from({ length: n }, (_, i) => from(c, r, 360 * i / n));
/** Points on a circle from one angle to another (degrees anticlockwise from +x), whichever way that runs. */
export function arcOf(c, r, d0, d1, step = 3) {
  const n = Math.max(1, Math.ceil(Math.abs(d1 - d0) / step));
  return Array.from({ length: n + 1 }, (_, i) => from(c, r, d0 + (d1 - d0) * i / n));
}
/** A ring's sector as one outline. */
export const sector = (c, r0, r1, d0, d1, step) => [...arcOf(c, r1, d0, d1, step), ...arcOf(c, r0, d1, d0, step)];
/** Without points that fall on the one before. */
export function tidy(pts, least = 0.004) {
  const out = [], near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= least;
  for (const p of pts) if (!out.length || !near(p, out[out.length - 1])) out.push(p);
  while (out.length > 3 && near(out[0], out[out.length - 1])) out.pop();
  return out;
}
/** A smooth line through an open run of points (Catmull-Rom), n steps between two. */
export function smooth(pts, n = 4) {
  const out = [], at = (i) => pts[Math.min(pts.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  return [...out, pts[pts.length - 1]];
}
/** Around the outside of circles [centre, radius] that overlap one after another in a row. */
export function chain(list, step = 3) {
  const cut = ([c, r], [d, s]) => {      // where circle c leaves and enters circle d, degrees on c
    const l = Math.hypot(d[0] - c[0], d[1] - c[1]), a = Math.atan2(d[1] - c[1], d[0] - c[0]) / DEG;
    const h = Math.acos((l * l + r * r - s * s) / (2 * l * r)) / DEG;
    return [a - h, a + h];
  };
  const up = (a, b) => { while (b < a) b += 360; return b; }, there = [], back = [];
  list.forEach((k, i) => {
    const next = list[i + 1] && cut(k, list[i + 1]), last = list[i - 1] && cut(k, list[i - 1]);
    if (!last) { there.push(...arcOf(...k, next[1], up(next[1], next[0]), step)); return; }
    if (!next) { there.push(...arcOf(...k, last[1], up(last[1], last[0]), step)); return; }
    there.push(...arcOf(...k, last[1], up(last[1], next[0]), step));
    back.unshift(...arcOf(...k, next[1], up(next[1], last[0]), step));
  });
  return tidy([...there, ...back], 0.02);
}
/** The outline of a bar along a run of points, `w` wide at each (one width or a list), its ends round or cut square. */
export function bar(pts, w, round = true) {
  const n = pts.length, half = (i) => (Array.isArray(w) ? w[i] : w) / 2, L = [], R = [], T = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    T.push(t); L.push([p[0] - t[1] * half(i), p[1] + t[0] * half(i)]); R.push([p[0] + t[1] * half(i), p[1] - t[0] * half(i)]);
  });
  const cap = (c, t, h) => (round ? [1, 2, 3, 4, 5].map((k) => { const f = Math.PI * k / 6; return [c[0] + h * (Math.cos(f) * t[1] + Math.sin(f) * t[0]), c[1] + h * (Math.sin(f) * t[1] - Math.cos(f) * t[0])]; }) : []);
  return [...R, ...cap(pts[n - 1], T[n - 1], half(n - 1)), ...L.reverse(), ...cap(pts[0], [-T[0][0], -T[0][1]], half(0))];
}

// ---- teeth. A share of the pitch from the tooth's middle, and the height there: a slim rounded tip and a wide round gullet.
const WINDING = [[0, 1], [0.045, 0.96], [0.085, 0.84], [0.125, 0.62], [0.17, 0.36], [0.22, 0.15], [0.29, 0.03], [0.4, 0]];
const TRAIN = [[0, 1], [0.1, 0.9], [0.18, 0.6], [0.22, 0.28], [0.27, 0.06], [0.38, 0]];
/** A wheel's outline, tip radius r, one tooth's middle at `phase` (radians). fine: the winding wheels' tooth, else the train's. */
export function teeth(r, n, depth, { phase = 0, winding = false } = {}) {
  const row = winding ? WINDING : TRAIN, tooth = [...row.slice(1).reverse().map(([t, h]) => [-t, h]), ...row], out = [];
  for (let i = 0; i < n; i++) for (const [t, h] of tooth) out.push(polar(r - depth * (1 - h), phase + TAU * (i + t) / n));
  return out;
}
/** An escape wheel's outline: clubbed teeth that lead clockwise. */
export function clubs(r, n, depth) {
  const tooth = [[0, 0], [0.16, 0.45], [0.3, 0.93], [0.42, 1], [0.5, 0.8], [0.52, 0.45], [0.62, 0.12], [0.8, 0]], out = [];
  for (let i = 0; i < n; i++) for (const [t, h] of tooth) out.push(polar(r - depth * (1 - h), -TAU * (i + t) / n));
  return out;
}

/** The polished cone round a screw or a jewel: from the face at radius r1 down to r0, then the wall of the hole. */
export const sink = (c, r1, r0, deep = 0.2) => {
  const run = [0, 0.25, 0.5, 0.75, 1].map((t) => [r1 + (r0 - r1) * t, -deep * (t * 0.72 + 0.28 * t * t)]);
  return lathe([run, [[r0, -deep], [r0, -0.6]]], { segs: 36 }).translate(c[0], c[1], 0);
};

// ---- engraved letters, as strokes: x to the right, y up, one capital 1 tall about its middle
const S_LINE = smooth([[0.25, 0.34], [0.14, 0.47], [-0.03, 0.5], [-0.19, 0.43], [-0.25, 0.28], [-0.19, 0.13], [0, 0.02], [0.19, -0.11], [0.26, -0.28], [0.18, -0.44], [0, -0.5], [-0.16, -0.46], [-0.26, -0.33]], 3);
const LINES = {
  N: [[-0.26, -0.5], [-0.26, 0.5], [0.26, -0.5], [0.26, 0.5]], V: [[-0.29, 0.5], [0, -0.5], [0.29, 0.5]], I: [[0, 0.5], [0, -0.5]],
  W: [[-0.42, 0.5], [-0.21, -0.5], [0, 0.42], [0.21, -0.5], [0.42, 0.5]], L: [[-0.2, 0.5], [-0.2, -0.5], [0.24, -0.5]],
  J: [[0.14, 0.5], [0.14, -0.3], [0.09, -0.44], [-0.03, -0.5], [-0.17, -0.45]], S: S_LINE,
  1: [[-0.16, 0.3], [0.04, 0.5], [0.04, -0.5]], 7: [[-0.22, 0.5], [0.24, 0.5], [-0.06, -0.5]],
};
/** A line with a width and mitred corners; a corner too sharp for a mitre is cut off on its outside. */
function stroke(pts, w) {
  const n = pts.length, L = [], R = [], h = w / 2;
  const dir = (i) => { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const side = (p, t, s) => [p[0] - t[1] * h * s, p[1] + t[0] * h * s];
  pts.forEach((p, i) => {
    if (i === 0 || i === n - 1) { const t = dir(Math.min(i, n - 2)), e = i ? h : -h, q = [p[0] + t[0] * e, p[1] + t[1] * e]; L.push(side(q, t, 1)); R.push(side(q, t, -1)); return; }
    const a = dir(i - 1), b = dir(i), k = 1 + a[0] * b[0] + a[1] * b[1], left = a[0] * b[1] - a[1] * b[0] > 0;
    const mitre = (s) => [p[0] - (a[1] + b[1]) * h * s / k, p[1] + (a[0] + b[0]) * h * s / k];
    for (const [list, s] of [[L, 1], [R, -1]]) {
      if (k > 0.9 || left === (s > 0)) { list.push(mitre(s)); continue; }
      const c = side(p, a, s), d = side(p, b, s);
      list.push([c[0] + a[0] * h * 0.8, c[1] + a[1] * h * 0.8], [d[0] - b[0] * h * 0.8, d[1] - b[1] * h * 0.8]);
    }
  });
  return [...R, ...L.reverse()];
}
function glyph(ch, w) {
  const h = w / 2;
  if (ch === 'E') return [[-0.22 - h, -0.5 - h], [0.24, -0.5 - h], [0.24, -0.5 + h], [-0.22 + h, -0.5 + h], [-0.22 + h, -h], [0.19, -h], [0.19, h], [-0.22 + h, h], [-0.22 + h, 0.5 - h], [0.24, 0.5 - h], [0.24, 0.5 + h], [-0.22 - h, 0.5 + h]];
  if (ch === 'T') return [[-h, -0.5 - h], [h, -0.5 - h], [h, 0.5 - h], [0.28, 0.5 - h], [0.28, 0.5 + h], [-0.28, 0.5 + h], [-0.28, 0.5 - h], [-h, 0.5 - h]];
  return stroke(LINES[ch], w);
}
/** Letters [character, x, y of its middle], `tall` from middle to middle of their outer strokes, on lines that climb by deg. */
export function engraved(list, tall, w, deg) {
  const c = Math.cos(deg * DEG) * tall, s = Math.sin(deg * DEG) * tall;
  return list.map(([ch, x, y]) => glyph(ch, w / tall).map((p) => [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c]));
}
/** The sloping walls of an engraved line, from its outline at height z down to a narrower one `deep` below: { walls, foot }. */
export function groove(outline, z, inset, deep) {
  const foot = insetPoly(outline, inset), n = outline.length, P = [], N = [], U = [], l = Math.hypot(inset, deep);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [a, b, c, d] = [outline[i], outline[j], foot[j], foot[i]], e = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nn = [-(b[1] - a[1]) / e * deep / l, (b[0] - a[0]) / e * deep / l, inset / l];
    for (const [q, h] of [[a, z], [b, z], [c, z - deep], [a, z], [c, z - deep], [d, z - deep]]) { P.push(q[0], q[1], h); N.push(...nn); U.push(q[0], q[1]); }
  }
  const walls = new THREE.BufferGeometry();
  for (const [k, v, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) walls.setAttribute(k, new THREE.Float32BufferAttribute(v, size));
  return { walls, foot };
}
/** The script Stowa's loops at a place: capitals `tall`, turned by deg. */
export function placeMark(mark, at, tall, deg) {
  const c = Math.cos(deg * DEG) * tall, s = Math.sin(deg * DEG) * tall;
  return mark.map(({ hole, p }) => ({
    hole, pts: Array.from({ length: p.length / 2 }, (_, i) => [at[0] + p[2 * i] * c - p[2 * i + 1] * s, at[1] + p[2 * i] * s + p[2 * i + 1] * c]),
  }));
}
