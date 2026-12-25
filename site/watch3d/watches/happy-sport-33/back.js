// Placeholder: back.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

function buildBack({ F, metals, model }) {
  const group = new THREE.Group(); group.name = 'back';
  group.add(new THREE.Mesh(lathe([D.backTable.slice().reverse()]), metals(model).body.polished));
  return { group };
}
export default { buildBack };
