// PLACEHOLDER: plain shapes in the right places.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export function buildClasp({ M, F, S }) {
  const group = new THREE.Group();
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
  for (let k = 0; k < S.o.bars; k++) for (const s of [1, -1]) { const u = S.hinge[k] + S.o.bar / 2, q = S.loop(s > 0 ? u : 2 * S.half - u), g = new THREE.BoxGeometry(S.o.barW, S.o.bar - 0.1, S.o.barT); g.rotateX(Math.atan2(q.T[1], q.T[0])); g.translate(0, q.P[0], q.P[1]); add(g, F.satin, 'bar'); }
  return { group };
}
