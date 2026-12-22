// STAND-IN: replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBack({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0.001, D.backZ], [D.backCrestR, D.backZ]], [[D.backCrestR, D.backZ], [D.backR, D.underZ]]], { segs: 96 }), M.polished));
  return { group };
}
