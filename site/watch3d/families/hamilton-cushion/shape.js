// Shapes the head's parts share: lines of the cushion as functions, grids with true normals, and a curved face with a pattern cut into
// it. A pattern lies flat in mm (a along the case, b up the face); surf(a, b) lays it on the curved face.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';

const Q = Math.PI / 2, SQ = Math.SQRT2;
const turn = (x, y, q) => { const k = ((q % 4) + 4) % 4; return k === 0 ? [x, y] : k === 1 ? [-y, x] : k === 2 ? [-x, -y] : [y, -x]; };
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const bow = (L, q) => { const c = L[2] / SQ, m = L[q & 1], R = ((m - c) ** 2 + c * c) / (2 * (m - c)); return { c, R, x0: m - R }; };

/** A point of a sharp cushion line: side q (0 at 3 o'clock, 1 at 12, ...), t from -1 to 1 between its two corners. */
export function sharpAt(L, q, t) { const { c, R, x0 } = bow(L, q), a = t * Math.asin(c / R); return turn(x0 + R * Math.cos(a), R * Math.sin(a), q); }
/** Half the length of a side of a sharp line. */
export const halfSide = (L, q) => { const { c, R } = bow(L, q); return R * Math.asin(c / R); };

/** Lines with round corners, all measured along one of them (base, with corner radius rb): at(L, r, q, s) is the point of the line L that
 *  belongs to s mm along the base from the middle of side q; it may run on round the corner into the next side. */
export function around(base, rb) {
  const geo = (L, r, q) => { const { R, x0 } = bow(L, q), e = Math.PI / 4 + Math.asin(x0 / (SQ * (R - r))); return { R, x0, e, o: (R - r) * Math.sin(e) }; };
  const g = [geo(base, rb, 0), geo(base, rb, 1)], S = g.map((k) => k.R * k.e), K = (Q - g[0].e - g[1].e) * rb;
  function at(L, r, q, s) {
    const i = ((q % 2) + 2) % 2, far = S[i] + K, next = far + S[1 - i];
    if (s > far) return at(L, r, q + 1, s - next);
    if (s < -far) return at(L, r, q - 1, s + next);
    const A = geo(L, r, i), t = (Math.abs(s) - S[i]) / K;
    if (t <= 0) { const a = (s / S[i]) * A.e; return turn(A.x0 + A.R * Math.cos(a), A.R * Math.sin(a), q); }
    const B = geo(L, r, 1 - i), a = A.e + t * (Q - A.e - B.e), o = A.o + (B.o - A.o) * t;
    return turn(o + r * Math.cos(a), Math.sign(s) * (o + r * Math.sin(a)), q);
  }
  return { S, K, at };
}

/** A smooth curve through points [[u, v], ...]: at(d), d from 0 to length along its chords. */
export function curve(P, scale = [1, 1]) {
  const n = P.length, d = [0]; for (let i = 1; i < n; i++) d.push(d[i - 1] + Math.hypot((P[i][0] - P[i - 1][0]) * scale[0], (P[i][1] - P[i - 1][1]) * scale[1]));
  const h = d.slice(1).map((v, i) => v - d[i]), bend = [0, 1].map((k) => {
    const m = new Array(n).fill(0), c = new Array(n).fill(0), y = (i) => P[i][k];
    for (let i = 1; i < n - 1; i++) { const r = 6 * ((y(i + 1) - y(i)) / h[i] - (y(i) - y(i - 1)) / h[i - 1]), p = 2 * (h[i - 1] + h[i]) - h[i - 1] * c[i - 1]; c[i] = h[i] / p; m[i] = (r - h[i - 1] * m[i - 1]) / p; }
    for (let i = n - 2; i > 0; i--) m[i] -= c[i] * m[i + 1];
    return m;
  });
  const at = (x) => {
    let j = 0; while (j < n - 2 && x > d[j + 1]) j++;
    const t = x - d[j], H = h[j];
    return [0, 1].map((k) => { const m = bend[k], y0 = P[j][k], y1 = P[j + 1][k]; return y0 + t * ((y1 - y0) / H - (H * (2 * m[j] + m[j + 1])) / 6) + (t * t * m[j]) / 2 + (t ** 3 * (m[j + 1] - m[j])) / (6 * H); });
  };
  return { at, length: d[n - 1], stops: d };
}

