// Placeholder: an empty group with the name the stage looks for, until the real hands land.
import * as THREE from '../../vendor/three.module.js';

export async function buildHands() {
  const group = new THREE.Group();
  group.name = 'hands';
  return { group, tick() {} };
}
