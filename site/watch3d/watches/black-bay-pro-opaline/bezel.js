// Placeholder, replaced by the part's builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBezel({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[1e-4, D.bezelZ0], [D.bezelR, D.bezelZ0]], [[D.bezelR, D.bezelZ0], [D.bezelR, D.bezelEdgeZ]], [[D.bezelR, D.bezelEdgeZ], [1e-4, D.bezelEdgeZ]]]), M.brushed));
  return { group };
}
