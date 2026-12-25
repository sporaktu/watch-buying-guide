// Placeholder: crown.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

function buildCrown({ F, metals, model }) {
  const group = new THREE.Group(); group.name = 'crown';
  const m = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX1 - D.crownX0, 10), metals(model).trim.polished); m.rotation.z = Math.PI / 2; m.position.set((D.crownX0 + D.crownX1) / 2, 0, D.crownZ); group.add(m);
  return { group };
}
export default { buildCrown };
