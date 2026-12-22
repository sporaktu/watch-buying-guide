// The Marlin's mid-case, mirror polished all over: a lower facet, a soft crease, an upright band, the girdle's edge and a broad flat slope;
// four slim lugs behind a V notch, the crown's pocket, the spring bars, and a dark inside that lets no light through.
// Every face is laid out whole with its true normals and then cut along the faces it meets (cut, keep), so edges fall where the solids meet.
// Measured on ablogtowatch-2022-5 with its solved camera (side), quillandpad-1 at 28.9 px a mm (front) and maker 0002, 0003.
import * as THREE from '../../vendor/three.module.js';

export const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
export const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
export const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
const sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const DEG = Math.PI / 180;

// ------------------------------------------------------------------------------------------ meshes as plain lists: v = [point, normal, grey], t = [a, b, c]

/** A surface from rows of [point, normal, grey]. Each triangle is wound to face the way its normals point. */
export function sheet(rows, { closed = false } = {}) {
  const n = rows[0].length, v = rows.flat().map(([p, q, c = 1]) => [p, unit(q), c]), t = [];
  const tri = (a, b, c) => {
    const f = cross(sub(v[b][0], v[a][0]), sub(v[c][0], v[a][0])); if (Math.hypot(...f) < 1e-9) return;
    t.push(dot(f, v[a][1]) + dot(f, v[b][1]) + dot(f, v[c][1]) >= 0 ? [a, b, c] : [a, c, b]);
  };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < (closed ? n : n - 1); j++) { const k = (j + 1) % n, a = i * n + j, b = a + n, c = (i + 1) * n + k, d = i * n + k; tri(a, b, c); tri(a, c, d); }
  return { v, t };
}
export const join = (list) => { const v = [], t = []; for (const m of list) { const o = v.length; for (const x of m.v) v.push(x); for (const [a, b, c] of m.t) t.push([a + o, b + o, c + o]); } return { v, t }; };
/** Splits a mesh along f(point) = 0 into [where f is positive, where it is negative]. */
export function split(m, f) {
  const s = m.v.map((x) => f(x[0])), v = m.v.slice(), up = [], low = [], seen = new Map();
  const edge = (i, j) => {
    if (i > j) [i, j] = [j, i]; const key = i * 4e6 + j; if (seen.has(key)) return seen.get(key);
    const [A, B] = [v[i], v[j]], at = (t) => A[0].map((c, k) => mix(c, B[0][k], t)); let a = 0, b = 1; const sa = s[i] > 0;
    for (let k = 0; k < 22; k++) { const h = (a + b) / 2; if ((f(at(h)) > 0) === sa) a = h; else b = h; }
    const t = (a + b) / 2; v.push([at(t), unit(A[1].map((c, k) => mix(c, B[1][k], t))), mix(A[2], B[2], t)]); seen.set(key, v.length - 1); return v.length - 1;
  };
  for (const tr of m.t) {
    const pos = tr.map((i) => s[i] > 0), n = pos.filter(Boolean).length;
    if (n === 3) up.push(tr); else if (n === 0) low.push(tr);
    else {
      const k = pos.findIndex((p) => p === (n === 1)), [a, b, c] = [tr[k], tr[(k + 1) % 3], tr[(k + 2) % 3]], ab = edge(a, b), ac = edge(a, c), one = n === 1 ? up : low, two = n === 1 ? low : up;
      one.push([a, ab, ac]); two.push([ab, b, c], [ab, c, ac]);
    }
  }
  const trim = (t) => { const map = new Map(), w = []; return { t: t.map((x) => x.map((i) => { if (!map.has(i)) { map.set(i, w.length); w.push(v[i]); } return map.get(i); })), v: w }; };
  return [trim(up), trim(low)];
}
/** Keeps what lies on the positive side of every f; cut() takes away what lies on the negative side of all of them. */
export const keep = (m, ...fs) => fs.reduce((r, f) => split(r, f)[0], m);
export const cut = (m, ...fs) => { const out = []; let rest = m; for (const f of fs) { const [a, b] = split(rest, f); out.push(a); rest = b; } return join(out); };
/** The mesh mirrored in x (sx = -1) and y (sy = -1), its triangles turned with it. */
export const mirror = (m, sx, sy) => ({ v: m.v.map(([p, n, c]) => [[p[0] * sx, p[1] * sy, p[2]], [n[0] * sx, n[1] * sy, n[2]], c]), t: sx * sy < 0 ? m.t.map(([a, b, c]) => [a, c, b]) : m.t });
export function geometry(list, uv = null) {
  const m = join([].concat(list)), g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
  g.setAttribute('position', f(m.v.flatMap((x) => x[0]), 3)); g.setAttribute('normal', f(m.v.flatMap((x) => x[1]), 3));
  g.setAttribute('uv', f(m.v.flatMap((x) => (uv ? uv(x[0]) : [0, 0])), 2)); g.setAttribute('color', f(m.v.flatMap((x) => [x[2], x[2], x[2]]), 3)); g.setIndex(m.t.flat());
  return g;
}

