// PLACEHOLDER: a disc the size of the back, so the watch loads while the real part is written. The real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBack({ M }) {
  const group = new THREE.Group();
  group.name = 'back';
  // One run of [radius, height] points round the cross-section, anticlockwise with the radius to the right.
  group.add(new THREE.Mesh(lathe([[[0, D.backZ], [D.backR, D.backZ], [D.backR, 0], [0, 0]]]), M.brushed));
  return { group };
}
