import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildDial({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.bezelEdgeZ], [D.rehautR, D.bezelEdgeZ], [D.rehautR, D.bezelEdgeZ + 0.2], [0, D.bezelEdgeZ + 0.2]]]), M.brushed));
  return { group };
}