/** A section line [r, z, radius of its corner] as [r, z, nr, nz] with the corners rounded; the line runs with the metal on its left. */
export function rounded(points, steps = 6) {
  const out = [], dir = (a, b) => unit([b[0] - a[0], b[1] - a[1]]), n = points.length;
  points.forEach((p, i) => {
    if (i === 0) { const d = dir(p, points[1]); out.push([p[0], p[1], d[1], -d[0]]); return; }
    const a = dir(points[i - 1], p); if (i === n - 1) { out.push([p[0], p[1], a[1], -a[0]]); return; }
    const b = dir(p, points[i + 1]), turn = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]), R = p[2] || 0;
    if (Math.abs(turn) < 1e-6) { out.push([p[0], p[1], a[1], -a[0]]); return; }
    if (!R) { out.push([p[0], p[1], a[1], -a[0]], [p[0], p[1], b[1], -b[0]]); return; }
    const far = R * Math.tan(Math.abs(turn) / 2), s = Math.sign(turn), from = [p[0] - a[0] * far, p[1] - a[1] * far], c = [from[0] - a[1] * R * s, from[1] + a[0] * R * s];
    for (const t of span(0, turn, steps)) { const nr = a[1] * Math.cos(t) + a[0] * Math.sin(t), nz = -a[0] * Math.cos(t) + a[1] * Math.sin(t); out.push([c[0] + nr * R * s, c[1] + nz * R * s, nr, nz]); }
  });
  return out;
}
/** That line turned round the axis, or round part of it (angles in degrees, anticlockwise from 3 o'clock). */
export function turned(line, segs, { from = 0, to = 360, grey = null } = {}) {
  const whole = to - from === 360, angles = span(from * DEG, to * DEG, segs).slice(0, whole ? segs : segs + 1);
  return sheet(line.map(([r, z, nr, nz]) => angles.map((a) => [[r * Math.cos(a), r * Math.sin(a), z], [nr * Math.cos(a), nr * Math.sin(a), nz], grey ? grey(r, z) : 1])), { closed: whole });
}

/** Least-squares curve of the given degree through a table: the tables were read to 0.05, which a mirror would show as ripples. */
function fitted(table, degree) {
  const n = degree + 1, A = Array.from({ length: n }, () => Array(n + 1).fill(0));
  for (const [y, v] of table) { const p = Array.from({ length: n }, (_, k) => (y - 17) ** k); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += p[i] * p[j]; A[i][n] += p[i] * v; } }
  for (let i = 0; i < n; i++) { const d = A[i][i]; for (let j = i; j <= n; j++) A[i][j] /= d; for (let k = 0; k < n; k++) if (k !== i) { const m = A[k][i]; for (let j = i; j <= n; j++) A[k][j] -= m * A[i][j]; } }
  return (y) => A.reduce((s, row, k) => s + row[n] * (y - 17) ** k, 0);
}

// ------------------------------------------------------------------------------------------ sizes this file keeps

