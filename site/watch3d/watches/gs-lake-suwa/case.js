// PLACEHOLDER: a plain mid-case and crown, until the part is built.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildCase({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.underR, 0], [D.caseR, 1.15]], [[D.caseR, 1.15], [D.caseR, D.flankTopZ]], [[D.caseR, D.flankTopZ], [D.collarR, D.collarZ]], [[D.collarR, D.collarZ], [D.glassR, D.collarZ]]], { segs: 96 }), F.zaratsu));
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownX2 - D.crownX0, 32), M.polished);
  crown.rotation.z = Math.PI / 2; crown.position.set((D.crownX0 + D.crownX2) / 2, 0, D.crownZ);
  group.add(crown);
  return { group };
}
