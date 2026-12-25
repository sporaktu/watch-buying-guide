// The outlines and the surface tools of the plated case: case.js and bezel.js both build from them, so that they meet.
//
// NOT IN DIMS: the figures below were solved from Casio's three-quarter picture (ABL-100WE-1A.png, 26.4 px a mm) with its solved camera. An edge that
// shows on the left and on the right gives its height as well as its place. They agree to 0.05 between the upper and the lower half [R].
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE as TILE } from '../../kit/geo.js';
import { D, LINE, round4 } from './dims.js';

export const FOOT = { out: 0.77, z: 4.58 };   // NOT IN DIMS: the foot of the slope outside the bezel, this far outside LINE.bezel [R]. dims.js has z 5.25 [E]
export const GAP = 0.03;                      // [R] the fine dark line round it, a pixel or two
export const FALL = 0.9;                      // [R] the ledge and the guards' front are one slope: it falls this much a mm outwards from there
// NOT IN DIMS: where that slope breaks into the wall: ledge, step, guard. From 3 o'clock to the guard's pointed end [R], z 4.2 on the ledge and 3.9 on the guard.
const EDGE = [[18.33, -1], [18.33, 3.56, 0.12], [18.74, 3.86, 0.14], [18.75, 4.7, 2], [18.63, 7.5, 2], [18.48, 8.35, 0.7], [18.1, 9.05, 0.6], [17.1, 9.75, 0.6], [16.2, 10.36]];
// NOT IN DIMS: the wall's foot. The wall leans OUT towards it: Casio's front picture shows the dark wall on both sides at once (219 to 215.3 px and 680 to 684.2).
// The widest place, 37.9 over the guards, is here [M]. dims.js has the wall leaning in, to D.bodyLow.
// The lugs' foot from behind (casio-abl100-back.jpg, 17.6 px a mm, the mean of all four) is 12.25 at y 20;
// Casio's own picture allows 12.04 there on the left. This is the middle [E], good to 0.15.
const LOW = [[18.55, -1], [18.55, 3.34, 0.14], [18.95, 3.66, 0.16], [18.95, 4.6, 2], [18.85, 7.6, 2], [18.74, 8.4, 0.7], [18.4, 9.12, 0.6], [17.55, 9.9, 0.6], [17.14, 10.15, 0.15], [16.5, 11.42, 3],
  [13.9, 15.95, 1.5], [12.88, 18.2, 3], [12.14, 20, 3], [11.78, 20.8]];

/** x as a function of y along a line that rises all the way: [[x, y, r] ...], corners rounded. */
function along(line, steps = 6) {
  const out = [];
  line.forEach((p, i) => {
    const r = p[2], a = line[i - 1], b = line[i + 1];
    if (!r || !a || !b) return out.push([p[0], p[1]]);
    const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), t = Math.min(r, lu * 0.45, lv * 0.45);
    for (let k = 0; k <= steps; k++) { const f = k / steps, A = (1 - f) ** 2, B = f * f, C = 2 * f * (1 - f); out.push([0, 1].map(c => A * (p[c] - u[c] / lu * t) + C * p[c] + B * (p[c] + v[c] / lv * t))); }
  });
  return table(out);
}
/** Reads x at y from points [x, y] whose y rises; straight on beyond both ends. */
function table(p) {
  return (y) => { let i = 1; while (i < p.length - 1 && p[i][1] < y) i++; const [a, b] = [p[i - 1], p[i]]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); };
}
export const edgeX = along(EDGE), lowX = along(LOW);

const [A, B] = [D.stripA, D.stripB], C = [11.15, D.stripC[1]];   // NOT IN DIMS: dims.js has 11.07 for the lug's end; 0.08 wider on both sides of the same picture [R]
/** Half the width of the strips at y. */
export const stripX = (y) => (y <= B[1] ? A[0] + (B[0] - A[0]) * (y - A[1]) / (B[1] - A[1]) : B[0] + (C[0] - B[0]) * (y - B[1]) / (C[1] - B[1]));

// The bezel's side: LINE.bezel's many small corners between 3 o'clock and the slant made one smooth curve; the slant runs straight on through its corner.
const side = LINE.bezel.slice(0, -1), rough = table([[side[1][0], -side[1][1]], ...side]);
const mean = (f, w) => (y) => { let s = 0; for (let k = -8; k <= 8; k++) s += f(y + w * k / 8); return s / 17; };
export const bezelX = mean(mean(rough, 0.9), 0.6);
/** The point of the bezel's outer edge at y and the direction outwards there. */
export const bezelAt = (y) => { const s = (bezelX(y + 0.01) - bezelX(y - 0.01)) / 0.02, l = Math.hypot(1, s); return { p: [bezelX(y), y], n: [1 / l, -s / l] }; };
/** The slope's foot, moved `d` outwards. */
export const footLine = (d = 0) => { const pts = []; for (let y = -2; y <= 19; y += 0.1) { const { p, n } = bezelAt(y); pts.push([p[0] + n[0] * (FOOT.out + d), y + n[1] * (FOOT.out + d)]); } return table(pts); };

