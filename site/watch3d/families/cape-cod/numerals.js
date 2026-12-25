// The shapes on the Cape Cod's dial as closed outlines: the numerals the house drew for itself, the letters of its name and of the
// small print, the figures of the date, and the rounded square of dial and crystal. No three.js here: node loads this file for checks. Lines of [x, y], mm, +Y up.
//
// All traced from the Small's front picture (27.68 px a mm) and, for the letters, the Large's, whose print is taller [R]. The numerals
// are given as the picture has them, in its pixels with y down, because that is how they can be laid over it again.
//
// A path is its corners in order. After the first, an entry is
//   [x, y]               a straight line to there
//   [a, b, c, d, x, y]   a curve to x, y with the two handles a, b and c, d
//   ['h', x, y, k]       a quarter of an oval to x, y that sets off sideways; ['v', x, y, k] one that sets off up or down.
//                        k is how full it is: 0.5523, a true oval, unless given
const OVAL = 0.5523;

/** The points of a path: n on every curve. */
export function line(path, n = 12) {
  const out = [path[0].slice(0, 2)];
  for (const e of path.slice(1)) {
    const [x0, y0] = out[out.length - 1];
    if (e.length === 2) { out.push([e[0], e[1]]); continue; }
    let c = e;
    if (typeof e[0] === 'string') {
      const [way, x, y, k = OVAL] = e, dx = k * (x - x0), dy = k * (y - y0);
      c = way === 'h' ? [x0 + dx, y0, x, y - dy, x, y] : [x0, y0 + dy, x - dx, y, x, y];
    }
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t, p = u * u * u, q = 3 * u * u * t, r = 3 * u * t * t, s = t * t * t;
      out.push([p * x0 + q * c[0] + r * c[2] + s * c[4], p * y0 + q * c[1] + r * c[3] + s * c[5]]);
    }
  }
  return out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 1e-6);
}

/** The area inside a closed line, positive when it runs anticlockwise. */
export const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/**
 * A closed line moved to its left by d, its corners kept sharp: inwards for an outline that runs anticlockwise, outwards for a hole.
 * An edge that would turn over in a bend tighter than d is left out and its ends fall together, so the points keep their number.
 */
export function inset(poly, d) {
  const n = poly.length, dir = poly.map((p, i) => { const b = poly[(i + 1) % n], l = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1; return [(b[0] - p[0]) / l, (b[1] - p[1]) / l]; });
  const live = poly.map((p, i) => { const b = poly[(i + 1) % n]; return Math.hypot(b[0] - p[0], b[1] - p[1]) > 1e-3; }), from = (i, step) => { let k = (i + n) % n; while (!live[k]) k = (k + step + n) % n; return k; };
  for (let round = 0; ; round++) {
    const out = poly.map((p, i) => {
      const e = from(i - 1, -1), f = from(i, 1), u = dir[e], v = dir[f];
      if (e === (i - 1 + n) % n && f === i) { const k = d / Math.max(0.3, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] - (u[1] + v[1]) * k, p[1] + (u[0] + v[0]) * k]; }
      // where the two moved lines on either side of what was left out meet
      const a = [poly[e][0] - u[1] * d, poly[e][1] + u[0] * d], b = [poly[f][0] - v[1] * d, poly[f][1] + v[0] * d], c = u[0] * v[1] - u[1] * v[0];
      if (Math.abs(c) < 1e-3) return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const t = ((b[0] - a[0]) * v[1] - (b[1] - a[1]) * v[0]) / c;
      return [a[0] + u[0] * t, a[1] + u[1] * t];
    });
    let turned = 0;
    for (let i = 0; i < n; i++) { const a = out[i], b = out[(i + 1) % n]; if (live[i] && (b[0] - a[0]) * dir[i][0] + (b[1] - a[1]) * dir[i][1] < -1e-9) { live[i] = false; turned++; } }
    if (!turned || round > 40 || live.filter(Boolean).length < 3) return out;
  }
}

/**
 * A rounded square of half widths hx and hy, anticlockwise from the middle of its right side: { p, n }, points and the directions out
 * of it. The same number of points whatever its size, so that two of them can be joined point to point.
 */
