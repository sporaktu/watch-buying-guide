import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.caseTop], [D.bezelR, D.caseTop], [D.bezelR, D.bezelEdgeZ], [0, D.bezelEdgeZ]]]), M.brushed));
  return { group };
}
