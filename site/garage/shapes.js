// Small shapes a vehicle is full of and a watch is not: rounded boxes, bent tubes, moulded strips, bolts, plates on a slant.
// Millimetres; normals are worked out, not averaged from the triangles.
import * as THREE from '../watch3d/vendor/three.module.js';
import { roundPoly, polyArea, merge } from '../watch3d/kit/geo.js';
import { detail, fewer } from './detail.js';

export function geometry(pos, nor, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** A box w (x) by h (y) by d (z), centred, every edge rounded to r. `n` steps round each edge. */
export function roundBox(w, h, d, r = 4, n = 3) {
  n = fewer(n);
  r = Math.min(r, w / 2, h / 2, d / 2);
  const pos = [], nor = [], uv = [], idx = [], H = [w / 2 - r, h / 2 - r, d / 2 - r];
  // at the lightest level a rounded edge is one strip that shades from one face over to the next: six faces, twelve strips, eight corners
  if (n === 1 && detail.k < 0.5) {
    const at = (c, f) => 3 * c + f, tri = (...t) => { const [p, q, o] = t.map(i => pos.slice(3 * i, 3 * i + 3)), a = q.map((x, k) => x - p[k]), b = o.map((x, k) => x - p[k]), out = p.map((x, k) => x + q[k] + o[k]); idx.push(...((a[1] * b[2] - a[2] * b[1]) * out[0] + (a[2] * b[0] - a[0] * b[2]) * out[1] + (a[0] * b[1] - a[1] * b[0]) * out[2] < 0 ? [t[0], t[2], t[1]] : t)); };
    for (let c = 0; c < 8; c++) for (let f = 0; f < 3; f++) { const q = [0, 1, 2].map(k => (c >> k & 1 ? 1 : -1) * (H[k] + (k === f ? r : 0))); pos.push(...q); nor.push(...[0, 1, 2].map(k => (k === f ? (c >> k & 1 ? 1 : -1) : 0))); uv.push(q[(f + 1) % 3], q[(f + 2) % 3]); }
    const quad = (a, b, c, e) => { tri(a, b, c); tri(a, c, e); };
    for (let f = 0; f < 3; f++) { const g = (f + 1) % 3, h = (f + 2) % 3, G = 1 << g, K = 1 << h, F = 1 << f; for (const s of [0, F]) quad(at(s, f), at(s + G, f), at(s + G + K, f), at(s + K, f)); for (const u of [0, G]) for (const v of [0, K]) quad(at(u + v, g), at(u + v + F, g), at(u + v + F, h), at(u + v, h)); }
    for (let c = 0; c < 8; c++) tri(at(c, 0), at(c, 1), at(c, 2));
    return geometry(pos, nor, uv, idx);
  }
  const line = []; for (let i = 0; i <= n; i++) line.push([-1, -Math.tan(Math.PI / 4 * (1 - i / n))]); for (let i = 0; i <= n; i++) line.push([1, Math.tan(Math.PI / 4 * i / n)]);
  for (let f = 0; f < 6; f++) {
    const a = f >> 1, b = (a + 1) % 3, c = (a + 2) % 3, s = f & 1 ? 1 : -1, base = pos.length / 3, m = line.length;
    for (const [sb, tb] of line) for (const [sc, tc] of line) {
      const v = [0, 0, 0]; v[a] = s; v[b] = tb; v[c] = tc; const l = Math.hypot(...v), q = [0, 0, 0]; q[a] = s * H[a]; q[b] = sb * H[b]; q[c] = sc * H[c];
      for (let k = 0; k < 3; k++) { pos.push(q[k] + v[k] / l * r); nor.push(v[k] / l); }
      uv.push(q[b] + v[b] / l * r, q[c] + v[c] / l * r);
    }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < m - 1; j++) { const p = base + i * m + j, A = [p, p + m, p + m + 1, p, p + m + 1, p + 1]; if (s < 0) idx.push(A[0], A[2], A[1], A[3], A[5], A[4]); else idx.push(...A); }
  }
  return geometry(pos, nor, uv, idx);
}

