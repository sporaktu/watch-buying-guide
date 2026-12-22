// Placeholder: a pale disc and the rehaut.
import * as THREE from '../../vendor/three.module.js';
import { flatRing, lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { SILVER } from './finish.js';
export function buildDial({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(flatRing(0.01, D.ringR, D.dialZ), new THREE.MeshPhysicalMaterial({ color: SILVER, roughness: 0.6 })));
  group.add(new THREE.Mesh(lathe([[[D.rehautR, D.rehautZ], [D.ringR, D.dialZ]]]), M.rehaut));
  return { group };
}
