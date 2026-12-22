// PLACEHOLDER: a plain body of the right size, until the real part replaces it.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export function buildCrown({ F }) {
  const group = new THREE.Group(), pushers = {};
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX1 - D.crownX0, 40), F.steel);
  crown.rotation.z = Math.PI / 2; crown.position.set((D.crownX0 + D.crownX1) / 2, 0, D.crownZ); group.add(crown);
  for (const [k, sign] of [['start', 1], ['reset', -1]]) {
    const object = new THREE.Group(); object.rotation.z = sign * D.pusherDeg * Math.PI / 180;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.2, D.pusherW, D.pusherH), F.steel); object.add(cap);
    const set = (t) => cap.position.set(D.pusherR - 0.6 - t * D.pusherTravel, 0, D.pusherZ); set(0);
    group.add(object); pushers[k] = { object, set };
  }
  return { group, pushers };
}
