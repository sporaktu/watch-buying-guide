// PLACEHOLDER: the case as one plain solid, and four buttons.
import * as THREE from '../../vendor/three.module.js';
import { D, round4 } from './dims.js';
export async function buildCase({ S }) {
  const group = new THREE.Group(), line = round4(D.body, 0), shape = new THREE.Shape(line.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: D.shelfZ - D.lugLow - 0.4, bevelEnabled: false }); g.translate(0, 0, D.lugLow);
  group.add(new THREE.Mesh(g, S.polished));
  const buttons = {};
  for (const [name, [sx, sy]] of Object.entries(D.btnAt)) {
    const o = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(D.btnR, D.btnR, 2, 24), S.polished);
    b.rotation.z = Math.PI / 2; b.position.x = -sx; o.add(b); o.position.set(sx * D.btnX, sy * D.btnY, D.btnZ); o.name = `button ${name}`; buttons[name] = o; group.add(o);
  }
  return { group, buttons };
}
