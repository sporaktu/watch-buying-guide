// The 5172G's mid-case, polished white gold: a turned body (lower bevel, upright band, upper bevel) and four lugs in three tiers, the tiers
// parted by crisp grooves and cut off at the root by one turned dish, so that each ends in a point against the bezel.
//
// How it was measured: the maker's front, 9 o'clock and 3 o'clock pictures were fitted together with one camera each (pitch, distance, scale),
// the same lug lines picked on all four lugs. The side views agree to about 0.01 mm, the front one to 0.05.
// How it is built: every face is a solid's field (signed distance and normal). Faces are laid out whole, cut where the solids meet, made finer
// along the edges, and moved on to the solid with its outer edges rolled over; the normals are the solid's own, so reflections run on.
import * as THREE from '../../vendor/three.module.js';

const DEG = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
export const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** This part's own measurements, in mm. NOT IN DIMS, or put right here: each line says how it was taken. */
export const CASE = {
  body: [[18, 5.65], [19.36, 5.65, 0.03], [20.5, 4.77, 0.05], [20.5, 1.1, 0.05], [19.1, 0.1, 0.05], [18.35, 0.1]],  // NOT IN DIMS: side pictures, the near side's perspective taken out (dims: 5.96, 5.09, 1.18); the foot from the lower mitres' ends and from where the crown's well is cut off (dims: 19.7, 0)
  dishRise: 0.66,                                                  // NOT IN DIMS: the dish from (19.36, 5.65) out and up; the ends of the tiers in front and side
  inner: 10.05, tip: { y: 30.24, x: 0.517, z: 0.724 },             // NOT IN DIMS: the tip's cut, y + 0.517 x - 0.724 z = 30.24; its notches in front and side
  crownZ: 3.45, crownWell: 3.34, crownFloor: 19.42,                // NOT IN DIMS: the 3 o'clock picture; the crown stands higher than the band's middle (2.94)
  pusherZ: 3.0, pusherAngle: 24.5, pusherOff: 0.22,                // NOT IN DIMS: the caps' edges in the front picture, 24.4 and 24.6 degrees; their axes pass 0.22 mm from the middle
  pusherWell: 1.95, pusherFloor: 19.7,                             // NOT IN DIMS: 3 o'clock picture; [E] the floors' depth
};
/** Where a pusher's axis runs: k = 1 at 2 o'clock, -1 at 4. */
export const pusherAxis = (k) => { const a = CASE.pusherAngle * DEG, d = [Math.cos(a), k * Math.sin(a), 0]; return { at: [-Math.sin(a) * CASE.pusherOff, k * Math.cos(a) * CASE.pusherOff, CASE.pusherZ], dir: d }; };

// ------------------------------------------------------------------------------------------ meshes as lists: v = [point, normal], t = [a, b, c]

