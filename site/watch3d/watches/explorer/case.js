// PLACEHOLDER: mid-case, lugs and crown. Replaced by the real part; until then it builds nothing and says so in the report.
import * as THREE from '../../vendor/three.module.js';

export function buildCase({ report }) {
  const group = new THREE.Group();
  group.name = 'case';
  if (report) report.warnings.push('case: placeholder, not built yet');
  return { group };
}
