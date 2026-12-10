// Placeholder until the part is built.
import * as THREE from '../../vendor/three.module.js';

export async function buildCase({ report }) {
  report.warnings.push('case: placeholder, nothing built yet');
  return { group: new THREE.Group() };
}
