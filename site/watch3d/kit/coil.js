// A sprung coil: a bracelet without a clasp, wound round the wrist like a spring, each turn beside the one before it.
//
// Such a band is drawn once, flat, and then bent along a path. On the flat band a corner is (u, s, v):
//   u   across it, towards the elbow; 0 is its middle line
//   s   along it, from the end that is fixed to the watch
//   v   out from the wrist; 0 is half its thickness up
// A path says where the middle line runs and how the band stands on it. There are two:
//   freePath   the coil by itself, a round spring, as it stands off the wrist
//   wornPath   the same length of band laid round an arm: it leaves the watch as it is fixed, comes down on the skin and
//              follows it, wherever the arm widens
// Every turn's place along the arm goes by its angle round the wrist (`lead`), so the turns keep clear of the watch and of
// each other on every size of wrist. A larger wrist is covered by fewer turns; the band is never drawn out.
//
// A mesh made by coilMesh() carries userData.coil, and the wrist view (wrist.js) lays it with wornPath(). The watch's own
// axes hold throughout: x towards the hand, y towards 12, z out of the dial. Angles go from +y towards +z, in degrees.
import * as THREE from '../vendor/three.module.js';
import { through } from './through.js';

const D = Math.PI / 180, STEP = 1.5, { hypot, cos, sin, atan2, min, max, abs, exp } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** A band, from its measures:
 *    length   of its middle line, mm
 *    width    [[s, mm], ...], thick [[s, mm], ...]
 *    start    { at: [x, y, z], away: [y, z] }  where its middle line leaves the watch, and which way
 *    centre   [y, z] of the free spring, round its radius there (middle line), and within how many degrees it is reached
 *    lead     [[degrees, x], ...]  how far along the arm the middle line is at each angle; the first is the start */
export function makeBand({ length, width, thick, start, centre, round, within, lead }) {
  return { length, start, centre, round, within, widthAt: through(width), thickAt: through(thick), leadAt: through(lead, true), first: lead[0][0], last: lead[lead.length - 1][0] };
}

/** The path itself from its points one STEP apart: { x, y, z, a (angle), lean (rise across it, mm per mm) }. */
function pathOf(band, points) {
  const n = points.length, at = new Float64Array(n), P = points.map((p) => [p.x, p.y, p.z]);
  for (let i = 1; i < n; i++) at[i] = at[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]);
  const frames = points.map((p, i) => {
    const q = P[max(0, i - 1)], r = P[min(n - 1, i + 1)]; let t = [r[0] - q[0], r[1] - q[1], r[2] - q[2]];
    if (i === 0) t = [0, ...band.start.away];
    let l = hypot(...t); t = t.map((c) => c / l);
    // across it, on the surface it lies on: towards the elbow, and as much further out as that surface rises
    const c = cos(p.a * D), s = sin(p.a * D), w = [-1, -p.lean * c, -p.lean * s];
    let o = [w[1] * t[2] - w[2] * t[1], w[2] * t[0] - w[0] * t[2], w[0] * t[1] - w[1] * t[0]]; l = hypot(...o); o = o.map((v) => v / l);
    return { t, o, u: [t[1] * o[2] - t[2] * o[1], t[2] * o[0] - t[0] * o[2], t[0] * o[1] - t[1] * o[0]] };
  });
  // the same half a millimetre apart, so that a corner finds its place at once
  const CELL = 0.5, total = at[n - 1], m = Math.floor(min(total, band.length + 12) / CELL) + 1, K = 9, F = new Float64Array(m * K), angle = new Float64Array(m);
  for (let k = 0, i = 0; k < m; k++) {
    const s = k * CELL; while (i < n - 2 && at[i + 1] < s) i++;
    const h = at[i + 1] - at[i], f = (s - at[i]) / h, a = frames[i], b = frames[i + 1], g = f * f * (3 - 2 * f), e = h * f * (1 - f) * (1 - f), q = h * f * f * (f - 1);
    for (let j = 0; j < 3; j++) {
      F[k * K + j] = P[i][j] * (1 - g) + P[i + 1][j] * g + e * a.t[j] + q * b.t[j];
      F[k * K + 3 + j] = a.u[j] + (b.u[j] - a.u[j]) * f; F[k * K + 6 + j] = a.o[j] + (b.o[j] - a.o[j]) * f;
    }
    angle[k] = points[i].a + (points[i + 1].a - points[i].a) * f;
  }
  const v = new Float64Array(K), w = new Float64Array(K);
  /** Where the corner (u, s, v) of the flat band comes, and which way its normal turns: written into out, [x, y, z, nx, ny, nz]. */
  const put = (u, s, h, nu, ns, nv, out) => {
    const q = clamp(s / CELL, 0, m - 1.001), k = Math.floor(q), f = q - k, past = s - q * CELL;
    for (let j = 0; j < K; j++) { const a = F[k * K + j], b = F[(k + 1) * K + j]; v[j] = a + (b - a) * f; w[j] = (b - a) / CELL; }
    // how the place moves with s: the band is longer on its outside than on its inside
    const dx = w[0] + u * w[3] + h * w[6], dy = w[1] + u * w[4] + h * w[7], dz = w[2] + u * w[5] + h * w[8];
    out[0] = v[0] + u * v[3] + h * v[6] + past * w[0]; out[1] = v[1] + u * v[4] + h * v[7] + past * w[1]; out[2] = v[2] + u * v[5] + h * v[8] + past * w[2];
    if (nu === undefined) return out;
    const U0 = v[3], U1 = v[4], U2 = v[5], O0 = v[6], O1 = v[7], O2 = v[8];
    const x = nu * (dy * O2 - dz * O1) + ns * (O1 * U2 - O2 * U1) + nv * (U1 * dz - U2 * dy);
    const y = nu * (dz * O0 - dx * O2) + ns * (O2 * U0 - O0 * U2) + nv * (U2 * dx - U0 * dz);
    const z = nu * (dx * O1 - dy * O0) + ns * (O0 * U1 - O1 * U0) + nv * (U0 * dy - U1 * dx);
    const l = hypot(x, y, z) || 1; out[3] = x / l; out[4] = y / l; out[5] = z / l; return out;
  };
  return { put, total, angleAt: (s) => angle[clamp(Math.round(s / CELL), 0, m - 1)] };
}

