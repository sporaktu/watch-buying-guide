// Sinn's script wordmark, and the S its crown carries, as outlines: drawn by eye as pen strokes (a centre line with a
// width at each point) from the rotor and dial pictures, not traced from a logo file. One place, because the watch
// carries it in several places: applied on the dial, printed on the rotor, engraved on the case back and on the strap's
// buckle, with the S alone on the crown. Pure maths, so node loads it.
//
// The word is 1 wide and stands on y = 0 at x from 0 to 1 (its tallest point is about 0.335); ask script() for a size.

// centre line points: [x, y, half width], in units of the picture they were drawn over (1125 px to the word)
const K = 1 / 1125, X0 = 60, Y0 = 468;
const S = [[594, 120, 14], [560, 112, 19], [500, 108, 22], [440, 124, 28], [406, 166, 31], [416, 218, 31], [448, 270, 31], [480, 324, 33], [484, 372, 34],
  [452, 414, 33], [392, 438, 31], [318, 441, 29], [240, 426, 28], [168, 396, 27], [112, 362, 25], [78, 340, 23]];
const I = [[626, 294, 17], [604, 322, 24], [576, 374, 25], [553, 424, 22], [560, 448, 17], [598, 436, 15], [636, 406, 11], [654, 388, 6]];
const N_STEM = [[752, 294, 17], [735, 320, 24], [708, 380, 25], [680, 452, 21]];
const N_ARCH = [[704, 420, 8], [744, 362, 14], [796, 320, 18], [850, 302, 22], [888, 318, 25], [880, 360, 26], [850, 402, 26], [824, 434, 24], [834, 450, 17], [872, 438, 14], [902, 412, 9], [914, 398, 5]];
const DOT = [648, 246, 29];
const FILL = [[588, 442, 13], [856, 442, 13]];   // closes the pinhole inside a hook's tight turn
const N2 = 268;   // the second n stands this far along
// the hairlines that join the letters where the word is one piece of metal (dial, buckle)
const JOINS = [[[470, 420, 10], [520, 432, 11], [566, 402, 11], [596, 366, 8]], [[600, 440, 11], [650, 424, 11], [700, 392, 9]], [[840, 442, 12], [905, 424, 11], [968, 392, 9]]];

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
 *   joined  true: the hairlines that make the applied word one piece
 *   bold    grows every stroke by this share of the width (the rotor's print is a little heavier than the dial's)
 */
export function script(width, { joined = false, bold = 0, n = 6 } = {}) {
  const fat = (pts, dx = 0) => pts.map(([x, y, w]) => [x + dx, y, w + bold / K]);
  const s = [stroke(fat(S), { n, start: 'round', end: 'cut', slant: 0.42 }), stroke(fat(I), { n }), ring(DOT, DOT[2] + bold / K)];
  for (const dx of [0, N2]) s.push(stroke(fat(N_STEM, dx), { n }), stroke(fat(N_ARCH, dx), { n }), ring([FILL[1][0] + dx, FILL[1][1]], FILL[1][2], 12));
  s.push(ring(FILL[0], FILL[0][2], 12));
  if (joined) for (const j of JOINS) s.push(stroke(fat(j), { n }));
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
