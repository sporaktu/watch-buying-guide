// The pin buckle, in the metal of the case: one polished frame bent from a broad arched bar that carries the engraved name down two slim arms to
// the pivot bar, and the tongue, which comes up through a hole of the strap and lies in the bar's lower edge.
//
// Its own frame stands on the pivot P of strap-path.js: x across the strap, a along it towards the 6 o'clock lug, o outwards. All mm.
// Measured on Chopard's buckle pictures 278608-6013_06, -3012_06 and -3001_06 (research/watch3d/happy-sport-33.md); heights [E] save where noted.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge } from '../../kit/geo.js';
import { solveStrap, smooth } from './strap-path.js';
import { CHOPARD } from './marks.js';

// [R] the frame's outline from one arm's end to the middle of the bar, outside and inside, [x, a], each pair of points one cut through the metal
const CUTS = [
  [[8.62, -1.3], [7.4, -1.3]], [[8.86, 0], [7.36, 0]], [[8.97, 2], [7.38, 2]], [[9.0, 4], [7.4, 3.9]], [[8.96, 6.4], [7.42, 5.9]], [[8.86, 8.7], [7.36, 7.3]],
  [[8.62, 10.4], [6.95, 8.12]], [[7.95, 11.6], [6.15, 8.46]], [[6.5, 12.3], [5.0, 8.6]], [[4.4, 12.68], [3.4, 8.68]], [[2.2, 12.86], [1.7, 8.7]], [[0, 12.9], [0, 8.7]],
];
const PIVOT_R = 0.62, EYE = 0.72, NAME = 8.6, NAME_A = 10.95;      // [R] the name 8.6 wide, over the tongue's tip
const TONGUE = [[0, 0], [1.6, 0], [3.2, -0.14], [4.6, -0.4], [5.8, -0.52], [6.7, 0.02], [7.35, 1.15], [8.0, 2.02], [8.9, 2.38], [9.95, 2.3]], TONGUE_W = 0.83;   // [a, o] along its middle; [R] 1.65 wide

const spline = (pts, t) => {          // Catmull-Rom through points evenly spaced in t, 0 to 1
  const n = pts.length - 1, f = Math.min(n - 1e-9, Math.max(0, t * n)), i = Math.floor(f), u = f - i, p = (k) => pts[Math.min(n, Math.max(0, k))];
  return pts[0].map((_, c) => { const [a, b, d, e] = [p(i - 1)[c], p(i)[c], p(i + 1)[c], p(i + 2)[c]]; return b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a))); });
};

/** Height of the frame's middle, and half its thickness, at x and a. */
const midAt = (x, a) => 1.86 * smooth((a - 0.6) / 7.4) + (0.2 - 0.32 * (x / 8) ** 2) * smooth((a - 7) / 2) - 0.012 * Math.max(0, a - 8.7) ** 2;
const halfAt = (a) => EYE - 0.1 * smooth((a - 2) / 6);

