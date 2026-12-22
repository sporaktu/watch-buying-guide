// STAND-IN: plain shapes at the right sizes, so the page runs before this part is built.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

const ring = (r0, r1, z0, z1, mat) => new THREE.Mesh(new THREE.LatheGeometry([[r0, z0], [r1, z0], [r1, z1], [r0, z1], [r0, z0]].map(([r, z]) => new THREE.Vector2(r, z)), 96).rotateX(Math.PI / 2), mat);

export function buildCase({ M, F }) {
  const group = new THREE.Group();
  const body = ring(D.seatR - 0.2, D.caseR, 0, D.caseTop, F.flank);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX1 - D.crownX0 + 0.4, 48).rotateZ(Math.PI / 2), F.crown);
  crown.position.set((D.crownX0 + D.crownX1) / 2 - 0.2, 0, D.crownZ);
  group.add(body, crown);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(3, 9, 3), F.case);
    lug.position.set(sx * 11.7, sy * 19, 1.2);
    group.add(lug);
  }
  return { group };
}
