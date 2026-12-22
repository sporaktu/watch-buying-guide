// PLACEHOLDER: replaced by the part's builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildCase({ M, F, report }) {
  const group = new THREE.Group();
  const m = new THREE.Mesh(lathe([[[D.caseR, 0], [D.caseR, 4.7]], [[D.caseR, 4.7], [D.boreR, 5.2]]], { segs: 96 }), M.brushed); m.castShadow = m.receiveShadow = true; group.add(m);
  return { group };
}
