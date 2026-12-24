// The Calatrava's crown: a short toothed drum with V-shaped valleys and softly rounded crests, a slightly domed face that keeps the teeth's outline,
// and the raised Calatrava cross on it. Built looking along +Z, X to the right and Y up as the maker's side picture shows it, then turned to look out
// along the watch's +X: seen from there, right is the back of the watch.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, TAU } from '../../kit/geo.js';
import { surf, span, roomy, glow } from './case.js';
import { crossOutline, crossRidges } from './lettering.js';

// NOT IN DIMS: [R] the maker's side pictures of both versions, 39.6 px a mm, unrolled round the crown's middle: 22 crests, counted one by one, 16.4 degrees
// apart (dims: 24); a crest at 15.7 degrees clockwise from 12; valleys at radius 2.42
const TEETH = 22, FIRST = 15.7, VALLEY = 2.42, CREST_ROUND = 0.09;
const CROSS_R = 2.17, CROSS_TURN = 14.5;   // NOT IN DIMS: [R] the same: a tip's distance from the middle; the arms are turned this far anticlockwise
const DOME = 0.13, RELIEF = 0.12;          // NOT IN DIMS: [R] back picture: the face with its cross stands 0.25 to 0.3 past the teeth; [E] how that divides
const EDGE = 0.1;                          // NOT IN DIMS: [R] back picture: the teeth's ends are rolled over by about 0.1

/** The teeth's outline, anticlockwise: [x, y, nx, ny]; a valley is there twice, once for each side. */
function teeth(R) {
  const half = TAU / TEETH / 2, vx = VALLEY * Math.sin(half), vy = VALLEY * Math.cos(half);
  let top = R + 0.03, a = 0; for (let i = 0; i < 20; i++) { a = Math.atan2(top - vy, vx); top = R + CREST_ROUND * (1 / Math.cos(a) - 1); }   // the flanks would meet here
  const c = R - CREST_ROUND, tx = CREST_ROUND * Math.sin(a), ty = c + CREST_ROUND * Math.cos(a), out = [];
  const one = [[vx, vy, Math.sin(a), Math.cos(a)], [(vx + tx) / 2, (vy + ty) / 2, Math.sin(a), Math.cos(a)], ...span(a, -a, 6).map((t) => [CREST_ROUND * Math.sin(t), c + CREST_ROUND * Math.cos(t), Math.sin(t), Math.cos(t)]), [-(vx + tx) / 2, (vy + ty) / 2, -Math.sin(a), Math.cos(a)], [-vx, vy, -Math.sin(a), Math.cos(a)]];
  for (let k = 0; k < TEETH; k++) { const t = -FIRST * Math.PI / 180 + k * 2 * half, s = Math.sin(t), q = Math.cos(t), turn = (x, y) => [x * q - y * s, x * s + y * q]; for (const [x, y, nx, ny] of one) out.push([...turn(x, y), ...turn(nx, ny)]); }
  return out;
}