/** Smooth path through 3D points: straight runs joined by arcs of radius r, as tube is bent. */
export function bend(pts, r = 40, steps = 8) {
  steps = fewer(steps, 3);
  const V = pts.map(p => new THREE.Vector3(...p)), out = [V[0].clone()];
  for (let i = 1; i < V.length - 1; i++) {
    const p = V[i], a = V[i - 1].clone().sub(p), b = V[i + 1].clone().sub(p), la = a.length(), lb = b.length(); a.normalize(); b.normalize();
    const half = Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) / 2; if (Math.abs(half - Math.PI / 2) < 1e-3) { out.push(p.clone()); continue; }
    const rr = pts[i][3] ?? r, d = Math.min(rr / Math.tan(half), la * 0.48, lb * 0.48), p0 = p.clone().addScaledVector(a, d), p1 = p.clone().addScaledVector(b, d), R = d * Math.tan(half);
    const c = p.clone().addScaledVector(a.clone().add(b).normalize(), R / Math.sin(half)), u = p0.clone().sub(c), w = p1.clone().sub(c), ang = u.angleTo(w);
    for (let k = 0; k <= steps; k++) { const t = k / steps, s = Math.sin(ang) || 1; out.push(c.clone().addScaledVector(u, Math.sin((1 - t) * ang) / s).addScaledVector(w, Math.sin(t * ang) / s)); }
  }
  out.push(V[V.length - 1].clone());
  return out;
}

/** A closed cross-section [[a, b], ...] (anticlockwise) carried along a path of Vector3; `up` fixes its b direction. */
export function sweep(section, path, { up = [0, 1, 0], caps = true, closed = false, smooth = 0.6, scale = null } = {}) {
  let S = section.map(p => [p[0], p[1]]); if (polyArea(S) < 0) S = S.reverse();
  const n = S.length, m = path.length, pos = [], nor = [], uv = [], idx = [], U = new THREE.Vector3(...up);
  // corner normals are split where the section turns sharply
  const prof = [];
  for (let i = 0; i < n; i++) {
    const a = S[(i + n - 1) % n], p = S[i], b = S[(i + 1) % n], n1 = [p[1] - a[1], a[0] - p[0]], n2 = [b[1] - p[1], p[0] - b[0]], l1 = Math.hypot(...n1) || 1, l2 = Math.hypot(...n2) || 1;
    n1[0] /= l1; n1[1] /= l1; n2[0] /= l2; n2[1] /= l2;
    if (n1[0] * n2[0] + n1[1] * n2[1] > smooth) { const l = Math.hypot(n1[0] + n2[0], n1[1] + n2[1]); prof.push([p, [(n1[0] + n2[0]) / l, (n1[1] + n2[1]) / l], false]); }
    else { prof.push([p, n1, true]); prof.push([p, n2, false]); }
  }
  const q = prof.length, F = [];
  for (let i = 0; i < m; i++) {
    const t = (closed ? path[(i + 1) % m].clone().sub(path[(i + m - 1) % m]) : path[Math.min(m - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)])).normalize();
    const x = U.clone().cross(t).normalize(), y = t.clone().cross(x); F.push([x, y, t]);
    // stretch at bends so that the tube keeps its thickness
    const k = scale ? scale(i / (m - 1)) : 1;
    prof.forEach(([p, w], j) => { const v = path[i].clone().addScaledVector(x, p[0] * k).addScaledVector(y, p[1] * k), N = x.clone().multiplyScalar(w[0]).addScaledVector(y, w[1]); pos.push(v.x, v.y, v.z); nor.push(N.x, N.y, N.z); uv.push(j, i); });
  }
  for (let i = 0; i < (closed ? m : m - 1); i++) for (let j = 0; j < q; j++) { if (prof[j][2]) continue; const a = i * q + j, b = i * q + (j + 1) % q, c = ((i + 1) % m) * q + j, d = ((i + 1) % m) * q + (j + 1) % q; idx.push(a, b, d, a, d, c); }
  if (caps && !closed) for (const e of [0, m - 1]) {
    const [x, y, t] = F[e], s = e ? 1 : -1, base = pos.length / 3, tri = THREE.ShapeUtils.triangulateShape(S.map(p => new THREE.Vector2(...p)), []), k = scale ? scale(e / (m - 1)) : 1;
    for (const p of S) { const v = path[e].clone().addScaledVector(x, p[0] * k).addScaledVector(y, p[1] * k); pos.push(v.x, v.y, v.z); nor.push(t.x * s, t.y * s, t.z * s); uv.push(...p); }
    for (const [a, b, c] of tri) { const pa = S[a], pb = S[b], pc = S[c], ccw = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]) > 0; if (ccw === (s > 0)) idx.push(base + a, base + b, base + c); else idx.push(base + a, base + c, base + b); }
  }
  return geometry(pos, nor, uv, idx);
}
const ring = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * 2 * Math.PI), r * Math.sin(i / n * 2 * Math.PI)]);
export const tube = (pts, radius, { r = 40, n = 14, up = [0, 1, 0], steps = 8, caps = true } = {}) => sweep(ring(radius, fewer(n, 6)), bend(pts, r, steps), { up, caps, smooth: -1 });

