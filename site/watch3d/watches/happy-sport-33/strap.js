// Placeholder: strap.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

function buildStrap({ F, metals, model }) {
  const group = new THREE.Group(); group.name = 'strap';
  
  return { group };
}
export default { buildStrap };
