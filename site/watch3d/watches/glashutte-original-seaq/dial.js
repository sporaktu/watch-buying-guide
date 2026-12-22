// PLACEHOLDER: a plain disc of this part's size, to be replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildDial({ M, F }) {
  const group = new THREE.Group();
  const mat = F.dial.clone(); mat.color.setHex(0x143659);
  group.add(new THREE.Mesh(lathe([[[D.rehautR, D.dialZ - 0.4], [D.rehautR, D.dialZ], [0, D.dialZ]]]), mat));
  return { group };
}