/** A surface from rows of [point, normal]; each triangle is wound to face the way its normals point. */
export function sheet(rows, closed = false) {
  const n = rows[0].length, v = rows.flat().map(([p, q]) => [p, unit(q)]), t = [];
  const tri = (a, b, c) => {
    const A = v[a][0], f = cross(v[b][0].map((x, k) => x - A[k]), v[c][0].map((x, k) => x - A[k])); if (Math.hypot(...f) < 1e-10) return;
    t.push(dot(f, v[a][1]) + dot(f, v[b][1]) + dot(f, v[c][1]) >= 0 ? [a, b, c] : [a, c, b]);
  };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < (closed ? n : n - 1); j++) { const k = (j + 1) % n, a = i * n + j, d = i * n + k; tri(a, a + n, d + n); tri(a, d + n, d); }
  return { v, t };
}
export const join = (list) => { const v = [], t = []; for (const m of list) { const o = v.length; for (const x of m.v) v.push(x); for (const [a, b, c] of m.t) t.push([a + o, b + o, c + o]); } return { v, t }; };
/** Keeps the part of a mesh where f(point) is positive; the cut runs exactly along f = 0. */
export function keep(m, f) {
  const s = m.v.map((x) => f(x[0])), v = m.v.slice(), t = [], seen = new Map(), key = (i, j) => (i < j ? i * 4e6 + j : j * 4e6 + i);
  const edge = (i, j) => {
    const k = key(i, j); if (seen.has(k)) return seen.get(k); if (s[i] <= 0) [i, j] = [j, i];
    const [A, B] = [v[i], v[j]], at = (h) => A[0].map((c, n) => mix(c, B[0][n], h)); let a = 0, b = 1;
    for (let n = 0; n < 20; n++) { const h = (a + b) / 2; if (f(at(h)) > 0) a = h; else b = h; }
    v.push([at(a), unit(A[1].map((c, n) => mix(c, B[1][n], a)))]); seen.set(k, v.length - 1); return v.length - 1;
  };
  for (const tr of m.t) {
    const n = tr.filter((i) => s[i] > 0).length; if (n === 3) { t.push(tr); continue; } if (!n) continue;
    const k = tr.findIndex((i) => (s[i] > 0) === (n === 1)), a = tr[k], b = tr[(k + 1) % 3], c = tr[(k + 2) % 3], ab = edge(a, b), ac = edge(a, c);
    if (n === 1) t.push([a, ab, ac]); else t.push([ab, b, c], [ab, c, ac]);
  }
  const map = new Map(), w = []; return { t: t.map((x) => x.map((i) => { if (!map.has(i)) { map.set(i, w.length); w.push(v[i]); } return map.get(i); })), v: w };
}
/** Adds edges along f = each level, so that no triangle lies across one: a rolled edge begins on a line of its own. */
export function score(m, f, levels) {
  const v = m.v.slice(), all = v.map((x) => f(x[0]));
  for (const level of levels) {
    const s = all.map((x) => x - level), t = [], seen = new Map();
    const edge = (i, j) => {
      const k = i < j ? i * 4e6 + j : j * 4e6 + i; if (seen.has(k)) return seen.get(k);
      const [A, B] = [v[i], v[j]], up = s[i] > 0, at = (h) => A[0].map((c, n) => mix(c, B[0][n], h)); let a = 0, b = 1; for (let n = 0; n < 14; n++) { const h = (a + b) / 2; if ((f(at(h)) - level > 0) === up) a = h; else b = h; }
      let r; if (a < 0.003) r = i; else if (a > 0.997) r = j; else { v.push([at(a), unit(A[1].map((c, n) => mix(c, B[1][n], a)))]); all.push(level); s.push(0); r = v.length - 1; } seen.set(k, r); return r;
    };
    for (const tr of m.t) {
      const n = (s[tr[0]] > 0) + (s[tr[1]] > 0) + (s[tr[2]] > 0); if (n === 0 || n === 3) { t.push(tr); continue; }
      const k = tr.findIndex((i) => (s[i] > 0) === (n === 1)), a = tr[k], b = tr[(k + 1) % 3], c = tr[(k + 2) % 3], x = edge(a, b), y = edge(a, c);
      for (const q of [[a, x, y], [x, b, c], [x, c, y]]) if (q[0] !== q[1] && q[1] !== q[2] && q[2] !== q[0]) t.push(q);
    }
    m = { v, t };
  }
  return m;
}
/** Splits every edge longer than size(point) until none is; place(point) puts a new point on the surface and gives [point, normal]. */
export function refine(m, size, place, passes = 7) {
  const v = m.v.slice(), want = v.map((x) => size(x[0])); let t = m.t;
  for (let n = 0; n < passes; n++) {
    const mid = new Map(), out = []; let more = false;
    const half = (i, j) => {
      const k = i < j ? i * 4e6 + j : j * 4e6 + i; if (mid.has(k)) return mid.get(k);
      const A = v[i], B = v[j], l = Math.hypot(A[0][0] - B[0][0], A[0][1] - B[0][1], A[0][2] - B[0][2]); let r = -1;
      if (l > (want[i] + want[j]) / 2 * 1.3) { const p = A[0].map((c, q) => (c + B[0][q]) / 2); v.push(place(p, unit(A[1].map((c, q) => c + B[1][q])))); want.push(size(v[v.length - 1][0])); r = v.length - 1; more = true; }
      mid.set(k, r); return r;
    };
    for (const [a, b, c] of t) {
      const x = half(a, b), y = half(b, c), z = half(c, a), q = (x >= 0) + (y >= 0) + (z >= 0);
      if (!q) out.push([a, b, c]); else if (q === 3) out.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]);
      else if (q === 1) { if (x >= 0) out.push([a, x, c], [x, b, c]); else if (y >= 0) out.push([b, y, a], [y, c, a]); else out.push([c, z, b], [z, a, b]); }
      else if (x < 0) out.push([c, z, y], [z, a, b], [z, b, y]); else if (y < 0) out.push([a, x, z], [x, b, c], [x, c, z]); else out.push([b, y, x], [y, c, a], [y, a, x]);
    }
    t = out; if (!more) break;
  }
  return { v, t };
}
export const mirror = (m, sx, sy) => ({ v: m.v.map(([p, n]) => [[p[0] * sx, p[1] * sy, p[2]], [n[0] * sx, n[1] * sy, n[2]]]), t: sx * sy < 0 ? m.t.map(([a, b, c]) => [a, c, b]) : m.t });
export function geometry(list, uv = null) {
  const m = join([].concat(list)), g = new THREE.BufferGeometry(), put = (name, of, n) => { const a = new Float32Array(m.v.length * n); m.v.forEach((x, i) => a.set(of(x), i * n)); g.setAttribute(name, new THREE.BufferAttribute(a, n)); };
  put('position', (x) => x[0], 3); put('normal', (x) => x[1], 3); put('uv', (x) => (uv ? uv(x[0]) : [0, 0]), 2); g.setIndex(m.t.flat()); return g;
}

