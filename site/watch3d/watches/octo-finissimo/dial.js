// PLACEHOLDER, to be replaced by the dial builder.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildDial({ F }) {
  const g = new THREE.Group(), d = new THREE.Mesh(new THREE.CircleGeometry(D.flangeR, 96), F.dial);
  d.position.z = D.dialZ; g.add(d);
  return { group: g };
}
