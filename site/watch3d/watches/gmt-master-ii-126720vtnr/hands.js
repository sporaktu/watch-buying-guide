// Placeholder for hands.js — replaced by Hands Builder.
import * as THREE from '../../vendor/three.module.js';

export function buildHands() {
  const group = new THREE.Group();
  group.name = 'hands';
  return { group, tick() {} };
}
