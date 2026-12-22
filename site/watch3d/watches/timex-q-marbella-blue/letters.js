// The Marbella's lettering, drawn as our own strokes from looking at the maker's pictures: TIMEX, the squared Q, the wide QUARTZ,
// and the even geometric capitals of SINCE 1972 and the case back. No canvas and no three.js needed to load it.
//
// A glyph is a list of strokes in units of the capital height, x from its left edge, y 0 at the foot and 1 at the top. A stroke is its
// middle line { p: [[x, y], ...], c: curved }, `w` wide with square ends. Slanting strokes run on past the foot and the top and
// are cut off level there (the band 0..1), as the real letters are. `lay` sets a line; `paint` draws it on a canvas whose unit is a
// millimetre with y up (kit/type.js mmCanvas); `depthOf` gives the distance to its edge, for cutting it into steel.
const TAU = 2 * Math.PI, OVER = 0.25;
/** An arc of an ellipse (n = 2) or of a squarer curve (n > 2): centre, radii of the middle line, from and to in turns, 0 at 3 o'clock, anticlockwise. */
const arc = (cx, cy, rx, ry, a0, a1, n = 2, m = 26) => Array.from({ length: m + 1 }, (_, i) => {
  const t = TAU * (a0 + (a1 - a0) * i / m), c = Math.cos(t), s = Math.sin(t), e = 2 / n;
  return [cx + rx * Math.sign(c) * Math.abs(c) ** e, cy + ry * Math.sign(s) * Math.abs(s) ** e];
});
/** A slanting stroke through two points on the foot and the top line, run on past both. */
const slant = (x0, x1, y0 = 0, y1 = 1) => { const k = (x1 - x0) / (y1 - y0), a = y0 <= 0 ? OVER : 0, b = y1 >= 1 ? OVER : 0; return { p: [[x0 - k * a, y0 - a], [x1 + k * b, y1 + b]] }; };
const up = (x) => ({ p: [[x, -OVER], [x, 1 + OVER]] }), bar = (x0, x1, y) => ({ p: [[x0, y], [x1, y]] });
const curve = (p) => ({ p, c: true });