export function roundSquare(hx, hy, r, { corner = 10, side = 12 } = {}) {
  const p = [], n = [], q = Math.PI / 2;
  for (let k = 0; k < 4; k++) {
    const along = k % 2 ? hx - r : hy - r, out = k % 2 ? hy : hx, c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k];
    const put = (a, b, u, v) => { p.push([c * a - s * b, s * a + c * b]); n.push([c * u - s * v, s * u + c * v]); };
    for (let i = 0; i < side; i++) put(out, along * (2 * i / side - 1), 1, 0);
    for (let i = 0; i < corner; i++) { const a = q * i / corner; put(out - r + r * Math.cos(a), along + r * Math.sin(a), Math.cos(a), Math.sin(a)); }
  }
  return { p, n };
}

// ------------------------------------------------------------------------------------------------ the numerals
// box: the width and height the glyph has on the picture, over its black outline. out: the outline's outer edge. holes: where the dial shows through.
const DIGITS = {
  0: { box: [43.2, 63.5], out: [[0, 21.5], ['v', 21.6, 0], ['h', 43.2, 21.5], [43.2, 42], ['v', 21.6, 63.5], ['h', 0, 42]],
    holes: [[[13.1, 22.5], ['v', 21.75, 13.5], ['h', 30.4, 22.5], [30.4, 41.3], ['v', 21.75, 50.3], ['h', 13.1, 41.3]]] },
  // a stem with a curved flag, cut off upright
  1: { box: [24.4, 62.8], out: [[0, 0], [3.5, 0], ['h', 24.4, 22], [24.4, 62.8], [11.1, 62.8], [11.1, 25], ['v', 0, 14.1, 0.62]], holes: [] },
  2: { box: [43.9, 64.9], out: [[0, 24], [0, 21], ['v', 22, 0], ['h', 43.9, 20, 0.57], [43.9, 40.8], [21.5, 40.8], ['h', 15, 46.5], [15, 50.3], [43.9, 50.3],
    [43.9, 64.9], [1.4, 64.9], [1.4, 43], ['v', 20.5, 26.1, 0.6], [30.4, 26.1], [30.4, 22.5], ['v', 22.2, 13.8], ['h', 13.5, 24, 0.6]], holes: [] },
  3: { box: [44, 65], out: [[0.2, 26.3], [0.1, 22], ['v', 22, 0], ['h', 44, 22], [44, 43], ['v', 22, 65], ['h', 0.3, 43], [0.3, 39.7], [13.3, 39.7], [13.3, 42],
    ['v', 22, 52, 0.6], ['h', 30.6, 43], [30.6, 39.5], [18.6, 39.5], [18.6, 26.5], [30.6, 26.5], [30.6, 23], ['v', 22.2, 13.4], ['h', 13.5, 23], [13.5, 26.3]], holes: [] },
  // open at the top right: the bow runs into the stem in one flat stroke
  4: { box: [42.4, 64.2], out: [[18, 0], [36.4, 0], [36.4, 40.9], [42.4, 40.9], [42.4, 53.8], [36.4, 53.8], [36.4, 64.2], [23.5, 64.2], [23.5, 53.8], [0, 53.8], [0, 23.5], ['v', 18, 0]],
    holes: [[[13, 40.9], [13, 24], ['v', 21.5, 13.5], [23.4, 13.5], [23.4, 40.9]]] },
  5: { box: [43.8, 64.5], out: [[1, 0], [33.3, 0], [33.3, 13.9], [14.8, 13.9], [14.8, 20.9], [43.8, 20.9], [43.8, 42.5], ['v', 22, 64.5, 0.57], ['h', 0, 41.5, 0.6], [0, 39.3],
    [13, 39.3], [13.1, 41], ['v', 21.6, 50.8, 0.62], ['h', 30.1, 42], [30.1, 35], [1, 35]], holes: [] },
  // open 6 and 9: the bow ends in a level cut, and a flat bar closes the round part
  6: { box: [43.6, 64], out: [[0, 42.5], [0, 22], ['v', 22, 0], [31.5, 0, 39.8, 7.8, 43.3, 21.7], [31, 21.7], [29, 16.6, 26, 13.5, 21.7, 13.5], ['h', 13, 24], [13, 28.1], [43.6, 28.1],
    [43.6, 42], ['v', 22, 64], ['h', 0, 42.5]], holes: [[[13.9, 40.8], [30, 40.8], [30, 42.5], ['v', 21.95, 50.7], ['h', 13.9, 42.5]]] },
  // a bar that is cut off upright at both ends and runs into the stem in a curve, wide on its right and slight on its left
  7: { box: [42, 64.2], out: [[0, 0], [42, 0], [42, 13.3], ['h', 29.2, 27, 0.6], [29.2, 64.2], [16.4, 64.2], [16.4, 29], [16.4, 22, 17, 17.5, 18.2, 13.7], [0, 13.7]], holes: [] },
  8: { box: [43, 64.2], out: [[0, 21.5], ['v', 21.5, 0], ['h', 43, 21.5], [43, 42.7], ['v', 21.5, 64.2], ['h', 0, 42.7]],
    holes: [[[13.4, 25.6], [13.4, 21.6], ['v', 21.65, 13.3], ['h', 29.9, 21.6], [29.9, 25.6]], [[13.4, 38.6], [29.9, 38.6], [29.9, 43], ['v', 21.65, 51.2], ['h', 13.4, 43]]] },
  9: { box: [43.2, 64.5], out: [[0, 35.9], [0, 21.6], ['v', 21.6, 0], ['h', 43.2, 21.6], [43.2, 43], ['v', 22, 64.5], [12.4, 64.5, 3.8, 57, 0.6, 42.9], [12.7, 42.9], [14.6, 48, 17.6, 50.8, 21.7, 50.8],
    ['h', 30.3, 41.5], [30.3, 35.9]], holes: [[[13.4, 23.7], [13.4, 21.5], ['v', 21.55, 13], ['h', 29.7, 21.5], [29.7, 23.7]]] },
};
const TALL = 64;      // px: all are made this tall. The picture has them 62.7 at 12 and 64.5 at 6, which is the arched crystal's doing [R]

