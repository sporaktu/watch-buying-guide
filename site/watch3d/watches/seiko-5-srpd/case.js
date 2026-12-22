// Mid-case, lugs, crown guards and crown of the Seiko 5 Sports SRPD51.
//
// How the real case is made, read off the pictures:
// - The lug tops are TURNED. Their height depends only on the distance from the middle of the watch (PROFILE), so the
//   lug's slantwise end is an arc about the middle, and the grain runs round the watch too.
// - The flank is one polished barrel from lug tip to lug tip. It meets the brushed top in a crisp edge and rolls over
//   into a flat polished underside.
// - On the crown's side a second polished face opens between brushed top and flank and falls away to the tips of the two
//   crown guards. Between the guards a slot is cut right through for the crown. Under each guard the flank is hollowed.
// - The lug's lower tip is cut off by a small polished slope.
//
// Each side is one strip of cross-sections (`section`) standing along the outline seen from above, tip to tip, so that
// the flank has no seam at 3 or 9 o'clock. Top and underside run along rays from the middle to the ends of those same
// sections, so every edge is closed. All strips are built with their lug toward +y, then mirrored into place.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, DEG, TAU, lathe, arc } from '../../kit/geo.js';
import { D, curve, flankX, lugTop, GUARD_TOP, GUARD_LOW } from './dims.js';

const IN_X = D.lugGap / 2, EASE_IN = 0.13;     // the lug's inner face and the rounded edge over it, a bright line in the maker's front

// The turned top, [distance from the middle, height]: lugTop() is what it looks like at the lug's inner edge.
const PROFILE = [15.9, 16.4, 17, 18, 18.6, 19.5, 20.3, 21, 21.6, 22.1, 22.5, 22.8, 23].map(y => [Math.hypot(IN_X + EASE_IN, y), lugTop(y)]);
const [END_R, END_Z] = PROFILE[PROFILE.length - 1];      // where it ends, upright; the small slope under the tip starts here
const SLOPE = 0.67;                     // NOT IN DIMS: that slope, mm inward for each mm down (work/side-top.png, side-bot.png)
// NOT IN DIMS: height of the crisp edge between brushed top and flank along a lug, [y, z], both lugs averaged on the dealer's
// side view (28.2 px a mm, y 23 at rows 585 and 605, z 6.1 at column 170). dims.js flankEdge() lies 0.5 to 1.2 mm lower. The
// edge here comes from the turned top and the outline (inset1); this is what it is checked against.
// Nothing was read inside y 12.9: the first point only holds there.
const EDGE = curve([[12.9, 5.15], [14.9, 5.0], [16.35, 4.7], [17.5, 4.28], [18.6, 3.85], [19.6, 3.3], [20.4, 2.7], [21.1, 1.9], [21.7, 1.0], [22, 0]]);
// NOT IN DIMS: the lugs hang a little lower than the case's underside: z -1.4 at y 15, -1.75 at y 20 (same pictures).
const DROP = 0.15;
const underAt = (r) => D.underZ - DROP * smooth(17, 24, r);
const underSlope = (r) => (underAt(r + 0.01) - underAt(r - 0.01)) / 0.02;

const HUB_R = 17.3;                     // rays start here; inside it top and underside are plain rings
const WALL_EASE = 0.07;                 // rounded top edge of the slot's walls
const AX = D.crownA * DEG;

function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
function mix(a, b, t) { return a + (b - a) * t; }
function smooth(a, b, v) { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const lerp3 = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)];
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] || 0) - (q[2] || 0));
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
/** Points of a quadratic curve from a to c that leaves along a-b and arrives along b-c: every eased edge is one. */
const bend = (a, b, c, n) => span(0, 1, n).map(t => lerp3(lerp3(a, b, t), lerp3(b, c, t), t));

/** A smooth line (continuous curvature) through points in the plane, with the direction at either end given or free.
 *  Returns at(s) -> { p, d }: the point and its unit direction at distance s along the chords; at.L is the length. */
function line2(P, d0 = null, d1 = null) {
  const n = P.length, s = [0];
  for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const M = [0, 1].map((c) => {
    const a = new Array(n).fill(0), b = new Array(n).fill(1), e = new Array(n).fill(0), r = new Array(n).fill(0);
    for (let i = 1; i < n - 1; i++) {
      const h0 = s[i] - s[i - 1], h1 = s[i + 1] - s[i];
      a[i] = h0; b[i] = 2 * (h0 + h1); e[i] = h1;
      r[i] = 6 * ((P[i + 1][c] - P[i][c]) / h1 - (P[i][c] - P[i - 1][c]) / h0);
    }
    if (d0) { const h = s[1]; b[0] = 2 * h; e[0] = h; r[0] = 6 * ((P[1][c] - P[0][c]) / h - d0[c]); }
    if (d1) { const h = s[n - 1] - s[n - 2]; a[n - 1] = h; b[n - 1] = 2 * h; r[n - 1] = 6 * (d1[c] - (P[n - 1][c] - P[n - 2][c]) / h); }
    for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * e[i - 1]; r[i] -= w * r[i - 1]; }
    const m = new Array(n); m[n - 1] = r[n - 1] / b[n - 1];
    for (let i = n - 2; i >= 0; i--) m[i] = (r[i] - e[i] * m[i + 1]) / b[i];
    return m;
  });
  const at = (v) => {
    const x = clamp(v, 0, s[n - 1]); let i = 0; while (i < n - 2 && x > s[i + 1]) i++;
    const h = s[i + 1] - s[i], B = (x - s[i]) / h, A = 1 - B, p = [], d = [];
    for (let c = 0; c < 2; c++) {
      const m0 = M[c][i], m1 = M[c][i + 1];
      p.push(A * P[i][c] + B * P[i + 1][c] + ((A ** 3 - A) * m0 + (B ** 3 - B) * m1) * h * h / 6);
      d.push((P[i + 1][c] - P[i][c]) / h + (-(3 * A * A - 1) * m0 + (3 * B * B - 1) * m1) * h / 6);
    }
    return { p, d: unit(d) };
  };
  at.L = s[n - 1];
  return at;
}

// ------------------------------------------------------------------------------------------- the turned top

/** The profile as a table: r rising, with height, direction and the length along it. */
const TURNED = (() => {
  const l = line2(PROFILE, [1, 0], [0, -1]), out = [{ r: 14, z: D.deckZ, d: [1, 0], s: 0 }];      // level under the bezel
  let s = PROFILE[0][0] - 14;
  for (let i = 0; i <= 900; i++) {
    const { p, d } = l(l.L * i / 900);
    if (i) s += Math.hypot(p[0] - out[i].r, p[1] - out[i].z);
    out.push({ r: p[0], z: p[1], d, s });
  }
  return out;
})();
function lookup(key, v) {
  let a = 0, b = TURNED.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (TURNED[m][key] <= v) a = m; else b = m; }
  const A = TURNED[a], B = TURNED[b], t = clamp((v - A[key]) / (B[key] - A[key] || 1), 0, 1);
  return { r: mix(A.r, B.r, t), z: mix(A.z, B.z, t), s: mix(A.s, B.s, t), d: unit([mix(A.d[0], B.d[0], t), mix(A.d[1], B.d[1], t)]) };
}
const topAt = (r) => lookup('r', r).z;