/** The glass's edge from 3 o'clock to 12, smooth: [{ p, n }], n outwards. */
export function glassQuarter() {
  const all = round4(LINE.glass, 3), k = all.findIndex(p => p[0] < 1e-6), q = all.slice(0, k + 1);
  const way = q.map((p, i) => { const a = i ? q[i - 1] : [q[1][0], -q[1][1]], b = i < k ? q[i + 1] : [-q[k - 1][0], q[k - 1][1]]; return Math.atan2(a[0] - b[0], b[1] - a[1]); });
  return q.map((p, i) => { const t = i === 0 ? 0 : i === k ? Math.PI / 2 : (way[i - 1] + way[i] * 2 + way[i + 1]) / 4; return { p, n: [Math.cos(t), Math.sin(t)] }; });
}

// ---- surfaces
export const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
export const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The true round of radius r at the corner P between A and B: n + 1 points from one tangent to the other, always as many. share: how much of A to P it may take. */
export function round(A, P, B, r, n, share = 0.45) {
  const u = unit(sub(P, A)), v = unit(sub(B, P)), c = Math.max(-1, Math.min(1, dot(u, v))), turn = Math.max(1e-3, Math.acos(c)), room = Math.min(share * Math.hypot(...sub(P, A)), 0.45 * Math.hypot(...sub(B, P)));
  const d = Math.min(r * Math.tan(turn / 2), room), R = d / Math.tan(turn / 2), a = add(P, u, -d), bend = unit(add(v, u, -c)), out = [];
  for (let k = 0; k <= n; k++) { const t = turn * k / n; out.push(turn < 2e-3 ? add(P, u, d * (2 * k / n - 1)) : add(add(a, u, R * Math.sin(t)), bend, R * (1 - Math.cos(t)))); }
  return out;
}
/**
 * A surface from a grid of points P[i][j]. out: roughly where it faces at its middle. uv(p, i, j) in mm (the kit's BRUSH_TILE is taken out here).
 * nor(i, j, n): replaces a normal. shade(p, i, j): a gray 0..1 for the *AO materials. skip(i, j): leaves a cell out.
 */
