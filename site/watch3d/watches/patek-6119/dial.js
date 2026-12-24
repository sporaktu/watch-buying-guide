// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export function buildDial({ F, D }) {
  const group = new THREE.Group(); group.name = 'dial';
  group.add(new THREE.Mesh(lathe([[[0, D.dialTop - D.dialT], [D.dialR, D.dialTop - D.dialT], [D.dialR, D.dialTop], [0, D.dialTop], [0, D.dialTop - D.dialT]]]), F.dark));
  return { group };
}
