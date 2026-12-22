// Placeholder: a plain ring of the right size, until the real part lands.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildBezel({ F }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  group.add(new THREE.Mesh(lathe([[[D.rehautFootR, D.toothLowZ], [D.bezelR, D.toothLowZ]], [[D.bezelR, D.toothLowZ], [D.bezelR, D.toothTopZ]], [[D.bezelR, D.toothTopZ], [D.bezelRingR, D.bezelTopZ], [D.bezelInR, D.bezelTopZ]]]), F.ti));
  return { group };
}