/** Points round the wrist from the radius of the middle line at each step. */
const polar = (centre, a, r) => [centre[0] + r * cos(a * D), centre[1] + r * sin(a * D)];

/** The coil by itself. open: how far, mm, the turns are drawn aside from the watch, as one opens it by hand. */
export function freePath(band, { open = 0 } = {}) {
  const { start, centre, round, within, first } = band, points = [];
  const r0 = hypot(start.at[1] - centre[0], start.at[2] - centre[1]), a0 = atan2(start.at[2] - centre[1], start.at[1] - centre[0]) / D;
  for (let i = 0, s = 0; s < band.length + 14; i++) {
    const a = a0 + i * STEP, t = clamp((a - a0) / within, 0, 1), r = round - (round - r0) * (1 - t) * (1 - t), [y, z] = polar(centre, a, r);
    points.push({ a, x: band.leadAt(a - a0 + first) - open * ease((a - a0 - 10) / 110), y, z, lean: 0 });
    const p = points[i - 1], q = points[i]; if (p) s += hypot(q.x - p.x, q.y - p.y, q.z - p.z);
  }
  return pathOf(band, points);
}

/** The coil on an arm. skin(x, y, z): how far that place is outside the skin, mm (inside it, below 0). mid: the height of the
 *  arm's middle. press: how deep the band lies in the skin; most: how deep any of it may. */
