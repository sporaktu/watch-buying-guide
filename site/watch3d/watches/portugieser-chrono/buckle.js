// Placeholder until the part is built.
import * as THREE from '../../vendor/three.module.js';

export async function buildBuckle({ report }) {
  report.warnings.push('buckle: placeholder, nothing built yet');
  return { group: new THREE.Group() };
}
