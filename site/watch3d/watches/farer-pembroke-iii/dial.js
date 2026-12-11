// PLACEHOLDER: a stand-in so the watch loads while this part is being built. Replace the whole file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildDial({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const m = new THREE.Mesh(new THREE.CircleGeometry(D.ringR1, 64), F.dialLume);
  m.position.z = D.dialZ; group.add(m);
  report.warnings.push('dial: placeholder');
  return { group };
}