const EDGE = 0.14, TIP = 0.13;           // NOT IN DIMS: [R] side: the bright line along a lug's edges is 0.12 to 0.15 wide
const VALLEY = 17.35, SHELF = 17.72;     // NOT IN DIMS: [R] quillandpad-1 at 28.9 px a mm: the notch runs with the case's edge; its bottom at this radius, the lug's top begins at that one
const DIP = 0.155;                       // NOT IN DIMS: [E] the notch's bottom falls this much a mm towards 12, as the lug's top does, so both its faces keep their width
const KNEE = 13.1, ROOT_Y = 12.6, ROOT_Z = 1.5;      // NOT IN DIMS: [R] side: under the lug's root the lower edge turns down at y 13.1 and ends at (12.6, 1.5)
const FACET = 46.6;                      // NOT IN DIMS: [R] side: the small bright facet at the root starts 46.6 degrees from 3 o'clock, from the crease to the foot
const FILLET = 0.35;                     // NOT IN DIMS: [R] quillandpad-1: the rounded corner between the lug's inner face and the case
// NOT IN DIMS: the crown's pocket. [R] side: half its outline as [y, height over the crown's middle]. [R] maker front, quillandpad-1, maker 0002: seen
// from above it is a shallow round cradle that hugs the teeth. Its edge on the slope lies at x 15.9 to 16.1 in the middle and falls back 0.18 at y 1.9,
// and only 0.2 to 0.3 is dark before the teeth. [E] the lean of its floor, which turns a polished face up to the light there
const FLOOR = 15.9, DISH = 16.38, bed = (y, h) => { const at = 15.98 + 0.045 * y * y; return Math.max(at, Math.min(DISH, at + 2.02 + 0.13 * y * y - Math.hypot(y, h))); };
const POCKET = [[1.4, 2.16], [2.4, 1.26], [3.0, 0], [2.4, -1.3], [1.24, -2.32]];

// ------------------------------------------------------------------------------------------ one lug, at +x +y

