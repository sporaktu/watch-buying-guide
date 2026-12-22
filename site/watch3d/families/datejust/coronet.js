// The coronet: one drawing of it for the dial, the printed mark at 6, the winding crown, the clasp and the rehaut, taken
// point by point off the maker's front picture of the 126300-0005 [R], where it is 3.69 mm high and 45.8 pixels a mm.
// Five prongs, each ending in a ball, rise from a band with an oval opening. +Y is up (balls up).
import * as THREE from '../../vendor/three.module.js';

/** Its height and width as measured, mm, and where it stands on the dial. */
export const CORONET = { h: 3.69, w: 3.4, y0: 9.31, y1: 13.0 };

// The right half of the outline, from the middle of the foot round to the top of the middle ball, in the dial's own mm.
const FOOT = [[0, 9.31], [0.2, 9.322], [0.4, 9.375], [0.56, 9.455], [0.69, 9.545], [0.75, 9.6], [0.778, 9.66]];
const PRONG3 = [[0.95, 10.17], [1.12, 10.67], [1.29, 11.17], [1.445, 11.63]];
const IN3 = [[1.335, 11.7], [1.19, 11.36], [1.03, 10.99], [0.87, 10.61], [0.76, 10.38]];
const VALLEY2 = [[0.72, 10.31], [0.664, 10.28], [0.605, 10.31], [0.585, 10.38]];
const PRONG2 = [[0.625, 10.8], [0.69, 11.35], [0.76, 11.9], [0.825, 12.32]];
const IN2 = [[0.7, 12.34], [0.6, 11.88], [0.49, 11.4], [0.38, 10.92], [0.32, 10.69]];
const VALLEY1 = [[0.287, 10.615], [0.237, 10.59], [0.185, 10.615], [0.158, 10.69]];
const PRONG1 = [[0.138, 11.1], [0.113, 11.6], [0.09, 12.1], [0.076, 12.56]];
const BALLS = [[0, 12.783, 0.217], [0.812, 12.548, 0.217], [1.485, 11.89, 0.217]];
const HOLE = [0, 9.8, 0.555, 0.268];

/** The points round a ball from where one edge of its prong meets it to where the other does, anticlockwise. */
function round([cx, cy, r], from, to, n) {
  const a0 = Math.atan2(from[1] - cy, from[0] - cx);
  let a1 = Math.atan2(to[1] - cy, to[0] - cx);
  while (a1 <= a0) a1 += 2 * Math.PI;
  const out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
}

/**
 * The coronet `h` tall, the middle of its height at (cx, cy): { outline, hole, balls }. outline and hole are closed
 * polygons, both anticlockwise; balls are [x, y, r]. `n` is the number of steps round each ball.
 */
export function coronet(h = CORONET.h, cx = 0, cy = 0, n = 14) {
  const mirror = (pts) => pts.map(([x, y]) => [-x, y]).reverse();
  const end = (a) => a[a.length - 1];
  const b3 = round(BALLS[2], end(PRONG3), IN3[0], n), b2 = round(BALLS[1], end(PRONG2), IN2[0], n);
  const b1 = round(BALLS[0], end(PRONG1), [-end(PRONG1)[0], end(PRONG1)[1]], n);
  const right = [...FOOT.slice(1), ...PRONG3, ...b3, ...IN3, ...VALLEY2, ...PRONG2, ...b2, ...IN2, ...VALLEY1, ...PRONG1];
  const pts = [FOOT[0], ...right, ...b1, ...mirror(right)];
  const hole = [], m = 4 * n;
  for (let i = 0; i < m; i++) {
    const a = 2 * Math.PI * i / m;
    hole.push([HOLE[0] + HOLE[2] * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.85, HOLE[1] + HOLE[3] * Math.sin(a)]);
  }
  const k = h / CORONET.h, y0 = (CORONET.y0 + CORONET.y1) / 2;
  const at = ([x, y]) => [cx + x * k, cy + (y - y0) * k];
  const balls = [BALLS[0], BALLS[1], BALLS[2], [-BALLS[1][0], ...BALLS[1].slice(1)], [-BALLS[2][0], ...BALLS[2].slice(1)]];
  return { outline: pts.map(at), hole: hole.map(at), balls: balls.map(([x, y, r]) => [...at([x, y]), r * k]) };
}