export function skin(P, out, { uv = (p) => [p[1], p[0]], nor = null, shade = null, skip = null } = {}) {
  const I = P.length, J = P[0].length, pos = [], N = [], U = [], col = [], idx = [];
  const at = (i, j) => P[Math.max(0, Math.min(I - 1, i))][Math.max(0, Math.min(J - 1, j))];
  const raw = (i, j) => {
    let a = sub(at(i + 1, j), at(i - 1, j)), b = sub(at(i, j + 1), at(i, j - 1));
    for (let k = 1; Math.hypot(...a) < 1e-7 && k < J; k++) a = sub(at(i + 1, j < J / 2 ? j + k : j - k), at(i - 1, j < J / 2 ? j + k : j - k));     // where the grid closes to a point its neighbor row lends the direction
    for (let k = 1; Math.hypot(...b) < 1e-7 && k < I; k++) b = sub(at(i < I / 2 ? i + k : i - k, j + 1), at(i < I / 2 ? i + k : i - k, j - 1));
    return unit(cross(a, b));
  };
  const s = dot(raw(I >> 1, J >> 1), out) < 0 ? -1 : 1;
  for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) {
    let n = raw(i, j).map(v => v * s); if (nor) n = nor(i, j, n) || n;
    const p = P[i][j]; pos.push(...p); N.push(...n); U.push(...uv(p, i, j).map(v => v / TILE)); if (shade) { const c = shade(p, i, j); col.push(c, c, c); }
  }
  for (let i = 0; i < I - 1; i++) for (let j = 0; j < J - 1; j++) {
    if (skip && skip(i, j)) continue;
    const a = i * J + j, b = a + J, c = b + 1, d = a + 1;
    if (s > 0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
  }
  return geometry(pos, N, U, idx, shade ? col : null);
}
export function geometry(pos, N, U, idx, col) {
  const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
  g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('uv', f(U, 2)); if (col) g.setAttribute('color', f(col, 3)); g.setIndex(idx);
  return g;
}
/** A flat or nearly flat face with straight or curved sides: outline and holes as [x, y] seen from +Z, put in place by at([x, y]) -> [x, y, z]. n: its normal, or a function of the point; bend({ x, y }): the normal from the outline's own coordinates. */
export function sheet(outline, at, n, { holes = [], shade = null, bend = null, uv = (p) => [p[1], p[0]] } = {}) {
  const v = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), rim = v(outline), inner = holes.map(v);
  if (THREE.ShapeUtils.area(rim) < 0) rim.reverse();
  inner.forEach(h => { if (THREE.ShapeUtils.area(h) > 0) h.reverse(); });   // a hole that runs the same way as the outline is dropped without a word
  const faces = THREE.ShapeUtils.triangulateShape(rim, inner), flat = [...rim, ...inner.flat()], pts = flat.map(q => at([q.x, q.y])), pos = [], N = [], U = [], col = [], idx = [];
  for (const p of pts) { pos.push(...p); N.push(...unit(bend ? bend(flat[pos.length / 3 - 1]) : typeof n === 'function' ? n(p) : n)); U.push(...uv(p).map(w => w / TILE)); if (shade) { const c = shade(p); col.push(c, c, c); } }
  for (const [a, b, c] of faces) { const w = cross(sub(pts[b], pts[a]), sub(pts[c], pts[a])), m = [N[a * 3], N[a * 3 + 1], N[a * 3 + 2]]; if (dot(w, m) > 0) idx.push(a, b, c); else idx.push(a, c, b); }
  return geometry(pos, N, U, idx, shade ? col : null);
}
/** The same piece mirrored: sx, sy are 1 or -1. */
export function mirrored(g, sx, sy) {
  const h = g.clone(), P = h.attributes.position, N = h.attributes.normal;
  for (let i = 0; i < P.count; i++) { P.setXYZ(i, P.getX(i) * sx, P.getY(i) * sy, P.getZ(i)); N.setXYZ(i, N.getX(i) * sx, N.getY(i) * sy, N.getZ(i)); }
  if (sx * sy < 0) { const x = h.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } }
  return h;
}
export const all4 = (g) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => mirrored(g, x, y));
export const ends = (g) => [g, mirrored(g, 1, -1)];

// ---- the two strips at 12 and at 6: s mm down the slope from the groove's middle (below zero: the lined strip), n mm out of the face
const T_UP = Math.atan2(D.bezelZ - D.grooveZ, B[1] - A[1]), T_LOW = Math.atan2(D.grooveZ - D.lugZ, C[1] - B[1]);
export const LONG = { up: Math.hypot(B[1] - A[1], D.bezelZ - D.grooveZ), low: Math.hypot(C[1] - B[1], D.grooveZ - D.lugZ) };
const CROWN = { up: 0.03, low: 0.045 };       // [E] so that a flat face shows a run of tones
const bulge = (s) => { const [L, h] = s < 0 ? [LONG.up, CROWN.up] : [LONG.low, CROWN.low], u = Math.min(1, Math.abs(s) / L); return 4 * h * u * (1 - u); };
/** [y, z] of a point of the strips. */
export const onStrip = (s, n = 0) => { const t = s < 0 ? T_UP : T_LOW, m = n + bulge(s); return [B[1] + s * Math.cos(t) + m * Math.sin(t), D.grooveZ - s * Math.sin(t) + m * Math.cos(t)]; };
/** The strips' height at y, crown and all. */
export const stripTop = (y) => { const t = y < B[1] ? T_UP : T_LOW; let s = (y - B[1]) / Math.cos(t); for (let i = 0; i < 4; i++) s += (y - onStrip(s)[0]) / Math.cos(t); return onStrip(s)[1]; };
export const EASE = 0.1;                      // [R] the strips' bright side edge begins this far in

/** The faces that look out of the dial or up and down, not to the sides, are bent a very little to the sides, 0.6 degrees a mm. A true flat mirror shows one tone from end to end; in Casio's
 *  pictures the flat bezel falls from white at the left to a dark gray at the right (chrome: 209 to 95 below the glass, 255 to 149 above it) [R].
 *  Only the normals lean; no face moves. */
export function leaned(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) {
    const v = [n.getX(i), n.getY(i), n.getZ(i)], w = unit([v[0] + p.getX(i) * 0.0105 * smooth(0.25, 0.6, v[2]) * (1 - smooth(0.08, 0.3, Math.abs(v[0]))), v[1], v[2]]);
    n.setXYZ(i, ...w);
  }
  n.needsUpdate = true;
  return g;
}
