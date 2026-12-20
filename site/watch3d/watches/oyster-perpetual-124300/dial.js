import * as THREE from '../../vendor/three.module.js';
import { flatRing } from '../../kit/geo.js';
import { D } from './dims.js';
import { OP_COLORS } from './finish.js';

export async function buildDial() {
  const group = new THREE.Group();
  group.name = 'dial';
  const mat = new THREE.MeshStandardMaterial({ color: OP_COLORS.dialGreen, roughness: 0.2 });
  group.add(new THREE.Mesh(flatRing(0, D.dialR, D.dialZ, { segs: 64 }), mat));
  return { group };
}