function buildBuckle({ F, metals, model, report }) {
  const S = solveStrap(), q = S.loop(S.uP), { body } = metals(model), group = new THREE.Group(); group.name = 'buckle';
  const at = (x, a, o, out) => { out[0] = x; out[1] = q.P[0] + a * q.T[0] + o * q.N[0]; out[2] = q.P[1] + a * q.T[1] + o * q.N[1]; return out; };

  // --- the frame: 5-point corners all round one section, swept from the left arm's end through the bar to the right one's ---
  const N = 84, SEC = []; for (let k = 0; k < 4; k++) for (let i = 0; i <= 5; i++) { const t = (k + i / 5) * Math.PI / 2; SEC.push([Math.cos(t), Math.sin(t), [1, -1, -1, 1][k], [1, 1, -1, -1][k]]); }
  const cut = (i) => { const t = 1 - Math.abs(1 - 2 * i / N), side = i < N / 2 ? -1 : 1; return { side, o: spline(CUTS.map((c) => c[0]), t), n: spline(CUTS.map((c) => c[1]), t), end: Math.min(i, N - i) }; };
  const frame = gridGeo(N + 1, SEC.length, (i, j, out) => {
    const c = cut(i), [cx, cy, sx, sy] = SEC[j], ox = c.side * c.o[0], nx = c.side * c.n[0], L = Math.hypot(ox - nx, c.o[1] - c.n[1]), wide = L / 2;
    const shut = c.end === 0 ? 0.02 : c.end === 1 ? 0.75 : 1, a0 = (c.o[1] + c.n[1]) / 2, H = halfAt(a0) * shut, W = wide * shut, r = Math.min(0.42, H * 0.7, W * 0.8);
    const u = sx * (W - r) + cx * r, v = sy * (H - r) + cy * r, x = (ox + nx) / 2 + (ox - nx) / L * u, a = a0 + (c.o[1] - c.n[1]) / L * u;
    // the bar's outer face is a shallow arch from its lower edge to its upper one, as the light on it shows
    at(x, a, midAt(x, a) + v + (sy > 0 ? 0.1 * (1 - (u / W) ** 2) * smooth((a0 - 7) / 2) : 0), out);
  }, null, { closedJ: true });

  // --- the pivot bar, its ends showing in the arms' eyes, and the tongue with its ring ---
  const bar = gridGeo(8, 20, (i, j, out) => { const x = [-9.05, -9.05, -8.98, -8.9, 8.9, 8.98, 9.05, 9.05][i], r = [0.001, 0.36, 0.44, PIVOT_R - 0.14, PIVOT_R - 0.14, 0.44, 0.36, 0.001][i], t = 2 * Math.PI * j / 20; at(x, Math.cos(t) * r, Math.sin(t) * r, out); }, null, { closedJ: true });
  const ring = gridGeo(24, 12, (i, j, out) => { const t = 2 * Math.PI * i / 24, [x, r] = [[-0.8, 0.5], [0.8, 0.5], [0.83, 0.55], [0.83, 0.95], [0.78, 1.04], [0.66, 1.1], [0.3, 1.13], [-0.3, 1.13], [-0.66, 1.1], [-0.78, 1.04], [-0.83, 0.95], [-0.83, 0.55]][j]; at(x, Math.cos(t) * r, Math.sin(t) * r, out); }, null, { closedI: true, closedJ: true });
  const M = 40, tongue = gridGeo(M + 1, 20, (i, j, out) => {
    const t = i / M, [a, o] = spline(TONGUE, t), b = spline(TONGUE, Math.min(1, t + 0.01)), c = spline(TONGUE, Math.max(0, t - 0.01)), l = Math.hypot(b[0] - c[0], b[1] - c[1]), T = [(b[0] - c[0]) / l, (b[1] - c[1]) / l];
    const left = 9.95 - a, w = left < TONGUE_W ? Math.sqrt(Math.max(0.0004, TONGUE_W ** 2 - (TONGUE_W - left) ** 2)) : TONGUE_W, h = 0.42 - 0.08 * t, p = 2 * Math.PI * j / 20, sq = (v) => Math.sign(v) * Math.abs(v) ** 0.62;
    at(w * sq(Math.cos(p)), a - T[1] * h * sq(Math.sin(p)), o + T[0] * h * sq(Math.sin(p)), out);
  }, null, { closedJ: true });
  const steel = new THREE.Mesh(merge([frame, bar, ring, tongue].map(outward)), body.polished); steel.name = 'buckle'; steel.castShadow = steel.receiveShadow = true; group.add(steel);

  // --- the name, cut into the bar: its floor lies in the steel's skin, a darker metal ---
  const k = NAME / 1810, runs = CHOPARD.map((r) => { const p = []; for (let i = 0; i < r.length; i += 2) p.push(new THREE.Vector2(r[i] * k, r[i + 1] * k)); return p; });
  const holds = (a, p) => { let n = 0; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if ((a[i].y > p.y) !== (a[j].y > p.y) && p.x < (a[j].x - a[i].x) * (p.y - a[i].y) / (a[j].y - a[i].y) + a[i].x) n++; return n % 2 === 1; };
  const depth = runs.map((r, i) => runs.filter((s, j) => j !== i && holds(s, r[0])).length), P = [], I = [], lip = [], out = [0, 0, 0];
  const face = (x, a) => { let lo = 0, hi = 1; const xx = Math.abs(x); for (let n = 0; n < 24; n++) { const t = (lo + hi) / 2; if ((spline(CUTS.map((c) => c[0]), t)[0] + spline(CUTS.map((c) => c[1]), t)[0]) / 2 > xx) lo = t; else hi = t; }   // the cut this place lies on
    const o = spline(CUTS.map((c) => c[0]), lo), n = spline(CUTS.map((c) => c[1]), lo), a0 = (o[1] + n[1]) / 2, W = Math.hypot(o[0] - n[0], o[1] - n[1]) / 2; return midAt(x, a) + halfAt(a0) + 0.1 * (1 - Math.min(1, (a - a0) / W) ** 2); };
  runs.forEach((r, i) => {
    if (depth[i] % 2) return;
    const holesIn = runs.filter((s, j) => depth[j] === depth[i] + 1 && holds(r, s[0])), all = [r, ...holesIn], base = P.length / 3;
    const outer = THREE.ShapeUtils.isClockWise(r) ? r.slice().reverse() : r, inner = holesIn.map((h) => (THREE.ShapeUtils.isClockWise(h) ? h : h.slice().reverse()));
    for (const p of [outer, ...inner].flat()) { at(p.x, NAME_A + p.y, face(p.x, NAME_A + p.y) + 0.012, out); P.push(...out); }
    for (const f of THREE.ShapeUtils.triangulateShape(outer, inner)) I.push(...f.map((n) => n + base));
    lip.push(...all);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const name = new THREE.Mesh(g, body.floor); name.name = 'buckle name'; group.add(name);

  // the tongue must pass through the strap only at its hole, and the bar must lie on the leather and not in it
  const hole = S.o.holeAt, warn = (t) => report.warnings.push(`buckle: ${t}`);
  for (let t = 0.05; t < 1; t += 0.02) {
    const [a, o] = spline(TONGUE, t), s = S.sP - a, l = S.longLine(s), f = S.faces(s), mid = (l.P[0] - q.P[0]) * q.N[0] + (l.P[1] - q.P[1]) * q.N[1];
    if (a > 1.8 && a < hole - 1.1 && o + 0.3 > mid - f.under + 0.25) { warn(`the tongue runs into the strap ${a.toFixed(1)} mm from its bar`); break; }
    if (a > 9 && midAt(0, a) - halfAt(a) < mid + f.top - 0.06) { warn('the bar runs into the strap'); break; }
  }
  return { group, dispose() {} };
}

/** Turns a closed body's faces outwards if its grid was wound the other way. */
function outward(g) {
  const p = g.attributes.position, ix = g.index, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let v = 0;
  for (let i = 0; i < ix.count; i += 3) { a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)); c.fromBufferAttribute(p, ix.getX(i + 2)); v += a.dot(b.cross(c)); }
  if (v < 0) { for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
  return g;
}

export default { buildBuckle };
