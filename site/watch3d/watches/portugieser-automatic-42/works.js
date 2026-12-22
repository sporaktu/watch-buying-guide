// PLACEHOLDER: replaced by the real part. See the contract in index.js.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { H, AT } from './calibre.js';
export async function buildWorks({ M, F, model }) {
  const group = new THREE.Group();
  const add = (geo, mat, name, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const cyl = (r, z0, z1, seg = 96) => new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  add(cyl(18.4, H.plateBottom, H.plate), M.satin, 'plate'); add(new THREE.TorusGeometry(AT.balanceR - 0.2, 0.25, 8, 64), F.gold, 'balance', ...AT.balance, H.balanceHigh);
  return { group };
}