const ran = (p, left) => (area(p) > 0 === left ? p : p.slice().reverse());
/** One figure h tall, from x 0 and y 0 up: { w, out, holes }, out anticlockwise, the holes clockwise. thin: this much less on every side of its strokes. */
export function digit(ch, h, thin = 0) {
  const { box, out, holes } = DIGITS[ch], k = (h + 2 * thin) / TALL, ky = (h + 2 * thin) / box[1];
  const closed = (p) => { const a = p[0], b = p[p.length - 1]; return Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6 ? p.slice(0, -1) : p; };
  const at = (path, left) => inset(ran(closed(line(path)).map(([x, y]) => [x * k - thin, (box[1] - y) * ky - thin]), left), thin);
  return { w: box[0] * k - 2 * thin, out: at(out, true), holes: holes.map((p) => at(p, false)) };
}

/** A numeral, one figure or two, with its middle at cx, cy: a list of { out, holes }. gap: between two figures. */
export function numeral(n, { h, gap, thin = 0 }, cx = 0, cy = 0) {
  const all = [...String(n)].map((ch) => digit(ch, h, thin));
  let x = cx - (all.reduce((s, d) => s + d.w, 0) + gap * (all.length - 1)) / 2;
  return all.map(({ w, out, holes }) => {
    const move = (p) => p.map(([a, b]) => [a + x, b + cy - h / 2]), made = { out: move(out), holes: holes.map(move) };
    x += w + gap;
    return made;
  });
}

