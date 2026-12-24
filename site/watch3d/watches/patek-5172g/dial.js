// Placeholder: replaced by its builder.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';

export async function buildDial({ M, F, D, S, look }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[0, 6.4], [D.dialR, 6.4], [D.dialR, 6.6], [0, 6.6]]]), new THREE.MeshStandardMaterial({ color: look.dial.seen, roughness: 0.4 })));
  return { group };
}
