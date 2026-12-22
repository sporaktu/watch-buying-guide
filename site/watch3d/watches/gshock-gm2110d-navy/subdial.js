// PLACEHOLDER: a simple body of the right size, until its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildSubdial({ F }) {
  const group = new THREE.Group(), hand = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5, 0.2), F.black);
  hand.position.set(D.sub[0], D.sub[1], D.dayHandZ[0] + 0.1);
  group.add(hand);
  return { group, tick(date, dt, camera, state) { hand.rotation.z = -(13.5 + 25.5 * state.day) * Math.PI / 180; } };
}