/** The outline as one even curve through its points: drawn with a few straight pieces it would show them as facets. */
const smoothed = (line) => { const c = new THREE.CatmullRomCurve3(line.filter((p, i) => { const q = line[(i + 1) % line.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; }).map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal'); c.arcLengthDivisions = 1200; return c.getSpacedPoints(440).slice(0, -1).map((p) => [p.x, p.y]); };

/** The cross, standing on the face: every grid cell cut along the outline, its height rising from the outline to a ridge along the middle of each arm. */
function cross(dome) {
  const line = smoothed(crossOutline(CROSS_R, CROSS_TURN)), n = line.length, CELL = 0.032, W = 0.12, H = RELIEF - 0.02, ribs = crossRidges(CROSS_R * 0.72, CROSS_TURN), N = Math.ceil(CROSS_R / CELL) + 1;
  /** Distance to the outline, positive inside. */
  const depth = (x, y) => {
    let best = 1e9, inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = line[j], [bx, by] = line[i], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), d = (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2;
      if (d < best) best = d; if ((ay > y) !== (by > y) && x < ax + (y - ay) / (by - ay) * dx) inside = !inside;
    }
    return inside ? Math.sqrt(best) : -Math.sqrt(best);
  };
  const lift = (d) => { const t = Math.min(1, Math.max(0, d / W)); return H * (1 - (1 - t) ** 4) - (d < 0 ? 1.6 * -d : 0); };
  /** The low rib along the middle of each arm. */
  const rib = (x, y) => { let best = 1; for (const [, [bx, by]] of ribs) { const l = Math.hypot(bx, by), t = Math.min(l, Math.max(0, (x * bx + y * by) / l)); best = Math.min(best, Math.hypot(x - bx * t / l, y - by * t / l)); } return 0.02 * Math.max(0, 1 - best / 0.1); };
  const high = (x, y) => { const d = depth(x, y); return lift(d) + (d > 0 ? rib(x, y) : 0); };
  const P = [], Nn = [], idx = [], seen = new Map();
  const vertex = (x, y, d) => {
    const key = `${Math.round(x * 1e5)},${Math.round(y * 1e5)}`; if (seen.has(key)) return seen.get(key);
    const e = 0.022, r = Math.hypot(x, y), gx = (high(x + e, y) - high(x - e, y)) / (2 * e) + dome.slope(r) * x / (r || 1), gy = (high(x, y + e) - high(x, y - e)) / (2 * e) + dome.slope(r) * y / (r || 1), l = Math.hypot(gx, gy, 1);
    P.push(x, y, dome.at(r) + Math.max(0, lift(d)) + (d > 1e-4 ? rib(x, y) : 0) - (d < 1e-4 ? 0.012 : 0)); Nn.push(-gx / l, -gy / l, 1 / l); seen.set(key, P.length / 3 - 1); return P.length / 3 - 1;
  };
  const D0 = []; for (let i = -N; i <= N; i++) { D0[i + N] = []; for (let j = -N; j <= N; j++) { let d = depth(i * CELL, j * CELL); if (Math.abs(d) < 1e-3) d = 1e-3; D0[i + N][j + N] = d; } }
  for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) {
    // two triangles a cell, each cut where the depth is nought
    for (const t of [[[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 1], [0, 1]]]) {
      const c = t.map(([a, b]) => [(i + a) * CELL, (j + b) * CELL, D0[i + a + N][j + b + N]]); if (c.every((q) => q[2] < 0)) continue;
      const poly = [];
      for (let k = 0; k < 3; k++) { const a = c[k], b = c[(k + 1) % 3]; if (a[2] > 0) poly.push(vertex(...a)); if (a[2] > 0 !== b[2] > 0) { const s = a[2] / (a[2] - b[2]); poly.push(vertex(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, 0)); } }
      for (let k = 1; k + 1 < poly.length; k++) idx.push(poly[0], poly[k], poly[k + 1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(idx);
  return g;
}

export function buildCrown({ F, D, report }) {
  const group = new THREE.Group(); group.name = 'crown';
  const x0 = D.crownX0, x1 = D.crownX1, line = teeth(D.crownR), rim = D.crownR - EDGE, dome = { at: (r) => x1 + DOME * (1 - (r / rim) ** 2), slope: (r) => -2 * DOME * r / rim / rim };
  // --- the drum: both ends of the teeth rolled over; `inset` is how far a ring lies inside the outline
  const ring = (inset, z, side, up) => line.map(([x, y, nx, ny]) => { const r = Math.hypot(x, y), k = (r - inset) / r; return [[x * k, y * k, z], [nx * side, ny * side, up]]; });
  const roll = span(0, 1, 4).map((t) => t * Math.PI / 2), drum = [...roll.map((a) => ring(EDGE * (1 - Math.sin(a)), x0 + EDGE * (1 - Math.cos(a)), Math.sin(a), -Math.cos(a))), ...roll.map((a) => ring(EDGE * (1 - Math.cos(a)), x1 - EDGE + EDGE * Math.sin(a), Math.cos(a), Math.sin(a)))];
  // --- the face, from the outline in to the middle, and the flat behind
  const face = [1, 0.985, 0.9, 0.75, 0.5, 0.25, 0.001].map((t, i) => line.map(([x, y]) => { const r = Math.hypot(x, y), k = (r - EDGE) / r * t, q = r * k, s = -dome.slope(q) / Math.hypot(1, dome.slope(q)); return [[x * k, y * k, i ? dome.at(Math.min(q, rim)) : x1], [s * x / r, s * y / r, 1]]; }));
  const behind = [ring(EDGE, x0, 0, -1), line.map(([x, y]) => { const r = Math.hypot(x, y); return [[x / r, y / r, x0], [0, 0, -1]]; })];
  // --- the tube it slides on, seen between crown and case
  const tube = lathe([[[1.05, x0 - 1], [1.05, x0 + 0.05]]], { segs: 40 });
  const g = merge([surf(drum, { closedJ: true }), surf(face, { closedJ: true }), surf(behind, { closedJ: true }), tube, cross(dome)]);
  // X there is -Z here: seen from 3 o'clock with 12 up, the back of the watch is on the right
  g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0))); g.translate(0, 0, D.crownZ);
  const m = new THREE.Mesh(glow(g), roomy(F.gold.clone())); m.name = 'crown'; m.castShadow = m.receiveShadow = true; group.add(m);
  const triangles = g.index.count / 3, top = new THREE.Box3().setFromBufferAttribute(g.attributes.position).max.x;
  if (triangles > 25000) report.warnings.push(`crown: ${triangles} triangles, over 25000`);
  if (Math.abs(top - D.crownTop) > 0.03) report.warnings.push(`crown: it ends at ${top.toFixed(2)}, not ${D.crownTop}`);
  report.crown = { triangles };
  return { group, dispose: () => m.material.dispose() };
}
