// Engraving as real sunk surfaces: a letter or the logo is a distance (negative inside), the surface a fine grid that
// drops along the letters' edges to a flat floor. Used on the clasp. Pure geometry, no canvas.
import { gridGeo, roundPoly, BRUSH_TILE } from '../../kit/geo.js';
import { LOGO } from './logo.js';

/** Distance to a set of strokes `w` wide with round ends: negative inside. */
export function strokesDistance(strokes, w) {
  const segs = [];
  for (const s of strokes) for (let i = 0; i + 1 < s.length; i++) segs.push([s[i][0], s[i][1], s[i + 1][0] - s[i][0], s[i + 1][1] - s[i][1]]);
  return (x, y) => {
    let best = 1e9;
    for (const [ax, ay, dx, dy] of segs) {
      const px = x - ax, py = y - ay, t = Math.min(1, Math.max(0, (px * dx + py * dy) / (dx * dx + dy * dy || 1))), d = (px - dx * t) ** 2 + (py - dy * t) ** 2;
      if (d < best) best = d;
    }
    return Math.sqrt(best) - w / 2;
  };
}

/** Distance to the logo (fine or bold), `scale` times its traced size, centred on (0, 0): negative inside. */
export function logoDistance(kind = 'fine', scale = 1) {
  const p = roundPoly(LOGO[kind].map(([x, y, r]) => [x * scale, y * scale, r == null ? r : r * scale]), 0, 4), n = p.length;
  return (x, y) => {
    let best = 1e9, inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = p[j], [bx, by] = p[i], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2);
      if ((ay > y) !== (by > y) && x < ax + (y - ay) / (by - ay) * (bx - ax)) inside = !inside;
    }
    return inside ? -Math.sqrt(best) : Math.sqrt(best);
  };
}

/** A list of grid lines: fine steps over [a, b], coarse ones out to lo and hi. */
export function lines(lo, a, b, hi, fine, coarse) {
  const run = (p, q, step) => { const n = Math.max(1, Math.ceil((q - p) / step - 1e-9)); return Array.from({ length: n }, (_, i) => p + (q - p) * i / n); };
  return [...run(lo, a, coarse), ...run(a, b, fine), ...run(b, hi, coarse), hi];
}

/**
 * A panel with something sunk in it. xs, ys: the grid lines; place(x, y, h, out): a point h above the panel's face;
 * dist(x, y): the distance function; depth, slope: how deep, and how wide the sloping edge is; tone: the floor's grey in
 * the vertex colours (F.tiAO); uv(x, y): surface coordinates.
 */
export function engraved({ xs, ys, place, dist, depth = 0.12, slope = 0.06, tone = 0.45, uv = (x, y) => [y / BRUSH_TILE, x / BRUSH_TILE], flip = false }) {
  const n = ys.length, sunk = new Float32Array(xs.length * n);
  xs.forEach((x, i) => ys.forEach((y, j) => { const t = Math.min(1, Math.max(0, -dist(x, y) / slope + 0.2)); sunk[i * n + j] = t * t * (3 - 2 * t); }));
  return gridGeo(xs.length, n, (i, j, t) => place(xs[i], ys[j], -depth * sunk[i * n + j], t), (i, j, t) => { const w = uv(xs[i], ys[j]); t[0] = w[0]; t[1] = w[1]; },
    { flip, color: (i, j, t) => { t[0] = t[1] = t[2] = 1 - (1 - tone) * sunk[i * n + j]; } });
}
