// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
export function buildBack({ F, D }) {
  const group = new THREE.Group(); group.name = 'back';
  const rows = Array.from({ length: 20 }, (_, i) => { const r = 15.45 * i / 19; return [r, D.backFace(r)]; });
  group.add(new THREE.Mesh(lathe([[...rows, [D.backR, -0.4], [D.backR, 0]]]), F.steel));
  return { group };
}
