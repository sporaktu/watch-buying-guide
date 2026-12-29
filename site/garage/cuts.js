// Shapes in two cuts: the full one while the eye is near, a plain one for the rest, none at all when they lie outside the picture. The plain cut's meshes
// are named as the full one's with ' far' after it, which is how the bake (tools/bake/truck.js) knows that they stand in the same place.
import * as THREE from '../watch3d/vendor/three.module.js';
import { detail } from './detail.js';

/** Runs make() with everything cut `k` times as finely. */
export function coarser(k, make) { const was = detail.k; detail.k = was * k; try { return make(); } finally { detail.k = was; } }
const ball = new THREE.Sphere(), spot = new THREE.Vector3();
/** Whether a ball round `p` (in o's own frame) shows in the picture, and how far it is from the eye. */
export function met(o, p, r, eye, view) { spot.copy(p).applyMatrix4(o.matrixWorld); ball.set(spot, r); return { on: !view || view.intersectsBall(ball), far: spot.distanceTo(eye) }; }
/** What lies on the roof: not drawn while it is outside the picture, or while the eye stands so low before the nose that the hood hides it. */
export function overhead(G) {
  const box = new THREE.Box3().setFromObject(G), now = new THREE.Box3(); return only(G, (p, view) => (!view || view.intersectsBox(now.copy(box).applyMatrix4(G.matrixWorld))) && !(p.x < -900 && Math.abs(p.z) < 700 && (650 - p.y) / (-600 - p.x) > (1600 - p.y) / (900 - p.x)));
}
/** A group whose own pieces are drawn only while on(eye, view) says that they can be seen. */
export function only(G, on) {
  const L = [...G.children], own = G.userData.eye; let was = true;
  G.userData.eye = (p, reach, view, ...more) => { own?.(p, reach, view, ...more); const is = on(p, view); if (is !== was) { was = is; for (const o of L) o.visible = is; } }; return G;
}
/** A group built twice: make(group, tail) fills it. mid, r: the ball it fits in; near: how much nearer or further than a tire's reach it turns plain, or than
 *  `own`, the reach of the levels that keep their tires plain; shows(eye): whether the eye stands where more than the rough shape can be seen. */
export function twoCuts(name, make, { mid, r, near = 0.8, k = 0.42, shows = () => true }) {
  const G = new THREE.Group(); G.name = name; make(G, ''); const full = [...G.children]; coarser(k, () => make(G, ' far')); const plain = G.children.slice(full.length), c = new THREE.Vector3(...mid); let was = -1;
  const show = (n) => { if (n === was) return; was = n; for (const o of full) o.visible = n === 2; for (const o of plain) o.visible = n === 1; }; show(1);
  G.userData.eye = (p, reach = 3400, view = null, own = reach) => { const s = met(G, c, r, p, view); show(!s.on ? 0 : s.far - r * 0.5 < own * near && shows(p) ? 2 : 1); };
  G.userData.whole = () => { was = -1; for (const o of G.children) o.visible = true; }; return G;
}
