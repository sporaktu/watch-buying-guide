// STUB: dial plate and print, applied markers, date, rehaut. The agent building this part replaces the whole file; the export's name and what it returns stay.
import * as THREE from '../../vendor/three.module.js';

export function buildDial({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  return { group, tick(date, dt) {} };
}
