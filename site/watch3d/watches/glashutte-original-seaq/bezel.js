// PLACEHOLDER: a plain disc of this part's size, to be replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ M, F }) {
  const group = new THREE.Group();
  const ring = new THREE.Group();
  const mat = F.ceramic.clone(); mat.color.setHex(0x122a4d);
  ring.add(new THREE.Mesh(lathe([[[D.insertR0, D.toothZ0], [D.toothR, D.toothZ0], [D.toothR, D.toothZ1], [D.insertR0, D.insertZ0]]]), mat));
  group.add(ring);
  return { group, ring };
}
