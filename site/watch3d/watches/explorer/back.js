// PLACEHOLDER: case back. Replaced by the real part; until then it builds nothing and says so in the report.
import * as THREE from '../../vendor/three.module.js';

export function buildBack({ report }) {
  const group = new THREE.Group();
  group.name = 'back';
  if (report) report.warnings.push('back: placeholder, not built yet');
  return { group };
}