// ------------------------------------------------------------------------------------------- surfaces

const TILE = 1 / BRUSH_TILE;

/** The direction square to a grid of points at [i, j], from the points on either side; null where the grid has no area. */
function across(rows, i, j) {
  const n = rows.length, m = rows[0].length;
  for (let k = 1; k < 6; k++) {      // where the sheet runs to a point or a row has no length, look one step further
    const a = rows[Math.max(0, i - k)][j], b = rows[Math.min(n - 1, i + k)][j], c = rows[i][Math.max(0, j - k)], d = rows[i][Math.min(m - 1, j + k)];
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    const x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (Math.hypot(...x) > 1e-7 * k) return unit(x);
  }
  return null;
}

/**
 * A surface through rows of points. It is turned to face the way `out(point, i, j)` points. Normals come from the points
 * on either side unless normal(point, i, j) gives the exact ones; uv(point, i, j) is in mm, U along the grain.
 */
function sheet(rows, { uv, out, normal = null }) {
  const n = rows.length, m = rows[0].length, pos = [], nor = [], tex = [], idx = [];
  let side = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const p = rows[i][j], o = out(p, i, j);
    const v = unit((normal ? normal(p, i, j) : across(rows, i, j)) || o);
    side += v[0] * o[0] + v[1] * o[1] + v[2] * o[2];
    pos.push(p); nor.push(v);
    const t = uv(p, i, j); tex.push(t[0] * TILE, t[1] * TILE);
  }
  if (side < 0) for (const v of nor) { v[0] = -v[0]; v[1] = -v[1]; v[2] = -v[2]; }
  const face = (a, b, c) => {
    const A = pos[a], B = pos[b], C = pos[c], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...x) < 1e-8) return;
    const N = [0, 1, 2].map(k => nor[a][k] + nor[b][k] + nor[c][k]);
    if (x[0] * N[0] + x[1] * N[1] + x[2] * N[2] >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
    const a = i * m + j, b = a + m;
    if (dist(pos[a], pos[b + 1]) <= dist(pos[b], pos[a + 1])) { face(a, b, b + 1); face(a, b + 1, a + 1); } else { face(a, b, a + 1); face(b, b + 1, a + 1); }
  }
  return geometry(pos.flat(), nor.flat(), tex, idx);
}

function geometry(pos, nor, tex, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  g.setIndex(idx);
  return g;
}

/** The same surface on another side of the watch. */
function mirrored(g, sx, sy) {
  if (sx > 0 && sy > 0) return g;
  const o = g.clone();
  for (const name of ['position', 'normal']) { const a = o.attributes[name]; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); }
  if (sx * sy < 0) { const ix = o.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
  return o;
}

const GRAIN_R = 22;       // the grain's length round the watch is counted at this radius
const topNormal = (p) => { const r = Math.hypot(p[0], p[1]), { d } = lookup('r', r); return [-d[1] * p[0] / r, -d[1] * p[1] / r, d[0]]; };
const topUv = (p) => [GRAIN_R * Math.atan2(p[1], p[0]), lookup('r', Math.hypot(p[0], p[1])).s];
const underNormal = (p) => { const r = Math.hypot(p[0], p[1]), k = underSlope(r); return [k * p[0] / r, k * p[1] / r, -1]; };
const flatUv = (p) => [p[0], p[1]];
const polar = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];

const topSheet = (rows) => sheet(rows, { uv: topUv, out: () => [0, 0, 1], normal: topNormal });
const underSheet = (rows) => sheet(rows, { uv: flatUv, out: () => [0, 0, -1], normal: underNormal });
/** Points on the turned top along a ray, evenly spaced along the slope. */
const topRay = (a, r0, r1, n) => { const s0 = lookup('r', r0).s, s1 = lookup('r', r1).s; return span(s0, s1, n).map(s => { const q = lookup('s', s); return polar(q.r, a, q.z); }); };
const underRay = (a, r0, r1, n) => span(r0, r1, n).map(r => polar(r, a, underAt(r)));

// ------------------------------------------------------------------------------------------- one cross-section

const N_EDGE = 3, N_FACET = 6, N_UP = 14, N_LOW = 8, N_ROLL = 6;
const FLANK_AT = 2 * N_EDGE + N_FACET;      // the column where the flank proper starts

/** How far the upper flank leans in, 0 at its fullest to 1 at the top edge: a barrel that turns in faster near the top. */
const lean = (h) => 0.65 * h * h + 0.35 * h ** 5;

/** From the flank's top edge down round the belly, over the lower edge to the underside. q: the station, see `section`. */
function flank(q, start) {
  const at = (d, z) => [q.p[0] - q.n[0] * d, q.p[1] - q.n[1] * d, z];
  const zu = underAt(Math.hypot(q.p[0], q.p[1]) - q.low - q.roll), zm = (q.z2 + zu) / 2;
  const up = (z) => q.b2 * lean((z - zm) / (q.z2 - zm)), low = (z) => q.low * ((zm - z) / (zm - zu)) ** 2.2;
  const cosine = (a, b, n) => span(0, 1, n).map(t => mix(a, b, (1 - Math.cos(Math.PI * t)) / 2));
  const zb = zu + q.rise, out = [];
  for (const t of span(0, 1, N_UP)) { const z = mix(q.z2 - start, zm, 0.3 * t + 0.7 * (1 - Math.cos(Math.PI * t / 2))); out.push(at(up(z), z)); }      // closer together near the top, where it curls
  for (const z of cosine(zm, zb, N_LOW).slice(1)) out.push(at(low(z), z));
  const lean1 = 2.2 * q.low / (zm - zu) * ((zm - zb) / (zm - zu)) ** 1.2, d0 = low(zb), d1 = d0 + lean1 * q.rise;
  out.push(...bend(at(d0, zb), at(d1, zu), at(d1 + q.roll, zu), N_ROLL).slice(1));
  return out;
}

/**
 * The whole section at one station, from the brushed top to the underside. A station has:
 *   p, n    its point on the outline and the outward normal there
 *   e       [x, y] of the brushed top's edge (its height is the turned top's)
 *   b2, z2  the flank's top edge: how far inside the outline, and its height
 *   low     how far the flank has turned in at the bottom; rise and roll: height and width of the lower edge's rounding
 * Between e and the flank's top edge lies the second polished face; away from the crown it is only a sliver of the flank.
 */
