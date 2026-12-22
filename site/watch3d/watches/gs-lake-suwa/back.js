// PLACEHOLDER: a plain ring, until the part is built.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildBack({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.backWinR, D.backZ], [D.backR, D.backZ]], [[D.backR, D.backZ], [D.backR, 0]]], { segs: 96 }), M.brushed));
  return { group };
}
