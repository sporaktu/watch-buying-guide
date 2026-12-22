import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// PLACEHOLDER: a plain disc of the right size, until the part is built.
export async function buildBezel({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.caseTopZ], [D.bezelR, D.caseTopZ], [D.bezelR, D.glassLowZ - 1.9], [0, D.glassLowZ - 1.9]]]), M.polished));
  return { group };
}
