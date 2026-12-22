import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildDial({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.dialZ - 0.4], [D.dialR, D.dialZ - 0.4], [D.dialR, D.dialZ], [0, D.dialZ]]]), F.sun));
  group.add(new THREE.Mesh(lathe([[[D.flangeInR, D.dialZ], [D.bezelInR, D.dialZ], [D.bezelInR, D.flangeZ], [D.flangeR, D.flangeZ], [D.flangeInR, D.flangeInZ], [D.flangeInR, D.dialZ]]]), F.velvet));
  return { group };
}
