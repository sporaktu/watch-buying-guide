// STUB: solid screwed case back. The agent building this part replaces the whole file; the export's name and what it returns stay.
import * as THREE from '../../vendor/three.module.js';

export function buildBack({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'case back';
  return { group };
}