function section(q) {
  const r1 = Math.hypot(q.e[0], q.e[1]), E1 = [q.e[0], q.e[1], topAt(r1)], E2 = [q.p[0] - q.n[0] * q.b2, q.p[1] - q.n[1] * q.b2, q.z2];
  const w = dist(E1, E2), dir = unit([E2[0] - E1[0], E2[1] - E1[1], E2[2] - E1[2]]);
  const e1 = Math.min(0.07, w * 0.35), e2 = Math.min(0.08, w * 0.35);
  const along = (t) => [E1[0] + dir[0] * t, E1[1] + dir[1] * t, E1[2] + dir[2] * t];
  const a0 = lookup('s', lookup('r', r1).s - Math.min(0.06, w * 0.5)), A0 = [E1[0] * a0.r / r1, E1[1] * a0.r / r1, a0.z];
  const f = flank(q, e2);
  const mid = span(e1, w - e2, N_FACET).map((t) => {      // the second face is very slightly hollow
    const p = along(t), k = q.sag * w * 4 * (t / w) * (1 - t / w);
    return [p[0] - q.n[0] * k, p[1] - q.n[1] * k, p[2] - k];
  });
  return [...bend(A0, E1, along(e1), N_EDGE), ...mid.slice(1), ...bend(along(w - e2), E2, f[0], N_EDGE).slice(1), ...f.slice(1)];
}

/** Cuts a section, and its normals with it, off at the slope under the lug's tip. Returns true when it was cut. */
function cutAtSlope(row, nor = null) {
  const over = (p) => Math.hypot(p[0], p[1]) - (p[2] >= END_Z ? END_R + 9 * (p[2] - END_Z) : END_R - SLOPE * (END_Z - p[2]));
  let k = FLANK_AT;
  while (k < row.length && over(row[k]) <= 0) k++;
  if (k === row.length) return false;
  const f = row.slice(FLANK_AT), fn = nor && nor.slice(FLANK_AT), len = [0];
  for (let i = 1; i < f.length; i++) len.push(len[i - 1] + dist(f[i], f[i - 1]));
  let L = 0;
  if (k > FLANK_AT) { const a = over(row[k - 1]), b = over(row[k]); L = mix(len[k - 1 - FLANK_AT], len[k - FLANK_AT], a / (a - b)); }
  const full = len[len.length - 1];
  for (let i = 0; i < f.length; i++) {
    const v = len[i] / full * L; let j = 0; while (j < f.length - 2 && len[j + 1] < v) j++;
    const t = clamp((v - len[j]) / (len[j + 1] - len[j] || 1), 0, 1);
    row[FLANK_AT + i] = lerp3(f[j], f[j + 1], t); if (nor) nor[FLANK_AT + i] = lerp3(fn[j], fn[j + 1], t);
  }
  return true;
}

// ------------------------------------------------------------------------------------------- the outlines

/** Half the case's width at y. NOT IN DIMS: past y 20.4 the lug's outer corner is eased by up to 0.13 mm, by eye on the maker's
 *  front (work/case/gr_tr.png); dims.js has a sharp LUG_CORNER there. */
const outerX = (y) => { const a = Math.abs(y), k = Math.max(0, a - 20.4); return (a <= 21.4 ? flankX(a) : flankX(21.4) - 0.48 * (a - 21.4)) - 0.13 * k * k; };
const MARKS = [21.9, 21.4, 21, 20.5, 20, 19, 18, 16, 14, 12, 10, 8, 6, 4, 2, 0];
const outer = (y) => [outerX(y), y];
const wallDir = [-Math.cos(AX), -Math.sin(AX)];      // along the slot's walls, toward the middle
/** A point given along the crown's axis (u) and square to it (v, toward 12). */
const inSlot = (u, v, z) => z === undefined ? [u * Math.cos(AX) - v * Math.sin(AX), u * Math.sin(AX) + v * Math.cos(AX)] : [...inSlot(u, v), z];
const uOf = (p) => p[0] * Math.cos(AX) + p[1] * Math.sin(AX), vOf = (p) => -p[0] * Math.sin(AX) + p[1] * Math.cos(AX);
/** The last point of a guard's outline, moved onto the slot's wall. NOT IN DIMS: GUARD_TOP and GUARD_LOW end a little beside it. */
const onWall = (p, side) => inSlot(uOf(p), side * D.recessHalf);

// NOT IN DIMS: how far inside the outline the brushed top's edge runs, [y, mm]: maker's front, work/case/gr_tr.png and gr_nine.png.
const insetRead = curve([[0, 0.42], [8, 0.5], [15, 0.46], [17, 0.4], [18.5, 0.32], [19.5, 0.24], [20.5, 0.15], [21.2, 0.08], [21.7, 0.04]]);
/** The same, evened out so that the polished flank does not show the points it was read at. */
const inset1 = (y) => { const w = mix(1.3, 0.15, smooth(17, 20.5, y)); let a = 0, b = 0; for (let k = -12; k <= 12; k++) { const g = Math.exp(-k * k / 32); a += g * insetRead(Math.abs(y + k * w / 4)); b += g; } return a / b; };

const lerpStation = (a, b, t) => {
  const q = { p: [0, 1].map(k => mix(a.p[k], b.p[k], t)), n: [0, 1].map(k => mix(a.n[k], b.n[k], t)), e: [0, 1].map(k => mix(a.e[k], b.e[k], t)) };
  const l = Math.hypot(...q.n); q.n = q.n.map(v => v / l);
  for (const k of ['b2', 'z2', 'low', 'rise', 'roll', 'sag', 's']) q[k] = mix(a[k], b[k], t);
  return q;
};

/** Stations along an outline. shape(point, direction, s) gives the station at distance s. From `soft` on, the figures that
 *  were read off point by point are evened out over about 0.7 mm, or the polished faces would show every point. */