/** Plates whose face came out with a hole too few or too many: [mm2 off, mm2 wanted]; the checks read it. */
export const UNFILLED = [];
/** A plate: an outline [[x, y, r?], ...] raised from z = 0 to `t`, its top edge rounded by `e`. Holes go right through. */
export function plate(outline, t, { e = 1.5, corner = 3, holes = [], n = 3, steps = 5, back = false, note = null } = {}) {
  n = fewer(n); steps = fewer(steps, 2);
  const pos = [], nor = [], uv = [], idx = [], loops = [outline, ...holes].map((o, i) => { let p = roundPoly(i ? o : o.map(([x, y, r = corner]) => [x, y, r < e + 0.3 ? 0 : r]), corner, steps);      // an outer corner tighter than the rolled edge would fold over itself when the edge is set in, and the face then swallows its holes
    if ((polyArea(p) > 0) !== (i === 0)) p.reverse(); return p.filter((a, k) => { const b = p[(k + 1) % p.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.02; }); });
  const norm = (p) => p.map((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; let ux = q[0] - a[0], uy = q[1] - a[1], vx = b[0] - q[0], vy = b[1] - q[1]; const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1; ux /= lu; uy /= lu; vx /= lv; vy /= lv; const c = ux * vx + uy * vy; return { m: [(-uy - vy) / Math.max(0.5, 1 + c), (ux + vx) / Math.max(0.5, 1 + c)], n1: [uy, -ux], n2: [vy, -vx], hard: c < 0.75 }; });
  const tops = [];
  for (const p of loops) {
    const N = norm(p); tops.push(p.map((q, i) => [q[0] + N[i].m[0] * e, q[1] + N[i].m[1] * e]));
    const rows = [[0, 0, 0]]; for (let k = 0; k <= n; k++) { const a = Math.PI / 2 * k / n; rows.push([e * (1 - Math.cos(a)), t - e + e * Math.sin(a), a]); }
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length, A = N[i], B = N[j], na = A.hard ? A.n2 : (() => { const s = [A.n1[0] + A.n2[0], A.n1[1] + A.n2[1]], l = Math.hypot(...s); return [s[0] / l, s[1] / l]; })(), nb = B.hard ? B.n1 : (() => { const s = [B.n1[0] + B.n2[0], B.n1[1] + B.n2[1]], l = Math.hypot(...s); return [s[0] / l, s[1] / l]; })(), base = pos.length / 3;
      for (const [d, z, a] of rows) for (const [q, M, w] of [[p[i], A.m, na], [p[j], B.m, nb]]) { pos.push(q[0] + M[0] * d, q[1] + M[1] * d, z); nor.push(w[0] * Math.cos(a), w[1] * Math.cos(a), Math.sin(a)); uv.push(q[0], q[1]); }
      for (let k = 0; k < rows.length - 1; k++) { const b = base + k * 2; idx.push(b, b + 1, b + 3, b, b + 3, b + 2); }
    }
  }
  const face = (L, z, s) => {
    // the ear cutter now and then loses its way among many holes; many of them in line trouble it most, so the outline is turned and each point nudged by a hair for the cutting
    const base = pos.length / 3, P = L.flat(), want = L.reduce((q, l, i) => q + Math.abs(polyArea(l)) * (i ? -1 : 1), 0), size = ([a, b, c]) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
    let F = null, off = Infinity; for (const turn of [0, 0.31, 0.83, 1.27, 1.9, 2.4, 2.9, 0.17, 0.55, 1.05, 1.61, 2.13, 2.67, 3.02]) { const c = Math.cos(turn), q = Math.sin(turn), hair = turn ? 0.02 : 0, V = L.map(l => l.map((p, i) => new THREE.Vector2(p[0] * c - p[1] * q + hair * Math.sin(i * 7.1 + p[0]), p[0] * q + p[1] * c + hair * Math.sin(i * 3.7 + p[1])))), f = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)), d = Math.abs(f.reduce((m, t) => m + Math.abs(size(t)) / 2, 0) - want); if (d < off) { off = d; F = f; } if (off < want * 0.002 + 0.2) break; }
    for (const p of P) { pos.push(p[0], p[1], z); nor.push(0, 0, s); uv.push(p[0], p[1]); }
    for (const [a, b, c] of F) if ((size([a, b, c]) > 0) === (s > 0)) idx.push(base + a, base + b, base + c); else idx.push(base + a, base + c, base + b);
    if (off > want * 0.01 + 1) UNFILLED.push([off, want]);
    if (off > want * 0.01 + 1) note?.(`a plate did not fill: ${off.toFixed(0)} off ${want.toFixed(0)} mm2`);
  };
  face(tops, t, 1); if (back) face(loops, 0, -1);
  return geometry(pos, nor, uv, idx);
}

