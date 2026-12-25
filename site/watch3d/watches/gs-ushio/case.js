import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCase({ F }) {      // placeholder
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.underR, 0], [20, 3], [D.caseTopR, D.caseTopZ], [0, D.caseTopZ]]]), F.tiMirror));
  return { group };
}
