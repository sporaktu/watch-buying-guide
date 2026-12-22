import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// Placeholder: a plain disc of the part's size.
export async function buildDial({ M, F }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, D.caseTop - 0.2], [D.dialR, D.caseTop - 0.2], [D.dialR, D.dialZ], [0, D.dialZ]]]), F.lacquer));
  return { group };
}
