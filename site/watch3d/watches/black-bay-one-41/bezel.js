// PLACEHOLDER: a plain solid of the part's size, until the part is built.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.bezelInnerR, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelR, D.bezelWallZ], [D.bezelEdgeR, D.bezelEdgeZ], [D.bezelCrestR, D.bezelTop], [D.bezelInnerR, D.bezelTop], [D.bezelInnerR, D.bezelZ0]]]), M.polished));
  return { group };
}
