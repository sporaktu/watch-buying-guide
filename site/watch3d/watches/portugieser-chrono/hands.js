// Placeholder until the part is built.
import * as THREE from '../../vendor/three.module.js';

export async function buildHands({ report }) {
  report.warnings.push('hands: placeholder, nothing built yet');
  return { group: new THREE.Group() };
}
