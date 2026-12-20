// PLACEHOLDER: a disc the size of the dial, so the watch loads while the real part is written. The real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildDial({ M }) {
  const group = new THREE.Group();
  group.name = 'dial';
  // One run of [radius, height] points round the cross-section, anticlockwise with the radius to the right.
  group.add(new THREE.Mesh(lathe([[[0, D.dialZ - 0.1], [D.dialR, D.dialZ - 0.1], [D.dialR, D.dialZ], [0, D.dialZ]]]), M.dark));
  return { group };
}
