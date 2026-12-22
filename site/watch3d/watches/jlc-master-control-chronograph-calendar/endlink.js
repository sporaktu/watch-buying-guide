// PLACEHOLDER: a plain stand-in so the watch loads; the real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand, centreProfile, place } from './band.js';
import { extrude, merge } from '../../kit/geo.js';
export function buildEndlinks({ F }) {
  const group = new THREE.Group(), L = solveBand(), c = L.centres[0];
  const poly = place(centreProfile(), c.from, c.heading), e = extrude(poly, 2 * BAND.inner, {});
  for (const s of [1, -1]) { const g = new THREE.Group(); g.add(new THREE.Mesh(e.skin, F.brushed), new THREE.Mesh(merge([e.capA, e.capB]), F.brushed)); if (s < 0) g.rotation.z = Math.PI; group.add(g); }
  return { group };
}
