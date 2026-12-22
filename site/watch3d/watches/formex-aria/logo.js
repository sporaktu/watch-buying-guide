// Formex's logo and its name as outlines, traced off square-on pictures: the bold logo from the applied one on the dial
// (Worn & Wound 03, 40 px/mm), the fine one and the name from the clasp (Worn & Wound 02, 45 px/mm). Plain data and
// maths, no three.js. x to the right, y up.

const both = (half) => [...half, ...half.map(([x, y, r]) => [-x, -y, r])];   // the logo is the same upside down
/** The logo's outline about its centre, mm at the size it has on the dial (bold) and on the clasp (fine). One closed loop. */
export const LOGO = {
  bold: both([[-0.71, 1.5, 0.12], [-1.66, 0.04, 0.12], [-0.83, -1.49, 0.12], [-0.35, -1.48, 0.05], [-0.52, -1.11, 0.05], [-0.17, -0.37, 0.05], [-0.45, -0.13, 0.06], [-0.81, -0.64, 0.04], [-1.15, 0.03, 0.05], [-0.71, 0.79, 0.04]]),
  fine: both([[-0.81, 1.5, 0.12], [-1.74, 0, 0.12], [-0.88, -1.48, 0.12], [-0.54, -1.47, 0.04], [-0.66, -1.21, 0.05], [-0.34, -0.6, 0.05], [-0.52, -0.28, 0.05], [-0.9, -0.83, 0.05], [-1.41, 0, 0.05], [-0.81, 0.92, 0.04]]),
};   // [x, y, corner radius]: give it to the kit's roundPoly(points, 0, 4); anticlockwise as listed

const arc = (cx, cy, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const h = 0.074;   // half a stroke, in cap heights: every letter is a line 0.148 wide with round ends
/** Letters as the middle lines of their strokes: [advance width, [stroke, ...]], in cap heights, feet at y = 0. A stroke
 *  whose first and last point are the same is closed. */
export const LETTERS = {
  F: [0.94, [[[h, h], ...arc(h + 0.19, 0.926 - 0.19, 0.19, 180, 90), [0.86, 0.926]], [[h, 0.5], [0.87, 0.5]]]],
  O: [1.02, [arc(0.51, 0.5, 0.43, 0, 360, 40)]],
  R: [0.93, [[[h, h], [h, 0.926], ...arc(0.62, 0.714, 0.212, 90, -90, 12), [0.42, 0.502], [0.42, 0.43], [0.84, h]]]],
  M: [1.05, [[[h, h], [h, 0.91], [0.525, 0.24], [0.976, 0.91], [0.976, h]]]],
  E: [0.94, [[[0.87, 0.926], ...arc(h + 0.19, 0.736, 0.19, 90, 180), ...arc(h + 0.19, h + 0.19, 0.19, 180, 270), [0.87, h]], [[h, 0.5], [0.87, 0.5]]]],
  X: [0.94, [[[h, 0.926], [0.87, h]], [[0.87, 0.926], [h, h]]]],
};
export const STROKE = 2 * h;
const GAPS = [0.25, 0.28, 0.36, 0.34, 0.33];   // the air between F-O-R-M-E-X, traced
/** FORMEX as strokes centred on (0, 0), `cap` high, with its width: { strokes: [[x, y], ...][], width, stroke }. */
export function wordmark(cap) {
  const out = []; let x = 0;
  [...'FORMEX'].forEach((ch, i) => { const [w, list] = LETTERS[ch]; for (const s of list) out.push(s.map(p => [x + p[0], p[1]])); x += w + (GAPS[i] || 0); });
  return { strokes: out.map(s => s.map(p => [(p[0] - x / 2) * cap, (p[1] - 0.5) * cap])), width: x * cap, stroke: STROKE * cap };
}
/** The closed outline of a stroke `w` wide with round ends; a closed stroke gives [outer, inner]. */
export function strokeOutline(line, w, n = 6) {
  const r = w / 2, shut = Math.hypot(line[0][0] - line[line.length - 1][0], line[0][1] - line[line.length - 1][1]) < 1e-6;
  const p = shut ? line.slice(0, -1) : line, N = p.length, side = (sgn) => p.map((c, i) => {
    const a = p[shut ? (i + N - 1) % N : Math.max(0, i - 1)], b = p[shut ? (i + 1) % N : Math.min(N - 1, i + 1)];
    let ux = c[0] - a[0], uy = c[1] - a[1], vx = b[0] - c[0], vy = b[1] - c[1]; const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
    if (lu < 1e-9) { ux = vx / lv; uy = vy / lv; } else { ux /= lu; uy /= lu; } if (lv < 1e-9) { vx = ux; vy = uy; } else { vx /= lv; vy /= lv; }
    const k = r * sgn / Math.max(0.35, 1 + ux * vx + uy * vy); return [c[0] - (uy + vy) * k, c[1] + (ux + vx) * k];
  });
  if (shut) return [side(-1), side(1).reverse()];
  const cap = (c, from) => Array.from({ length: n - 1 }, (_, i) => { const a = from + Math.PI * (i + 1) / n; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
  const e = p[N - 1], d = p[N - 2], ae = Math.atan2(e[1] - d[1], e[0] - d[0]), as = Math.atan2(p[0][1] - p[1][1], p[0][0] - p[1][0]);
  return [[...side(-1), ...cap(e, ae - Math.PI / 2), ...side(1).reverse(), ...cap(p[0], as - Math.PI / 2)]];
}
