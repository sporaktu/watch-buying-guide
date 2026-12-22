// STAND-IN: plain shapes at the right sizes, so the page runs before this part is built.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

import { BLUE } from './finish.js';
const ring = (r0, r1, z0, z1, mat) => new THREE.Mesh(new THREE.LatheGeometry([[r0, z0], [r1, z0], [r1, z1], [r0, z1], [r0, z0]].map(([r, z]) => new THREE.Vector2(r, z)), 96).rotateX(Math.PI / 2), mat);

export function buildDial({ M, F }) {
  const group = new THREE.Group();
  const blue = F.disc.clone(); blue.color.set(BLUE);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(D.dialR, 96), blue);
  disc.position.z = D.dialZ;
  group.add(disc, ring(D.dialR - 0.2, D.ringR1 + 0.3, D.dateDiscZ, D.ringZ0, F.ring));
  return { group };
}
