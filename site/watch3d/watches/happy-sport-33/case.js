// Placeholder: case.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

function buildCase({ F, metals, model }) {
  const group = new THREE.Group(); group.name = 'case';
  group.add(new THREE.Mesh(lathe([[[D.bezelR, D.caseTop], [D.caseR, D.flankTop], [D.caseR, D.flankLow], [D.underR, 0]]]), metals(model).body.polished));
  return { group };
}
export default { buildCase };
