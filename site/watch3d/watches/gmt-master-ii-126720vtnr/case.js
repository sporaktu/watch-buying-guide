// Placeholder for case.js — replaced by Case Builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildCase({ M }) {
  const group = new THREE.Group();
  group.name = 'case';
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.caseR, 0], [D.caseR, D.caseTop], [0, D.caseTop]]]), M.brushed));
  return { group };
}
