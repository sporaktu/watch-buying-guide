// PLACEHOLDER: a disc the size of the bezel, so the watch loads while the real part is written. The real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ M }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  // One run of [radius, height] points round the cross-section, anticlockwise with the radius to the right.
  group.add(new THREE.Mesh(lathe([[[0, D.bezelZ0], [D.bezelR, D.bezelZ0], [D.bezelR, D.bezelTop], [0, D.bezelTop]]]), M.polished));
  return { group };
}
