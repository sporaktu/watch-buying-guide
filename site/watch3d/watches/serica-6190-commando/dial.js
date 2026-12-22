// Placeholder: a plain disc, until the real part lands.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export function buildDial({ F }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const o = new THREE.Mesh(new THREE.CircleGeometry(D.dialR, 96), F.dial);
  o.position.z = D.dialZ;
  group.add(o);
  return { group };
}
