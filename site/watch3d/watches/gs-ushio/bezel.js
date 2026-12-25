import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ F }) {      // placeholder
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.glassR, D.bezelZ0], [D.bezelR, D.bezelLandZ0], [D.bezelR, D.bezelLandZ1], [D.insertR1, D.bezelZ1], [D.glassR, D.glassEdgeZ]]]), F.tiMirror));
  return { group };
}
