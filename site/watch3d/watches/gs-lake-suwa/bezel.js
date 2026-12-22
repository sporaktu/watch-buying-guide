// PLACEHOLDER: the bezel's section without finish, until the part is built.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export async function buildBezel({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.bezelR, D.bezelZ0], [D.bezelR, D.bezelWallZ]], [[D.bezelR, D.bezelWallZ], [D.bezelTopR1, D.bezelTopZ]], [[D.bezelTopR0, D.bezelTopZ], [D.glassR, D.bezelLipZ]]], { segs: 128 }), F.zaratsu));
  group.add(new THREE.Mesh(lathe([[[D.bezelTopR1, D.bezelTopZ], [D.bezelTopR0, D.bezelTopZ]]], { segs: 128 }), M.brushed));
  return { group };
}
