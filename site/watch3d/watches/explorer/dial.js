// PLACEHOLDER: dial, rehaut and applied markers. Replaced by the real part; until then it builds nothing and says so in the report.
import * as THREE from '../../vendor/three.module.js';

export function buildDial({ report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  if (report) report.warnings.push('dial: placeholder, not built yet');
  return { group };
}
