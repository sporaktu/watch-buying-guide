import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildDial({ M, F, D }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.dialR, D.dialTop - 0.4], [D.dialR, D.dialZ(D.dialR)], [D.rollR, D.dialTop], [0, D.dialTop]]]), M.satin));
  return { group };
}
