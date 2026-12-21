// PLACEHOLDER: each link as one plain piece on the real loop. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { extrude, merge } from '../../kit/geo.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, WIDTHS, rowsAt, solveBand } from './band.js';
export const BRACELET = BAND;
export function buildBracelet({ M, report }) {
  const group = new THREE.Group(), band = solveBand(BRACELET);
  report.bracelet = band.summary;
  reportLoop(report, 'bracelet', band.failures);
  for (const half of [12, 6]) {
    const side = new THREE.Group(), { L, links } = band.halves[half];
    side.rotation.z = half === 6 ? Math.PI : 0;
    links.forEach((p, k) => {
      const list = rowsAt(WIDTHS[k], BRACELET).map(({ outer, x0, x1 }) => {
        const e = extrude(outer ? p.outer : p.centre, x1 - x0, { center: (x0 + x1) / 2 });
        return merge([e.skin, e.capA, e.capB]);
      });
      const link = new THREE.Mesh(merge(list), M.brushed);
      link.position.set(0, L.pins[k][0], L.pins[k][1]);
      link.rotation.x = L.heading[k];
      side.add(link);
    });
    group.add(side);
  }
  return { group };
}
