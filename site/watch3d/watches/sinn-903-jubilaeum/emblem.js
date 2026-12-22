// Sinn's script wordmark, and the S its crown carries, as outlines, drawn by eye over the rotor and dial pictures and not
// traced from a logo file: the S and the joins as pen strokes (a centre line with a width at each point), the small letters by
// their corners. One place, because the watch
// carries it in several places: applied on the dial, printed on the rotor, engraved on the case back and on the strap's
// buckle, with the S alone on the crown. Pure maths, so node loads it.
//
// The word is 1 wide and stands on y = 0 at x from 0 to 1 (its tallest point is about 0.335); ask script() for a size.

// Units: those of the picture they were drawn over, 1125 px to the word.
const K = 1 / 1125, X0 = 60, Y0 = 468;
// centre line points: [x, y, half width]
const S = [[586, 124, 13], [556, 114, 18], [500, 108, 22], [442, 124, 28], [408, 166, 31], [418, 218, 31], [450, 270, 31], [482, 324, 33], [486, 372, 34],
  [454, 414, 33], [394, 438, 31], [320, 441, 29], [242, 426, 28], [172, 396, 27], [116, 362, 25], [80, 339, 21]];
// corners: [x, y, how far from the corner its round begins]
const I = [[597, 291, 4], [652, 291, 14], [600, 407, 5], [648, 388, 9], [661, 398, 9], [650, 414, 10], [592, 449, 24], [548, 460, 26], [521, 448, 22], [533, 419, 12]];
const N = [[738, 291, 4], [789, 291, 12], [766, 345, 3], [830, 303, 30], [890, 283, 28], [924, 308, 26], [902, 350, 14], [863, 408, 5], [907, 388, 9], [924, 396, 9], [914, 413, 10], [856, 445, 26],
  [814, 463, 26], [784, 446, 22], [800, 410, 18], [838, 350, 5], [786, 372, 30], [735, 421, 24], [702, 457, 8], [652, 457, 9]];
const DOT = [647, 243, 28];
const N2 = 262;   // the second n stands this far along
// what joins the letters where the word is one piece of metal (dial): nearly as heavy as the letters
const JOINS = [[[480, 414, 18], [522, 395, 19], [566, 374, 19], [590, 358, 12]], [[590, 428, 18], [640, 404, 19], [690, 380, 19], [712, 368, 12]], [[850, 428, 18], [902, 404, 19], [952, 380, 19], [974, 368, 12]]];

/** Corners as a closed outline, each turned through a curve that leaves the sides its third figure before the corner. */
function soft(pts, dx = 0, n = 5) {
  const out = [], m = pts.length;
  for (let i = 0; i < m; i++) {
    const c = pts[i], to = (q) => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]), d = Math.min(c[2], l * 0.49) / l; return [c[0] + (q[0] - c[0]) * d, c[1] + (q[1] - c[1]) * d]; };
    const a = to(pts[(i + m - 1) % m]), b = to(pts[(i + 1) % m]);
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; out.push([dx + u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
  }
  return out;
}

/** A smooth run through the points: position and half width, Catmull-Rom, `n` steps between neighbours. */
function run(pts, n) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}

/** The outline of a pen stroke. cap 'round' or 'cut' (a straight slanted end, `slant` radians off square) at each end. */
function stroke(pts, { n = 6, start = 'round', end = 'round', slant = 0 } = {}) {
  const p = run(pts, n), L = [], Q = [], m = p.length, dir = [];
  for (let i = 0; i < m; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = p[i][2];
    dir.push(t);
    L.push([p[i][0] - t[1] * w, p[i][1] + t[0] * w]);
    Q.push([p[i][0] + t[1] * w, p[i][1] - t[0] * w]);
  }
  const cap = (c, t, w, kind) => {
    const out = [];
    if (kind === 'cut') return out;
    for (let k = 1; k < 5; k++) { const f = Math.PI * k / 5; out.push([c[0] + w * (Math.cos(f) * t[1] + Math.sin(f) * t[0]), c[1] + w * (-Math.cos(f) * t[0] + Math.sin(f) * t[1])]); }
    return out;
  };
  if (end === 'cut') { const t = dir[m - 1], w = p[m - 1][2], s = Math.tan(slant) * w; L[m - 1] = [L[m - 1][0] + t[0] * s, L[m - 1][1] + t[1] * s]; Q[m - 1] = [Q[m - 1][0] - t[0] * s, Q[m - 1][1] - t[1] * s]; }
  const e = p[m - 1], b = p[0];
  return [...Q, ...cap(e, dir[m - 1], e[2], end), ...L.reverse(), ...cap(b, [-dir[0][0], -dir[0][1]], b[2], start)];
}

const flip = (poly, k, cx, cy) => poly.map(([x, y]) => [((x - X0) * K - cx) * k, ((Y0 - y) * K - cy) * k]).reverse();   // picture y runs down
const ring = (c, r, n = 22) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos(2 * Math.PI * i / n), c[1] - r * Math.sin(2 * Math.PI * i / n)]).reverse();

/**
 * The word as closed anticlockwise polygons [[x, y]...], `width` mm wide, centred on its own box, +Y up. The polygons may
 * overlap (fill them all, or stand each up as its own plate at one height).
 *   joined  true: with the joins that make the applied word one piece
 */
export function script(width, { joined = false, n = 6 } = {}) {
  const s = [stroke(S, { n, start: 'round', end: 'cut', slant: -0.5 }), soft(I), soft(N), soft(N, N2), ring(DOT, DOT[2])];
  if (joined) for (const j of JOINS) s.push(stroke(j, { n }));
  return s.map(p => flip(p, width, 0.5, 0.168));
}

/**
 * The raised S on the crown's dome: not the script's S but a ribbon of even width folded twice, three level bars joined
 * by two half rounds, its two ends cut square. Read off the side picture of the crown (148 px/mm), where it stands turned
 * about 40 degrees anticlockwise. Here it is upright, centred, `scale` 1 being the watch's own size (about 2.8 by 2.2).
 */
export function crownS(scale = 1, { half = 0.22, n = 14 } = {}) {
  const c = [], r = 0.375;
  for (const x of [1.38, 0.9, 0.4, -0.1, -0.5]) c.push([x, 2 * r]);
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + Math.PI * i / n; c.push([-0.55 + r * Math.cos(a), r + r * Math.sin(a)]); }
  for (const x of [-0.2, 0.2]) c.push([x, 0]);
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 - Math.PI * i / n; c.push([0.55 + r * Math.cos(a), -r + r * Math.sin(a)]); }
  for (const x of [0.5, 0.1, -0.4, -0.9, -1.38]) c.push([x, -2 * r]);
  const L = [], Q = [], m = c.length;
  for (let i = 0; i < m; i++) {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    L.push([(c[i][0] - t[1] * half) * scale, (c[i][1] + t[0] * half) * scale]);
    Q.push([(c[i][0] + t[1] * half) * scale, (c[i][1] - t[0] * half) * scale]);
  }
  const poly = [...Q, ...L.reverse()];
  let s = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; s += p[0] * q[1] - q[0] * p[1]; }
  return [s < 0 ? poly.reverse() : poly];
}
