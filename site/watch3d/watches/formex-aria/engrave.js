// Engraving as real sunk surfaces: a letter or the logo is a distance (negative inside), the surface a grid cut
// along the letters' edges, which slope down to a flat floor. Used on the clasp. Pure geometry, no canvas.
import * as THREE from '../../vendor/three.module.js';
import { roundPoly, BRUSH_TILE } from '../../kit/geo.js';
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
 * Every cell is cut along the lines where the slope begins and ends, so slanting strokes have straight, crisp edges.
 */
export function engraved({ xs, ys, place, dist, depth = 0.12, slope = 0.06, tone = 0.45, uv = (x, y) => [y / BRUSH_TILE, x / BRUSH_TILE] }) {
  const P = [], N = [], U = [], C = [], n = ys.length, TOP = 0.2 * slope, FOOT = -0.8 * slope, D = xs.map(x => ys.map(y => dist(x, y)));
  const level = [() => 0, (d) => -depth * (TOP - d) / slope, () => -depth], grey = [1, (1 + tone) / 2, tone];
  const put = (x, y, h) => { const t = []; place(x, y, h, t); return t; };
  /** The surface's normal at (x, y) on face `kind` (0 the panel, 1 the slope, 2 the floor), from points a hair either side. */
  const normal = (x, y, kind, hx, hy) => {
    const at = (p, q) => put(p, q, kind === 1 ? level[1](dist(p, q)) : level[kind]()), a = at(x + hx, y), b = at(x - hx, y), c = at(x, y + hy), d = at(x, y - hy);
    const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1;
    const o = put(x, y, 0), w = put(x, y, 1), s = (w[0] - o[0]) * m[0] + (w[1] - o[1]) * m[1] + (w[2] - o[2]) * m[2] < 0 ? -l : l;
    return m.map(e => e / s);
  };
  const cut = (poly, c, sign) => {           // the part where sign * (d - c) >= 0; points are [x, y, d]
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], a = sign * (p[2] - c), b = sign * (q[2] - c);
      if (a >= 0) out.push(p);
      if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, c]); }
    });
    return out;
  };
  const face = (poly, kind, hx, hy, own = false) => {      // own: take the slope's normal from the face itself
    if (poly.length < 3) return;
    const v = poly.map(([x, y, d]) => ({ p: put(x, y, level[kind](d)), n: normal(x, y, kind, hx, hy), u: uv(x, y) }));
    const o = put(poly[0][0], poly[0][1], 0), out = put(poly[0][0], poly[0][1], 1).map((q, k) => q - o[k]);     // nothing overhangs, so every face looks out
    for (let i = 1; i + 1 < v.length; i++) {
      const [a, b, c] = [v[0], v[i], v[i + 1]], e = b.p.map((q, k) => q - a.p[k]), f = c.p.map((q, k) => q - a.p[k]);
      const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      if (Math.hypot(...g) < 1e-9) continue;
      const l = Math.hypot(...g) * (g[0] * out[0] + g[1] * out[1] + g[2] * out[2] < 0 ? -1 : 1), flat = own && kind === 1 && g.map(q => q / l);
      for (const w of g[0] * out[0] + g[1] * out[1] + g[2] * out[2] < 0 ? [a, c, b] : [a, b, c]) { P.push(...w.p); N.push(...(flat || w.n)); U.push(...w.u); C.push(grey[kind], grey[kind], grey[kind]); }
    }
  };
  /** One cell from its corners' distances. Where two strokes meet the distance has a crease; such a cell is cut in four, up to three times. */
  const cell = (x0, x1, y0, y1, d, deep) => {
    const hx = (x1 - x0) * 0.02, hy = (y1 - y0) * 0.02, q = [[x0, y0, d[0]], [x1, y0, d[1]], [x1, y1, d[2]], [x0, y1, d[3]]];
    if (Math.min(...d) >= TOP) return face(q, 0, hx, hy);
    if (Math.max(...d) <= FOOT) return face(q, 2, hx, hy);
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, m = dist(mx, my);
    if (deep && Math.abs(m - (d[0] + d[1] + d[2] + d[3]) / 4) > 0.003) {
      const s = dist(mx, y0), e = dist(x1, my), t = dist(mx, y1), w = dist(x0, my);
      cell(x0, mx, y0, my, [d[0], s, m, w], deep - 1); cell(mx, x1, y0, my, [s, d[1], e, m], deep - 1);
      cell(mx, x1, my, y1, [m, e, d[2], t], deep - 1); cell(x0, mx, my, y1, [w, m, t, d[3]], deep - 1);
      return undefined;
    }
    for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { face(cut(t, TOP, 1), 0, hx, hy); face(cut(cut(t, TOP, -1), FOOT, 1), 1, hx, hy, deep < 3); face(cut(t, FOOT, -1), 2, hx, hy); }
    return undefined;
  };
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < n; j++) cell(xs[i], xs[i + 1], ys[j], ys[j + 1], [D[i][j], D[i + 1][j], D[i + 1][j + 1], D[i][j + 1]], 3);
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(Array.from({ length: P.length / 3 }, (_, i) => i));
  return g;
}
