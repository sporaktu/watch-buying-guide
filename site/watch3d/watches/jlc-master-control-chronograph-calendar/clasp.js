// PLACEHOLDER: a plain stand-in so the watch loads; the real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand } from './band.js';
export function buildClasp({ F }) {
  const group = new THREE.Group(), c = solveBand().clasp, m = new THREE.Mesh(new THREE.CylinderGeometry(c.R + 1.6, c.R + 1.6, BAND.claspWidth, 48, 1, true, -c.angle, 2 * c.angle), F.brushed);
  m.rotation.z = Math.PI / 2; m.rotation.y = Math.PI; m.material.side = THREE.DoubleSide; m.position.z = c.seam[1] + c.R; group.add(m);
  return { group };
}
