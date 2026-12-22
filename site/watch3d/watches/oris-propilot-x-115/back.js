// Placeholder: the ring round the back glass, plain, and the glass. Drawn as seen from the back.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildBack({ M, F }) {
  const group = new THREE.Group(); group.rotation.y = Math.PI;
  const add = (g, m, n = '') => { const o = new THREE.Mesh(g, m); o.name = n; group.add(o); };
  add(lathe([[[21.4, -1.6], [D.backFluteR1, -1.4]], [[D.backFluteR1, -1.4], [D.backFluteR0, -D.backFluteZ0]], [[D.backFluteR0, -D.backFluteZ0], [D.backRidgeR, 1.2]], [[D.backRidgeR, 1.2], [D.backRimR, -D.backRimZ]], [[D.backRimR, -D.backRimZ], [D.windowR, -D.backRimZ - 0.2], [D.windowR, 0.1]]]), F.ti);
  const glass = new THREE.CircleGeometry(D.windowR, 96); glass.translate(0, 0, -D.backZ); add(glass, M.crystal, 'crystal back');
  return { group };
}