/** Collects triangles. grid(rows): rows of points { p, n, u? }; its faces look along (next point) x (next row), or the other way with flip. */
export function builder() {
  const P = [], N = [], U = [], I = [];
  const vert = ({ p, n, u }) => { P.push(...p); N.push(...n); U.push((u ? u[0] : p[0]) / BRUSH_TILE, (u ? u[1] : p[1]) / BRUSH_TILE); return P.length / 3 - 1; };
  const flat = (a, b, c) => { const d = (i, j) => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]) < 1e-6; return d(a, b) || d(b, c) || d(a, c); };
  const tri = (a, b, c) => { if (!flat(a, b, c)) I.push(a, b, c); };
  const grid = (rows, { flip = false, closed = false } = {}) => {
    const at = rows.map((r) => r.map(vert)), n = rows[0].length;
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + (closed ? 0 : 1) < n; i++) {
      const a = at[j][i], b = at[j][(i + 1) % n], c = at[j + 1][(i + 1) % n], d = at[j + 1][i];
      if (flip) { tri(a, d, c); tri(a, c, b); } else { tri(a, b, c); tri(a, c, d); }
    }
  };
  /** The same again, mirrored about the planes x 0 and y 0 and turned half round. */
  const fourfold = () => {
    const n = P.length / 3, m = I.length;
    for (const [sx, sy] of [[-1, 1], [1, -1], [-1, -1]]) {
      const from = P.length / 3; for (let i = 0; i < n; i++) { P.push(P[i * 3] * sx, P[i * 3 + 1] * sy, P[i * 3 + 2]); N.push(N[i * 3] * sx, N[i * 3 + 1] * sy, N[i * 3 + 2]); U.push(U[i * 2], U[i * 2 + 1]); }
      for (let i = 0; i < m; i += 3) { const a = I[i] + from, b = I[i + 1] + from, c = I[i + 2] + from; if (sx * sy < 0) I.push(a, c, b); else I.push(a, b, c); }
    }
  };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    return g;
  };
  return { vert, tri, grid, fourfold, geometry, get empty() { return !I.length; } };
}

/** A face from a function: point(a, b) -> [x, y, z]; gives each point its true normal, looking along da x db (or against it with flip). */
export function surface(point, { flip = false, a = null, b = null, eps = 2e-3 } = {}) {
  const clamp = (v, r) => (r ? Math.min(Math.max(v, r[0]), r[1]) : v);
  return (x, y) => {
    const d = (k) => { const lo = k ? [x, clamp(y - eps, b)] : [clamp(x - eps, a), y], hi = k ? [x, clamp(y + eps, b)] : [clamp(x + eps, a), y], p = point(...lo), q = point(...hi); return [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; };
    const ta = unit(d(0)), tb = unit(d(1)), n = unit(cross(ta, tb));
    return { p: point(x, y), n: flip ? n.map((v) => -v) : n, ta, tb, u: [x, y] };
  };
}

const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
/** A polygon counterclockwise. */
export const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);

/** Is the point inside the loop? */
function within([x, y], loop) { let odd = false; for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) { const [ax, ay] = loop[i], [bx, by] = loop[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd; } return odd; }

