// PLACEHOLDER: bezel, crystal and gasket. Replaced by the real part; until then it builds nothing and says so in the report.
import * as THREE from '../../vendor/three.module.js';

export function buildBezel({ report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  if (report) report.warnings.push('bezel: placeholder, not built yet');
  return { group };
}