function stations(line, shape, soft = Infinity, step = 0.245) {
  let fine = [];
  const n = Math.ceil(line.L / 0.03), h = line.L / n, W = 64, bell = span(-W, W, 2 * W).map(k => Math.exp(-0.5 * (k * h / 0.65) ** 2));
  for (let i = 0; i <= n; i++) { const { p, d } = line(h * i), q = shape(p, d, h * i); if (q) fine.push({ ...q, s: h * i }); }
  if (soft < Infinity) {
    const N = fine.length, get = { b2: q => q.b2, z2: q => q.z2, low: q => q.low, rise: q => q.rise, roll: q => q.roll, e0: q => q.e[0], e1: q => q.e[1] };
    fine = fine.map((q, i) => {
      const w = smooth(soft - 0.6, soft + 0.8, q.s); if (!w) return q;
      const v = {};
      for (const key in get) {
        const f = get[key], end = f(fine[N - 1]); let a = 0, b = 0;
        for (let k = -W; k <= W; k++) { const j = Math.max(0, i + k), g = bell[k + W]; a += g * (j < N ? f(fine[j]) : 2 * end - f(fine[2 * N - 2 - j])); b += g; }
        v[key] = mix(f(q), a / b, w);
      }
      return { ...q, b2: v.b2, z2: v.z2, low: v.low, rise: v.rise, roll: v.roll, e: [v.e0, v.e1] };
    });
  }
  // spaced evenly along the brushed edge in space and round the outline, whichever needs more
  const len = [0];
  for (let i = 1; i < fine.length; i++) {
    const a = fine[i - 1], b = fine[i], turn = Math.acos(clamp(a.n[0] * b.n[0] + a.n[1] * b.n[1], -1, 1));
    const e = dist([...a.e, topAt(Math.hypot(...a.e))], [...b.e, topAt(Math.hypot(...b.e))]);
    len.push(len[i - 1] + Math.max(e, dist(a.p, b.p), turn * 2.2));
  }
  const at = (v) => { let a = 0, b = len.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (len[m] <= v) a = m; else b = m; } return lerpStation(fine[a], fine[b], (v - len[a]) / (len[b] - len[a])); };
  const L = len[len.length - 1], isCut = (v) => cutAtSlope(section(at(v)));
  const seams = [];
  let vs = span(0, L, Math.ceil(L / step));
  for (let i = 1; i < vs.length; i++) {
    const before = isCut(vs[i - 1]); if (before === isCut(vs[i])) continue;
    let a = vs[i - 1], b = vs[i]; for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (isCut(m) === before) a = m; else b = m; }
    const v = before ? b + 1e-6 : a - 1e-6; vs[v - vs[i - 1] < vs[i] - v ? i - 1 : i] = v; i++; seams.push([v, before]);
  }
  // closer together where the slope cuts through the rounding of the lower edge
  vs = vs.flatMap((v, i) => (i && seams.some(([c, before]) => (before ? v <= c + 1e-9 && v > c - 1 : vs[i - 1] >= c - 1e-9 && vs[i - 1] < c + 1)) ? [mix(vs[i - 1], v, 1 / 3), mix(vs[i - 1], v, 2 / 3), v] : [v]));
  return vs.map(at);
}

const inside = (e) => Math.hypot(e[0], e[1]) <= END_R - 0.004;
const lowEnd = (y) => mix(0.5, 0.34, smooth(18, 21, Math.abs(y)));
/** The plain flank: 9 o'clock's, and what the crown's side is above its guards. */
function plain(p, n) {
  const b1 = inset1(Math.abs(p[1])), e = [p[0] - n[0] * b1, p[1] - n[1] * b1];
  if (!inside(e)) return null;
  // the rounded edge between top and flank leans half way between the two
  const l = Math.hypot(...e), { z, d } = lookup('r', l), k = Math.max(0, (n[0] * e[0] + n[1] * e[1]) / l), T = unit([d[0], d[1] * k]), B = unit([T[0] + 0.4, T[1] - 0.92]);
  const w = Math.min(0.1, 0.6 * b1 / B[0]), crisp = smooth(23.9, 25, Math.hypot(...p));      // the lower edge is crisper where the slope under the tip meets it
  return { p, n, e, b2: b1 - B[0] * w, z2: z + B[1] * w, low: lowEnd(p[1]), rise: mix(0.3, 0.09, crisp), roll: mix(0.34, 0.08, crisp), sag: 0 };
}

const nineLine = line2([...MARKS.map(outer), ...MARKS.slice(0, -1).reverse().map(y => outer(-y))]);
const nine = () => stations(nineLine, (p, d) => plain(p, d[1] < 0 ? [-d[1], d[0]] : [d[1], -d[0]]));

/**
 * The crown's side: from a lug tip along the flank out to the guard's rounded tip, ending square on the slot's wall.
 * `from` is the y where the second polished face starts to open; `edge` its inner edge as [angle, distance from the middle].
 */
function guardSide(line, { from, edge, end, z2, b2, low, dz, sign }) {
  const wall = inSlot(...end), a1 = Math.atan2(sign * wall[1], wall[0]);
  let s0 = 0; while (line(s0).p[1] > from) s0 += 0.01;
  const naive = (s) => { const { p, d } = line(s), n = [-d[1], d[0]]; return plain(p, n).e; };
  const E0 = naive(s0), a0 = Math.atan2(E0[1], E0[0]), E9 = naive(s0 - 0.2), speed = (a0 - Math.atan2(E9[1], E9[0])) / 0.2;
  const k = clamp(speed * (line.L - s0) / (a1 - a0), 0.4, 1.9), rOff = Math.hypot(...E0) - edge(a0 / DEG);
  return stations(line, (p, d, s) => {
    const n = [-d[1], d[0]];
    if (s <= s0) return plain(p, n);
    const w = (s - s0) / (line.L - s0), a = a0 + (a1 - a0) * (k * w + (1 - k) * w * w), r = edge(a / DEG) + rOff * (1 - w) ** 3;
    const q = plain(p, n), e = [r * Math.cos(a), r * Math.sin(a)], z1 = topAt(r), g = smooth(0, 0.18, w), y = p[1];
    const zGuard = dz ? z1 - dz(y) : Math.min(z2(y), z1 - 0.13);
    const nose = smooth(0.82, 0.97, w);
    return { p, n, e, b2: mix(q.b2, b2(y), g), z2: mix(z1 - (q ? topAt(Math.hypot(...q.e)) - q.z2 : 0.08), zGuard, g), low: mix(q.low, low(y), g), rise: mix(q.rise, 0.24, nose), roll: mix(q.roll, 0.2, nose), sag: 0.03 * Math.sin(Math.PI * clamp(w, 0, 1)) };
  }, s0);
}