/** The cells of the net of lines that a loop runs through, and the contours round them: outer ones counterclockwise, inner ones clockwise. */
function touched(loops, lines) {
  const [A, B] = lines, na = A.length - 1, nb = B.length - 1, hit = new Uint8Array(na * nb), cell = (L, v) => { let lo = 0, hi = L.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m] <= v) lo = m; else hi = m - 1; } return lo; };
  for (const loop of loops) for (let i = 0; i < loop.length; i++) {
    const p = loop[i], q = loop[(i + 1) % loop.length], at = [0, 1]; for (const k of [0, 1]) for (const c of lines[k]) { const t = (c - p[k]) / (q[k] - p[k]); if (t > 0 && t < 1) at.push(t); }
    at.sort((x, y) => x - y); for (let j = 1; j < at.length; j++) { const t = (at[j] + at[j - 1]) / 2; hit[cell(A, p[0] + (q[0] - p[0]) * t) * nb + cell(B, p[1] + (q[1] - p[1]) * t)] = 1; }
  }
  const on = (i, j) => i >= 0 && j >= 0 && i < na && j < nb && hit[i * nb + j], next = new Map(), add = (a, b) => { const k = a.join(); if (!next.has(k)) next.set(k, []); next.get(k).push(b); };
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) if (on(i, j)) {
    if (!on(i, j - 1)) add([i, j], [i + 1, j]); if (!on(i + 1, j)) add([i + 1, j], [i + 1, j + 1]); if (!on(i, j + 1)) add([i + 1, j + 1], [i, j + 1]); if (!on(i - 1, j)) add([i, j + 1], [i, j]);
  }
  const contours = [];
  for (const [k, list] of next) while (list.length) {
    const from = k.split(',').map(Number), loop = [from]; let p = from, q = list.pop();
    while (q[0] !== from[0] || q[1] !== from[1]) { loop.push(q); const o = next.get(q.join()), d = [q[0] - p[0], q[1] - p[1]]; let best = 0; if (o.length > 1) o.forEach((r, i) => { if (d[0] * (r[1] - q[1]) - d[1] * (r[0] - q[0]) > 0) best = i; }); p = q; [q] = o.splice(best, 1); }
    contours.push(loop.map(([i, j]) => [A[i], B[j]]));
  }
  return { on, contours, na, nb };
}

const spot = (p) => `${p[0].toFixed(7)} ${p[1].toFixed(7)}`;
/** Triangles again, with the points that `extra` lists for an edge put into it. extra: Map of 'from|to' -> [point, ...]. */
function mended(tris, extra) {
  if (!extra.size) return tris;
  return tris.flatMap((t) => {
    const k = t.map(spot), on = k.map((a, i) => { const b = k[(i + 1) % 3], there = extra.get(`${a}|${b}`); return there || [...(extra.get(`${b}|${a}`) || [])].reverse(); }), n = on.filter((l) => l.length).length;
    if (!n) return [t];
    if (n === 1) { const i = on.findIndex((l) => l.length), c = t[(i + 2) % 3], row = [t[i], ...on[i], t[(i + 1) % 3]]; return row.slice(1).map((q, j) => [row[j], q, c]); }
    const c = [0, 1].map((j) => (t[0][j] + t[1][j] + t[2][j]) / 3), ring = t.flatMap((p, i) => [p, ...on[i]]); return ring.map((p, i) => [p, ring[(i + 1) % ring.length], c]);
  });
}
/** The points of the loops that no triangle uses (they lie on a straight edge), listed by the edge they lie on. */
function dropped(loops, tris) {
  const used = new Set(tris.flat().map(spot)), extra = new Map();
  for (const loop of loops) { const keep = loop.map((p) => used.has(spot(p))), n = loop.length; if (keep.every(Boolean)) continue; for (let i = 0; i < n; i++) if (keep[i] && !keep[(i + 1) % n]) { const row = []; let j = i + 1; while (!keep[j % n]) { row.push(loop[j % n]); j++; } extra.set(`${spot(loop[i])}|${spot(loop[j % n])}`, row); } }
  return extra;
}

/** Fills `outer` less `holes` (flat polygons) with triangles that are cut along lines.a and lines.b, so that they follow a curved face. The
 *  cells no edge runs through are filled as they are. net: the outer edge is the net's own frame. */
