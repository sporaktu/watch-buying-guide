// Placeholder, replaced by the part's builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildDial({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[1e-4, 6], [D.dialR, 6]], [[D.dialR, 6], [D.dialR, D.dialZ]], [[D.dialR, D.dialZ], [1e-4, D.dialZ]]]), M.brushed));
  return { group };
}
