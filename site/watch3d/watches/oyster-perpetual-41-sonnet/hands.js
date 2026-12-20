// PLACEHOLDER: no hands yet. The real part replaces this file; its group must be named 'hands'.
import * as THREE from '../../vendor/three.module.js';

export async function buildHands() {
  const group = new THREE.Group();
  group.name = 'hands';
  return { group, tick() {} };
}