// NOT IN DIMS: the second polished face of the crown's side. Its inner edge is the clear line in the maker's front
// (work/case/gr_r.png, gr_br.png); the heights of its outer edge are read off work/side-bot.png and side-top.png.
const TIP_Z = 1.42;                     // both guards' tips: the upper corner of their small end face
const topLine = line2([...MARKS.map(outer).slice(0, -2), ...GUARD_TOP.slice(1, -1), onWall(GUARD_TOP[GUARD_TOP.length - 1], 1)], null, wallDir);
const upper = () => guardSide(topLine, {
  from: 12.5, sign: 1,
  edge: curve([[-13, 20.84], [0, 20.83], [15, 20.82], [22, 20.87], [28, 21.07], [36, 21.6]]),
  end: [20.46, D.recessHalf + WALL_EASE],
  dz: curve([[-5.4, 4.18], [-4.95, 4.1], [-4.1, 3.3], [-3.25, 2.52], [-2.4, 1.75], [-1.45, 1.05], [0, 0.76], [1.5, 0.7], [4, 0.66], [7, 0.55], [9, 0.42], [11, 0.26], [12.5, 0.13]]),
  b2: curve([[-5.4, WALL_EASE], [-4, 0.1], [-2, 0.17], [1, 0.25], [7, 0.3], [12, 0.42]]),
  low: curve([[-5.75, 0], [-5.3, 0.12], [-4.6, 0.5], [-3.6, 0.95], [-2.4, 1.0], [0, 0.72], [4, 0.52], [9, 0.5]]),
});
const flip = (p) => [p[0], -p[1]];
const lowLine = line2([...MARKS.filter(y => y > 20.2).map(outer), ...GUARD_LOW.slice(1).reverse().map(flip), flip(onWall(GUARD_LOW[0], -1))], null, flip(wallDir));
const lower = () => guardSide(lowLine, {
  from: 19.9, sign: -1,
  edge: curve([[33.5, 20.8], [34.2, 20.86], [35.2, 21.15], [39.8, 21.66], [42.9, 22.02], [45.6, 22.45], [48, 22.98], [49.8, 23.6], [51.6, 24.22], [53.1, 24.7]]),
  end: [20.46, -(D.recessHalf + WALL_EASE)],
  z2: curve([[12.8, TIP_Z], [13.3, 1.47], [14, 1.85], [15.2, 2.55], [16.4, 3.05], [17.6, 3.28], [18.6, 3.3], [19.5, 3.05]]),
  b2: curve([[12.9, WALL_EASE], [14.5, 0.1], [16, 0.14], [18, 0.2], [19.5, 0.16]]),
  low: curve([[12.9, 0], [13.3, 0.1], [13.9, 0.5], [14.8, 1.0], [16, 1.0], [17.5, 0.75], [19.5, 0.48]]),
});

// ------------------------------------------------------------------------------------------- one side of the case

// The gap between the lugs is cut to an arc about the watch's middle, so that its corners stay under the bezel.
const ROOT_R = D.lugRootY, ROOT_ROLL = 0.22, ROOT_TOP = ROOT_R - 0.05, ROOT_LOW = ROOT_R - ROOT_ROLL;     // wall, and where top and underside end at it
const INNER = IN_X + EASE_IN, innerAt = (r) => Math.acos(clamp(INNER / r, -1, 1));      // the lug's inner edge, as an angle at distance r
const angleOf = (p) => Math.atan2(p[1], p[0]);

/** Flank, brushed top and underside belonging to a strip of stations that starts at a lug tip. */
function side(list, { slot = false, twoEnded = false } = {}) {
  const rows = list.map(section), nor = rows.map((row, i) => row.map((p, j) => across(rows, i, j)));
  const cut = rows.map((row, i) => cutAtSlope(row, nor[i])), last = rows[0].length - 1;
  let far = 0;
  const run = list.map((q, i) => { if (i) far += dist(q.p, list[i - 1].p); return far; });
  const down = rows.map(r => { let s = 0; return r.map((p, j) => { if (j) s += dist(p, r[j - 1]); return s; }); });
  const skin = sheet(rows, { uv: (p, i, j) => [run[i], down[i][j]], out: (p, i, j) => [list[i].n[0], list[i].n[1], j < FLANK_AT ? 0.7 : 0], normal: (p, i, j) => nor[i][j].slice() });

  // Top and underside run along rays out to the sections' ends. The rays start at the hub, but at the lug's inner edge where
  // they would cross the gap for the bracelet, and at the slot's wall beside the crown. Neighbouring sheets share a ray.
  const slotA = slot === 'low' ? -AX : AX;
  const rays = (ends, ray, root, d, n, make) => {
    const lim = innerAt(root), v = D.recessHalf + d, corner = Math.atan2(v, D.recessU - d), sheets = [];
    const kind = (a) => (Math.abs(a) > lim ? 'tip' : slot && a - slotA < corner ? 'slot' : 'hub');
    const row = (k, a, r) => ray(a, k === 'hub' ? HUB_R : Math.min(r - 1e-4, k === 'tip' ? INNER / Math.cos(a) : v / Math.sin(a - slotA)), r, k === 'slot' ? 4 : n);
    let was = null;
    for (const p of ends) {
      const a = angleOf(p), r = Math.hypot(p[0], p[1]), k = kind(a);
      if (was && k !== was.k) {
        const b = k === 'slot' ? slotA + corner : Math.sign(a + was.a) * lim, rb = mix(was.r, r, (b - was.a) / (a - was.a));
        // the smaller sheet laps over the hub's by a hair, so that no light shows through the seam
        const lapped = (kind) => (kind === 'hub' ? b : kind === 'slot' ? b + 0.003 : b - Math.sign(b) * 0.003);
        sheets[sheets.length - 1].push(row(was.k, lapped(was.k), rb)); sheets.push([row(k, lapped(k), rb)]);
      }
      if (!was) sheets.push([]);
      sheets[sheets.length - 1].push(row(k, a, r));
      was = { a, r, k };
    }
    return sheets.filter(l => l.length > 1).map(make);
  };
  const footR = END_R - SLOPE * (END_Z - underAt(24.7)) - 0.05;      // the foot of the slope under the tip
  const whole = rows.filter((row, i) => !cut[i]).map(row => row[last]);
  const top = rays(rows.map(row => row[0]), topRay, ROOT_TOP, WALL_EASE, 15, topSheet), under = rays(whole, underRay, ROOT_LOW, 0.2, 7, underSheet);
  return { rows, cut, list, skin, top, under, footR, topA: angleOf(rows[0][0]), underA: angleOf(whole[0]) };
}

