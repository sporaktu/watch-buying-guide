// Shapes in two cuts: the full one while the eye is near, a plain one for the rest, none at all when they lie outside the picture. The plain cut's meshes
// are named as the full one's with ' far' after it, which is how the bake (tools/bake/truck.js) knows that they stand in the same place.
import * as THREE from '../watch3d/vendor/three.module.js';
import { detail } from './detail.js';
import { sky } from './bronco-raptor/room.js';

/** Runs make() with everything cut `k` times as finely. */
export function coarser(k, make) { const was = detail.k; detail.k = was * k; try { return make(); } finally { detail.k = was; } }
const ball = new THREE.Sphere(), spot = new THREE.Vector3();
/** Whether a ball round `p` (in o's own frame) shows in the picture, and how far it is from the eye. */
export function met(o, p, r, eye, view) { spot.copy(p).applyMatrix4(o.matrixWorld); ball.set(spot, r); return { on: !view || view.intersectsBall(ball), far: spot.distanceTo(eye) }; }
const back = new THREE.Matrix4(), stood = new THREE.Vector3();
/** Where the eye stands in o's own frame: on rough ground the truck leans, and what hides what goes with it. */
export const from = (o, eye) => stood.copy(eye).applyMatrix4(back.copy(o.matrixWorld).invert());
/** The roof as it hides what lies on it: a plate just under it, x and z from and to, at y. A box whose eight corners all lie behind it is hidden wholly.
 *  The lowest feet of what lies there are behind the windshield's header, so corners count from y 1400 up. */
const ROOF = { y: 1340, x: [1060, 3500], z: 590 };
const roofed = (p, { min: a, max: b }) => { for (let i = 0; i < 8; i++) { const x = i & 1 ? b.x : a.x, y = Math.max(1400, i & 2 ? b.y : a.y), z = i & 4 ? b.z : a.z, t = (ROOF.y - p.y) / (y - p.y), X = p.x + t * (x - p.x), Z = p.z + t * (z - p.z); if (!(p.y < ROOF.y && y > ROOF.y && X > ROOF.x[0] && X < ROOF.x[1] && Math.abs(Z) < ROOF.z)) return false; } return true; };
/** What lies on the roof: not drawn while it is outside the picture, or while the eye stands so low before the nose that the hood hides it. */
export function overhead(G, on = false) {
  const box = new THREE.Box3().setFromObject(G), now = new THREE.Box3(); return only(G, (p, view) => (!view || view.intersectsBox(now.copy(box).applyMatrix4(G.matrixWorld))) && !(p.x < -900 && Math.abs(p.z) < 700 && (650 - p.y) / (-600 - p.x) > (1600 - p.y) / (900 - p.x)) && !(on && !sky.top && roofed(p, box)));
}
/** A group whose own pieces are drawn only while on(eye, view) says that they can be seen. */
export function only(G, on) {
  const L = [...G.children], own = G.userData.eye; let was = true;
  G.userData.eye = (p, reach, view, ...more) => { own?.(p, reach, view, ...more); const is = on(from(G, p), view); if (is !== was) { was = is; for (const o of L) o.visible = is; } }; return G;
}
const clip = new THREE.Matrix4(); let hid = null;
/** Leaves out every mesh whose own box lies wholly outside the picture. three.js asks a ball round it, which long and flat parts slip through. `both` is the
 *  camera's projection times its view. unseen: groups that cannot be seen at all from where the eye is. */
export function boxed(root, both, unseen = null) {
  root.traverseVisible((o) => {
    if (!o.isMesh || !o.frustumCulled || o.isInstancedMesh || o.isSkinnedMesh) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const { min: a, max: b } = g.boundingBox, e = clip.multiplyMatrices(both, o.matrixWorld).elements; let out = 63;
    for (let i = 0; i < 8 && out; i++) { const x = i & 1 ? b.x : a.x, y = i & 2 ? b.y : a.y, z = i & 4 ? b.z : a.z, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14], W = e[3] * x + e[7] * y + e[11] * z + e[15]; out &= (X < -W ? 1 : 0) | (X > W ? 2 : 0) | (Y < -W ? 4 : 0) | (Y > W ? 8 : 0) | (Z < -W ? 16 : 0) | (Z > W ? 32 : 0); }
    o.layers.mask = out ? 0 : 1;
  });
  if (unseen || hid) { for (const G of unseen || hid) G.traverse((o) => { if (o.isMesh && (unseen || o.isInstancedMesh || o.isSkinnedMesh || !o.frustumCulled)) o.layers.mask = unseen ? 0 : 1; }); hid = unseen; }
}
/** A group built twice: make(group, tail) fills it. mid, r: the ball it fits in; near: how much nearer or further than a tire's reach it turns plain, or than
 *  `own`, the reach of the levels that keep their tires plain; shows(eye): whether the eye stands where more than the rough shape can be seen. */
export function twoCuts(name, make, { mid, r, near = 0.8, k = 0.42, shows = () => true }) {
  const G = new THREE.Group(); G.name = name; make(G, ''); const full = [...G.children]; coarser(k, () => make(G, ' far')); const plain = G.children.slice(full.length), c = new THREE.Vector3(...mid); let was = -1;
  const show = (n) => { if (n === was) return; was = n; for (const o of full) o.visible = n === 2; for (const o of plain) o.visible = n === 1; }; show(1);
  G.userData.eye = (p, reach = 3400, view = null, own = reach) => { const s = met(G, c, r, p, view); show(!s.on ? 0 : s.far - r * 0.5 < own * near && shows(from(G, p)) ? 2 : 1); };
  G.userData.whole = () => { was = -1; for (const o of G.children) o.visible = true; }; return G;
}
