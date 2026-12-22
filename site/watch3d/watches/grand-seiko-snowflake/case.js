// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCase({ F }) {
  const group = new THREE.Group();
  group.name = 'case';
  group.add(new THREE.Mesh(lathe([[[0, D.footZ], [D.caseR, D.footZ], [D.caseR, D.caseTopZ-1.2], [0, D.caseTopZ-1.2]]]), F.tiSatin));
  return { group };
}
