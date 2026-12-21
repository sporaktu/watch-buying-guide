// Placeholder: an empty group named hands.
import * as THREE from '../../vendor/three.module.js';

export async function buildHands() {
  const group = new THREE.Group();
  group.name = 'hands';
  return { group, tick() {} };
}
