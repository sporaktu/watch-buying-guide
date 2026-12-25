// Placeholder: dial.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

function buildDial({ F, metals, model }) {
  const group = new THREE.Group(); group.name = 'dial';
  const m = new THREE.Mesh(new THREE.CircleGeometry(D.dialR, 96), new THREE.MeshStandardMaterial({ color: 0xe6e6e5, roughness: 0.5 })); m.position.z = D.dialZ; group.add(m);
  return { group };
}
export default { buildDial };
