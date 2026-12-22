// Placeholder: no hands, until the real part lands.
import * as THREE from '../../vendor/three.module.js';

export function buildHands() {
  const group = new THREE.Group();
  group.name = 'hands';
  return { group, tick() {} };
}
