// STUB: hour, minute, seconds and 24-hour hands. The agent building this part replaces the whole file; the export's name and what it returns stay.
import * as THREE from '../../vendor/three.module.js';

export function buildHands({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  return { group, tick(date, dt) {} };
}
