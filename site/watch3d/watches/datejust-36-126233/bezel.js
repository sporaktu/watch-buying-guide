// PLACEHOLDER: plain shapes at the right sizes until this part's builder replaces the file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildBezel({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.bezelInnerR, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.fluteR1, D.fluteZ1], [D.fluteR0, D.fluteZ0], [D.bezelInnerR, D.bezelRingZ], [D.bezelInnerR, D.bezelZ0]]]), F.gold));
  return { group };
}
