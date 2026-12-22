// Placeholder: replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildDial({ F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.flankTop - 0.4], [D.dialR, D.flankTop - 0.4], [D.dialR, D.dialZ + 0.3], [0, D.dialZ + 0.3]]]), F.deep));
  return { group };
}
