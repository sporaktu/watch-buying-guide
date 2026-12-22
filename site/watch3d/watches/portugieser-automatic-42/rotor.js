// PLACEHOLDER: replaced by the real part. See the contract in index.js.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { H, ROTOR } from './calibre.js';
export async function buildRotor({ M, F, model }) {
  const group = new THREE.Group();
  const add = (geo, mat, name, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const cyl = (r, z0, z1, seg = 96) => new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  const a = (90 - ROTOR.axis) * Math.PI / 180;
  add(new THREE.CylinderGeometry(ROTOR.R, ROTOR.R, H.rotor - H.rotorLow, 64, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(a), M.satin, 'weight', 0, 0, (H.rotor + H.rotorLow) / 2);
  return { group };
}
