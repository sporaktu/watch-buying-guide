// Calibre BVL 138, the solids its plates are cut with, and the platinum micro-rotor on its ball bearing.
// Everything is built facing +Z, x to the right as the back shows it (movement.js turns the whole half a turn).
import * as THREE from '../../vendor/three.module.js';
import { TAU, insetPoly, polyArea, merge } from '../../kit/geo.js';
import { gearOutline } from '../../kit/finishes.js';
import { wordmark, letters, place, sheet } from './logo.js';
import * as P from './movement-parts.js';

const { px, len } = P;
export const ccw = (l) => (polyArea(l) < 0 ? l.slice().reverse() : l);
/** Any geometry as loose triangles with only what the finishes read. */
export const loose = (g) => {
  const o = g.index ? g.toNonIndexed() : g;
  if (o.attributes.color) return o;                // a shade: it keeps its alpha and needs no more
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv', 'finCentre'].includes(k)) o.deleteAttribute(k);
  if (!o.attributes.uv) o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2));
  return o;
};
const buffer = (p, n) => {
  const g = new THREE.BufferGeometry(), u = [];
  for (let i = 0; i < p.length; i += 3) u.push(p[i], p[i + 1]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  return g;
};
/** A flat face at height z: a loop with holes in it. */
export function face(outline, holes, z) {
  const v = [outline, ...holes].map(l => l.map(p => new THREE.Vector2(p[0], p[1]))), all = [outline, ...holes].flat(), p = [], n = [];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) {
    const A = all[a], B = all[b], C = all[c], up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (Math.abs(up) < 1e-10) continue;
    for (const q of up > 0 ? [A, B, C] : [A, C, B]) { p.push(q[0], q[1], z); n.push(0, 0, 1); }
  }
  return buffer(p, n);
}
/** insetPoly, with the edges that would turn over in a tight corner drawn together to the point where their neighbours meet. */
function inset(l, b) {
  const q = insetPoly(l, b), n = l.length, dir = (p, i) => [p[(i + 1) % n][0] - p[i][0], p[(i + 1) % n][1] - p[i][1]];
  const bad = l.map((_, i) => { const u = dir(l, i), v = dir(q, i); return u[0] * v[0] + u[1] * v[1] <= 0; }), start = bad.findIndex(x => !x);
  if (start < 0) return q;
  for (let s = 1; s <= n; s++) {
    const i = (start + s) % n; if (!bad[i]) continue;
    let k = 1; while (bad[(i + k) % n]) k++;
    const A = q[(i + n - 1) % n], u = dir(l, (i + n - 1) % n), B = q[(i + k + 1) % n], v = dir(l, (i + k) % n), det = u[0] * v[1] - u[1] * v[0];
    const t = Math.abs(det) > 1e-9 ? ((B[0] - A[0]) * v[1] - (B[1] - A[1]) * v[0]) / det : 0, at = Math.abs(det) > 1e-9 ? [A[0] + u[0] * t, A[1] + u[1] * t] : q[i];
    for (let j = 0; j <= k; j++) q[(i + j) % n] = at;
    s += k;
  }
  return q;
}
/**
 * A plate from z0 to z1: { top, bevel, wall }. The bevel is a true 45 degree face b wide (and b deep) all the way round, smooth along
 * curves and sharp at corners. holes: [{ loop, b }], each with its own bevel.
 */
export function cut(outline, { holes = [], z0, z1, b = 0.2 }) {
  const loops = [{ l: ccw(outline), b }, ...holes.map(h => ({ l: ccw(h.loop).slice().reverse(), b: h.b ?? 0.05 }))], BP = [], BN = [], WP = [], WN = [], tops = [];
  for (const { l, b: w } of loops) {
    const n = l.length, top = w > 0 ? inset(l, w) : l, k = Math.SQRT1_2;
    tops.push(top);
    const out = l.map((a, i) => { const q = l[(i + 1) % n], d = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1; return [(q[1] - a[1]) / d, (a[0] - q[0]) / d]; });
    const soft = (a, c) => { if (a[0] * c[0] + a[1] * c[1] < 0.8) return a; const d = Math.hypot(a[0] + c[0], a[1] + c[1]); return [(a[0] + c[0]) / d, (a[1] + c[1]) / d]; };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, na = soft(out[i], out[(i + n - 1) % n]), nb = soft(out[i], out[j]);
      const quad = (PP, NN, A, B, C, E, za, zb, s, up) => { for (const [q, z, m] of [[A, za, na], [B, za, nb], [C, zb, nb], [A, za, na], [C, zb, nb], [E, zb, na]]) { PP.push(q[0], q[1], z); NN.push(m[0] * s, m[1] * s, up); } };
      quad(WP, WN, l[i], l[j], l[j], l[i], z0, z1 - w, 1, 0);
      if (w > 0) quad(BP, BN, l[i], l[j], top[j], top[i], z1 - w, z1, k, k);
    }
  }
  return { top: face(tops[0], tops.slice(1), z1), bevel: BP.length ? buffer(BP, BN) : null, wall: buffer(WP, WN) };
}
/** A turned part about `at`: profile [[radius, z], ...] from the middle outward, faces up and out. */
export function turned(at, profile, segs = 40) {
  const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])).reverse(), segs);
  g.rotateX(Math.PI / 2); g.translate(at[0], at[1], 0);
  return g;
}
/** Shade in the corner under a plate: a strip round its outline, w wide, dark at the wall and gone at its far edge (its colour's alpha). w and inner negative: inside a hole. */
export function shade(outline, z, w = 0.42, dark = 0.8, inner = 0.06) {
  const l = ccw(outline), n = l.length, rows = [[inset(l, inner), dark], [l, dark], [inset(l, -w * 0.4), dark * 0.42], [inset(l, -w), 0]], p = [], c = [];
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [A, a] = rows[k], [B, b] = rows[k + 1];
    const flip = w < 0, quad = [[A[i], a], [B[i], b], [B[j], b], [A[i], a], [B[j], b], [A[j], a]];
    for (const [q, t] of flip ? quad.reverse() : quad) { const r = Math.hypot(q[0], q[1]), f = r > 18.23 ? 18.23 / r : 1; p.push(q[0] * f, q[1] * f, z); c.push(0, 0, 0, t); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
  return g;
}
/** A lathe part over a part of a turn: degrees, anticlockwise from the right. */
export const sector = (profile, a0, a1, segs = 60) => { const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])).reverse(), segs, (a0 + 90) * TAU / 360, (a1 - a0) * TAU / 360); g.rotateX(Math.PI / 2); return g; };
export const ring = (r, n = 64, at = [0, 0]) => Array.from({ length: n }, (_, i) => [at[0] + r * Math.cos(TAU * i / n), at[1] + r * Math.sin(TAU * i / n)]);
/** Letters laid on a face at z: the gilt sheet and a darker one a hair under it and up to the left, the shaded wall of the cut. */
export const inlay = (contours, z, d = 0.022) => ({ gilt: sheet(contours, z + 0.022), shade: sheet(place(contours, { x: -d, y: d }), z + 0.011) });