function makeLug(D) {
  const X = fitted(D.lugOut.filter(([y]) => y <= 20), 2), top = fitted(D.lugTop, 3), low = fitted(D.lugFoot, 3), foot = (y) => (y >= KNEE ? low(y) : low(KNEE) - (KNEE - y) * (low(KNEE) - ROOT_Z) / (KNEE - ROOT_Y));
  // --- the section at y: a box with rounded edges. Each place on it is [side of x, side of z, angle or null, share along the face]
  const places = [], face = (sx, sz, n, along) => { for (const t of span(0, 1, n)) places.push({ sx, sz, t, along }); }, turn = (a0, sx, sz) => { for (const t of span(0, 1, 5).slice(1, -1)) places.push({ sx, sz, a: (a0 - 90 * t) * DEG }); };
  face(0, 1, 3, 1); turn(90, 1, 1); face(1, 0, 14, -1); turn(0, 1, -1); face(0, -1, 3, -1); turn(-90, -1, -1); face(-1, 0, 6, 1); turn(180, -1, 1);
  const on = (q, y, inset) => {
    const e = Math.max(EDGE - inset, 0.012), x0 = D.lugIn + inset, x1 = X(y) - inset, z0 = foot(y) + inset, z1 = top(y) - inset;
    if (q.a != null) return [[(q.sx > 0 ? x1 - e : x0 + e) + e * Math.cos(q.a), (q.sz > 0 ? z1 - e : z0 + e) + e * Math.sin(q.a)], [Math.cos(q.a), Math.sin(q.a)]];
    const s = q.along > 0 ? q.t : 1 - q.t; return q.sz ? [[mix(x0 + e, x1 - e, s), q.sz > 0 ? z1 : z0], [0, q.sz]] : [[q.sx > 0 ? x1 : x0, mix(z0 + e, z1 - e, s)], [q.sx, 0]];
  };
  // seen from the front the end face falls back towards its outer side, and it leans in a little downwards
  const push = ([x, y, z]) => (-0.2 * (x - D.lugIn) - 0.05 * (1 - z)) * smooth((y - 16.4) / 3.9);
  const set = (p, n) => { const h = 1e-4, s = push(p), g = [0, 1, 2].map((k) => { const q = p.slice(); q[k] += h; return (push(q) - s) / h; }), m = n[1] / (1 + g[1]); return [[p[0], p[1] + s, p[2]], [n[0] - g[0] * m, m, n[2] - g[2] * m]]; };
  const row = (y, way, inset = 0, lean = 0) => places.map((q) => {
    const [p, n] = on(q, y, inset), o = on(q, y + way * 1e-3, inset)[0], along = [(o[0] - p[0]) * way * 1e3, (o[1] - p[1]) * way * 1e3];      // how the skin shifts as y grows
    const m = unit([n[0], -(n[0] * along[0] + n[1] * along[1]), n[1]]); return set([p[0], y, p[1]], [m[0] * Math.cos(lean), m[1] * Math.cos(lean) + Math.sin(lean), m[2] * Math.cos(lean)]);
  });
  const near = D.barY - 0.9, end = D.lugTip - TIP, body = [...span(KNEE, near, 20), ...span(near, end, 18).slice(1)].map((y) => row(y, 1));
  for (const a of span(0, 90, 5).slice(1)) body.push(row(end + TIP * Math.sin(a * DEG), 1, TIP * (1 - Math.cos(a * DEG)), a * DEG));
  const rim = body[body.length - 1].map((x) => x[0]), mid = [0, 1, 2].map((k) => rim.reduce((s, p) => s + p[k], 0) / rim.length), endN = unit([0.2, 1, -0.05]);
  const cap = sheet([rim.map((p) => [p, endN]), rim.map((p) => [mid, endN])], { closed: true });
  let skin = join([sheet([12.0, 12.35, 12.7, KNEE].map((y) => row(y, -1)), { closed: true }), sheet(body, { closed: true })]);

  // --- the notch: its two faces rise from the valley, one to the girdle, one to the lug's top
  const az = (p) => Math.atan2(p[1], p[0]), valley = (a) => D.girdleZ - D.notch - DIP * (VALLEY * Math.sin(a) - 13.25), shelf = (a) => top(SHELF * Math.sin(a)) - 0.004;
  const inner = (r, a) => mix(D.girdleZ, valley(a), (r - D.girdleR) / (VALLEY - D.girdleR)), outer = (r, a) => mix(valley(a), shelf(a), (r - VALLEY) / (SHELF - VALLEY));
  const over = [(p) => inner(Math.hypot(p[0], p[1]), az(p)) - p[2], (p) => outer(Math.hypot(p[0], p[1]), az(p)) - p[2]];
  const ramp = (fn, r0, r1, grey) => sheet(span(r0, r1, 8).map((r) => span(46.5, 61, 56).map((d) => {
    const a = d * DEG, h = 1e-3, dr = (fn(r + h, a) - fn(r - h, a)) / (2 * h), da = (fn(r, a + h) - fn(r, a - h)) / (2 * h * r), [c, s] = [Math.cos(a), Math.sin(a)];
    return [[r * c, r * s, fn(r, a)], [-dr * c + da * s, -dr * s - da * c, 1], grey];
  })));
  // inside the lug, or in the corner its fillet fills
  const far = D.girdleR + FILLET, cx = D.lugIn - FILLET, cy = Math.sqrt(far * far - cx * cx);
  const inLug = (p) => { const x1 = X(p[1]), z1 = top(p[1]), z0 = foot(p[1]), qx = Math.abs(p[0] - (x1 + D.lugIn) / 2) - (x1 - D.lugIn) / 2 + EDGE, qz = Math.abs(p[2] - (z1 + z0) / 2) - (z1 - z0) / 2 + EDGE; return EDGE - Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - Math.min(Math.max(qx, qz), 0); };
  const inCorner = (p) => (p[1] < cy && p[0] < D.lugIn + EDGE ? Math.hypot(p[0] - cx, p[1] - cy) - FILLET : -1), solid = (p) => Math.max(inLug(p), inCorner(p));
  // the case's side of the notch stands higher than the lug's top, so only its plan is cut to the lug's, and a strip of flank closes it at the outside
  const plan = (p) => (p[0] > D.lugIn ? X(p[1]) - p[0] : inCorner(p)), past = (p) => (cy * p[0] - cx * p[1]) / far;      // past the place where the fillet leaves the case
  const notch = [keep(ramp(inner, D.girdleR - 0.03, VALLEY, 0.5), plan, past), keep(ramp(outer, VALLEY, SHELF + 0.25, 0.42), solid, past)];
  const strip = keep(sheet(span(12.3, 13.4, 14).map((y) => span(-EDGE - 0.02, 0.5, 6).map((h) => [[X(y), y, top(y) + h], [1, 0.19, 0]]))), over[0], (p) => VALLEY - Math.hypot(p[0], p[1]));

  // --- the root below: the band runs on down to the lug's lower edge and ends in a small slanting facet
  const cone = (z, d) => { const r = D.footR + (D.creaseR - D.footR) * z / D.creaseZ; return [r * Math.cos(d * DEG), r * Math.sin(d * DEG), z]; };
  const A = cone(D.creaseZ - 0.03, FACET), B = cone(0.12, FACET + 0.2), C = [X(ROOT_Y), ROOT_Y, ROOT_Z], G = cone(low(KNEE) + 0.02, 52.4), plane = unit(cross(sub(B, A), sub(C, A))), out = plane[0] > 0 ? plane : plane.map((c) => -c), behind = (p) => -dot(sub(p, A), out);
  const flat = (a, b, c, n0) => { const n = unit(cross(sub(b, a), sub(c, a))), s = Math.sign(dot(n, n0)), at = (i, j) => a.map((v, k) => v + (b[k] - v) * i + (c[k] - v) * i * j - (b[k] - v) * i * j); return sheet(span(0, 1, 4).map((i) => span(0, 1, 4).map((j) => [at(i, j), n.map((v, k) => v * s + 0.05 * (j - 0.5) * (c[k] - b[k])), 1]))); };
  const slope = (D.girdleR - D.creaseR) / (D.girdleZ - D.creaseZ), skirt = keep(turned([[D.creaseR - slope * 1.2, D.creaseZ - 1.2, 1, -slope], [D.creaseR + slope * 0.1, D.creaseZ + 0.1, 1, -slope]], 12, { from: 45.8, to: 48.6 }), behind);
  const root = [strip, skirt, flat(A, B, C, out), flat(C, B, G, [0.2, 0.2, -1])];

  // --- the rounded corner between the inner face and the case, following the case's own section
  const corner = [low(cy) + 0.05, 1.8, 2.2, D.creaseZ - 0.12, D.creaseZ + 0.12, 3, D.girdleZ].map((z) => {
    const R = D.bodyR(z) + FILLET, y = Math.sqrt(R * R - cx * cx), a1 = Math.atan2(-y, -cx); return span(0, a1, 10).map((a) => [[cx + FILLET * Math.cos(a), y + FILLET * Math.sin(a), z], [-Math.cos(a), -Math.sin(a), (z < D.creaseZ ? 0.45 : 0.08) * Math.sin(a)]]);
  });
  const web = [cut(sheet(corner), ...over), sheet([corner[0].map((x) => [x[0], [0, 0, -1]]), corner[0].map(() => [[D.lugIn + 0.3, 14.3, low(cy) + 0.05], [0, 0, -1]])])];

  // --- cut the skin: the notch out of its top, the facet off its root, the hole through both flanks
  const MOUTH = D.barHole + 0.07, hole = (p) => (p[1] > D.barY - 1 && Math.abs(p[2] - D.barZ) < 0.9 ? Math.hypot(p[1] - D.barY, p[2] - D.barZ) - MOUTH : 1);
  skin = keep(cut(skin, ...over), behind, hole);
  const round = span(0, 2 * Math.PI, 56).slice(0, -1), at = (x, r, a) => [x, D.barY + r * Math.cos(a), D.barZ + r * Math.sin(a)];
  const lip = [[1, X], [-1, () => D.lugIn]].map(([s, f]) => sheet(span(0, 90, 5).map((q) => round.map((a) => { const c = Math.cos(q * DEG), k = Math.sin(q * DEG), r = MOUTH - 0.07 * k, p = at(0, r, a); return [at(f(p[1]) - s * 0.07 * (1 - c), r, a), [s * c, -k * Math.cos(a), -k * Math.sin(a)]]; })), { closed: true }));
  const bore = sheet([D.lugIn + 0.06, X(D.barY) - 0.4, X(D.barY) - 0.05].map((x, i) => round.map((a) => [at(x, D.barHole, a), [0, -Math.cos(a), -Math.sin(a)], i === 2 ? 0.7 : 0.22])), { closed: true });
  return { steel: [skin, cap, ...root, ...web, ...lip], shaded: [...notch, bore], X };
}

