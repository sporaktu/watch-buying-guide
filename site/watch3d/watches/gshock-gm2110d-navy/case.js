// PLACEHOLDER: a simple body of the right size, until its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCase({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[17.2, 0], [21, 0], [21, D.ringZ], [17.2, D.ringZ]]]), F.steel));
  const buttons = {};
  for (const [key, sx, sy] of [['A', -1, 1], ['B', 1, 1], ['C', -1, -1], ['D', 1, -1]]) {
    const object = new THREE.Mesh(new THREE.CylinderGeometry(D.buttonR, D.buttonR, 2, 24).rotateZ(Math.PI / 2), F.brushed);
    object.position.set(sx * 21, sy * D.buttonY, D.buttonZ);
    group.add(object);
    buttons[key] = { object, axis: [sx, 0, 0] };
  }
  return { group, buttons };
}
