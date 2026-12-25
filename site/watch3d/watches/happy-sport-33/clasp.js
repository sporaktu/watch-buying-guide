// Placeholder: clasp.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

function buildClasp({ F, metals, model }) {
  const group = new THREE.Group(); group.name = 'clasp';
  
  return { group };
}
export default { buildClasp };
