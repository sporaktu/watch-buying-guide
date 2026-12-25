// Placeholder: back movement.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

function buildMovement({ F, metals, model }) {
  const group = new THREE.Group(); group.name = 'back movement';
  const m = new THREE.Mesh(new THREE.CylinderGeometry(D.moveR, D.moveR, D.moveTop - D.moveLow, 64), F.steel.satin); m.rotation.x = Math.PI / 2; m.position.z = (D.moveTop + D.moveLow) / 2; group.add(m);
  return { group };
}
export default { buildMovement };
