// Placeholder: a plain disc of the case's size, until the real part lands.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildCase({ M }) {
  const group = new THREE.Group();
  group.name = 'case';
  group.add(new THREE.Mesh(lathe([[[17, 0], [D.caseR, 0], [D.caseR, D.caseTop], [16, D.caseTop]]]), M.brushed));
  return { group };
}
