// PLACEHOLDER: a plain blue disc, until the part is built.
import * as THREE from '../../vendor/three.module.js';
import { flatRing } from '../../kit/geo.js';
import { D } from './dims.js';
import { COL } from './finish.js';
export async function buildDial() {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(flatRing(0.01, D.flangeR, D.dialZ), new THREE.MeshPhysicalMaterial({ color: COL.dial, roughness: 0.5 })));
  return { group };
}
