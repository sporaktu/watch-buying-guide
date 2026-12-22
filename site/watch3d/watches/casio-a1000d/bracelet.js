// Placeholder: solves and reports the real loop, and draws a box a link.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, widthsAt, BAND } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ F, report }) {
  const B = solveBand(BRACELET);
  if (report) {
    report.bracelet = B.summary;
    (report.warnings || (report.warnings = [])).push(...B.failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  for (const [H, turn] of [[B.up, 0], [B.down, Math.PI]]) {
    const half = new THREE.Group(); half.rotation.z = turn;
    for (const p of H.pieces) {
      const w = widthsAt(p.s, H.length), side = (w.band - w.mid) / 2 - 0.1;
      for (const x of p.row === 'mid' ? [0] : [-1, 1]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(p.row === 'mid' ? w.mid : side, p.y1 - p.y0, 2.1), F && F.brushed);
        const c = (p.y0 + p.y1) / 2;
        m.position.set(x * (w.mid / 2 + 0.1 + side / 2), p.at[0] + c * Math.cos(p.heading), p.at[1] + c * Math.sin(p.heading));
        m.rotation.x = p.heading;
        half.add(m);
      }
    }
    group.add(half);
  }
  return { group };
}