// ------------------------------------------------------------------------------------------------ the letters
// Every letter is a few strokes of one width with square ends. A stroke is a path in a unit box, y up: the box is that of the strokes'
// middle lines, so that a letter fills the place it is given exactly. '/' first: slanting strokes that meet in
// points, cut off level at the letter's foot and top.
const SLAB = {
  H: [[[0.13, 0], [0.13, 1]], [[0.86, 0], [0.86, 1]], [[0, 0], [0.27, 0]], [[0, 1], [0.27, 1]], [[0.71, 0], [1, 0]], [[0.71, 1], [1, 1]], [[0.13, 0.5], [0.86, 0.5]]],
  E: [[[0.2, 0], [0.2, 1]], [[0, 1], [1, 1]], [[0, 0], [1, 0]], [[1, 1], [1, 0.81]], [[1, 0], [1, 0.23]], [[0.2, 0.5], [0.69, 0.5]]],
  R: [[[0.16, 0], [0.16, 1]], [[0, 0], [0.31, 0]], [[0, 1], [0.56, 1], ['h', 0.93, 0.75], ['v', 0.56, 0.5], [0.16, 0.5]], [[0.7, 0.46], [0.78, 0.38, 0.76, 0.24, 0.8, 0.1], [0.83, 0.02, 0.87, 0, 1, 0]]],
  M: [[[0.13, 0], [0.13, 1]], [[0.87, 0], [0.87, 1]], [[0, 0], [0.22, 0]], [[0.79, 0], [1, 0]], [[0, 1], [0.2, 1]], [[0.8, 1], [1, 1]], ['/', [0.17, 1], [0.495, 0.4], [0.82, 1]]],
  S: [[[0.88, 0.84], [0.8, 0.95, 0.66, 1, 0.48, 1], ['h', 0.04, 0.76], [0.04, 0.6, 0.2, 0.56, 0.5, 0.51], [0.82, 0.455, 1, 0.41, 1, 0.25], ['v', 0.52, 0], [0.32, 0, 0.18, 0.06, 0.08, 0.18]],
    [[0.9, 1], [0.9, 0.76]], [[0.05, 0], [0.05, 0.25]]],
};
const SANS = {
  A: [['/', [0, 0], [0.35, 1], [0.65, 1], [1, 0]], [[0.16, 0.345], [0.84, 0.345]]],
  D: [[[0, 0], [0, 1]], [[0, 1], [0.4, 1], ['h', 1, 0.5], ['v', 0.4, 0], [0, 0]]],
  E: [[[0, 0], [0, 1]], [[0, 1], [0.92, 1]], [[0, 0.5], [0.72, 0.5]], [[0, 0], [1, 0]]],
  I: [[[0.5, 0], [0.5, 1]]],
  M: [['/', [0, 0], [0, 1], [0.5, 0.4], [1, 1], [1, 0]]],
  P: [[[0, 0], [0, 1]], [[0, 1], [0.7, 1], ['h', 1, 0.74], ['v', 0.7, 0.48], [0, 0.48]]],
  R: [[[0, 0], [0, 1]], [[0, 1], [0.68, 1], ['h', 0.97, 0.74], ['v', 0.68, 0.48], [0, 0.48]], [[0.78, 0.46], [0.9, 0.4, 0.95, 0.25, 0.97, 0]]],
  S: [[[0.94, 0.77], [0.9, 0.93, 0.8, 1, 0.6, 1], [0.38, 1], ['h', 0.03, 0.76], [0.03, 0.58, 0.15, 0.52, 0.38, 0.52], [0.64, 0.5], [0.88, 0.49, 1, 0.41, 1, 0.25], [1, 0.08, 0.86, 0, 0.62, 0], [0.38, 0], [0.16, 0, 0.06, 0.08, 0.01, 0.24]]],
  // the S of the small print is cut off level at both ends
  s: [[[0.9, 1], [0.38, 1], ['h', 0, 0.76], ['v', 0.36, 0.53], [0.6, 0.51], [0.9, 0.49, 1, 0.42, 1, 0.26], [1, 0.08, 0.88, 0, 0.6, 0], [0, 0]]],
  W: [['/', [0, 1], [0.27, 0], [0.505, 1], [0.74, 0], [1, 1]]],
  // [E] the rest of AUTOMATIC, too small on every picture to trace, drawn to go with these
  C: [[[0.98, 0.78], [0.9, 0.94, 0.76, 1, 0.55, 1], ['h', 0, 0.5], ['v', 0.55, 0], [0.76, 0, 0.9, 0.06, 0.98, 0.22]]],
  O: [[[0, 0.5], ['v', 0.5, 1], ['h', 1, 0.5], ['v', 0.5, 0], ['h', 0, 0.5], [0, 0.52]]],
  T: [[[0.5, 0], [0.5, 1]], [[0, 1], [1, 1]]],
  U: [[[0, 1], [0, 0.36], ['v', 0.5, 0], ['h', 1, 0.36], [1, 1]]],
};
// The black dial's "Automatic": small letters with slab feet, on the same box as its capital [E], after the magazine pictures
const TEXT = {
  A: [['/', [0.1, 0], [0.44, 1], [0.56, 1], [0.9, 0]], [[0.24, 0.32], [0.76, 0.32]], [[0, 0], [0.26, 0]], [[0.74, 0], [1, 0]]],
  a: [[[0.08, 0.5], ['v', 0.38, 0.66], ['h', 0.72, 0.42], [0.72, 0.12], ['v', 1, 0]], [[0.72, 0.38], [0.36, 0.38], ['h', 0, 0.19], ['v', 0.34, 0], ['h', 0.72, 0.2]]],
  c: [[[0.95, 0.48], ['v', 0.55, 0.66], ['h', 0, 0.33], ['v', 0.55, 0], ['h', 1, 0.16]]],
  i: [[[0.1, 0.66], [0.5, 0.66], [0.5, 0]], [[0, 0], [1, 0]], [[0.5, 0.9], [0.5, 0.92]]],
  m: [[[0, 0.66], [0.13, 0.66], [0.13, 0]], [[0, 0], [0.27, 0]], [[0.37, 0], [0.63, 0]], [[0.73, 0], [1, 0]], [[0.13, 0.44], ['v', 0.33, 0.66], ['h', 0.5, 0.45], [0.5, 0]], [[0.5, 0.44], ['v', 0.7, 0.66], ['h', 0.87, 0.45], [0.87, 0]]],
  o: [[[0, 0.33], ['v', 0.5, 0.66], ['h', 1, 0.33], ['v', 0.5, 0], ['h', 0, 0.33], [0, 0.35]]],
  t: [[[0.42, 0.9], [0.42, 0.2], ['v', 0.72, 0], [1, 0.05]], [[0, 0.66], [0.95, 0.66]]],
  u: [[[0, 0.66], [0.18, 0.66], [0.18, 0.22], ['v', 0.45, 0], ['h', 0.8, 0.25]], [[0.6, 0.66], [0.8, 0.66], [0.8, 0], [1, 0]]],
};
export const LETTERS = { slab: SLAB, sans: SANS, text: TEXT };