// ------------------------------------------------------------------------------------------ outlines and solids

/** Corners [a, b, radius] as [a, b, na, nb], the outside on the left of the way the line runs; a radius of 0 leaves the corner sharp. */
export function outline(points, steps = 6) {
  const out = [], n = points.length, dir = (p, q) => unit([q[0] - p[0], q[1] - p[1]]);
  points.forEach((p, i) => {
    const d = i ? dir(points[i - 1], p) : null, e = i < n - 1 ? dir(p, points[i + 1]) : null, turn = d && e ? Math.atan2(d[0] * e[1] - d[1] * e[0], d[0] * e[0] + d[1] * e[1]) : 0;
    if (!d || !e || !p[2] || Math.abs(turn) < 1e-6) { if (d) out.push([p[0], p[1], -d[1], d[0]]); if (e) out.push([p[0], p[1], -e[1], e[0]]); return; }
    const R = p[2], s = Math.sign(turn), far = R * Math.tan(Math.abs(turn) / 2), f = [p[0] - d[0] * far, p[1] - d[1] * far], c = [f[0] - d[1] * R * s, f[1] + d[0] * R * s];
    for (const t of span(0, turn, steps)) { const a = -d[1] * Math.cos(t) - d[0] * Math.sin(t), b = d[0] * Math.cos(t) - d[1] * Math.sin(t); out.push([c[0] - a * R * s, c[1] - b * R * s, a, b]); }
  });
  return out;
}
/** The nearest place on some such lines: [signed distance, na, nb, then whatever else the points carry]. */
function nearest(lines, a, b) {
  let best = 1e9, k = 0, u = 0, line = null;
  for (const l0 of lines) for (let i = 0; i + 1 < l0.length; i++) {
    const p = l0[i], q = l0[i + 1], x = q[0] - p[0], y = q[1] - p[1], l = x * x + y * y; if (l < 1e-14) continue;
    const h = Math.min(1, Math.max(0, ((a - p[0]) * x + (b - p[1]) * y) / l)), e = (a - p[0] - x * h) ** 2 + (b - p[1] - y * h) ** 2; if (e < best) { best = e; k = i; u = h; line = l0; }
  }
  const p = line[k], q = line[k + 1], r = p.map((c, i) => mix(c, q[i], u)); return [(a - r[0]) * r[2] + (b - r[1]) * r[3], ...r.slice(2)];
}
/** Several solids' common part with its outer edges rolled over at radius R. Fields give [distance outside, nx, ny, nz]. */
const rolled = (fields, R) => (p) => {
  let top = -1e9, sum = 0; const n = [0, 0, 0];
  let first = null; for (const f of fields) { const d = f(p), w = d[0] + R; if (d[0] > top) { top = d[0]; first = d; } if (w > 0) { sum += w * w; n[0] += w * d[1]; n[1] += w * d[2]; n[2] += w * d[3]; } }
  return sum > 0 ? [Math.sqrt(sum) - R, ...unit(n)] : [top, first[1], first[2], first[3]];
};
/** Moves a face's point on to the rolled solid. The face's own normal n is carried along, so flat and turned faces stay exactly that. */
const settle = (own, others, R) => { const solid = rolled([own, ...others], R); return ([p, n]) => {
  if (others.every((f) => f(p)[0] <= -R)) return [p, n];
  let q = p; for (let i = 0; i < 3; i++) { const h = solid(q); q = q.map((c, k) => c - h[0] * h[k + 1]); }
  const m = n.map((c) => c * Math.max(0, own(q)[0] + R)); for (const f of others) { const d = f(q), w = d[0] + R; if (w > 0) for (let k = 0; k < 3; k++) m[k] += w * d[k + 1]; }
  return [q, unit(m)];
}; };

