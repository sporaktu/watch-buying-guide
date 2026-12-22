// PLACEHOLDER: the clasp's cover as a bent plate, until its builder writes it.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand, coverAt } from './band.js';
import { gridGeo } from '../../kit/geo.js';
export async function buildClasp({ F }) {
  const group = new THREE.Group(), B = solveBand(BAND), w = BAND.coverW / 2, prof = [[-w, 1.75], [w, 1.75], [w, -2.95], [-w, -2.95]]; group.name = 'clasp';
  group.add(new THREE.Mesh(gridGeo(24, 4, (i, j, o) => { const [y, z] = coverAt(B, (i / 23 - 0.5) * BAND.cover, prof[j][1]); o[0] = prof[j][0]; o[1] = y; o[2] = z; }, null, { closedJ: true, flip: true }), F.satin));
  return { group };
}