/** What each lug has besides its side: the wedge of top and underside beside the end link, the inner face, the slope. */
function lugEnd(S) {
  const x0 = INNER, inner = innerAt, end = TURNED[TURNED.length - 1].s - 0.05;
  const along = (r, n) => span(lookup('r', r).s, end, n).map(s => lookup('s', s)), prof = along(ROOT_TOP, 60), lap = 0.003;
  const top = topSheet(along(x0 / Math.cos(S.topA), 50).map(q => span(S.topA - lap, Math.max(S.topA, inner(q.r)), 5).map(a => polar(q.r, a, q.z))));
  const under = underSheet(span(x0 / Math.cos(S.underA), S.footR, 12).map(r => span(S.underA - lap, Math.max(S.underA, inner(r)), 4).map(a => polar(r, a, underAt(r)))));

  // the slope under the tip: from the upright end of the turned top to the underside
  const zu = underAt(S.footR), foot = [S.footR + 0.05, zu];
  const turn = 0.03, l = Math.hypot(SLOPE, 1), dn = [-SLOPE / l, -1 / l];
  const cuts = S.rows.map((r, i) => (S.cut[i] && S.list[i].p[1] > 0 ? r[r.length - 1] : null)).filter(Boolean).map(p => [p[2], angleOf(p)]).sort((a, b) => a[0] - b[0]);
  const mid = cuts.filter(([z]) => z < END_Z - 0.05 && z > zu + 0.05).map(([z]) => [END_R - SLOPE * (END_Z - z), z, 0]).reverse();
  const line = [...bend([END_R, END_Z + 0.03, 0], [END_R, END_Z, 0], [END_R + dn[0] * turn, END_Z + dn[1] * turn, 0], 3), ...mid,
    ...bend([foot[0] - dn[0] * turn, foot[1] - dn[1] * turn, 0], [foot[0], foot[1], 0], [foot[0] - 0.05, zu, 0], 4)];
  const outerA = (z) => { if (z <= cuts[0][0]) return cuts[0][1]; let i = 0; while (i < cuts.length - 2 && z > cuts[i + 1][0]) i++; return mix(cuts[i][1], cuts[i + 1][1], clamp((z - cuts[i][0]) / (cuts[i + 1][0] - cuts[i][0] || 1), 0, 1)); };
  const slope = sheet(line.map(([r, z]) => span(outerA(z) - 0.0004, inner(r), 10).map(a => polar(r, a, z))), { uv: (p) => [22 * angleOf(p), p[2]], out: (p) => [p[0], p[1], -8] });

  // the inner face: its rounded edge over the top, round the tip and along the bottom, then the flat face itself
  const chain = [...prof.map(q => ({ r: q.r, z: q.z, d: q.d })), ...line.slice(2).map((p, i, a) => { const u = a[Math.max(0, i - 1)], v = a[Math.min(a.length - 1, i + 1)]; return { r: p[0], z: p[1], d: unit([v[0] - u[0], v[1] - u[1]]) }; }), ...span(S.footR, ROOT_LOW, 18).slice(1).map(r => ({ r, z: underAt(r), d: [-1, 0] }))];
  const edge = chain.map((q) => {
    const y = Math.sqrt(Math.max(0, q.r * q.r - x0 * x0)), inY = q.d[1] * q.r / y, inZ = -q.d[0], k = EASE_IN / Math.hypot(inY, inZ);
    const A = [x0, y, q.z], C = [IN_X, y + inY * k, q.z + inZ * k];
    return bend(A, [IN_X, y, q.z], C, 5);
  });
  const len = edge.map((e, i) => (i ? dist(e[0], edge[i - 1][0]) : 0)); let s = 0; const at = len.map(v => (s += v));
  const rim = sheet(edge, { uv: (p, i, j) => [at[i], j * 0.03], out: (p, i) => { const q = chain[i]; return [-1, -q.d[1] * 0.8, q.d[0] * 0.8]; } });
  const poly = edge.map(e => e[5]), yRoot = Math.sqrt(ROOT_R ** 2 - IN_X ** 2) - 0.08, root = [[IN_X, yRoot, poly[poly.length - 1][2]], [IN_X, yRoot, poly[0][2]]];
  const all = [...poly, ...root].filter((p, i, a) => !i || dist(p, a[i - 1]) > 1e-4);
  const faces = THREE.ShapeUtils.triangulateShape(all.map(p => new THREE.Vector2(p[1], p[2])), []), idx = [];
  for (const [a, b, c] of faces) { const A = all[a], B = all[b], C = all[c], x = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]); if (x < 0) idx.push(a, b, c); else idx.push(a, c, b); }
  // a face this flat would mirror one single thing: its normals fan out by a few degrees, as on a hand-polished face
  const nor = all.flatMap(p => unit([-1, (p[1] - 20.3) * 0.02, (p[2] - 1) * 0.02]));
  const face = geometry(all.flat(), nor, all.flatMap(p => [p[1] * TILE, p[2] * TILE]), idx);
  return { top, under, polished: [slope, rim, face] };
}

/** The case between the lugs at 12: the strips of top and underside there, and the plain satin wall behind the end link. */
function between() {
  const lap = 0.003, fan = (r, ray, n) => { const a0 = innerAt(r) - lap; return span(a0, Math.PI - a0, 44).map(a => ray(a, HUB_R - 0.05, r, n)); };
  const zt = topAt(ROOT_R), zu = underAt(ROOT_R), R = ROOT_R, a0 = innerAt(ROOT_LOW);
  const line = [...bend([ROOT_TOP, zt, 0], [R, zt, 0], [R, zt - 0.05, 0], 3), ...span(zt - 0.05, zu + ROOT_ROLL, 4).slice(1).map(z => [R, z, 0]), ...bend([R, zu + ROOT_ROLL, 0], [R, zu, 0], [ROOT_LOW, zu, 0], 6).slice(1)];
  const rows = span(a0, Math.PI - a0, 44).map(a => line.map(([r, z]) => polar(r, a, z)));
  return { top: topSheet(fan(ROOT_TOP, topRay, 1)), under: underSheet(fan(ROOT_LOW, underRay, 1)), wall: sheet(rows, { uv: (p) => [R * angleOf(p), p[2]], out: (p) => [p[0], p[1], 0.01] }) };
}

/** The slot for the crown: both guards' inner walls and the floor, one satin surface, with the bits of top and underside. */
function slot(up, low) {
  const R = 0.35, h = D.recessHalf, fl = D.recessU, chain = [];
  const uUp = uOf(up.list[up.list.length - 1].p), qLow = low.list[low.list.length - 1].p, uLow = uOf([qLow[0], -qLow[1]]);
  for (const u of span(uUp, fl + R, 14)) chain.push([u, h, 0, -1]);
  for (const [cx, cy] of arc(0, 0, 1, Math.PI / 2, Math.PI, 6, true)) chain.push([fl + R + R * cx, h - R + R * cy, -cx, -cy]);
  for (const v of span(h - R, -h + R, 16).slice(1)) chain.push([fl, v, 1, 0]);
  for (const [cx, cy] of arc(0, 0, 1, Math.PI, Math.PI * 1.5, 6, true)) chain.push([fl + R + R * cx, -h + R + R * cy, -cx, -cy]);
  for (const u of span(fl + R, uLow, 14).slice(1)) chain.push([u, -h, 0, 1]);
  const uE = 20.46;                       // where the brushed top's edge meets the wall
  const zE = topAt(Math.hypot(uE, h + WALL_EASE));
  let s = 0;
  const run = chain.map((c, i) => { if (i) s += Math.hypot(c[0] - chain[i - 1][0], c[1] - chain[i - 1][1]); return s; });
  const rows = chain.map(([u, v, nu, nv]) => {
    const at = (d, z) => inSlot(u - nu * d, v - nv * d, z), tip = v > 0 ? uUp : uLow;
    const zTip = (v > 0 ? up : low).list.at(-1).z2;
    const zt = u > uE && nu === 0 ? mix(zE, zTip, clamp((u - uE) / (tip - uE), 0, 1)) : topAt(Math.hypot(u - nu * WALL_EASE, v - nv * WALL_EASE));
    const zu = underAt(Math.hypot(u, v));
    return [...bend(at(WALL_EASE, zt), at(0, zt), at(0, zt - WALL_EASE), 4), ...span(zt - WALL_EASE, zu + 0.24, 6).slice(1).map(z => at(0, z)), ...bend(at(0, zu + 0.24), at(0, zu), at(0.2, zu), 6).slice(1)];
  });
  const wall = sheet(rows, { uv: (p, i) => [run[i], p[2]], out: (p, i) => { const c = chain[i]; return [...inSlot(c[2], c[3]), 0]; } });
  const patch = (c, u, ray, n) => span(-c - 0.002, c + 0.002, 12).map(a => ray(AX + a, HUB_R, u / Math.cos(a), n));
  const top = topSheet(patch(Math.atan2(h + WALL_EASE, fl - WALL_EASE), fl - WALL_EASE, topRay, 10)), under = underSheet(patch(Math.atan2(h + 0.2, fl - 0.2), fl - 0.2, underRay, 5));
  // the metal in the slot's two rounded corners, between the square cut above and the wall
  const fill = (k, d, make, z) => make(chain.slice(k, k + 7).map(([u, v, nu, nv]) => { const a = inSlot(fl - d, Math.sign(v) * (h + d)), b = inSlot(u - nu * d, v - nv * d); return span(0, 1, 2).map(t => { const x = mix(a[0], b[0], t), y = mix(a[1], b[1], t); return [x, y, z(Math.hypot(x, y))]; }); }));
  const fills = (d, make, z) => [14, 36].map(k => fill(k, d, make, z));      // where either corner starts in the chain
  return { wall, top: [top, ...fills(WALL_EASE, topSheet, topAt)], under: [under, ...fills(0.2, underSheet, underAt)] };
}

