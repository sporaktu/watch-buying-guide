// Parts that move. Every shape is drawn where it stands at rest and tied to a link of the rig by name; a soft one (a spring, a boot, a hose) is
// tied to two, and `soft(x, y, z)` says how much of each corner goes with the second. All shapes of one material are one drawing, however many
// links they belong to: the graphics card moves each corner by its link.
import * as THREE from '../watch3d/vendor/three.module.js';
import { merge } from './shapes.js';
import { ready } from './bag.js';
import { mirrorZ } from './panel.js';
import { matrix } from './rigid.js';

/** The links by name, and how each has moved. */
export class Gear {
  constructor(names) { this.names = names; this.index = new Map(names.map((n, i) => [n, i])); this.bones = names.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }); this.skeleton = new THREE.Skeleton(this.bones, names.map(() => new THREE.Matrix4())); }
  /** moves: { name: { R, t } }. */
  pose(moves) { for (const [n, i] of this.index) { const m = moves[n]; if (m) this.bones[i].matrixWorld.fromArray(matrix(m)); } this.moves = moves; }
  /** What a corner of a mesh of this gear has come to, for the bake and the checks, which reckon without the graphics card. */
  static still(o) {
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, a = g.attributes.skinIndex, w = g.attributes.skinWeight, P = new Float32Array(3 * p.count), N = new Float32Array(3 * p.count), M = o.skeleton.bones.map(b => b.matrixWorld.elements);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = n.getX(i), v = n.getY(i), q = n.getZ(i); for (const [j, k] of [[a.getX(i), w.getX(i)], [a.getY(i), w.getY(i)]]) { if (!k) continue; const m = M[j]; for (let r = 0; r < 3; r++) { P[3 * i + r] += k * (m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]); N[3 * i + r] += k * (m[r] * u + m[4 + r] * v + m[8 + r] * q); } } }
    return { pos: P, nor: N };
  }
}
/** Gathers shapes by material, as a Bag does, each with its link. A link's name ending in + is the driver's side, in - the other. */
export class Links {
  /** least: pieces smaller than that (mm from the middle) are left out, as in a cut that is only seen from some way off. */
  constructor(M, gear, name, least = 0) { this.M = M; this.gear = gear; this.name = name; this.least = least; this.sets = new Map(); this.tag = ''; }
  add(g, mat, link, soft = null) {
    if (!this.M[mat]) throw new Error('no material ' + mat); const [A, B] = Array.isArray(link) ? link : [link, link], a = this.gear.index.get(A), b = this.gear.index.get(B); if (a === undefined || b === undefined) throw new Error(`no link ${A} or ${B}`);
    if (this.least) { g.computeBoundingSphere(); if (g.boundingSphere.radius < this.least) return this; }
    ready(g); const p = g.attributes.position, n = p.count, I = new Uint8Array(4 * n), W = new Uint8Array(4 * n); for (let i = 0; i < n; i++) { const k = soft ? Math.round(255 * Math.max(0, Math.min(1, soft(p.getX(i), p.getY(i), p.getZ(i), i)))) : 0; I[4 * i] = a; I[4 * i + 1] = b; W[4 * i] = 255 - k; W[4 * i + 1] = k; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); const key = mat + this.tag; if (!this.sets.has(key)) this.sets.set(key, []); this.sets.get(key).push(g); return this;
  }
  /** On one side: k 1 the driver's, -1 the other. link 'f-lower' stands for f-lower+ or f-lower-; a link of the axle or the frame has no side. */
  one(g, mat, link, k, soft = null) { const side = (n) => { const q = n + (k > 0 ? '+' : '-'); return this.gear.index.has(q) ? q : n; }; return this.add(g, mat, Array.isArray(link) ? link.map(side) : side(link), soft); }
  /** On both sides of the truck, the second its mirror image. */
  both(g, mat, link, soft = null) { const h = mirrorZ(g); this.one(g, mat, link, 1, soft); return this.one(h, mat, link, -1, soft && ((x, y, z, i) => soft(x, y, -z, i))); }
  /** The drawings, put into G. */
  into(G, tail = '') {
    const out = []; for (const [key, L] of this.sets) { const mat = key, o = new THREE.SkinnedMesh(merge(L), this.M[mat]); o.name = `${this.name} ${mat}${tail}`; o.bindMode = THREE.DetachedBindMode; o.bind(this.gear.skeleton, new THREE.Matrix4()); o.frustumCulled = false; o.userData.linked = true; if (this.M[mat].transparent) o.renderOrder = 2; G.add(o); out.push(o); } this.sets = new Map(); return out;
  }
}
