// Placeholder: a plain disc of the right size, until the real part lands.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildDial({ M, F }) {
  const group = new THREE.Group();
  group.name = 'dial';
  group.add(new THREE.Mesh(lathe([[[0, D.dialZ - D.dialThick], [D.dialR, D.dialZ - D.dialThick]], [[D.dialR, D.dialZ - D.dialThick], [D.dialR, D.dialZ]], [[D.dialR, D.dialZ], [0, D.dialZ]]]), F.dial));
  return { group };
}