function fill(out, outer, holes, lines, place, flip, net = false, extra = new Map()) {
  const loops = [...(net ? [] : [ccw(outer)]), ...holes.map((h) => [...ccw(h)].reverse())], T = touched(loops, lines), seen = new Map(), V = (p) => new THREE.Vector2(p[0], p[1]);
  const inside = (p) => (net || within(p, outer)) && !holes.some((h) => within(p, h)), id = (p) => { const key = spot(p); if (!seen.has(key)) seen.set(key, out.vert(place(p[0], p[1]))); return seen.get(key); };
  const put = (t) => { const [a, b, c] = t.map(id); if (area(t) > 0 !== flip) out.tri(a, b, c); else out.tri(a, c, b); };
  const [A, B] = lines;
  for (let i = 0; i < T.na; i++) for (let j = 0; j < T.nb; j++) {
    if (T.on(i, j) || !inside([(A[i] + A[i + 1]) / 2, (B[j] + B[j + 1]) / 2])) continue;
    const a = [A[i], B[j]], b = [A[i + 1], B[j]], c = [A[i + 1], B[j + 1]], d = [A[i], B[j + 1]]; put([a, b, c]); put([a, c, d]);
  }
  const mid = (l) => { const d = [l[1][1] - l[0][1], l[0][0] - l[1][0]], m = Math.hypot(...d); return [(l[0][0] + l[1][0]) / 2 + (d[0] / m) * 1e-5, (l[0][1] + l[1][1]) / 2 + (d[1] / m) * 1e-5]; };
  const edge = T.contours.filter((l) => { const p = mid(l), q = [(l[0][0] + l[1][0]) - p[0], (l[0][1] + l[1][1]) - p[1]]; return inside(q); });
  const every = [...loops, ...edge], outs = every.filter((l) => area(l) > 0).map((l) => ({ l, a: area(l), holes: [] })).sort((x, y) => x.a - y.a);
  for (const h of every) if (area(h) < 0) { const p = [(h[0][0] + h[1][0]) / 2, (h[0][1] + h[1][1]) / 2], o = outs.find((k) => k.a > -area(h) && within(p, k.l)); if (!o) throw new Error('a cut runs over the edge of its face'); o.holes.push(h); }
  for (const o of outs) {
    const all = [o.l, ...o.holes].flat(); let tris = THREE.ShapeUtils.triangulateShape(o.l.map(V), o.holes.map((h) => h.map(V))).map((t) => t.map((i) => all[i]));
    const want = o.a + o.holes.reduce((s, h) => s + area(h), 0), got = tris.reduce((s, t) => s + Math.abs(area(t)), 0);
    if (Math.abs(got - want) > 1e-3 * want + 1e-6) throw new Error(`a cut face covers ${got.toFixed(4)} of ${want.toFixed(4)} mm2`);
    tris = mended(tris, dropped([o.l, ...o.holes], tris));
    for (const k of [0, 1]) for (const c of lines[k]) {
      const next = [];
      for (const t of tris) {
        const s = t.map((p) => (Math.abs(p[k] - c) < 1e-7 ? 0 : Math.sign(p[k] - c)));
        if (!(s.includes(1) && s.includes(-1))) { next.push(t); continue; }
        const poly = [[], []];
        for (let i = 0; i < 3; i++) {
          const p = t[i], q = t[(i + 1) % 3], a = s[i], b = s[(i + 1) % 3];
          if (a >= 0) poly[0].push(p); if (a <= 0) poly[1].push(p);
          if (a * b < 0) { const m = crossing(p, q, k, c); poly[0].push(m); poly[1].push(m); }
        }
        for (const g of poly) for (let i = 1; i + 1 < g.length; i++) next.push([g[0], g[i], g[i + 1]]);
      }
      tris = next;
    }
    mended(tris, extra).forEach(put);
  }
}
/** Where the edge p q crosses the line c of axis k: the same number whichever way round the edge is given. */
function crossing(p, q, k, c) {
  const [a, b] = p[0] < q[0] || (p[0] === q[0] && p[1] < q[1]) ? [p, q] : [q, p], t = (c - a[k]) / (b[k] - a[k]), m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  m[k] = c; return m;
}
/** The places along a closed loop where the lines cut it: [[index, share], ...], every corner included. */
function stations(loops, lines) {
  const n = loops[0].length, out = [];
  for (let i = 0; i < n; i++) {
    const at = [0];
    for (const loop of loops) { const p = loop[i], q = loop[(i + 1) % n]; for (const k of [0, 1]) for (const c of lines[k]) { const t = (c - p[k]) / (q[k] - p[k]); if (t > 1e-6 && t < 1 - 1e-6) at.push(t); } }
    at.sort((a, b) => a - b); at.forEach((t, j) => { if (!j || t - at[j - 1] > 1e-6) out.push([i, t]); });
  }
  return out;
}
const along = (loop, [i, t]) => { const a = loop[i], b = loop[(i + 1) % loop.length]; return t ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : a; };

/** The pairs of edges where a closed loop crosses itself. */
function knots(loop) {
  const n = loop.length, out = [], side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (!i && j === n - 1) continue;
    const a = loop[i], b = loop[i + 1], c = loop[j], d = loop[(j + 1) % n];
    if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) || Math.max(c[0], d[0]) < Math.min(a[0], b[0]) || Math.max(a[1], b[1]) < Math.min(c[1], d[1]) || Math.max(c[1], d[1]) < Math.min(a[1], b[1])) continue;
    if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) out.push([i, j]);
  }
  return out;
}

