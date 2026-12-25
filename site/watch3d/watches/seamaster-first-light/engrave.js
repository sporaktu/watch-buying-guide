// The wide, square face of the words cut in the case back (DIVER 300M, 300m / 1000ft), as strokes: Omega's zeros are rounded
// rectangles wider than they are tall, the D that begins DIVER is half as tall again as the rest, and every line has one
// thickness. Read on the back picture (portrait 2, enlarged). Nothing here is a font.
import { onCircle, DEG } from '../../kit/type.js';

// Each letter: w, its width, and s, its strokes, in units of the small capitals' height, the base line at y = 0. A point's
// third number rounds that corner; `c` closes the stroke.
const m = 0.68, zero = { w: 1.02, s: [{ c: true, p: [[0, 0, 0.34], [1.02, 0, 0.34], [1.02, 1, 0.34], [0, 1, 0.34]] }] };
const GLYPHS = {
  D: { w: 1.12, s: [{ c: true, p: [[0, 0, 0.02], [1.12, 0, 0.42], [1.12, 1, 0.42], [0, 1, 0.02]] }] },
  I: { w: 0, s: [{ p: [[0, 0], [0, 1]] }] },
  V: { w: 1, s: [{ p: [[0, 1], [0.5, 0, 0.02], [1, 1]] }] },
  E: { w: 0.8, s: [{ p: [[0.8, 1], [0, 1, 0.02], [0, 0, 0.02], [0.8, 0]] }, { p: [[0, 0.52], [0.74, 0.52]] }] },
  R: { w: 0.88, s: [{ p: [[0, 0], [0, 1, 0.02], [0.88, 1, 0.26], [0.88, 0.42, 0.26], [0, 0.42]] }, { p: [[0.52, 0.42], [0.9, 0]] }] },
  M: { w: 1.2, s: [{ p: [[0, 0], [0.12, 1, 0.02], [0.6, 0.12, 0.02], [1.08, 1, 0.02], [1.2, 0]] }] },
  0: zero,
  1: { w: 0.32, s: [{ p: [[0, 0.72], [0.32, 1, 0.02], [0.32, 0]] }] },
  3: { w: 1, s: [{ p: [[0, 0.76], [0, 1, 0.22], [0.96, 1, 0.24], [0.96, 0.53, 0.2], [0.34, 0.53]] }, { p: [[0.7, 0.53], [1, 0.53, 0.2], [1, 0, 0.26], [0, 0, 0.24], [0, 0.26]] }] },
  m: { w: 1.12, s: [{ p: [[0, 0], [0, m]] }, { p: [[0, 0.44], [0, m, 0.2], [0.56, m, 0.2], [0.56, 0]] }, { p: [[0.56, 0.44], [0.56, m, 0.2], [1.12, m, 0.2], [1.12, 0]] }] },
  f: { w: 0.5, s: [{ p: [[0.18, 0], [0.18, 1.04, 0.24], [0.5, 1.04]] }, { p: [[0, m], [0.46, m]] }] },
  t: { w: 0.52, s: [{ p: [[0.16, 0.98], [0.16, 0, 0.24], [0.52, 0, 0.1], [0.52, 0.12]] }, { p: [[0, m], [0.48, m]] }] },
  '/': { w: 0.52, s: [{ p: [[0, -0.14], [0.52, 1.14]] }] },
  ' ': { w: 0.42, s: [] },
};

function trace(x, { c, p }) {
  const n = p.length;
  x.beginPath();
  if (c) {
    x.moveTo((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2);
    for (let i = 1; i <= n; i++) x.arcTo(p[i % n][0], p[i % n][1], p[(i + 1) % n][0], p[(i + 1) % n][1], p[i % n][2] || 0);
    x.closePath();
  } else {
    x.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < n - 1; i++) x.arcTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i][2] || 0);
    x.lineTo(p[n - 1][0], p[n - 1][1]);
  }
  x.stroke();
}

/** Words round a circle whose base line has radius r, their middle at clock angle deg. `cap` is the height of the small
 *  capitals, `first` the first letter's height against theirs, `fit` the length to space them out to, `weight` the thickness
 *  of the line; all in the canvas's units. `inward`: tops to the centre. Uses the current strokeStyle. */
export function wideArc(x, str, r, deg, cap, { fit, weight, first = 1, inward = false }) {
  const set = [...str].map((ch, i) => { const k = cap * (i ? 1 : first); return { g: GLYPHS[ch], k, w: GLYPHS[ch].w * k }; });
  const gap = (fit - set.reduce((s, q) => s + q.w, 0)) / (set.length - 1), dir = inward ? -1 : 1;
  let at = -fit / 2;
  for (const { g, k, w } of set) {
    onCircle(x, r, deg + dir * ((at + w / 2) / r) / DEG, () => {
      x.translate(-w / 2, 0); x.scale(k, k); x.lineWidth = weight / k; x.lineCap = 'butt'; x.lineJoin = 'round';
      for (const s of g.s) trace(x, s);
    }, inward);
    at += w + gap;
  }
}
