// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
import { lathe, flatRing } from '../../kit/geo.js';
export function buildBezel({ M, F, D }) {
  const group = new THREE.Group(); group.name = 'bezel';
  group.add(new THREE.Mesh(lathe([D.bezel]), F.steel), new THREE.Mesh(flatRing(D.wallR, D.seat1, D.glassEdge - 0.3), F.seat));
  const c = new THREE.Mesh(flatRing(0.001, D.glassR, D.glassTop), M.crystal); c.name = 'crystal'; group.add(c);
  return { group };
}
