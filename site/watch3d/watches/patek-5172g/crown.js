// Placeholder: replaced by its builder.
import * as THREE from '../../vendor/three.module.js';

export async function buildCrown({ F, D }) {
  const group = new THREE.Group(), pushers = {};
  const rod = (r, x0, x1) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, x1 - x0, 32), F.gold); m.rotation.x = Math.PI / 2; m.position.z = (x0 + x1) / 2; return m; };
  for (const [key, k] of [['crown', 0], ['start', 1], ['reset', -1]]) {
    const g = new THREE.Group(), moving = new THREE.Group(), d = k ? D.pusherDir(k) : [1, 0, 0];
    moving.add(k ? rod(D.pusherR, 20, D.pusherX1) : rod(D.crownR, D.crownX0, D.crownX1)); g.add(moving); g.userData.moving = moving;
    g.position.z = D.crownZ; g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...d)); group.add(g);
    if (k) pushers[key] = g;
  }
  return { group, pushers };
}
