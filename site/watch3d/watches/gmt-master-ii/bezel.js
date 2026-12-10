// STUB: the turning bezel: steel ring, teeth and ceramic insert. ring is the group that turns about Z, grip the mesh that is pressed. The agent building this part replaces the whole file; the export's name and what it returns stay.
import * as THREE from '../../vendor/three.module.js';

export function buildBezel({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  return { group, ring: group, grip: null };
}
