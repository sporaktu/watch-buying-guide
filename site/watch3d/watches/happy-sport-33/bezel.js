// Placeholder: bezel, wall and crystals.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

function buildBezel({ metals, model }) {
  const group = new THREE.Group(), m = metals(model).trim.polished; group.name = 'bezel';
  group.add(new THREE.Mesh(lathe([D.bezelTable]), m), new THREE.Mesh(lathe([D.wall.slice().reverse()]), m));
  return { group };
}
function buildCrystals({ M }) {
  const group = new THREE.Group(); group.name = 'crystals';
  const plate = (r, z, mat) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 96), mat); m.position.z = z; m.name = 'crystal'; group.add(m); };
  plate(D.glassR, D.glassTop, M.crystal); plate(D.floorR, D.floorTop, M.crystalInner);
  return { group };
}
export default { buildBezel, buildCrystals };
