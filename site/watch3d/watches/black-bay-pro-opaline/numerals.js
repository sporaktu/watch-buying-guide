// The bezel's numerals as closed outlines in mm, for cutting into steel. Pure maths, no three.js.
// Each digit is drawn as strokes of one pen on a centre line, read off the maker's front picture (27.44 px/mm) after turning
// each numeral upright. The outline is found by tracing where the distance to the strokes is half the pen, on a fine
// grid, so corners come out very slightly rounded, as a milling tool leaves them.

const H = 2.32;                      // [R] height over the strokes
const P = 0.28;                      // [R] the pen
const h = P / 2, W = 1.24;           // half the pen; [R] width of 0, 2, 6 and 8

/** A rounded path through points [x, y, radius]. */
function path(pts, closed = false) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = pts[i];
    if (!r || (!closed && (i === 0 || i === n - 1))) { out.push([x, y]); continue; }
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y), ua = [(a[0] - x) / la, (a[1] - y) / la], ub = [(b[0] - x) / lb, (b[1] - y) / lb];
    const half = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))) / 2, d = Math.min(r / Math.tan(half), la * 0.5, lb * 0.5);
    for (let k = 0; k <= 8; k++) {   // a quadratic through the corner is close enough to an arc at this size
      const t = k / 8, u = 1 - t, p0 = [x + ua[0] * d, y + ua[1] * d], p2 = [x + ub[0] * d, y + ub[1] * d];
      out.push([u * u * p0[0] + 2 * u * t * x + t * t * p2[0], u * u * p0[1] + 2 * u * t * y + t * t * p2[1]]);
    }
  }
  if (closed) out.push(out[0]);
  return out;
}

const box = (x0, y0, x1, y1, r) => path([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]], true);

/** Digit: { w, strokes: [polyline], closed ones start and end at one point }. Feet at y = 0. cut: the first stroke leans at its
 *  open end, on the left (-1) or right (1), and is cut level there, at this height. */
const DIGITS = {
  0: { w: W, strokes: [box(h, h, W - h, H - h, 0.36)] },
  1: { w: 0.5, strokes: [[[0.5 - h, 0], [0.5 - h, H]], [[0.03, H - 0.42], [0.5 - h, H - 0.2]]] },
  2: { w: W, cut: [-1, H - 0.45], strokes: [path([[-0.03, H - 0.6], [0.25, H - h, 0.18], [W - h, H - h, 0.4], [W - h, 1.24, 0.3], [h, 0.92, 0.32], [h, 0.1]]), [[0, h], [W, h]]] },
  4: { w: 1.46, strokes: [[[0.94, 0], [0.94, H - 0.02]], [[0.13, 0.55], [0.62, H - h]], [[0.5, H - h], [1.08, H - h]], [[0.02, 0.55], [1.46, 0.55]]] },
  6: { w: W, cut: [1, H - 0.45], strokes: [path([[W + 0.01, H - 0.6], [W - 0.27, H - h, 0.18], [h, H - h, 0.42], [h, 0.9]]), box(h, h, W - h, 1.36 - h, 0.34)] },
  8: { w: W, strokes: [box(h, H / 2 - 0.06, W - h, H - h, 0.34), box(h + 0.03, h, W - h - 0.03, H / 2 - 0.06, 0.34)] },
};
const GAP = 0.22;                    // [R] between two digits

/** Distance from (x, y) to a stroke; its two ends are cut square. */
function toStroke(line, x, y) {
  let best = Infinity;
  const n = line.length, loop = line[0] === line[n - 1] || (line[0][0] === line[n - 1][0] && line[0][1] === line[n - 1][1]);
  for (let i = 0; i < n - 1; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy);
    if (l < 1e-9) continue;
    const t = ((x - ax) * dx + (y - ay) * dy) / l, s = Math.abs((x - ax) * dy - (y - ay) * dx) / l;
    const first = !loop && i === 0, last = !loop && i === n - 2;
    let d = t < 0 && !first ? Math.hypot(s, t) : t > l && !last ? Math.hypot(s, t - l) : s;
    if (first) d = Math.max(d, h - t);
    if (last) d = Math.max(d, h + t - l);
    if (d < best) best = d;
  }
  return best;
}