/** A hexagon bolt or a round one, standing on z = 0 towards +z. */
export function bolt(r = 8, h = 6, { sides = 6, socket = 0 } = {}) {
  if (socket === true) socket = r * 0.46;
  if (detail.k < 1) { sides = Math.min(sides, detail.k < 0.5 ? 6 : 8); if (detail.k < 0.5) socket = 0; }
  const hex = Array.from({ length: sides }, (_, i) => [r * Math.cos((i + 0.5) / sides * 2 * Math.PI), r * Math.sin((i + 0.5) / sides * 2 * Math.PI)]);
  const holes = socket ? [Array.from({ length: 6 }, (_, i) => [socket * Math.cos(i / 3 * Math.PI), socket * Math.sin(i / 3 * Math.PI)])] : [];
  return plate(hex, h, { e: Math.min(1.2, h / 3), corner: sides > 8 ? 0 : r * 0.12, n: 2, steps: 1, holes });
}

/** Turns a part modelled on z = 0 facing +z so that it faces along `n` at `p`, its y as near to `up` as it can be. */
export function place(g, p, n, up = [0, 1, 0]) {
  const z = new THREE.Vector3(...n).normalize(), x = new THREE.Vector3(...up).cross(z).normalize(), y = z.clone().cross(x);
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(...p));
}
/** A solid through a row of cross-sections, each a list of corner points [x, y, z] in the same order; r: how far each corner is rounded off. */
export function loft(rings, { r = 6, steps = 3 } = {}) {
  const R = !steps ? rings : rings.map(L => L.flatMap((c, i) => { const n = L.length, to = (q) => { const d = q.map((x, k) => x - c[k]), l = Math.hypot(...d) || 1, w = Math.min(r, l * 0.45); return c.map((x, k) => x + d[k] / l * w); }, a = to(L[(i + n - 1) % n]), b = to(L[(i + 1) % n]); return Array.from({ length: steps + 1 }, (_, j) => { const t = j / steps; return c.map((x, k) => (1 - t) * (1 - t) * a[k] + 2 * t * (1 - t) * x + t * t * b[k]); }); }));
  const m = R[0].length, pos = [], idx = []; for (const L of R) for (const p of L) pos.push(...p);
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, b, b + m, a, b + m, a + m); }
  for (const e of [0, R.length - 1]) { const c = pos.length / 3; pos.push(...[0, 1, 2].map(k => R[e].reduce((s, p) => s + p[k], 0) / m)); for (let j = 0; j < m; j++) { const a = e * m + j, b = e * m + (j + 1) % m; if (e) idx.push(c, a, b); else idx.push(c, b, a); } }
  let v = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]].map(k => pos.slice(k * 3, k * 3 + 3)); v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
  if (v < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  const g = geometry(pos, new Array(pos.length).fill(0), new Array(pos.length / 3 * 2).fill(0), idx); g.computeVertexNormals(); return g;
}
/** A thin sheet seen from both sides. */
export function twoFaced(g) { const h = g.clone(), n = h.attributes.normal.array, ix = h.index.array; for (let i = 0; i < n.length; i++) n[i] = -n[i]; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } return merge([g, h]); }
export { merge };
