// PLACEHOLDER: replaced by the real part. See the contract in index.js.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { solveStrap, STRAP } from './band.js';
export async function buildClasp({ M, F, model }) {
  const group = new THREE.Group();
  const add = (geo, mat, name, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const cyl = (r, z0, z1, seg = 96) => new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  const S = solveStrap(), c = S.clasp, a = S.at((c.uStraight + c.uEnd) / 2, (c.cover[0] + c.cover[1]) / 2);
  add(new THREE.BoxGeometry(STRAP.coverW, STRAP.coverLen, STRAP.coverThick), M.satin, 'strap short, clasp cover', 0, ...a);
  return { group };
}
