// PLACEHOLDER: plain shapes in the right places.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildDial({ M, F, S }) {
  const group = new THREE.Group();
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
  const m = new THREE.MeshPhysicalMaterial({ color: F.COL.lacquer, roughness: 0.4 });
  add(new THREE.CylinderGeometry(D.dialR, D.dialR, D.dialT, 96).rotateX(Math.PI / 2).translate(0, 0, D.dialTop - D.dialT / 2), m, 'dial');
  return { group };
}
