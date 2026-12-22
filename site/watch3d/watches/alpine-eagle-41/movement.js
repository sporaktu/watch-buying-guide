// Stand-in. Replaced by the movement's builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export async function buildMovement({ F }) {
  const group = new THREE.Group(), g = new THREE.CylinderGeometry(D.movementR, D.movementR, 4.8, 90); g.rotateX(Math.PI / 2); g.translate(0, 0, D.movementZ + 2.4); group.add(new THREE.Mesh(g, F.satin)); return { group };
}
