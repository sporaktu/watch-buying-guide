import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildBezel({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.bezelMid, D.bezelZ0], [D.bezelMid, D.bezelBandZ]], [[D.bezelMid, D.bezelBandZ], [D.faceMid, D.bezelTop]], [[D.faceMid, D.bezelTop], [D.bezelOpenR, D.bezelTop]]], { segs: 8, phi0: Math.PI / 8 }), F.polished));
  const g = new THREE.Mesh(lathe([[[D.glassR, D.glassTop], [0, D.glassTop]]]), M.crystal); g.name = 'crystal-top'; group.add(g);
  return { group };
}