// ------------------------------------------------------------------------------------------ the part

export async function buildCase({ F, D, report }) {
  const group = new THREE.Group(), steel = [], shaded = [], dark = []; group.name = 'case';
  const slopeR = (z) => D.girdleR + (z - D.girdleZ) * (D.lipR - D.girdleR) / (D.lipZ - D.girdleZ), r2 = (p) => Math.hypot(p[0], p[1]);
  // --- the body, turned in one piece, and the crown's pocket cut into it
  const line = rounded([[D.backR + 0.07, 0.3], [D.backR + 0.07, D.footZ, 0.03], [D.footR, D.footZ, 0.05], [D.creaseR, D.creaseZ, 0.55], [D.girdleR, D.girdleZ, 0.06], ...span(0, 1, 5).slice(1, -1).map((t) => [mix(D.girdleR, D.lipR, t), mix(D.girdleZ, D.lipZ, t)]), [D.lipR, D.lipZ, 0.04], [D.lipR - 0.01, D.lipZ - 0.45]]);
  const inPocket = [(p) => bed(p[1], p[2] - D.crownZ) - p[0]];      // all of them negative inside the pocket
  POCKET.slice(0, -1).forEach(([y0, h0], i) => { const [y1, h1] = POCKET[i + 1], n = unit([h0 - h1, y1 - y0]); for (const s of [1, -1]) inPocket.push((p) => (s * p[1] - y0) * n[0] + (p[2] - D.crownZ - h0) * n[1]); });
  const body = turned(line, 320), beside = (p) => p[0] - 14;
  { const [right, left] = split(body, beside); steel.push(left, cut(right, ...inPocket)); }
  // the pocket's walls and floor, as far as they lie inside the body
  const inBody = [(p) => D.footR + (D.creaseR - D.footR) * p[2] / D.creaseZ - r2(p), (p) => D.creaseR + (D.girdleR - D.creaseR) * (p[2] - D.creaseZ) / (D.girdleZ - D.creaseZ) - r2(p), (p) => slopeR(p[2]) - r2(p)];
  for (const s of [1, -1]) POCKET.slice(0, -1).forEach(([y0, h0], i) => {
    const [y1, h1] = POCKET[i + 1], n = unit([h0 - h1, y1 - y0]), a = i ? 0 : -0.4;
    shaded.push(keep(sheet(span(FLOOR, D.girdleR + 0.1, 5).map((x) => span(a, 1, 8).map((t) => [[x, s * mix(y0, y1, t), D.crownZ + mix(h0, h1, t)], [0.06, -s * n[0], -n[1]], mix(0.42, 0.95, (x - FLOOR) / 1.3)]))), ...inBody));
  });
  const lean = (y, h, e = 0.03) => unit([1, (bed(y - e, h) - bed(y + e, h)) / (2 * e), (bed(y, h - e) - bed(y, h + e)) / (2 * e)]);
  shaded.push(keep(sheet(span(-3.05, 3.05, 72).map((y) => span(-2.6, 2.7, 64).map((h) => [[bed(y, h), y, D.crownZ + h], lean(y, h), mix(0.3, 1, smooth((Math.hypot(y, h) - 1.45) / 0.6))]))), ...inPocket.slice(1).map((f) => (p) => -f(p)), ...inBody));

  // --- the four lugs
  const lug = makeLug(D);
  for (const sx of [1, -1]) for (const sy of [1, -1]) { for (const m of lug.steel) steel.push(mirror(m, sx, sy)); for (const m of lug.shaded) shaded.push(mirror(m, sx, sy)); }

  // --- the spring bars, their ends sunk in the lugs' holes. NOT IN DIMS: [R] maker 0003: the end is 0.36 in radius and lies about 0.35 under the flank
  const reach = lug.X(D.barY) - 0.35, bar = rounded([[0, -reach], [0.36, -reach, 0.06], [0.36, -8.75], [D.barR, -8.75, 0.08], [D.barR, 8.75, 0.08], [0.36, 8.75], [0.36, reach, 0.06], [0, reach]], 3);
  for (const s of [1, -1]) steel.push(sheet(bar.map(([r, x, nr, nx]) => span(0, 2 * Math.PI, 20).slice(0, -1).map((a) => [[x, s * D.barY + r * Math.cos(a), D.barZ + r * Math.sin(a)], [nx, nr * Math.cos(a), nr * Math.sin(a)]])), { closed: true }));

  // --- the inside: a wall and a floor behind the dial, and the seam round the back
  const wall = (r, z0, z1) => turned([[r, z1, -1, 0], [r, z0, -1, 0]], 96), disc = (r0, r1, z, up) => turned([[r0, z, 0, up], [r1, z, 0, up]], 96);
  dark.push(wall(14.7, 0.02, D.lipZ - 0.42), disc(14.6, D.lipR, D.lipZ - 0.42, 1), disc(0, D.backR + 0.1, 0.06, 1), disc(0, D.backR + 0.1, 0.05, -1));

  const add = (list, m, name) => { const o = new THREE.Mesh(geometry(list), m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); };
  add(steel, F.steel, 'case steel'); add(shaded, F.steelAO, 'case shaded'); add(dark, F.dark, 'case inside');
  const triangles = group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  report.case = { triangles };
  if (triangles > 110000) report.warnings.push(`case: ${triangles} triangles, over 110000`);
  return { group };
}
