// PLACEHOLDER: replaced by the real part. See the contract in index.js.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

export async function buildApplied({ M, F, model }) {
  const group = new THREE.Group();
  const add = (geo, mat, name, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const cyl = (r, z0, z1, seg = 96) => new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, m = add(new THREE.BoxGeometry(D.markerW, D.markerL, 0.4), F[model.hands], 'block', D.markerR * Math.sin(t), D.markerR * Math.cos(t), D.markerTop - 0.2); m.rotation.z = -t; }
  return { group };
}
