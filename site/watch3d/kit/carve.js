// Flat shapes cut out of one another: a bridge less the pockets that run into each other and over its edge. Arithmetic only, no three.js.
//
//   const r = regions([bridge, pocketA, pocketB]);          closed outlines, [[x, y], ...], either way round
//   r.where((bridge, a, b) => bridge && !a && !b)           [{ outer, holes }, ...]: the parts of the plane for which that holds
//
// The outlines may cross as they like, but must not share a stretch of edge: let one run a little past the other.
import { polyArea } from './geo.js';

const inside = (p, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export { inside };

/**
 * An outline with its acute corners cut back to where the metal is `wide` across, as a milling cutter leaves them: a bevel drawn in from a knife's
 * point crosses itself. tips, if given, collects what was cut off, as triangles. Corners that turn by less than `most` degrees stay.
 */
export function blunted(l, wide = 0.16, tips = null, most = 70) {
  const n = l.length, step = l.map((a, i) => Math.hypot(l[(i + 1) % n][0] - a[0], l[(i + 1) % n][1] - a[1]));
  const go = (i, way, far) => {       // the point `far` on along the outline from corner i, and how many corners lie before it
    let k = i, left = far;
    for (let c = 0; c < n; c++) { const e = way > 0 ? k : (k + n - 1) % n, q = (k + way + n) % n; if (step[e] >= left) { const t = left / step[e]; return { p: [l[k][0] + (l[q][0] - l[k][0]) * t, l[k][1] + (l[q][1] - l[k][1]) * t], past: c }; } left -= step[e]; k = q; }
    return { p: l[i], past: 0 };
  };
  const turn = l.map((q, i) => { const p = l[(i + n - 1) % n], s = l[(i + 1) % n], u = [q[0] - p[0], q[1] - p[1]], v = [s[0] - q[0], s[1] - q[1]]; return Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * 180 / Math.PI; });
  const gone = new Set(), put = new Map(), way = l.reduce((t, a, i) => t + a[0] * l[(i + 1) % n][1] - l[(i + 1) % n][0] * a[1], 0) < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    if (Math.abs(turn[i]) < most) continue;
    let far = 0.02, a, b; for (; far < 1.2; far += 0.02) { a = go(i, -1, far); b = go(i, 1, far); if (Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) >= wide) break; }
    for (let k = -a.past; k <= b.past; k++) gone.add((i + k + n) % n);
    put.set(i, [a.p, b.p]); if (tips && turn[i] * way > 0) tips.push([a.p, l[i], b.p]);
  }
  return l.flatMap((p, i) => (put.has(i) ? put.get(i) : gone.has(i) ? [] : [p]));
}

export function regions(loops) {
  const ls = loops.map((l) => (polyArea(l) < 0 ? l.slice().reverse() : l)), segs = [];
  ls.forEach((l, k) => l.forEach((a, i) => { const b = l[(i + 1) % l.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-7) segs.push({ k, a, b, at: [], x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) }); }));
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const s = segs[i], t = segs[j]; if (s.k === t.k || s.x1 < t.x0 || t.x1 < s.x0 || s.y1 < t.y0 || t.y1 < s.y0) continue;
    const ux = s.b[0] - s.a[0], uy = s.b[1] - s.a[1], vx = t.b[0] - t.a[0], vy = t.b[1] - t.a[1], d = ux * vy - uy * vx; if (Math.abs(d) < 1e-14) continue;
    const wx = t.a[0] - s.a[0], wy = t.a[1] - s.a[1], p = (wx * vy - wy * vx) / d, q = (wx * uy - wy * ux) / d; if (p < 0 || p > 1 || q < 0 || q > 1) continue;
    const at = [s.a[0] + p * ux, s.a[1] + p * uy]; s.at.push([p, at]); t.at.push([q, at]);
  }
  // every stretch between two crossings, and what lies to its left and right
  const parts = [];
  for (const s of segs) {
    const pts = [s.a, ...s.at.sort((a, b) => a[0] - b[0]).map((c) => c[1]), s.b];
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-7) continue;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], left = ls.map((l, k) => k === s.k || inside(m, l)), right = left.map((v, k) => (k === s.k ? false : v)); parts.push({ a, b, left, right });
    }
  }
  const key = (p) => `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)}`;
  return {
    where(f) {
      const from = new Map(), put = (a, b) => { const k = key(a); if (!from.has(k)) from.set(k, []); from.get(k).push({ a, b, used: false }); };
      for (const s of parts) { const l = Boolean(f(...s.left)), r = Boolean(f(...s.right)); if (l && !r) put(s.a, s.b); else if (r && !l) put(s.b, s.a); }
      const outer = [], holes = [];
      for (const list of from.values()) for (const first of list) {
        if (first.used) continue;
        const loop = [], start = key(first.a); let e = first;
        for (;;) {
          e.used = true; loop.push(e.a); if (key(e.b) === start) break;
          // where several stretches leave a corner, the sharpest turn to the left keeps to one part
          const turn = (n) => { const ux = e.b[0] - e.a[0], uy = e.b[1] - e.a[1], vx = n.b[0] - n.a[0], vy = n.b[1] - n.a[1]; return Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); };
          const next = (from.get(key(e.b)) || []).filter((n) => !n.used).sort((p, q) => turn(q) - turn(p))[0]; if (!next) break; e = next;
        }
        const size = polyArea(loop); if (loop.length > 2 && Math.abs(size) > 1e-4) (size > 0 ? outer : holes).push(loop);
      }
      const size = new Map(outer.map((l) => [l, polyArea(l)])), out = outer.map((l) => ({ outer: l, holes: [] }));
      for (const h of holes) { const home = out.filter((o) => inside([(h[0][0] + h[1][0]) / 2, (h[0][1] + h[1][1]) / 2], o.outer)).sort((a, b) => size.get(a.outer) - size.get(b.outer))[0]; if (home) home.holes.push(h); }
      return out;
    },
  };
}