// ------------------------------------------------------------------------------------------- the spring bar's holes

/**
 * Cuts the hole for the spring bar into a flank: the squares about it are taken out of the sheet and the opening is filled
 * by a ring that runs from their outline to an eased round rim. Returns the ring, the bore and the bar's end inside it.
 */
function drill(S, sy) {
  const R = D.barHoleR, rim = R + 0.07, n = S.rows.length, m = S.rows[0].length, g = S.skin, P = S.rows;
  const N = (i, j) => { const k = i * m + j, a = g.attributes.normal; return [a.getX(k), a.getY(k), a.getZ(k)]; };
  const at = (f, i, j) => { const a = clamp(Math.floor(i), 0, n - 2), b = clamp(Math.floor(j), 0, m - 2), s = i - a, t = j - b; return lerp3(lerp3(f(a, b), f(a + 1, b), s), lerp3(f(a, b + 1), f(a + 1, b + 1), s), t); };
  const pos = (i, j) => P[i][j];
  const yh = sy * D.barY, away = (p) => Math.hypot(p[1] - yh, p[2] - D.barZ);
  let i0 = n, i1 = 0, j0 = m, j1 = 0, best = 9, c = null;
  for (let i = 0; i < n; i++) for (let j = FLANK_AT; j < m; j++) {
    const d = away(P[i][j]);
    if (d < best) { best = d; c = [i, j]; }
    if (d < rim + 0.1) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
  }
  i0--; i1++; j0--; j1++;
  const find = (y, z, from) => {              // where on the sheet a point (y, z) lies, by Newton's rule
    let [i, j] = from;
    for (let k = 0; k < 30; k++) {
      const p = at(pos, i, j), e = 1e-3, a = at(pos, i + e, j), b = at(pos, i, j + e);
      const A = (a[1] - p[1]) / e, B = (b[1] - p[1]) / e, C = (a[2] - p[2]) / e, E = (b[2] - p[2]) / e, det = A * E - B * C, u = y - p[1], v = z - p[2];
      i = clamp(i + clamp((E * u - B * v) / det, -1, 1), i0, i1); j = clamp(j + clamp((A * v - C * u) / det, -1, 1), j0, j1);
    }
    return [i, j];
  };
  const kept = [], ix = g.index.array;
  const out = (k) => { const i = Math.floor(k / m), j = k % m; return i >= i0 && i <= i1 && j >= j0 && j <= j1; };
  for (let k = 0; k < ix.length; k += 3) if (!(out(ix[k]) && out(ix[k + 1]) && out(ix[k + 2]))) kept.push(ix[k], ix[k + 1], ix[k + 2]);
  g.setIndex(kept);
  const loop = [];
  for (const i of span(i0, i1, (i1 - i0) * 2)) loop.push([i, j0]);
  for (const j of span(j0, j1, (j1 - j0) * 2).slice(1)) loop.push([i1, j]);
  for (const i of span(i1, i0, (i1 - i0) * 2).slice(1)) loop.push([i, j1]);
  for (const j of span(j1, j0, (j1 - j0) * 2).slice(1)) loop.push([i0, j]);
  const mid = find(yh, D.barZ, c), xh = at(pos, ...mid)[0];
  const ring = loop.map((b) => {
    const p = at(pos, ...b), a = Math.atan2(p[2] - D.barZ, p[1] - yh), e = [Math.cos(a), Math.sin(a)];
    const q = find(yh + rim * e[0], D.barZ + rim * e[1], mid), row = [], nor = [];
    for (const t of [0, 0.35, 0.7, 1]) { const i = mix(b[0], q[0], t), j = mix(b[1], q[1], t); row.push(at(pos, i, j)); nor.push(at(N, i, j)); }
    const s = row[3], ns = nor[3];
    for (const t of [0.25, 0.5, 0.75, 1]) {
      const w = t * Math.PI / 2, d = rim - 0.07 * Math.sin(w);
      row.push([s[0] - 0.07 * (1 - Math.cos(w)), yh + d * e[0], D.barZ + d * e[1]]);
      const f = Math.cos(w), h = Math.sin(w); nor.push([ns[0] * f, ns[1] * f - e[0] * h, ns[2] * f - e[1] * h]);
    }
    return { row, nor, e };
  });
  const plainUv = (p) => [p[1], p[2]];
  const collar = sheet(ring.map(r => r.row), { uv: plainUv, out: (p, i, j) => ring[i].nor[j], normal: (p, i, j) => ring[i].nor[j].slice() });
  const bore = sheet(ring.map(r => { const q = r.row[r.row.length - 1]; return [q, [xh - 0.75, q[1], q[2]]]; }), { uv: plainUv, out: (p, i) => [0, -ring[i].e[0], -ring[i].e[1]] });
  const bar = lathe([[[R - 0.06, 0], [R - 0.09, 0.05], [R - 0.2, 0.09], [0.0001, 0.12]]], { segs: 32 });
  bar.rotateY(Math.PI / 2); bar.translate(xh - 0.6, yh, D.barZ);
  return { collar, bore, bar };
}

// ------------------------------------------------------------------------------------------- the crown

/** One mesh, built along +Z from the watch's middle and turned to its place: the ridged barrel, the polished shoulder, the
 *  end face with its circular grain, and the short tube it runs in. */
