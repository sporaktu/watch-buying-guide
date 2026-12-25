import * as THREE from '../../vendor/three.module.js';
import { D, dropAt } from './dims.js';
function buildDial({ model }) {
  const group = new THREE.Group(); group.name = 'dial';
  const s = new THREE.Shape(Array.from({ length: 160 }, (_, i) => new THREE.Vector2(...dropAt(D.OPENING, i / 160 * Math.PI * 2, D.dialInset - 0.2))));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: { silver: 0xc9cacb, black: 0x121316, white: 0xe6e6e4 }[model.dial], roughness: 0.5 })); m.name = 'dial plate'; m.position.z = D.dialZ; group.add(m);
  return { group };
}
export default { buildDial };
