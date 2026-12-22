// Placeholder: every link of the solved loop at its real place, as plain bars; end links as two flat facets.
import * as THREE from '../../vendor/three.module.js';
import { merge, extrude } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { placeLink } from '../../kit/knuckle.js';
import { BAND, solveBand, linkSides, bandWidth, rowsAt } from './band.js';
import { D } from './dims.js';

export const BRACELET = BAND;

export function buildBracelet({ F = {}, report }) {
  const { L, failures, summary } = solveBand();
  if (report) report.bracelet = summary;
  reportLoop(report, 'bracelet', failures);
  const group = new THREE.Group(), geos = [];
  for (let k = 0; k < BAND.segments; k++) {
    const v = linkSides(L, k), w = bandWidth((k + 0.5) * BAND.pitch);
    for (const row of rowsAt(w)) {
      const e = extrude(placeLink(L, k, row.outer ? v.outer : v.centre), row.x1 - row.x0, { center: (row.x0 + row.x1) / 2, edge: 0.15 });
      geos.push(e.skin, e.capA, e.capB);
    }
  }
  const a = D.endTop, b = D.endCrease, c = D.endLow, p = [[21, 1.5], [c[1] - 1.4, c[2] + 0.2], [c[1], c[2]], [b[1], b[2]], [a[1], a[2]]];
  const e = extrude(p, 2 * D.endHalf, { edge: 0.1 }); geos.push(e.skin, e.capA, e.capB);
  const half = new THREE.Mesh(merge(geos.map(g => g.index ? g : g)), F.ti), other = half.clone();
  other.rotation.z = Math.PI; group.add(half, other);
  return { group };
}