/** Which way is out of a counterclockwise loop at each of its points, and how far it is from there to the nearest other edge inside / outside. */
function edges(loop, others) {
  const n = loop.length, dir = loop.map((p, i) => {
    const a = loop[(i + n - 1) % n], b = loop[(i + 1) % n], u = unit([p[1] - a[1], a[0] - p[0]]), v = unit([b[1] - p[1], p[0] - b[0]]), m = unit([u[0] + v[0], u[1] + v[1]]);
    return { m, k: 1 / Math.max(0.55, m[0] * u[0] + m[1] * u[1]) };
  });
  const run = [0]; for (let i = 0; i < n; i++) { const a = loop[i], b = loop[(i + 1) % n]; run.push(run[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const far = (i, sign) => {                          // the nearest edge on that side, its own neighbors left out
    const p = loop[i], m = dir[i].m; let best = 9;
    for (const o of others) for (let j = 0; j < o.length; j++) {
      const a = o[j], b = o[(j + 1) % o.length], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey || 1))), dx = a[0] + ex * t - p[0], dy = a[1] + ey * t - p[1], d = Math.hypot(dx, dy);
      if (d >= best || (dx * m[0] + dy * m[1]) * sign < 0.3 * d) continue;
      if (o === loop) { const s = Math.abs(run[j] + (run[j + 1] - run[j]) * t - run[i]); if (Math.min(s, run[n] - s) < 1.6 * d + 1e-6) continue; }
      best = d;
    }
    return best;
  };
  return { dir, inside: loop.map((_, i) => far(i, -1)), outside: loop.map((_, i) => far(i, 1)) };
}

/**
 * A face with recesses cut into it. outer: its edge, the frame of lines; holes: openings left as they are; cuts: [{ line, islands: [line, ...] }], all in (a, b).
 * steel gets the face, the islands' tops and the walls with their rounded edges; black gets the lacquer, which climbs the walls a little.
 * ease: radius of the rounded edges; wall: how deep the steel goes; depth: the lacquer's level; creep: how wide its rising rim is.
 */