/** The rotor, its middle at the origin. mats: sun, turned, edge, wall, gap, gilt, shade, mark, under. z: { hub, weight, under, pinion } heights. */
export function buildRotor({ mats, z }) {
  const group = new THREE.Group(), [cx, cy] = px(P.ROTOR.at), H = P.HUB, R = (k) => len(H[k]), o = [0, 0], bag = {};
  const add = (k, ...g) => { for (const q of g) if (q) (bag[k] ||= []).push(loose(q)); };
  // the half-moon: heavy, flat on top, its rim bevelled, with the wordmark in gilt
  const w = cut(P.WEIGHT.map(([x, y]) => [x - cx, y - cy]), { z0: z.under, z1: z.weight, b: 0.08 });
  add('sun', w.top); add('edge', w.bevel); add('wall', w.wall);
  const at = (p) => { const [x, y] = px(p); return { x: x - cx, y: y - cy }; }, W = P.WORDS;
  const name = inlay(place(wordmark(len(W.name.cap), { width: len(W.name.width) }), at(W.name.at)), z.weight, 0.028);
  add('gilt', name.gilt); add('shade', name.shade);
  const t = letters('Pt 950', len(W.metal.cap), { w: 0.15, gap: 0.24, space: 0.34 }), k = len(W.metal.width) / t.width, m = at(W.metal.at);
  add('mark', sheet(t.list.flatMap(l => place(l.contours, { x: m.x + l.x * k, y: m.y })), z.weight + 0.012));
  // the hub: a turned plate with a pointed ear on each side where it lies on the weight, and a dark gap between the two below it
  const plateOf = Array.from({ length: 360 }, (_, i) => {
    const q = i + 0.5, off = Math.min(Math.abs(q - 1.5), Math.abs(q - 361.5), Math.abs(q - 178.5)) / H.earDeg, r = len(H.disc + (H.ear - H.disc) * Math.max(0, 1 - off) ** 1.5);
    return [r * Math.cos(q * TAU / 360), r * Math.sin(q * TAU / 360)];
  });
  const hub = cut(plateOf, { holes: [{ loop: ring(R('race'), 96), b: 0 }], z0: z.weight + 0.004, z1: z.hub - 0.02, b: 0.045 });
  add('turned', hub.top); add('edge', hub.bevel); add('wall', hub.wall);
  add('gap', sector([[R('disc') - 0.1, z.pinion + 0.015], [R('gap'), z.pinion + 0.015]], 180, 360));
  add('wall', turned(o, [[R('disc') - 0.01, z.weight + 0.004], [R('disc') - 0.01, z.pinion - 0.05]], 90), turned(o, [[R('disc') - 0.05, z.pinion + 0.012], [R('disc') + 0.07, z.pinion + 0.012]], 90));
  const gear = cut(gearOutline(R('teeth'), H.n, 0.2), { z0: z.pinion - 0.18, z1: z.pinion, b: 0 });
  add('turned', gear.top); add('wall', gear.wall);
  // the bearing's outer ring turns with it: a bright round lip
  const a = R('race0'), b = R('race'), h = z.hub;
  add('edge', turned(o, [[a, h - 0.3], [a, h - 0.03], [a + 0.03, h - 0.005], [(a + b) / 2, h], [b - 0.03, h - 0.005], [b, h - 0.03]], 96));
  for (let i = 0; i < 11; i++) {                     // balls and the dark windows of the cage between them
    const q = TAU * i / 11 + 0.2, r = (R('inner') + a) / 2, s = new THREE.SphereGeometry(0.095, 10, 8); s.translate(r * Math.cos(q), r * Math.sin(q), h - 0.1);
    add('edge', s);
  }
  add('under', shade(P.WEIGHT.map(([x, y]) => [x - cx, y - cy]), z.under - 0.01, 0.42, 0.62));
  for (const [k2, list] of Object.entries(bag)) { const mesh = new THREE.Mesh(merge(list), mats[k2]); mesh.name = `rotor ${k2}`; mesh.castShadow = k2 === 'sun' || k2 === 'turned'; mesh.receiveShadow = k2 !== 'under'; mesh.renderOrder = k2 === 'under' ? 2 : 0; group.add(mesh); }
  group.position.set(cx, cy, 0); group.name = 'rotor';
  return group;
}
