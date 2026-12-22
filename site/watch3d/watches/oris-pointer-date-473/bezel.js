// placeholder
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildBezel({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.dialR, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelR, D.bezelEdgeZ], [D.dialR, D.bezelEdgeZ]]]), M.polished));
  return { group };
}
