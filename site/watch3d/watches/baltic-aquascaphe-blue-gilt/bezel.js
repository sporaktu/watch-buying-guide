// PLACEHOLDER: replaced by the part's builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBezel({ M, F, report }) {
  const group = new THREE.Group();
  const ring = new THREE.Group(); ring.add(new THREE.Mesh(lathe([[[D.toothR, D.toothZ0], [D.toothR, D.toothZ1]], [[D.toothR, D.toothZ1], [D.ringR0, D.ringZ]]], { segs: 96 }), M.brushed)); group.add(ring);
  return { group, ring };
}
