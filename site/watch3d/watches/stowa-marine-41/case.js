// PLACEHOLDER: plain shapes in the right places.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildCase({ M, F, S }) {
  const group = new THREE.Group();
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
  add(lathe([[[D.casingR, 0], [D.bandR, 0]], [[D.bandR, 0], [D.bandR, D.bandTop]], [[D.bandR, D.bandTop], [D.casingR, D.bandTop]]]), F.steel, 'band');
  for (const x of [-1, 1]) for (const y of [-1, 1]) { const g = new THREE.BoxGeometry(2.4, 11, 3); g.translate(x * 12.3, y * 19.6, 1); add(g, F.steel, 'lug'); }
  return { group };
}