// Where the letters of the three words stand on the Small, mm from the hub, [left, right] over the strokes [R]
export const PLACES = {
  HERMES: [[-1.702, -1.189], [-1.116, -0.679], [-0.553, -0.04], [0.033, 0.697], [0.791, 1.232], [1.369, 1.77]],
  PARIS: [[-1.008, -0.654], [-0.549, -0.173], [-0.036, 0.325], [0.502, 0.564], [0.726, 1.077]],
  'sWIss MADE': [[-1.557, -1.29], [-1.246, -0.86], [-0.791, -0.73], [-0.658, -0.394], [-0.322, -0.054], [0.173, 0.542], [0.621, 0.936], [1.015, 1.308], [1.42, 1.673]],
};
/** One of those words from x l to r with the Small's spacing, its letters from y foot to top in strokes s wide. */
export function placed(text, [l, r], [foot, top], s) {
  const from = PLACES[text], a = from[0][0], k = (r - l) / (from[from.length - 1][1] - a), at = from.map((p) => p.map((x) => l + (x - a) * k)), w = { text, set: text === 'HERMES' ? 'slab' : 'sans', s, y: [foot, top], at };
  const cap = (top - foot) / 0.57;      // the bar over the E, as far above it as on the Small
  return text === 'HERMES' ? { ...w, bar: [at[4][0] + 0.13 * k, at[4][0] + 0.34 * k, top + 0.072 * cap, top + 0.143 * cap] } : w;
}
/** Any other word from l to r, its letters as wide as they are to each other, gap (times the widest) between them. */
const WIDE = { M: 1.15, m: 1.35, I: 0.12, i: 0.42, t: 0.5, c: 0.68, a: 0.78, o: 0.78, u: 0.9, T: 0.9, C: 0.92 };
export function spaced(text, set, [l, r], y, s, gap = 0.28) {
  const w = [...text].map((ch) => WIDE[ch] ?? 1), k = (r - l) / (w.reduce((a, b) => a + b, 0) + gap * (w.length - 1));
  let x = l;
  return { text, set, s, y, at: w.map((v) => { const p = [x, x + v * k]; x += (v + gap) * k; return p; }) };
}

