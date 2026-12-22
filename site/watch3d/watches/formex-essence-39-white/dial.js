// Placeholder: a disc of the part's size.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildDial({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 5], [D.ringOut, 5], [D.ringOut, D.bezelTopZ], [0, D.bezelTopZ]]]), F.dial));
  return { group };
}
