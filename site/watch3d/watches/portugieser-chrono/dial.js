// Placeholder until the part is built.
import * as THREE from '../../vendor/three.module.js';

export async function buildDial({ report }) {
  report.warnings.push('dial: placeholder, nothing built yet');
  return { group: new THREE.Group() };
}
