// STUB: the folding clasp, one body across the seam. The agent building this part replaces the whole file; the export's name and what it returns stay.
import * as THREE from '../../vendor/three.module.js';

export function buildClasp({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  return { group };
}
