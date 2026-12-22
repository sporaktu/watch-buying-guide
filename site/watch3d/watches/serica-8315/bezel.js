// Placeholder: the bezel as a plain ring.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBezel({ M }) {
  const group = new THREE.Group(), ring = new THREE.Group(); group.add(ring);
  ring.add(new THREE.Mesh(lathe([[[D.bezelR, D.bezelZ0], [D.bezelR, D.insertZ1]], [[D.bezelR, D.insertZ1], [D.insertR0, D.insertZ0]]], { segs: 128 }), M.polished));
  return { group, ring };
}