export function wornPath(band, { skin, mid, press = 0.05, most = 0.2 }) {
  const { start, first } = band, centre = [0, mid], a0 = atan2(start.at[2] - mid, start.at[1]) / D, r0 = hypot(start.at[1], start.at[2] - mid);
  // the skin from the arm's middle, that way: found by halving
  const out = (x, a, near) => { const c = cos(a * D), s = sin(a * D); let lo = near ? near - 4 : 4, hi = near ? near + 4 : 90; if (near && (skin(x, lo * c, mid + lo * s) > 0 || skin(x, hi * c, mid + hi * s) < 0)) { lo = 4; hi = 90; } for (let i = 0; i < (near ? 9 : 14); i++) { const m = (lo + hi) / 2; if (skin(x, m * c, mid + m * s) < 0) lo = m; else hi = m; } return (lo + hi) / 2; };
  // Angles count from the start of the free spring; an arm's middle lies elsewhere, so they are brought together again on top
  // of the wrist, where the band first comes past the watch.
  const TOP = 450, turnOf = (a) => (a < TOP ? first + (a - a0) * (TOP - first) / (TOP - a0) : a);
  const free = freePath(band), P = [], N = [-1, -0.5, 0, 0.5, 1];
  for (let i = 0, s = 0, last = 0, q = 0; s < band.length + 14; i++) {
    const a = a0 + i * STEP, turn = turnOf(a), w = band.widthAt(s) / 2, h = band.thickAt(s) / 2;
    // on a small wrist the band has narrowed less by the time it comes past the watch: that much further off it stays
    while (q < band.length && free.angleAt(q) - free.angleAt(0) + first < turn) q += 0.5;
    const wide = max(0, w - band.widthAt(q) / 2) * ease((turn - first - 200) / 80);
    const x = band.leadAt(turn) - wide, r = N.map((u) => (last = out(x - u * w * 0.94, a, last)));
    // the straight line that rests on the highest of the skin across the band
    let lean = (r[4] - r[0]) / (2 * w * 0.94), base = -Infinity; lean = clamp(lean, -0.35, 0.35);
    r.forEach((q, j) => { base = max(base, q - lean * N[j] * w * 0.94); });
    P.push({ a, x, w, h, lean, base: base - press });
    s += (base + h) * STEP * D;
  }
  const smooth = (v, wide) => v.map((_, i) => { let sum = 0, all = 0; for (let j = -3 * wide; j <= 3 * wide; j++) { const q = clamp(i + j, 0, v.length - 1), g = exp(-j * j / (2 * wide * wide)); sum += v[q] * g; all += g; } return sum / all; });
  const base = smooth(P.map((p) => p.base), 3), lean = smooth(P.map((p) => p.lean), 5);
  // It leaves the watch as it is fixed there, and is down on the skin within this many degrees.
  const DOWN = 62, [ty, tz] = start.away, c0 = cos(a0 * D), s0 = sin(a0 * D), grows = r0 * (ty * c0 + tz * s0) / (tz * c0 - ty * s0);      // mm a radian
  const g0 = r0 - base[0] - P[0].h, g1 = (grows - (base[1] - base[0]) / (STEP * D)) * DOWN * D;
  const over = P.map((p, i) => { const t = i * STEP / DOWN; if (t >= 1) return 0; const g = g0 * (1 + 2 * t) * (1 - t) * (1 - t) + g1 * t * (1 - t) * (1 - t); return i ? max(0, g) : g; }), soft = smooth(over, 2);
  const lift = P.map((p, i) => base[i] + (i < 4 ? over[i] + (soft[i] - over[i]) * i / 4 : soft[i]));
  let path; const v = [0, 0, 0, 0, 0, 0];
  for (let pass = 0; ; pass++) {
    path = pathOf(band, P.map((p, i) => { const [y, z] = polar(centre, p.a, i ? lift[i] + p.h : r0); return { a: p.a, x: i ? p.x : start.at[0], y, z, lean: lean[i] * ease(i * STEP / DOWN) }; }));
    if (pass === 5) break;
    // where any of it would still lie too deep it is lifted, and evenly back down to either side
    const need = new Float64Array(P.length); let worst = 0;
    for (let s = 1.5; s < band.length; s += 1) { const w = band.widthAt(s) / 2, h = band.thickAt(s) / 2; for (const u of N) { path.put(u * w * 0.92, s, -h, undefined, 0, 0, v); const deep = -skin(v[0], v[1], v[2]) - most; if (deep > 0) { worst = max(worst, deep); const i = Math.round((path.angleAt(s) - a0) / STEP); for (let j = -12; j <= 12; j++) if (need[i + j] !== undefined && i + j > 0) need[i + j] = max(need[i + j], deep * 1.05 * (0.5 + 0.5 * cos(j / 13 * Math.PI))); } } }
    if (worst < 0.01) break;
    need.forEach((q, i) => { lift[i] += q; });
  }
  return path;
}

/** The flat shape bent along a path: a new shape, with the index and everything else that `like` carries (the flat shape itself, or the
 *  bent one it takes the place of, on which others may have put marks of their own). */
export function bend(flat, path, like = flat) {
  const g = new THREE.BufferGeometry(), p = flat.getAttribute('position'), n = flat.getAttribute('normal'), P = new Float32Array(3 * p.count), Q = new Float32Array(3 * p.count), o = [0, 0, 0, 0, 0, 0];
  for (let i = 0, k = 0; i < p.count; i++, k += 3) { path.put(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), o); P[k] = o[0]; P[k + 1] = o[1]; P[k + 2] = o[2]; Q[k] = o[3]; Q[k + 1] = o[4]; Q[k + 2] = o[5]; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3));
  for (const name of Object.keys(like.attributes)) if (name !== 'position' && name !== 'normal') g.setAttribute(name, like.getAttribute(name).clone());
  if (flat.index) g.setIndex(flat.index.clone());
  return g;
}

/** A piece of the band as a mesh, in the coil's free form. The flat shape is kept with it, for the wrist. */
export function coilMesh(flat, band, material, name) {
  const mesh = new THREE.Mesh(bend(flat, band.rest || (band.rest = freePath(band))), material);
  mesh.name = name; mesh.userData.coil = { flat, band }; return mesh;
}

/** The meshes of a watch that are pieces of a coil. Empty for every other watch. */
export function coilsOf(group) { const list = []; group.traverse((o) => { if (o.isMesh && o.userData.coil) list.push(o); }); return list; }

/** The coil of a watch laid along another path: `along(band)` makes it. Returns [{ o, was }], the shapes to put back. */
export function relay(meshes, along) {
  const paths = new Map(), list = [];
  for (const o of meshes) {
    const { flat, band } = o.userData.coil; if (!paths.has(band)) paths.set(band, along(band));
    list.push({ o, was: o.geometry }); o.geometry = bend(flat, paths.get(band), o.geometry);
  }
  return list;
}