/** The outline of a stroke of width s along the points p, square at its ends, which reach the length past, half its width, beyond them. */
export function stroke(p, s, past = s / 2) {
  const h = s / 2, n = p.length, dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const q = p.map((v) => v.slice()), d0 = dir(p[0], p[1]), d1 = dir(p[n - 2], p[n - 1]);
  q[0] = [p[0][0] - d0[0] * past, p[0][1] - d0[1] * past]; q[n - 1] = [p[n - 1][0] + d1[0] * past, p[n - 1][1] + d1[1] * past];
  const left = [], right = [];
  q.forEach((v, i) => {
    const a = i ? dir(q[i - 1], v) : d0, b = i < n - 1 ? dir(v, q[i + 1]) : d1, k = h / Math.max(0.06, 1 + a[0] * b[0] + a[1] * b[1]);
    const x = -(a[1] + b[1]) * k, y = (a[0] + b[0]) * k;
    left.push([v[0] + x, v[1] + y]); right.push([v[0] - x, v[1] - y]);
  });
  return ran([...right, ...left.reverse()], true);
}
/** What lies of a closed line between the heights y0 and y1. */
export function between(poly, y0, y1) {
  const cut = (p, y, up) => p.flatMap((a, i) => {
    const b = p[(i + 1) % p.length], inA = up ? a[1] >= y : a[1] <= y, inB = up ? b[1] >= y : b[1] <= y, t = (y - a[1]) / (b[1] - a[1]);
    return [...(inA ? [a] : []), ...(inA !== inB ? [[a[0] + t * (b[0] - a[0]), y]] : [])];
  });
  return cut(cut(poly, y0, true), y1, false);
}

/**
 * A word as closed outlines, all anticlockwise and overlapping: filled in one go (nonzero) they are the letters.
 *   text   its letters; ' ' takes no place
 *   at     where each letter stands, [left, right] over its strokes; y: [foot, top]; s: the width of the strokes
 *   bar    [left, right, foot, top] of the short flat bar over the second E, the house's own accent
 */
export function word({ text, set, at, y, s, bar }) {
  const out = [];
  [...text].filter((ch) => ch !== ' ').forEach((ch, i) => {
    const [x0, x1] = at[i], h = s / 2, w = x1 - x0 - s, t = y[1] - y[0] - s;
    const put = ([a, b]) => [x0 + h + a * w, y[0] + h + b * t];
    for (const path of LETTERS[set][ch]) out.push(path[0] === '/' ? between(stroke(path.slice(1).map(put), s, 2 * s), y[0], y[1]) : stroke(line(path, 10).map(put), s));
  });
  if (bar) out.push([[bar[0], bar[2]], [bar[1], bar[2]], [bar[1], bar[3]], [bar[0], bar[3]]]);
  return out;
}

