import * as THREE from '../../vendor/three.module.js';

// Placeholder.
export async function buildHands() {
  const group = new THREE.Group();
  group.name = 'hands';
  return { group, tick() {} };
}