export function engraved({ steel, black, surf, outer, holes = [], cuts = [], lines, flip = false, ease = 0.05, wall = 0.095, depth = 0.12, creep = 0.13 }) {
  const all = cuts.flatMap((c) => [c.line, ...(c.islands || [])]).concat(holes, [outer]), lands = [], extra = new Map();      // extra: places of a wall's rows that only the other edge of the wall needs
  const sunk = (dir, d, n) => (pt) => { const f = surf(pt[0], pt[1]), v = unit([0, 1, 2].map((i) => f.ta[i] * dir[0] + f.tb[i] * dir[1])); return { p: f.p.map((x, i) => x - f.n[i] * d), n: unit(f.n.map((x, i) => x * n[0] + v[i] * n[1])), u: f.u }; };
  const walls = (loop, sign) => {                   // sign 1: the recess lies inside the loop; -1: outside it (an island)
    const E = edges(loop, all), N = loop.length, push = (d) => loop.map((p, i) => { const { m, k } = E.dir[i], v = d(i) * k * sign; return [p[0] + m[0] * v, p[1] + m[1] * v]; });
    const land = sign > 0 ? E.outside : E.inside, pit = sign > 0 ? E.inside : E.outside, limit = (room, most, way) => {          // no wider than the room there, nor than the outline's own bend lets it be
      const w = room.map((v) => Math.min(most, v * 0.4));
      for (let pass = 0; pass < 40; pass++) {
        let bad = false; const moved = push((i) => w[i] * way);
        for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = loop[i], b = loop[j], x = b[0] - a[0], y = b[1] - a[1]; if ((moved[j][0] - moved[i][0]) * x + (moved[j][1] - moved[i][1]) * y < 0.3 * (x * x + y * y)) { w[i] *= 0.85; w[j] *= 0.85; bad = true; } }
        if (!bad && pass % 4 === 0) for (const [i, j] of knots(moved)) { bad = true; for (const k of [i, j]) for (let d = -2; d < 4; d++) w[(k + d + N) % N] *= 0.7; }
        else if (!bad) bad = pass < 39;
        if (!bad) break;
      }
      for (let k = 0; k < 2; k++) { const old = [...w]; w.forEach((v, i) => { w[i] = Math.min(v, (old[(i + N - 1) % N] + v + old[(i + 1) % N]) / 3); }); }
      return w;
    }, e = limit(land, ease, 1), c = limit(pit, creep, -1);
    const top = push((i) => e[i]), low = push((i) => -c[i]), H = Math.SQRT1_2, st = stations([top, low], lines);
    const rows = [[top, () => 0, 1, 0], [push((i) => e[i] * (1 - H)), (x) => x * (1 - H), H, H], [loop, (x) => x, 0, 1], [loop, () => wall, 0, 1]];
    const wet = [[loop, 0.55, 0.4, 0.92], [push((i) => -c[i] * 0.4), 0.86, 0.88, 0.47], [low, 1, 1, 0]];
    const make = ([pts, d, a, b], isWet) => st.map((s) => { const q = (s[0] + 1) % loop.length, m = unit(mix(E.dir[s[0]].m, E.dir[q].m, s[1])), ee = e[s[0]] + (e[q] - e[s[0]]) * s[1]; return sunk([-m[0] * sign, -m[1] * sign], isWet ? d * depth : d(ee), [a, b])(along(pts, s)); });
    steel.grid(rows.map((r) => make(r, false)), { closed: true, flip: (sign > 0) === flip });
    black.grid(wet.map((r) => make(r, true)), { closed: true, flip: (sign > 0) === flip });
    for (const pts of [top, low]) { const own = new Set(stations([pts], lines).map(([i, t]) => spot(along(pts, [i, t])))), list = st.map((x) => along(pts, x)), n = list.length, at0 = list.findIndex((p) => own.has(spot(p))); let from = list[at0], row = []; for (let i = 1; i <= n; i++) { const p = list[(at0 + i) % n]; if (own.has(spot(p))) { if (row.length) extra.set(`${spot(from)}|${spot(p)}`, row); from = p; row = []; } else row.push(p); } }
    return { top, low };
  };
  for (const c of cuts) {
    const line = ccw(c.line), isles = (c.islands || []).map(ccw);
    const w = walls(line, 1), inner = isles.map((i) => walls(i, -1)); lands.push(w.top);
    fill(black, w.low, inner.map((i) => i.low), lines, (a, b) => { const f = surf(a, b); return { p: f.p.map((x, i) => x - f.n[i] * depth), n: f.n, u: f.u }; }, flip, false, extra);
    for (const i of inner) fill(steel, i.top, [], lines, surf, flip, false, extra);
  }
  fill(steel, outer, [...holes, ...lands], lines, surf, flip, true, extra);
}
/** A strip that shares its first edge with an opening of engraved(): inner(i) gives the far point { p, n } that belongs to point i of the loop. */
export function lip(out, surf, loop, lines, far, { flip = false } = {}) {
  const st = stations([loop], lines), n = loop.length;
  const near = st.map((s) => surf(...along(loop, s)).p), deep = st.map(([i, t]) => mix(far[i], far[(i + 1) % n], t));
  const tris = near.map((p, i) => { const j = (i + 1) % near.length, nrm = cross(near[j].map((v, k) => v - p[k]), deep[i].map((v, k) => v - p[k])); return nrm; });
  const normal = near.map((_, i) => { const a = tris[(i + tris.length - 1) % tris.length], b = tris[i]; return unit([0, 1, 2].map((k) => (a[k] + b[k]) * (flip ? -1 : 1))); });
  out.grid([near.map((p, i) => ({ p, n: normal[i] })), deep.map((p, i) => ({ p, n: normal[i] }))], { closed: true, flip });
  return deep;
}
/** A flat face from points in space that lie in one plane; flat2 gives each its two plane coordinates, n its normal. */
export function panel(out, points, flat2, n) {
  const p2 = points.map(flat2), V = (p) => new THREE.Vector2(p[0], p[1]), id = points.map((p) => out.vert({ p, n, u: flat2(p) }));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(p2.map(V), [])) {
    const A = points[a], B = points[b], C = points[c], m = cross(B.map((v, i) => v - A[i]), C.map((v, i) => v - A[i])), up = m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > 0;
    if (up) out.tri(id[a], id[b], id[c]); else out.tri(id[a], id[c], id[b]);
  }
}