/** Closed outlines where f is zero inside the box, traced by marching squares. Anticlockwise round what is inside (f < 0). */
export function contours(f, x0, y0, x1, y1, step = 0.02) {
  const nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((y1 - y0) / step) + 1, v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = f(x0 + i * step, y0 + j * step) || 1e-9;
  const next = new Map(), key = (i, j, side) => (j * nx + i) * 2 + side;      // a crossing on the edge right of (0) or above (1) a node
  const point = new Map();
  const cross = (i, j, side) => {
    const k = key(i, j, side);
    if (!point.has(k)) {
      const a = v[j * nx + i], b = side ? v[(j + 1) * nx + i] : v[j * nx + i + 1], t = a / (a - b);
      point.set(k, [x0 + (i + (side ? 0 : t)) * step, y0 + (j + (side ? t : 0)) * step]);
    }
    return k;
  };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = v[j * nx + i] < 0, b = v[j * nx + i + 1] < 0, c = v[(j + 1) * nx + i + 1] < 0, d = v[(j + 1) * nx + i] < 0;
    if (a === b && b === c && c === d) continue;
    // edges in order round the cell: bottom, right, top, left; a line runs with the inside on its left
    const e = [() => cross(i, j, 0), () => cross(i + 1, j, 1), () => cross(i, j + 1, 0), () => cross(i, j, 1)], s = [a, b, c, d], ins = [], outs = [];
    for (let q = 0; q < 4; q++) { const p = s[q], r = s[(q + 1) % 4]; if (p && !r) outs.push(q); if (!p && r) ins.push(q); }
    // going round anticlockwise the boundary leaves the inside at an "outs" edge: the traced line enters the cell there
    for (const q of outs) { let r = q; do { r = (r + 3) % 4; } while (!ins.includes(r)); next.set(e[q](), e[r]()); }
  }
  const out = [];
  while (next.size) {
    const [start] = next.keys(), loop = [];
    let k = start;
    while (next.has(k)) { loop.push(point.get(k)); const n = next.get(k); next.delete(k); k = n; }
    if (loop.length > 8) out.push(simplify(loop, 0.0025));
  }
  return out;
}

/** Drops points that lie within tol of the line between their neighbours kept (Douglas and Peucker, on a closed loop). */
function simplify(loop, tol) {
  const far = loop.reduce((b, p, i) => (Math.hypot(p[0] - loop[0][0], p[1] - loop[0][1]) > Math.hypot(loop[b][0] - loop[0][0], loop[b][1] - loop[0][1]) ? i : b), 0);
  const run = (list) => {
    if (list.length < 3) return list;
    const a = list[0], b = list[list.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
    let m = 0, at = 0;
    for (let i = 1; i < list.length - 1; i++) { const d = Math.abs((list[i][0] - a[0]) * (b[1] - a[1]) - (list[i][1] - a[1]) * (b[0] - a[0])) / l; if (d > m) { m = d; at = i; } }
    return m <= tol ? [a, b] : run(list.slice(0, at + 1)).slice(0, -1).concat(run(list.slice(at)));
  };
  return run(loop.slice(0, far + 1)).slice(0, -1).concat(run(loop.slice(far).concat([loop[0]])).slice(0, -1));
}

export const area = (p) => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) / 2;

/** The outlines of a number, centred on x = 0, feet at y = 0: { width, height, shapes: [closed polygon] }; holes run clockwise. */
export function numeral(text) {
  let x = 0;
  const shapes = [];
  for (const ch of text) {
    const g = DIGITS[ch], at = x, f = (px, py) => Math.min(...g.strokes.map((s, i) => Math.max(toStroke(s, px, py), g.cut && i === 0 && py > 1.5 && (px - W / 2) * g.cut[0] > 0 ? g.cut[1] + h - py : 0))) - h;
    for (const c of contours(f, -0.1, -0.1, g.w + 0.1, H + 0.1)) shapes.push(c.map(([a, b]) => [a + at, b]));
    x += g.w + GAP;
  }
  const width = x - GAP;
  return { width, height: H, shapes: shapes.map(s => s.map(([a, b]) => [a - width / 2, b])) };
}