// width, then strokes; h: half the stroke
const GEO = {
  A: (h) => [1.0, [slant(h * 1.05, 0.5), slant(1 - h * 1.05, 0.5), bar(0.22, 0.78, 0.27)]],
  C: (h) => [0.92, [curve(arc(0.51, 0.5, 0.51 - h, 0.5 - h, 0.125, 0.875))]],
  D: (h) => [0.88, [up(h), curve([[h, 1 - h], ...arc(0.4, 0.5, 0.48 - h, 0.5 - h, 0.25, -0.25), [h, h]])]],
  E: (h) => [0.7, [up(h), bar(0, 0.7, 1 - h), bar(0, 0.63, 0.51), bar(0, 0.7, h)]],
  G: (h) => [0.96, [curve([...arc(0.51, 0.5, 0.51 - h, 0.5 - h, 0.125, 0.89), [0.96 - h, 0.26], [0.96 - h, 0.47]]), bar(0.55, 0.96, 0.47)]],
  H: (h) => [0.84, [up(h), up(0.84 - h), bar(0, 0.84, 0.51)]],
  I: (h) => [2 * h, [up(h)]],
  K: (h) => [0.84, [up(h), slant(h, 0.72, 0.26, 1), slant(0.76, 0.33, 0, 0.6)]],
  L: (h) => [0.64, [up(h), bar(0, 0.64, h)]],
  M: (h) => [1.02, [up(h), up(1.02 - h), { p: [[h * 0.9, 1.06], [0.51, 0.27], [1.02 - h * 0.9, 1.06]] }]],
  N: (h) => [0.86, [up(h), up(0.86 - h), slant(0.86 - h * 1.1, h * 1.1)]],
  R: (h) => [0.8, [up(h), curve([[h, 1 - h], [0.43, 1 - h], ...arc(0.43, 0.665, 0.32 - h, 0.335 - h, 0.25, -0.25), [h, 0.33 + h]]), slant(0.73, 0.42, 0, 0.36)]],
  S: (h) => [0.74, [curve([...arc(0.375, 0.74, 0.315 - h, 0.26 - h, 0.1, 0.62, 2, 18), ...arc(0.365, 0.265, 0.345 - h, 0.265 - h, 0.17, -0.42, 2, 20)])]],
  T: (h) => [0.8, [up(0.4), bar(0, 0.8, 1 - h)]],
  U: (h) => [0.84, [curve([[h, 1.2], [h, 0.42], ...arc(0.42, 0.42, 0.42 - h, 0.42 - h, 0.5, 1), [0.84 - h, 1.2]])]],
  W: (h) => [1.4, [slant(0.36, h * 1.03), slant(0.4, 0.7), slant(1.0, 0.7), slant(1.04, 1.4 - h * 1.03)]],
  X: (h) => [0.86, [slant(h * 1.2, 0.86 - h * 1.2), slant(0.86 - h * 1.2, h * 1.2)]],
  '&': (h) => [0.82, [curve([[0.8, h * 0.6], [0.24, 0.6], ...arc(0.365, 0.785, 0.2 - h * 0.6, 0.215 - h, 0.55, 0, 2, 14), [0.5, 0.67], [0.22, 0.47], ...arc(0.33, 0.27, 0.33 - h, 0.27 - h, 0.36, 0.8, 2, 14), [0.6, 0.16], [0.72, 0.44]])]],
  0: (h) => [0.8, [curve(arc(0.4, 0.5, 0.4 - h, 0.5 - h, 0, 1, 2.15, 40))]],
  1: (h) => [0.42, [up(0.42 - h), bar(0.02, 0.4, 1 - h)]],
  2: (h) => [0.7, [curve([...arc(0.35, 0.67, 0.315 - h, 0.33 - h, 0.42, -0.04, 2, 18), [0.52, 0.45], [h * 1.3, h]]), bar(0.03, 0.7, h)]],
  4: (h) => [0.82, [slant(0.0, 0.56, 0.27, 1), bar(0.03, 0.82, 0.27), { p: [[0.6, -OVER], [0.6, 0.55]] }]],
  5: (h) => [0.72, [curve([[0.64, 1 - h], [0.16, 1 - h], [0.115, 0.6 - h], [0.33, 0.6 - h], ...arc(0.34, 0.305, 0.36 - h, 0.305 - h, 0.24, -0.36, 2, 20)])]],
  7: (h) => [0.7, [bar(0, 0.7, 1 - h), slant(0.17, 0.62, 0, 1 - h), { p: [[h, 0.76], [h, 1]] }]],
  8: (h) => [0.74, [curve(arc(0.37, 0.755, 0.31 - h, 0.245 - h, 0, 1, 2, 24)), curve(arc(0.37, 0.28, 0.37 - h, 0.28 - h, 0, 1, 2, 26))]],
  9: (h) => [0.74, [curve(arc(0.36, 0.68, 0.36 - h, 0.32 - h, 0, 1, 2, 28)), curve([[0.72 - h, 0.66], ...arc(0.27, 0.6, 0.45 - h, 0.6 - h, 0, -0.31, 2, 18)])]],
  '.': (h) => [2.2 * h, [bar(0, 2.2 * h, h)]],
  // small letters: x height 0.72, b rises to the capitals, y hangs below the foot
  b: (h) => [0.66, [{ p: [[h, 0], [h, 1.06]] }, curve(arc(0.35, 0.36, 0.33 - h, 0.37 - h, 0, 1, 2, 26))]],
  y: (h) => [0.64, [{ p: [[h * 1.1, 0.72], [0.335, 0.03]], free: true }, { p: [[0.64 - h * 1.1, 0.72], [0.3, -0.12]], free: true }, { ...curve([[0.31, -0.1], [0.24, -0.2], [0.15, -0.225], [0.05, -0.19]]), free: true }]],
};
const WIDE = {
  Q: (h) => [1.32, [curve(arc(0.65, 0.5, 0.65 - h, 0.5 - h, 0, 1, 3.4, 48)), { p: [[0.8, 0.36], [1.38, 0.06]], c: false }]],
  U: (h) => [1.24, [curve([[h, 1.2], [h, 0.5], ...arc(0.62, 0.42, 0.62 - h, 0.42 - h, 0.5, 1, 3.4), [1.24 - h, 0.5], [1.24 - h, 1.2]])]],
  A: (h) => [1.36, [slant(h * 1.35, 0.68), slant(1.36 - h * 1.35, 0.68), bar(0.36, 1.0, 0.26)]],
  R: (h) => [1.28, [up(h), curve([[h, 1 - h], [0.9, 1 - h], ...arc(0.9, 0.67, 0.35 - h, 0.33 - h, 0.25, -0.25, 2.6), [h, 0.34 + h]]), slant(1.16, 0.74, 0, 0.36)]],
  T: (h) => [1.2, [up(0.6), bar(0, 1.2, 1 - h)]],
  Z: (h) => [1.26, [bar(0.03, 1.23, 1 - h), bar(0, 1.26, h), slant(h * 1.9, 1.26 - h * 1.9, h * 0.6, 1 - h * 0.6)]],
};
const PAIRS = { AT: -0.12, TA: -0.12, AW: -0.08, WA: -0.1, LE: 0, ' ': 0 };

