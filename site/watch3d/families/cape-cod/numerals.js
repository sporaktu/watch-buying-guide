// The shapes on the Cape Cod's dial as closed outlines: the numerals the house drew for itself, the letters of its name and of the
// small print, and the rounded square of dial and crystal. No three.js here: node loads this file for checks. Lines of [x, y], mm, +Y up.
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

/** A closed line moved to its left by d, its corners kept sharp: inwards for an outline that runs anticlockwise, outwards for a hole. */
export function inset(poly, d) {
  const n = poly.length;
  return poly.map((p, i) => {
    const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n];
    let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
    const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
    ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const k = d / Math.max(0.3, 1 + ux * vx + uy * vy);
    return [p[0] - (uy + vy) * k, p[1] + (ux + vx) * k];
  });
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
  1: { box: [24.4, 62.8], out: [[0, 0], [3.5, 0], ['h', 24.4, 22], [24.4, 62.8], [11.1, 62.8], [11.1, 25], ['v', 1.2, 14.1, 0.6], [0, 14.1]], holes: [] },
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
  const at = (path, left) => inset(ran(line(path).map(([x, y]) => [x * k - thin, (box[1] - y) * ky - thin]), left), thin);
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
};
export const LETTERS = { slab: SLAB, sans: SANS };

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
