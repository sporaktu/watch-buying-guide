// Placeholder: replaced by its builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildStrap({ M, F, D, S, look }) {
  const group = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: look.strap.leather, roughness: 0.8 });
  for (let u = 3; u < 2 * S.half - 3; u += 2) { const q = S.loop(u), b = new THREE.Mesh(new THREE.BoxGeometry(18, 2.2, 2.4), m); b.position.set(0, q.P[0], q.P[1]); b.rotation.x = Math.atan2(q.T[1], q.T[0]); group.add(b); }
  return { group };
}
