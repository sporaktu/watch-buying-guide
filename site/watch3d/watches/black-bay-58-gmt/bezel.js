// PLACEHOLDER: a plain ring. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBezel({ M }) {
  const group = new THREE.Group(), ring = new THREE.Group();
  ring.add(new THREE.Mesh(lathe([[[D.bezelR, D.bezelZ0], [D.rimR, D.rimZ]], [[D.rimR, D.rimZ], [D.insertR1, D.insertZ1]]]), M.polished));
  ring.add(new THREE.Mesh(lathe([[[D.insertR1, D.insertZ1], [D.insertR0, D.insertZ0]]]), M.dark));
  group.add(ring);
  return { group, ring };
}
