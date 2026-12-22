// Placeholder: solves and reports the real loop.
import * as THREE from '../../vendor/three.module.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, solveBand } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ M, F, report }) {
  const { L, failures, summary } = solveBand(), group = new THREE.Group();
  if (report) report.bracelet = summary;
  reportLoop(report, 'bracelet', failures);
  if (L) for (const H of L.halves) for (const b of H.bars) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.row === 'outer' ? BAND.width : BAND.rowCentre, b.span + 3.95, BAND.thickness), F && F.blast), s = H.side ? -1 : 1;
    m.position.set(0, s * b.mid[0], b.mid[1]); m.rotation.x = s > 0 ? b.heading : Math.PI - b.heading; group.add(m);
  }
  return { group };
}
