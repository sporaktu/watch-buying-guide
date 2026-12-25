// Placeholder: buckle.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

function buildBuckle({ F, metals, model }) {
  const group = new THREE.Group(); group.name = 'buckle';
  
  return { group };
}
export default { buildBuckle };