function crown(M) {
  const R = D.crownR, u0 = D.crownU0, u1 = D.crownU1, u2 = D.crownU2, rE = D.crownEndR, n = D.crownFlutes, deep = 0.21;
  // each ridge is a round rod: the hollows between them are narrow
  const hollow = (phi) => { const w = 2 * ((((n * phi / TAU) % 1) + 1) % 1) - 1; return 1 - Math.sqrt(1 - 0.94 * w * w); };
  const barrel = lathe([[[2.6, u0], [3.0, u0], [R - 0.12, u0 + 0.14], [R - 0.03, u0 + 0.24], [R, u0 + 0.36], [R, u1 - 0.2], [R - 0.025, u1 - 0.11], [R - 0.09, u1 - 0.03], [R - 0.3, u1 + 0.14]]], {
    segs: n * 10, mod: (r, z, phi) => [Math.min(r, R - deep * hollow(phi)), z], shade: (r, z, phi) => 1 - 0.55 * hollow(phi) * smooth(3.05, 3.25, r),
  });
  const top = u2 - 0.07, shoulder = lathe([[[R - 0.235, u1 + 0.02], [R - 0.235, top - 0.42], ...arc(R - 0.235 - 0.42, top - 0.42, 0.42, 0, Math.PI * 0.42, 9).slice(1), [rE + 0.005, top - 0.012], [rE - 0.02, top - 0.05]]], { segs: 120 });
  const face = [];
  for (let i = 0; i <= 10; i++) { const r = (rE - 0.02) * (1 - i / 10) + 0.0001 * (i / 10); face.push([r, u2 - 0.1 * (r / rE) ** 2 - (i === 0 ? 0.03 : 0)]); }
  const end = lathe([face], { segs: 96 });
  const tube = lathe([[[1.35, D.recessU - 0.6], [1.35, u0 + 0.05]]], { segs: 40 });
  const parts = [barrel, shoulder, end, tube];
  for (const g of parts) if (!g.attributes.color) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  const g = mergeGeometries(parts, true);
  g.rotateY(Math.PI / 2); g.rotateZ(AX); g.translate(0, 0, D.crownZ);
  const m = new THREE.Mesh(g, [M.polishedAO, M.polished, M.satin, M.dark]);
  m.name = 'crown'; m.castShadow = m.receiveShadow = true;
  return m;
}

// ------------------------------------------------------------------------------------------- put together

export function buildCase({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const L = side(nine(), { twoEnded: true }), U = side(upper(), { slot: 'up' }), W = side(lower(), { slot: 'low' });
  const holes = [[L, 1, -1, 1], [L, -1, -1, 1], [U, 1, 1, 1], [W, 1, 1, -1]].map(([S, y, sx, sy]) => { const h = drill(S, y); for (const k in h) h[k] = mirrored(h[k], sx, sy); return h; });
  const place = (gs, sx, sy) => gs.map(g => mirrored(g, sx, sy));
  const lugs = [[L, -1, 1], [L, -1, -1], [U, 1, 1], [W, 1, -1]].map(([S, sx, sy]) => { const e = lugEnd(S); return { top: place([e.top], sx, sy), under: place([e.under], sx, sy), polished: place(e.polished, sx, sy) }; });
  const B = between(), C = slot(U, W);

  const ring = (r0, r1, ray, make) => make(Array.from({ length: 121 }, (_, i) => ray(TAU * i / 120 + 1e-6, r0, r1, 2)));
  const top = [...place(L.top, -1, 1), ...U.top, ...place(W.top, 1, -1), ...lugs.flatMap(l => l.top), B.top, mirrored(B.top, 1, -1), ...C.top, ring(15.2, HUB_R + 0.02, topRay, topSheet)];
  const polished = [...place([L.skin], -1, 1), U.skin, ...place([W.skin], 1, -1), ...lugs.flatMap(l => l.polished), ...holes.map(h => h.collar)];
  const under = [...lugs.flatMap(l => l.under), ...place(L.under, -1, 1), ...U.under, ...place(W.under, 1, -1), B.under, mirrored(B.under, 1, -1), ...C.under, ring(D.backR - 0.1, HUB_R + 0.02, underRay, underSheet)];
  // Inside: a stepped well, wide enough above the movement for the chapter ring (14.8 at z 5.5), so nothing shows through.
  const well = lathe([[[15.2, D.deckZ], [15.2, 4.3]], [[15.2, 4.3], [14.6, 4.3]], [[14.6, 4.3], [14.6, -1.2]], [[14.6, -1.2], [D.backR - 0.1, -1.2]], [[D.backR - 0.1, -1.2], [D.backR - 0.1, D.underZ]]], { segs: 160 });
  const add = (list, mat, name, cast = true) => {
    const g = mergeGeometries(list, false);
    if (!g) throw new Error(`${name}: the pieces do not merge`);
    const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; group.add(m); return m;
  };
  add(top, M.brushed, 'case top');
  const skin = add(polished, M.polished, 'case flanks');
  // The underside is one flat mirror: in the display case it showed a single dark patch of the room. It takes the soft lamps.
  const flat = M.polished.clone(); flat.roughness = 0.14; flat.userData = { ...flat.userData, sparkle: { room: 'soft' } };
  const base = add(under, flat, 'case underside');
  add([C.wall, B.wall, mirrored(B.wall, 1, -1)], M.satin, 'case walls');
  add([well, ...holes.map(h => h.bore)], F.shadow, 'case well', false);
  add(holes.map(h => h.bar), F.grain, 'case spring bars', false);
  group.add(crown(M));

  // Figures taken off the built points.
  let tris = 0; group.traverse(o => { if (o.isMesh) tris += o.geometry.index.count / 3; });
  const box = new THREE.Box3().setFromBufferAttribute(skin.geometry.attributes.position).union(new THREE.Box3().setFromBufferAttribute(base.geometry.attributes.position)), r2 = (v) => +v.toFixed(2);
  const figures = { nine: r2(-box.min.x), lugToLug: r2(box.max.y - box.min.y), lowest: r2(box.min.z), triangles: tris, edgeOff: 0 };
  for (const q of L.list) { const y = Math.abs(q.p[1]); if (y > 13 && y < 21) figures.edgeOff = Math.max(figures.edgeOff, r2(Math.abs(topAt(Math.hypot(...q.e)) - EDGE(y)))); }
  if (report) report.case = figures;
  const warn = (ok, text) => { if (!ok && report) report.warnings.push(`case: ${text}`); };
  warn(Math.abs(figures.nine - D.caseR) <= 0.03, `9 o'clock is ${figures.nine} from the middle, not ${D.caseR}`);
  warn(Math.abs(figures.lugToLug - 2 * D.lugTipY) <= 0.12, `the lugs are ${figures.lugToLug} tip to tip, not ${2 * D.lugTipY}`);
  warn(figures.edgeOff < 0.5, `the flank's edge lies ${figures.edgeOff} from where the side view has it`);
  warn(topAt(Math.hypot(IN_X, D.barY)) > D.barZ + 1.5, 'the spring bar is not inside the lug');
  return { group };
}
