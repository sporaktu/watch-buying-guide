// What stands on the dial and turns over it: metal pieces cut from an outline, bevelled all round, with a channel of lume in the
// top (the markers, all three hands), and print as thin flat shapes, so it stays sharp however near the reader comes.
import { insetPoly, polyArea } from '../../kit/geo.js';
import { mix, unit } from './solids.js';

/** Edge by edge along a closed outline: the two normals of each edge, shared with its neighbour where the outline is round. */
function edges(poly) {
  const n = poly.length, own = poly.map((p, i) => { const q = poly[(i + 1) % n]; return unit([q[1] - p[1], p[0] - q[0]]); });
  const join = (a, b) => (a[0] * b[0] + a[1] * b[1] > 0.88 ? unit([a[0] + b[0], a[1] + b[1]]) : null);
  return poly.map((p, i) => ({ i, j: (i + 1) % n, a: join(own[(i + n - 1) % n], own[i]) || own[i], b: join(own[i], own[(i + 1) % n]) || own[i] }));
}
/** A wall between two outlines of the same number of points; tilt: how far its normal leans up (0 upright, 1 at 45 degrees), side -1 for a hole. */
function wall(S, key, low, high, z0, z1, tilt, side = 1, at = (p) => p, g0 = 1, g1 = 1) {
  for (const e of edges(high)) S.grid(key, 2, 2, (u, v) => {
    const k = u ? e.j : e.i, m = u ? e.b : e.a, p = v ? high[k] : low[k];
    return at({ p: [p[0], p[1], v ? z1 : z0], n: [side * m[0], side * m[1], tilt], uv: [p[1], v ? z1 : z0], g: v ? g1 : g0 });
  });
}
/** A bar with round ends as an outline, anticlockwise: from y0 to y1 on x = cx, w wide; n points an end. */
export const stadium = (cx, y0, y1, w, n = 9) => { const r = w / 2, out = []; for (const [y, a0] of [[y1 - r, 0], [y0 + r, Math.PI]]) for (let i = 0; i <= n; i++) { const a = a0 + Math.PI * i / n; out.push([cx + r * Math.cos(a), y + r * Math.sin(a)]); } return out; };

/**
 * One piece: outline (anticlockwise) from z0 to z1 with a bevel `cut` wide and `drop` high round the top; slot: the outline of its
 * lume channel or null, the lume `sunk` below the top. at(vertex): puts it where it belongs.
 * Steel goes to the sheet `metal`, lume to `lume`.
 */
export function piece(S, { outline, z0, z1, cut = 0.08, drop = cut, slot = null, sunk = 0.035, at = (v) => v, metal = 'metal', lume = 'lume', facet = 'metal' }) {
  const o = polyArea(outline) < 0 ? [...outline].reverse() : outline, top = insetPoly(o, cut);
  wall(S, metal, o, o, z0, z1 - drop, 0, 1, at, 0.55, 1);
  wall(S, facet, o, top, z1 - drop, z1, cut / drop, 1, at);
  const s = slot && (polyArea(slot) < 0 ? [...slot].reverse() : slot), flat = (z, g = 1) => ([a, b]) => at({ p: [a, b, z], n: [0, 0, 1], uv: [b, a], g });
  S.face(metal, top, s ? [s] : [], flat(z1));
  if (!s) return;
  wall(S, metal, s, s, z1 - sunk, z1, 0, -1, at, 0.25, 0.45);
  // the lume lies in shade along the channel's edge: the olive line round it in the macro
  const mid = insetPoly(s, 0.05);
  for (const e of edges(s)) S.grid(lume, 2, 2, (u, v) => { const k = u ? e.j : e.i, p = v ? mid[k] : s[k]; return flat(z1 - sunk, v ? 1 : 0.32)(p); });
  S.face(lume, mid, [], flat(z1 - sunk));
}

/** Turn a piece drawn along +Y to clock angle `deg` (clockwise from 12), then move it by (x, y). */
export function turned(deg, x = 0, y = 0) {
  const a = -deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), r = ([u, v, w], m) => [u * c - v * s + m * x, u * s + v * c + m * y, w];
  return (q) => ({ ...q, p: r(q.p, 1), n: r(q.n, 0) });
}

/** Cut a convex polygon to the band y0..y1. */
function band(poly, y0, y1) {
  let out = poly;
  for (const [lim, s] of [[y0, 1], [y1, -1]]) {
    const next = []; for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length], da = s * (a[1] - lim), db = s * (b[1] - lim); if (da >= 0) next.push(a); if (da * db < 0) { const t = da / (da - db); next.push([mix(a[0], b[0], t), lim]); } }
    out = next;
  }
  return out;
}
/** A laid line of lettering (letters.js) as flat shapes at height z, its middle at (x, y). */
export function print(S, key, L, x, y, z) {
  const h = L.w / 2, put = (poly) => { if (poly.length > 2) S.face(key, poly, [], ([a, b]) => ({ p: [a + x, b + y, z], n: [0, 0, 1], uv: [a, b] })); };
  for (const s of L.strokes) {
    const p = s.p.filter((q, i) => !i || Math.hypot(q[0] - s.p[i - 1][0], q[1] - s.p[i - 1][1]) > 1e-6), n = p.length, shut = Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) < 1e-6;
    const dir = (i) => unit([p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]]), side = (i) => {
      const a = i > 0 ? dir(i - 1) : shut ? dir(n - 2) : dir(0), b = i < n - 1 ? dir(i) : shut ? dir(0) : dir(n - 2), m = unit([a[0] + b[0], a[1] + b[1]]), k = Math.min(2, 1 / Math.max(0.4, m[0] * a[0] + m[1] * a[1]));
      return [-m[1] * h * k, m[0] * h * k];
    };
    for (let i = 0; i + 1 < n; i++) {
      const u = side(i), v = side(i + 1), q = [[p[i][0] - u[0], p[i][1] - u[1]], [p[i + 1][0] - v[0], p[i + 1][1] - v[1]], [p[i + 1][0] + v[0], p[i + 1][1] + v[1]], [p[i][0] + u[0], p[i][1] + u[1]]];
      put(s.free ? q : band(q, -L.half, L.half));
    }
  }
}
