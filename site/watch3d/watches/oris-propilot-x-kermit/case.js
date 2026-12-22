// Placeholder: a plain disc of the right size, until the real part lands.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCase({ M, F }) {
  const group = new THREE.Group();
  group.name = 'case';
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.bezelRootR - 0.4, 0]], [[D.bezelRootR - 0.4, 0], [D.bezelRootR - 0.4, D.caseTop]], [[D.bezelRootR - 0.4, D.caseTop], [0, D.caseTop]]]), F.ti));
  return { group };
}