// the lug's lines along y, from the joint fit: Y = (y - 19) / 5
const poly = (c) => (y) => { const Y = (y - 19) / 5; let r = 0; for (let i = c.length - 1; i >= 0; i--) r = r * Y + c[i]; return r; };
// x of the two grooves and of the flat flank's top edge; then heights: the second groove, and from it the drops and rises between the lines
const groove1 = poly([11.284, -0.636, -0.0634, 0.0411]), groove2 = poly([12.3099, -1.0592, -0.0127, -0.011]), flank = poly([13.1723, -1.3746, -0.0612, -0.0374]);
const low2 = poly([4.0958, -3.3855, -1.4462, -0.4317, -0.3519]), tread3 = poly([0.2342, -0.0464, -0.0275]), riser2 = poly([0.5119, 0.2079, 0.2769]);
const tread2 = poly([0.3175, 0.0104, -0.1012]), riser1 = poly([0.4096, 0.211, 0.1764]), tread1 = poly([0.3033, 0.005, -0.073]);
/** The lug's section at y, seen along it: the three tiers from the inner face out and down. Points are [x, z, nx, nz, dx/dy, dz/dy]. */
const tiers = (y) => {
  const xA = groove1(y), xB = groove2(y), xC = flank(y), g2 = low2(y), sB = g2 + riser2(y), g1 = sB + tread2(y), sA = g1 + riser1(y), cr = sA + tread1(y), sC = g2 - tread3(y), f = 0.4 / (xA - 0.07 - 10.05);
  return [outline([[10.05 - 0.4, cr + (cr - sA) * f], [xA - 0.07, sA, 0.13], [xA, g1]], 7), outline([[xA, g1], [xB - 0.07, sB, 0.13], [xB, g2]], 7), outline([[xB, g2], [xC, sC, 0.17], [xC + 0.02 * 3, sC - 3], [xC + 0.02 * 10, sC - 10]], 8)];
};
const STEP = 0.1, table = new Map();                             // worked out every 0.1 mm and drawn straight between: under 0.001 mm off
const row = (i) => {
  let s = table.get(i); if (!s) { const y = i * STEP, [a, b, c] = [tiers(y), tiers(y + 0.01), tiers(y - 0.01)]; s = a.map((l, k) => l.map((p, j) => [...p, (b[k][j][0] - c[k][j][0]) / 0.02, (b[k][j][1] - c[k][j][1]) / 0.02])); table.set(i, s); }
  return s;
};
let last = [NaN];
export function section(y) {
  if (last[0] === y) return last[1]; const i = Math.floor(y / STEP + 1e-9), h = y / STEP - i, A = row(i), B = row(i + 1);
  const s = h < 1e-6 ? A : A.map((l, k) => l.map((p, j) => { const q = B[k][j]; return [mix(p[0], q[0], h), mix(p[1], q[1], h), mix(p[2], q[2], h), mix(p[3], q[3], h), mix(p[4], q[4], h), mix(p[5], q[5], h)]; }));
  last = [y, s]; return s;
}
const across = (q) => [q[0], -(q[0] * q[2] + q[1] * q[3]), q[1]];                // the true normal, from the section's normal and its drift along y
const tier = (pick) => (p) => { const b = nearest(pick(section(p[1])), p[0], p[2]), n = across(b.slice(1)), l = Math.hypot(...n); return [b[0] / l, n[0] / l, n[1] / l, n[2] / l]; }, stairs = tier((s) => s);
// the underside is a turned hollow too: the maker's back picture shows its reflections as arcs about the middle of the watch
const belly = (r) => (r < 21.2 ? [-0.05 - 0.073 * (r - 18.35), -0.073] : [-0.258 - 0.073 * (r - 21.2) - 0.0845 * (r - 21.2) ** 2, -0.073 - 0.169 * (r - 21.2)]);
const ringed = (f) => (p) => { const r = Math.hypot(p[0], p[1]), [d, nr, nz] = f(r, p[2]); return [d, nr * p[0] / r, nr * p[1] / r, nz]; };
const under = ringed((r, z) => { const [h, s] = belly(r), l = Math.hypot(1, s); return [(h - z) / l, s / l, -1 / l]; });
const dish = ringed((r, z) => { const k = CASE.dishRise, l = Math.hypot(1, k); return [(z - 5.65 - k * (r - 19.36)) / l, -k / l, 1 / l]; });
const inner = (p) => [CASE.inner - p[0], -1, 0, 0];
const TIP = Math.hypot(1, CASE.tip.x, CASE.tip.z), tipCut = (p) => [(p[1] + CASE.tip.x * p[0] - CASE.tip.z * p[2] - CASE.tip.y) / TIP, CASE.tip.x / TIP, 1 / TIP, -CASE.tip.z / TIP];
const bodyLine = outline(CASE.body, 4), body = ringed((r, z) => nearest([bodyLine], r, z));

