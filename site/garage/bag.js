// Gathers the small parts of one corner of the truck into as few drawings as it has materials.
import * as THREE from '../watch3d/vendor/three.module.js';
import { merge } from './shapes.js';
import { mirrorZ, frame } from './panel.js';

const ready = (g) => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!g.index) { const n = g.attributes.position.count; g.setIndex(Array.from({ length: n }, (_, i) => i)); } if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
export class Bag {
  constructor(M, name) { this.M = M; this.name = name; this.sets = new Map(); }
  /** two: also on the other side of the truck. */
  add(g, mat, two = false) { if (!this.M[mat]) throw new Error('no material ' + mat); if (!this.sets.has(mat)) this.sets.set(mat, []); const L = this.sets.get(mat); L.push(ready(g)); if (two) L.push(ready(mirrorZ(g))); return this; }
  both(g, mat) { return this.add(g, mat, true); }
  done() { const G = new THREE.Group(); G.name = this.name; for (const [m, L] of this.sets) { const o = new THREE.Mesh(merge(L), this.M[m]); o.name = `${this.name} ${m}`; if (this.M[m].transparent) o.renderOrder = 2; G.add(o); } return G; }
}
/** Lays a part modelled flat (x, y, height z) on a surface: x and y are the surface's own directions u and v. */
export function drape(g, surf, side = 1) {
  const p = g.attributes.position, n = g.attributes.normal, f = { p: [0, 0, 0], n: [0, 0, 0], du: [0, 0, 0], dv: [0, 0, 0] };
  for (let i = 0; i < p.count; i++) {
    frame(surf, p.getX(i), p.getY(i), side, f); const h = p.getZ(i), a = n.getX(i), b = n.getY(i), c = n.getZ(i), lu = Math.hypot(...f.du) || 1, lv = Math.hypot(...f.dv) || 1, N = [0, 1, 2].map(k => f.du[k] / lu * a + f.dv[k] / lv * b + f.n[k] * c), l = Math.hypot(...N) || 1;
    p.setXYZ(i, f.p[0] + f.n[0] * h, f.p[1] + f.n[1] * h, f.p[2] + f.n[2] * h); n.setXYZ(i, N[0] / l, N[1] / l, N[2] / l);
  }
  if (side < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
  return g;
}
/** Points added along the sides of an outline, so that a long part can follow a curve. */
export function dense(P, step = 40) { const out = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step); out.push(p); for (let k = 1; k < n; k++) out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n, 0]); }); return out; }
export const flipX = (P) => [...P].reverse().map(([x, y, ...r]) => [-x, y, ...r]);
export const box = (x0, x1, y0, y1, r) => [[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]];
export const circle = (x, y, r, n = 40, a0 = 0, a1 = 360) => { const full = Math.abs(a1 - a0) >= 360, m = full ? n : n + 1; return Array.from({ length: m }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [x + r * Math.cos(a), y + r * Math.sin(a), 0]; }); };
/** A lathed skin whose faces look away from a ring of radius `ring` at height z0 (0: from the axis). */
export function facing(g, z0 = 0, ring = 0) { const n = g.attributes.normal, p = g.attributes.position; let s = 0; for (let i = 0; i < n.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y) || 1; s += (n.getX(i) * x + n.getY(i) * y) / r * (r - ring) + n.getZ(i) * (p.getZ(i) - z0); } return s < 0 ? turnOver(g) : g; }
export function turnOver(g) { const ix = g.index.array, n = g.attributes.normal.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } for (let i = 0; i < n.length; i++) n[i] = -n[i]; return g; }
/** Places a part modelled standing on z = 0 at (u, v) of a surface, straight up from it. */
export function stand(g, surf, u, v, side = 1, lift = 0) { const f = { p: [0, 0, 0], n: [0, 0, 0], du: [0, 0, 0], dv: [0, 0, 0] }; frame(surf, u, v, side, f); const z = new THREE.Vector3(...f.n), x = new THREE.Vector3(...f.du).addScaledVector(z, -z.dot(new THREE.Vector3(...f.du))).normalize(), y = z.clone().cross(x); return g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(f.p[0] + f.n[0] * lift, f.p[1] + f.n[1] * lift, f.p[2] + f.n[2] * lift)); }
