// STAND-IN: plain shapes at the right sizes, so the page runs before this part is built.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

const ring = (r0, r1, z0, z1, mat) => new THREE.Mesh(new THREE.LatheGeometry([[r0, z0], [r1, z0], [r1, z1], [r0, z1], [r0, z0]].map(([r, z]) => new THREE.Vector2(r, z)), 96).rotateX(Math.PI / 2), mat);

export function buildBack({ M, F }) {
  const group = new THREE.Group();
  group.add(ring(D.backGlassR, D.backRingR, D.backZ, 0.2, F.flank));
  const glass = new THREE.Mesh(new THREE.CircleGeometry(D.backGlassR, 96).rotateY(Math.PI), M.crystal);
  glass.name = 'crystal back'; glass.position.z = D.backGlassZ;
  group.add(glass);
  return { group };
}