/** A round hole's field: the metal is outside of radius(s), s along the axis. */
const hole = ({ at, dir, R, floor, open = 0, from = 1e9 }) => (p) => {
  const q = p.map((c, k) => c - at[k]), s = dot(q, dir), w = q.map((c, k) => c - s * dir[k]), l = Math.hypot(...w) || 1e-9, k = s > from ? open : 0, m = Math.hypot(1, k);
  if (s < 15) return [-9, 1, 0, 0]; const d = (R + Math.max(0, s - from) * open - l) / m; if (s - floor < d) return [s - floor, ...dir]; return [d, ...w.map((c, i) => (-c / l + k * dir[i]) / m)];
};

// ------------------------------------------------------------------------------------------ hallmarks, stroke by stroke off the maker's back picture

// ------------------------------------------------------------------------------------------ the hallmarks on the lugs' undersides
// Traced stroke by stroke off the maker's back picture (6 o'clock up, 74 px a mm; its right is +x, its top is -y): [width, kind, [x, y, x, y ...]] in
// that picture's pixels. The responsibility mark's lettering is too small to read there: only the strokes that show are drawn, as they show.
const MARKS = [
  // 7 o'clock: PP Co in an oval
  [7.6, 1, [1032.5,530.4,1031.5,562.3,1026.9,585.8,1019.1,603.5,1008.5,614.6,993.8,618.5,978.9,615.2,967.8,604.5,959.4,587.2,953.9,563.8,951.5,532.1,952.6,500.2,957.2,476.6,964.9,459,975.6,447.9,990.3,443.9,1005.1,447.3,1016.2,458,1024.7,475.3,1030.2,498.7]],
  [7, 0, [1013.5,580.9,1013.5,596.6]],
  [7.2, 0, [1013.5,588.8,965.9,588.8]],
  [7.2, 0, [965.9,588.8,965.4,577.8,968,568.6,975.8,564.4,985,564.4,992.8,568.6,995.4,577.8,995.4,588.2]],
  [7, 0, [1013.5,546.4,1013.5,561.6]],
  [7.2, 0, [1013.5,554.2,965.9,554.2]],
  [7.2, 0, [965.9,554.2,965.4,542.5,968.5,532.8,976.6,528.1,985.8,528.1,992.8,532.8,995.7,542.5,995.7,553.7]],
  [7.2, 0, [983.7,490.2,972.7,491.5,967.2,500.1,969.3,511.1,978.4,517.1,991.5,519,1004.6,516.3,1012.4,508.5,1013.5,498,1007.7,490.5,999.3,490.2]],
  [7, 1, [991.2,471.1,989.7,475.4,985.5,478.6,979.7,479.7,974,478.6,969.8,475.4,968.2,471.1,969.8,466.8,974,463.6,979.7,462.5,985.5,463.6,989.7,466.8]],
  [7, 0, [1003.3,463.3,1003.3,480]],
  // 5 o'clock: the Swiss hallmark, a St Bernard's head
  [3, 3, [2686,492,2722,523,2721,546,2698,583,2668,583,2649,556,2652,519]],
  [2.2, 0, [2688,504,2695,509,2703,516,2711,524,2714,533,2713,544,2703,547,2697,546,2697,556,2693,568]],
  [2.2, 0, [2688,504,2683,510,2678,512,2669,520,2664,527,2659,533,2659,543,2662,552,2669,556,2670,569,2678,570,2686,565,2690,560]],
  [2, 0, [2679,519,2686,526]],
  [2, 0, [2687,511,2695,517,2706,523]],
  [2, 0, [2668,530,2675,525,2681,529,2685,533,2680,535,2674,531]],
  [2, 0, [2687,535,2691,538,2704,539]],
  [1.8, 0, [2688,528,2689,532]],
  [1.8, 0, [2694,526,2699,526,2702,530]],
  [2, 0, [2704,528,2708,533,2710,536]],
  [1.8, 0, [2686,547,2691,545,2696,550]],
  [1.8, 0, [2676,547,2681,549]],
  [1.6, 0, [2661,562,2665,560]],
  [1.6, 0, [2663,566,2667,563]],
  [1.8, 0, [2668,574,2676,577,2684,576,2692,573,2700,565]],
  // 11 o'clock: the maker's mark, two lobes
  [3, 0, [975,3353,970,3340,968,3326,972,3314,981,3307,992,3303,1005,3300,1018,3302,1027,3309,1032,3320,1033,3334,1031,3348,1028,3356]],
  [3, 0, [973,3357,970,3362,969,3376,970,3392,978,3405,989,3411,1002,3413,1013,3411,1021,3406,1028,3397,1031,3386,1030,3374,1026,3362]],
  [2, 0, [983,3350,982,3329]],
  [2, 0, [982,3328,991,3326]],
  [1.8, 0, [992,3330,1013,3336,1019,3332,1020,3322]],
  [1.8, 1, [988,3343,993,3339,1008,3339,1015,3343,1014,3350,1003,3350,991,3347]],
  [1.8, 0, [1002,3359,1006,3356,1013,3360]],
  [1.8, 0, [982,3360,990,3363,1001,3363]],
  [1.8, 0, [981,3362,982,3372,981,3378]],
  [1.8, 0, [989,3370,1002,3372,1011,3377]],
  [1.8, 0, [981,3387,990,3389,1000,3395,1003,3402]],
  [1.8, 0, [988,3384,1003,3381,1011,3381]],
  [2, 0, [1019,3386,1017,3395,1011,3402]],
  [1.8, 0, [985,3319,989,3309]],
  [1.8, 0, [992,3319,998,3307]],
  [1.8, 0, [1001,3318,1005,3307,1007,3317]],
  [1.8, 0, [980,3323,977,3340,979,3356]],
  // 1 o'clock: Au750
  [7.2, 2, [2699.9,3405.8,2657.3,3420.9,2699.9,3434.2]],
  [6.6, 0, [2686.8,3410.7,2686.8,3429]],
  [7.2, 0, [2672.9,3391.4,2690.5,3391.4,2697.8,3387.7,2698.8,3380.9,2692.5,3373.1]],
  [7.2, 0, [2672.9,3372.5,2699.9,3372.5]],
  [7.2, 0, [2659.1,3358.2,2659.1,3329.2]],
  [7.2, 0, [2659.1,3329.2,2672.9,3338,2686,3343.3,2699.9,3345.6]],
  [7.2, 0, [2659.9,3292,2659.9,3317.1]],
  [7, 0, [2659.9,3317.1,2678.4,3315]],
  [7.2, 0, [2678.4,3315,2674.8,3305.1,2677.4,3295.7,2686,3291.5,2695.7,3295.2,2700.4,3304.6,2698.3,3314.5,2692,3319.2]],
  [7.2, 1, [2698.6,3262,2697.1,3267.7,2692.8,3272.5,2686.5,3275.7,2679,3276.9,2671.5,3275.7,2665.1,3272.5,2660.8,3267.7,2659.3,3262,2660.8,3256.3,2665.1,3251.4,2671.5,3248.2,2679,3247.1,2686.5,3248.2,2692.8,3251.4,2697.1,3256.3]],
];
const onBack = (u, v) => [(u - 1920) / 74 + 0.97, (v - 1920) / 74 - 0.25];
/** A smooth line through points, [x, y] each; straight where there are only two. */
export function curve(points, closed, step) {
  const n = points.length, at = (i) => (closed ? points[(i + n) % n] : i < 0 ? points[0].map((c, k) => 2 * c - points[1][k]) : i >= n ? points[n - 1].map((c, k) => 2 * c - points[n - 2][k]) : points[i]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], m = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < m; j++) { const t = j / m; out.push(b.map((q, k) => 0.5 * (2 * q + (c[k] - a[k]) * t + (2 * a[k] - 5 * q + 4 * c[k] - d[k]) * t * t + (3 * q - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
  }
  if (!closed) out.push(points[n - 1]); return out;
}
/** A stroke cut into the underside: a strip just over it whose normals are a groove's. */
const stroke = ([w, kind, xy]) => {                               // kind: 0 open, 1 closed; 2 and 3 the same with straight sides
  const closed = kind % 2 === 1, pts = []; for (let i = 0; i < xy.length; i += 2) pts.push(onBack(xy[i], xy[i + 1]));
  const line = kind > 1 ? pts : curve(pts, closed, 0.075), n = line.length, half = w / 74 / 2;
  const rows = line.map((p, i) => {
    const a = line[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = line[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = unit([b[0] - a[0], b[1] - a[1]]), s = [-t[1], t[0]];
    return [-1, -0.6, 0, 0.6, 1].map((k) => { const x = p[0] + s[0] * k * half, y = p[1] + s[1] * k * half, z = belly(Math.hypot(x, y))[0] - 0.02, u = under([x, y, z]), lean = -0.9 * k; return [[x, y, z], [u[1] + s[0] * lean, u[2] + s[1] * lean, u[3]]]; });
  });
  if (closed) rows.push(rows[0]); return sheet(rows);
};

export async function buildCase({ F, D, report }) {
  const group = new THREE.Group(); group.name = 'case';
  const R = 0.07, faces = [inner, tipCut, dish, under, stairs], roll = [-1, -0.6, -0.25];
  const trimmed = (m, own, exact = own) => {                       // exact: a tier's own line alone, so that a groove keeps its two sides' normals apart
    const others = faces.filter((f) => f !== own), onLug = settle(exact, others, R);
    for (const f of others) m = keep(m, (p) => -f(p)[0]);
    m = keep(m, (p) => body(p)[0]);
    for (const f of others) m = score(m, (p) => f(p)[0], roll.map((k) => k * R));
    return { v: m.v.map(onLug), t: m.t };
  };
  const strip = (i, y0) => sheet(span(y0, 25.4, Math.round((25.4 - y0) / 0.2)).map((y) => section(y)[i].map((q) => [[q[0], y, q[1]], across(q.slice(2))])));
  const tread = (i, y0) => trimmed(strip(i, y0), stairs, tier((s) => [s[i]]));
  const turned = (field, r0, r1, nr, a0, a1, na, z) => sheet(span(r0, r1, nr).map((r) => span(a0 * DEG, a1 * DEG, na).map((a) => { const p = [r * Math.cos(a), r * Math.sin(a), z(r)]; return [p, field(p).slice(1)]; })));
  const one = join([
    tread(0, 15.6), tread(1, 13.6), tread(2, 9.4),
    trimmed(turned(dish, 19.3, 20.7, 8, 36, 62, 90, (r) => 5.65 + CASE.dishRise * (r - 19.36)), dish),
    trimmed(turned(under, 18.42, 26.6, 28, 30, 69, 26, (r) => belly(r)[0]), under),
    trimmed(sheet(span(14, 25.2, 44).map((y) => span(-3, 6.8, 8).map((z) => [[CASE.inner, y, z], [-1, 0, 0]]))), inner),
    trimmed(sheet(span(9.9, 12.7, 28).map((x) => span(-3, 0.2, 16).map((z) => [[x, CASE.tip.y - CASE.tip.x * x + CASE.tip.z * z, z], tipCut([x, 0, z]).slice(1)]))), tipCut),
  ]);
  const gold = [one, mirror(one, -1, 1), mirror(one, 1, -1), mirror(one, -1, -1)];

  // the body, whole round, less what lies inside the lugs and in the three wells
  const wells = [{ at: [0, 0, CASE.crownZ], dir: [1, 0, 0], R: CASE.crownWell, floor: CASE.crownFloor }, ...[1, -1].map((k) => ({ ...pusherAxis(k), R: CASE.pusherWell, open: 0.75, from: 20.02, floor: CASE.pusherFloor }))];
  const holes = wells.map(hole), inLug = (p) => { const q = [Math.abs(p[0]), Math.abs(p[1]), p[2]]; if (q[0] < 9.9 || q[1] < 10) return 1; const d = Math.max(...faces.slice(0, 4).map((f) => f(q)[0])); return d > 0.5 ? d : Math.max(d, stairs(q)[0]); };
    const rim = (m, own, others, fine) => {
    const onBody = settle(own, others, 0.05);
    if (fine) m = refine(m, (p) => { let d = -9; for (const f of others) d = Math.max(d, f(p)[0]); return Math.max(0.2, -d * 3 - 0.1); }, (p, n) => [p, n]);
    for (const f of others) m = score(m, (p) => f(p)[0], roll.map((k) => k * 0.05)); return { v: m.v.map(onBody), t: m.t };
  };
  const lines = bodyLine.flatMap((p, i) => { const q = bodyLine[i + 1], n = q ? Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.9) : 1; return span(0, 1, n).slice(0, n).map((t) => p.map((c, k) => mix(c, (q || p)[k], t))); });
  let round = sheet(lines.map(([r, z, nr, nz]) => span(0, 2 * Math.PI, 360).slice(0, 360).map((a) => [[r * Math.cos(a), r * Math.sin(a), z], [nr * Math.cos(a), nr * Math.sin(a), nz]])), true);
  round = keep(round, inLug); for (const h of holes) round = keep(round, (p) => -h(p)[0]);
  gold.push(rim(round, body, holes, true));
  const floors = [];
  wells.forEach((w, i) => {
    const a = [0, 0, 1], b = cross(a, w.dir), ring = (s, r, n) => span(0, 2 * Math.PI, 96).slice(0, 96).map((t) => { const e = a.map((c, k) => c * Math.cos(t) + b[k] * Math.sin(t)); return [w.at.map((c, k) => c + w.dir[k] * s + e[k] * r), n ? w.dir : e.map((c, k) => -c + (s > (w.from || 99) ? w.open : 0) * w.dir[k])]; });
    const wide = (s) => w.R + Math.max(0, s - (w.from || 99)) * (w.open || 0), stops = w.open ? [w.floor, w.from, ...span(w.from + 0.001, 20.9, 3)] : span(w.floor, 20.9, 4);
    gold.push(rim(keep(sheet(stops.map((s) => ring(s, wide(s))), true), (p) => -body(p)[0]), holes[i], [body]));
    floors.push(keep(sheet([0.02, 1.4, w.R].filter((r) => r <= w.R).map((r) => ring(w.floor + 0.01, r, true)), true), (p) => -body(p)[0]));
  });
  const bars = [1, -1].map((s) => sheet(span(-CASE.inner - 0.15, CASE.inner + 0.15, 2).map((x) => span(0, 2 * Math.PI, 28).slice(0, 28).map((t) => { const n = [0, Math.cos(t), Math.sin(t)]; return [[x, s * D.barY + n[1] * D.barR, D.barZ + n[2] * D.barR], n]; })), true));

  const add = (name, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  add('case', geometry(gold), F.gold);
  add('case-bars', geometry(bars), F.gold);
  // the wells' floors and the marks are matt and dark: they lie in shadow
  const deep = F.goldSatin.clone(); deep.name = 'white gold, in shadow'; deep.color.multiplyScalar(0.12);
  add('case-wells', geometry(floors, (p) => [p[1] / 3, p[2] / 3]), deep);
  add('case-marks', geometry(MARKS.map(stroke)), deep);
  // inside: a ring between the calibre and the band, dark, so that no light comes in behind the dial
  const lining = [[14.95, 0.2], [14.95, 4.2], [17.25, 4.2], [17.25, 5.55], [18.9, 5.55], [18.9, 0.2], [14.95, 0.2]], tube = outline(lining);
  add('case-inside', geometry(sheet(tube.map(([r, z, nr, nz]) => span(0, 2 * Math.PI, 96).slice(0, 96).map((a) => [[r * Math.cos(a), r * Math.sin(a), z], [nr * Math.cos(a), nr * Math.sin(a), nz]])), true)), F.dark);

  const bad = gold.reduce((n, m) => n + m.v.filter(([p, q]) => !(p[0] + p[1] + p[2] + q[0] + q[1] + q[2] < 1e9)).length, 0), far = Math.max(...one.v.map((x) => x[0][1]));
  if (report && (bad || Math.abs(far - D.lugTip) > 0.1)) report.warnings.push(`case: ${bad} broken points, the lugs' tip at ${far.toFixed(2)}`);
  return { group, dispose: () => deep.dispose() };
}
