// The Navitimer's own figures: wide and square-shouldered, with a slanted 2, 4, 6, 7 and 9 and a plain bar for the 1.
// Drawn as strokes after Breitling's front and three-quarter pictures, because no bundled typeface has them.
// Millimetres, +Y up, centred on the origin of the current transform.

// Points in a box one wide and one tall: [x, y, corner radius as a part of the height]. `c` closes the loop.
const R = 0.34, S = 0.03;
const GLYPHS = {
  0: [{ c: true, p: [[0, 0, R], [1, 0, R], [1, 1, R], [0, 1, R]] }],
  2: [{ p: [[0.02, 1], [1, 1, 0.3], [0.98, 0.5, 0.2], [0, 0.02, S], [0, 0, S], [1, 0]] }],
  3: [{ p: [[0.02, 1], [0.97, 1, 0.25], [0.97, 0.53, 0.2], [0.3, 0.53]] }, { p: [[0.3, 0.53], [1, 0.53, 0.25], [1, 0, 0.27], [0, 0]] }],
  4: [{ p: [[1, 0.26], [0, 0.26, S], [0, 0.3, S], [0.58, 1, S], [0.76, 1, S], [0.76, 0]] }],
  5: [{ p: [[0.94, 1], [0.08, 1, S], [0.03, 0.58, S], [1, 0.6, 0.28], [1, 0, 0.28], [0, 0]] }],
  6: [{ c: true, p: [[0, 0, 0.3], [1, 0, 0.3], [1, 0.6, 0.3], [0, 0.6, 0.3]] }, { p: [[0.72, 1], [0.1, 0.62, 0.2], [0, 0.32]] }],
  7: [{ p: [[0, 1], [1, 1, S], [0.98, 0.94, S], [0.32, 0]] }],
  8: [{ c: true, p: [[0, 0, 0.27], [1, 0, 0.27], [1, 0.54, 0.27], [0, 0.54, 0.27]] }, { c: true, p: [[0.06, 0.54, 0.22], [0.94, 0.54, 0.22], [0.94, 1, 0.22], [0.06, 1, 0.22]] }],
  9: [{ c: true, p: [[1, 1, 0.3], [0, 1, 0.3], [0, 0.4, 0.3], [1, 0.4, 0.3]] }, { p: [[0.28, 0], [0.9, 0.38, 0.2], [1, 0.68]] }],
};

/**
 * Stroke a number `h` tall over the ink. wide: a figure's width as a part of h; weight and gap in millimetres.
 * Uses the current strokeStyle. Returns the width drawn.
 */
export function figures(x, text, h, { wide = 1.2, weight = 0.12, gap = 0.12 } = {}) {
  const tall = h - weight, w = wide * h - weight, chars = [...text];
  const span = (ch) => (ch === '1' ? weight : w + weight);
  const total = chars.reduce((s, ch) => s + span(ch), 0) + gap * (chars.length - 1);
  x.save();
  x.translate(-total / 2 + weight / 2, -tall / 2);
  x.lineWidth = weight; x.lineJoin = 'round'; x.lineCap = 'butt';
  for (const ch of chars) {
    if (ch === '1') { x.beginPath(); x.moveTo(0, -weight / 2); x.lineTo(0, tall + weight / 2); x.stroke(); }
    else for (const s of GLYPHS[ch]) {
      const p = s.p.map(([a, b, r = 0]) => [a * w, b * tall, r * tall]), n = p.length;
      x.beginPath();
      if (s.c) {
        x.moveTo((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2);
        for (let i = 1; i <= n; i++) { const a = p[i % n], b = p[(i + 1) % n]; x.arcTo(a[0], a[1], b[0], b[1], a[2]); }
        x.closePath();
      } else {
        x.moveTo(p[0][0], p[0][1]);
        for (let i = 1; i < n - 1; i++) x.arcTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i][2]);
        x.lineTo(p[n - 1][0], p[n - 1][1]);
      }
      x.stroke();
    }
    x.translate(span(ch) + gap, 0);
  }
  x.restore();
  return total;
}
