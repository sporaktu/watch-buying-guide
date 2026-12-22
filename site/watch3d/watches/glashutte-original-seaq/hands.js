// PLACEHOLDER: no hands yet, to be replaced by the real part.
import * as THREE from '../../vendor/three.module.js';

export async function buildHands() {
  const group = new THREE.Group();
  group.name = 'hands';
  return { group, tick() {} };
}
