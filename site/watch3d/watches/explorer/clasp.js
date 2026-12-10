// PLACEHOLDER: the clasp across the seam. Replaced by the real part; until then it builds nothing and says so in the report.
import * as THREE from '../../vendor/three.module.js';

export function buildClasp({ report }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  if (report) report.warnings.push('clasp: placeholder, not built yet');
  return { group };
}