/** Set a line: strokes in millimetres about its own middle (x) and half capital height (y). `weight` and `tracking` are shares of `cap`. */
export function lay(text, cap, { weight = 0.13, tracking = 0.16, wide = false, space = 0.42 } = {}) {
  const h = weight / 2, set = wide ? WIDE : GEO, out = []; let x = 0, last = '';
  for (const ch of text) {
    if (ch === ' ') { x += space; last = ch; continue; }
    const [w, strokes] = set[ch](h); x += PAIRS[last + ch] || 0;
    for (const s of strokes) out.push({ p: s.p.map(([a, b]) => [a + x, b]), c: !!s.c, free: !!s.free });
    x += w + tracking; last = ch;
  }
  const mid = (x - tracking) / 2;
  return { w: weight * cap, half: cap / 2, width: (x - tracking) * cap, strokes: out.map(s => ({ ...s, p: s.p.map(([a, b]) => [(a - mid) * cap, (b - 0.5) * cap]) })) };
}

/** TIMEX as the maker sets it: the place of each letter read off the case back's large one, in capital heights; 5.28 long in all. */
export function timex(cap, weight = 0.172) {
  const h = weight / 2, S = [];
  const put = (x, list) => { for (const s of list) S.push({ p: s.p.map(([a, b]) => [a + x, b]), c: false }); };
  put(0, [up(0.472), bar(0, 0.944, 1 - h)]);
  put(1.256, [up(h)]);
  put(1.84, [slant(h * 1.02, 0.19), slant(1.12 - h * 1.02, 0.93), slant(0.56, 0.2), slant(0.56, 0.92)]);
  put(3.344, [up(h), bar(0, 0.776, 1 - h), bar(0, 0.7, 0.52), bar(0, 0.776, h)]);
  put(4.4, [slant(h * 1.28, 0.88 - h * 1.28), slant(0.88 - h * 1.28, h * 1.28)]);
  return { w: weight * cap, half: cap / 2, width: 5.28 * cap, strokes: S.map(s => ({ ...s, p: s.p.map(([a, b]) => [(a - 2.64) * cap, (b - 0.5) * cap]) })) };
}

/** The Q over TIMEX: a squared ring `width` by `height`, and a tail that crosses its lower right side. About the ring's own middle. */
export function markQ(width, height, w) {
  const rx = width / 2 - w / 2, ry = height / 2 - w / 2;
  return { w, half: 9, width, strokes: [curve(arc(0, 0, rx, ry, 0, 1, 3.1, 64)), { p: [[0.24 * width, -0.17 * height], [0.655 * width, -0.415 * height]], free: true }] };
}

/** Draw a laid line at the origin of a millimetre canvas (y up), in the current stroke colour. */
export function paint(x, L) {
  x.lineWidth = L.w; x.lineCap = 'butt'; x.lineJoin = 'round'; x.miterLimit = 3;
  const draw = (list) => { for (const s of list) { x.beginPath(); s.p.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.lineJoin = s.c ? 'round' : 'miter'; x.stroke(); } };
  x.save(); x.beginPath(); x.rect(-L.width, -L.half, 2 * L.width, 2 * L.half); x.clip(); draw(L.strokes.filter(s => !s.free)); x.restore();
  draw(L.strokes.filter(s => s.free));
}

/** Signed distance (mm) from a point to the laid line's edge, negative inside a letter: for cutting it into a surface. */
export function depthOf(L) {
  const S = L.strokes.flatMap(s => s.p.slice(1).map((b, i) => { const a = s.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; return { a, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], l, c: s.c, free: s.free }; })).filter(g => g.l > 1e-6);   // a repeated point has no direction
  return (x, y) => {
    let best = 1e9;
    for (const { a, u, l, c, free } of S) {
      const dx = x - a[0], dy = y - a[1], t = dx * u[0] + dy * u[1], v = Math.abs(-dx * u[1] + dy * u[0]);
      if (v > best + L.w && !c) continue;
      let d = c ? Math.hypot(t < 0 ? t : t > l ? t - l : 0, v) - L.w / 2 : Math.max(Math.abs(t - l / 2) - l / 2, v - L.w / 2);
      if (!free) d = Math.max(d, Math.abs(y) - L.half);
      if (d < best) best = d;
    }
    return best;
  };
}
