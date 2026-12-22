// Placeholder: the bezel is not built yet.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export function buildBezel({ F }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const add = (r, z0, z1, m) => { const g = new THREE.CylinderGeometry(r, r, z1 - z0, 96).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 9, p.getY(i) / 9); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); };
  add(D.bezelR, D.bezelZ0, D.dialZ - 0.1, F.ti);
  return { group };
}
