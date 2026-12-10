// Placeholder until the part is built.
import * as THREE from '../../vendor/three.module.js';

export async function buildNumerals({ report }) {
  report.warnings.push('numerals: placeholder, nothing built yet');
  return { group: new THREE.Group() };
}
