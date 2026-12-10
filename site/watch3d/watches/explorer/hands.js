// PLACEHOLDER: the three hands. Replaced by the real part; until then it builds nothing and says so in the report.
import * as THREE from '../../vendor/three.module.js';

export function buildHands({ report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  if (report) report.warnings.push('hands: placeholder, not built yet');
  return { group };
}
