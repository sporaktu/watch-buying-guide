// Placeholder: a plate of the case's shape and three pegs.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate, roundPoly } from '../../kit/geo.js';
import { D, tier } from './dims.js';

export async function buildCase({ F }) {
  const group = new THREE.Group(), buttons = {};
  group.add(new THREE.Mesh(bevelPlate(roundPoly(tier('foot')), 0, D.ledgeZ, 0.3, { under: true }), F.brushed));
  for (const [name, [x, y]] of Object.entries(D.btnAt)) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(D.btnR, D.btnR, 3, 32).rotateZ(Math.PI / 2), F.polished);
    b.position.set(x * (D.btnX - 1.5), y * D.btnY, D.btnZ);
    group.add(b); buttons[name] = b;
  }
  return { group, buttons };
}
