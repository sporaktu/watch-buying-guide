// placeholder
import * as THREE from '../../vendor/three.module.js';
export async function buildHands() {
  const group = new THREE.Group();
  return { group, below: new THREE.Group(), tick() {} };
}