// ------------------------------------------------------------------------------------------------ the date
// The figures of the date disc, as strokes in the same way. Every picture shows the 24th: 2 and 4 are traced [R], the others are
// drawn to go with them [E]. w: the width for a height of 1.
const PLAIN = {
  0: [0.62, [[[0, 0.6], ['v', 0.5, 1], ['h', 1, 0.6], [1, 0.4], ['v', 0.5, 0], ['h', 0, 0.4], [0, 0.6]]]],
  1: [0.34, [[[0, 0.74], [0.5, 0.8, 0.9, 0.9, 1, 1], [1, 0]]]],
  2: [0.66, [[[0, 0.76], ['v', 0.5, 1], ['h', 1, 0.72], [1, 0.42, 0, 0.45, 0, 0], [1, 0]]]],
  3: [0.62, [[[0, 0.8], [0.06, 0.93, 0.25, 1, 0.48, 1], ['h', 0.95, 0.77], ['v', 0.4, 0.54]], [[0.4, 0.54], ['h', 1, 0.28], ['v', 0.48, 0], [0.22, 0, 0.05, 0.08, 0, 0.23]]]],
  4: [0.72, [[[0.74, 0], [0.74, 1], [0.34, 1], [0, 0.28], [1, 0.28]]]],
  5: [0.62, [[[0.9, 1], [0.1, 1], [0.04, 0.5], [0.2, 0.62, 0.35, 0.64, 0.5, 0.64], ['h', 1, 0.32], ['v', 0.48, 0], [0.22, 0, 0.05, 0.08, 0, 0.22]]]],
  6: [0.62, [[[0.94, 0.86], [0.8, 0.97, 0.66, 1, 0.52, 1], ['h', 0, 0.42], [0, 0.32], ['v', 0.5, 0], ['h', 1, 0.31], ['v', 0.5, 0.61], ['h', 0, 0.32]]]],
  7: [0.6, [[[0, 1], [1, 1], [0.62, 0.64, 0.4, 0.4, 0.36, 0]]]],
  8: [0.62, [[[0.5, 0.54], ['h', 0.06, 0.77], ['v', 0.5, 1], ['h', 0.94, 0.77], ['v', 0.5, 0.54]], [[0.5, 0.54], ['h', 0, 0.27], ['v', 0.5, 0], ['h', 1, 0.27], ['v', 0.5, 0.54]]]],
  9: [0.62, [[[0.06, 0.14], [0.2, 0.03, 0.34, 0, 0.48, 0], ['h', 1, 0.58], [1, 0.68], ['v', 0.5, 1], ['h', 0, 0.69], ['v', 0.5, 0.39], ['h', 1, 0.68]]]],
};
// The automatics' date has narrow figures in the manner of the numerals: 1, 2, 4 and 9 after the pictures [R], the others to go with them [E].
const HOUSE = {
  0: [0.37, [[[0, 0.74], ['v', 0.5, 1], ['h', 1, 0.74], [1, 0.26], ['v', 0.5, 0], ['h', 0, 0.26], [0, 0.74]]]],
  1: [0.22, [[[0, 0.98], ['h', 1, 0.7], [1, 0]]]],
  2: [0.37, [[[0, 0.74], ['v', 0.5, 1], ['h', 1, 0.76], [1, 0.62], ['v', 0.5, 0.46], ['h', 0, 0.24], [0, 0], [1, 0]]]],
  3: [0.37, [[[0, 0.74], ['v', 0.5, 1], ['h', 1, 0.76], [1, 0.24], ['v', 0.5, 0], ['h', 0, 0.26]], [[0.45, 0.5], [1, 0.5]]]],
  4: [0.4, [[[0.78, 0], [0.78, 1], [0.5, 1], ['h', 0, 0.72], [0, 0.26], [1, 0.26]]]],
  5: [0.37, [[[0.9, 1], [0.05, 1], [0.05, 0.62], [1, 0.62], [1, 0.26], ['v', 0.5, 0], ['h', 0, 0.26]]]],
  6: [0.37, [[[1, 0.76], ['v', 0.55, 1], ['h', 0, 0.72], [0, 0.26], ['v', 0.5, 0], ['h', 1, 0.26], [1, 0.54], [0, 0.54]]]],
  7: [0.37, [[[0, 1], [1, 1], ['h', 0.55, 0.62], [0.55, 0]]]],
  8: [0.37, [[[0, 0.74], ['v', 0.5, 1], ['h', 1, 0.74], [1, 0.26], ['v', 0.5, 0], ['h', 0, 0.26], [0, 0.74]], [[0, 0.5], [1, 0.5]]]],
  9: [0.37, [[[0, 0.24], ['v', 0.45, 0], ['h', 1, 0.28], [1, 0.74], ['v', 0.5, 1], ['h', 0, 0.74], [0, 0.46], [1, 0.46]]]],
};
/** The day of the month h tall about cx, cy, as closed outlines. s: the width of the strokes, gap: between two figures. */
export function dateFigures(day, { h, s, gap, house = false }, cx = 0, cy = 0) {
  const all = [...String(day)].map((ch) => (house ? HOUSE : PLAIN)[ch]), out = [];
  let x = cx - (all.reduce((sum, d) => sum + d[0] * h, 0) + gap * (all.length - 1)) / 2;
  for (const [w, paths] of all) {
    for (const path of paths) out.push(stroke(line(path, 10).map(([a, b]) => [x + s / 2 + a * (w * h - s), cy - h / 2 + s / 2 + b * (h - s)]), s));
    x += w * h + gap;
  }
  return out;
}
