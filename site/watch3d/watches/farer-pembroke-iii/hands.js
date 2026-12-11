// PLACEHOLDER: a stand-in so the watch loads while this part is being built. Replace the whole file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildHands({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, D.minuteLen, 0.1), F.navyHand);
  m.position.set(0, D.minuteLen / 2, D.minuteZ); group.add(m);
  report.warnings.push('hands: placeholder');
  return { group };
}