/** Fill it on a 2D canvas context whose units are mm with +Y up (kit/type.js mmCanvas). Uses fillStyle. */
export function drawCoronet(x, cx, cy, h) {
  const c = coronet(h, cx, cy, 12);
  x.beginPath();
  for (const poly of [c.outline, c.hole]) {
    poly.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.closePath();
  }
  x.fill('evenodd');
}

/**
 * The coronet as a raised piece: walls from z0, a rounded shoulder, a flat top at z1 and a full round ball on each
 * prong. The middle of its height is at the origin. `round` is how wide its shoulder is, at the size of the dial's.
 * Position, normal and uv (mm). About 9,000 triangles at n 10.
 */
export function coronetSolid({ h = CORONET.h, z0 = 0, z1 = 0.5, shoulder = 0.055, grow = 0, n = 10, steps = 4 } = {}) {
  const k = h / CORONET.h, c = coronet(h, 0, 0, n), b = shoulder * k, bt = Math.min((z1 - z0) * 0.6, 2.2 * b);
  const shape = new THREE.Shape(c.outline.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes.push(new THREE.Path(c.hole.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, z1 - z0 - bt), bevelEnabled: true, bevelThickness: bt, bevelSize: b, bevelOffset: grow * k - b, bevelSegments: steps, curveSegments: 1,
  });
  g.translate(0, 0, z0);
  const pos = [], src = g.getAttribute('position');
  for (let i = 0; i < src.count; i += 3) {
    // The rounded shoulder underneath is not wanted: what lies below z0 is pressed flat onto it.
    const t = [0, 1, 2].map(j => [src.getX(i + j), src.getY(i + j), Math.max(z0, src.getZ(i + j))]);
    if (t.every(p => p[2] <= z0 + 1e-6)) continue;
    pos.push(...t);
  }
  g.dispose();
  for (const [x, y, r] of c.balls) {
    const R = r * 0.98, zc = z1 - R * 0.62, ns = 2 * n, nt = n;
    const at = (i, j) => { const a = 2 * Math.PI * i / ns, t = (Math.PI / 2) * j / nt; return [x + R * Math.cos(a) * Math.cos(t), y + R * Math.sin(a) * Math.cos(t), zc + R * Math.sin(t)]; };
    for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) {
      pos.push(at(i, j), at(i + 1, j), at(i + 1, j + 1));
      if (j < nt - 1) pos.push(at(i, j), at(i + 1, j + 1), at(i, j + 1));
    }
  }
  return smoothed(pos, 48);
}

/** A triangle soup [[x, y, z], ...] as a geometry whose normals are smooth across edges flatter than `deg`. */
export function smoothed(pts, deg = 40) {
  const n = pts.length / 3, face = [], near = new Map(), lim = Math.cos(deg * Math.PI / 180);
  const key = (p) => `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)},${Math.round(p[2] * 1e4)}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w);
    face.push({ w, u: l > 0 ? w.map(q => q / l) : [0, 0, 0] });
    for (const p of [a, b, c]) { const q = key(p); if (!near.has(q)) near.set(q, []); near.get(q).push(i); }
  }
  const pos = new Float32Array(9 * n), nor = new Float32Array(9 * n), uv = new Float32Array(6 * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
    const p = pts[3 * i + j], me = face[i].u, s = [0, 0, 0];
    for (const f of near.get(key(p))) {
      const o = face[f];
      if (o.u[0] * me[0] + o.u[1] * me[1] + o.u[2] * me[2] >= lim) { s[0] += o.w[0]; s[1] += o.w[1]; s[2] += o.w[2]; }
    }
    const l = Math.hypot(...s) || 1, q = 9 * i + 3 * j;
    pos.set(p, q); nor.set([s[0] / l, s[1] / l, s[2] / l], q); uv.set([p[0], p[1]], 6 * i + 2 * j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
