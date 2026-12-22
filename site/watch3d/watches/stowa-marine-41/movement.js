// PLACEHOLDER: plain shapes in the right places.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildMovement({ M, F, S }) {
  const group = new THREE.Group();
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
  add(new THREE.CylinderGeometry(D.moveR, D.moveR, D.moveT, 96).rotateX(Math.PI / 2).translate(0, 0, D.moveTop - D.moveT / 2), F.fine, 'plate');
  return { group };
}
