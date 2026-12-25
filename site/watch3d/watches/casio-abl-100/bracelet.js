// PLACEHOLDER: the bracelet's links as plain sweeps of their side profiles. Solves and reports the real loop.
import * as THREE from '../../vendor/three.module.js';
import { BAND, columnsAt, pieceProfile, place, solveBand, widthAt } from './band.js';
export const BRACELET = BAND;
export function buildBracelet({ B, report }) {
  const { short, long, failures, summary } = solveBand(), group = new THREE.Group();
  if (report) { report.bracelet = summary; (report.warnings ||= []).push(...failures.map(f => `bracelet: ${f}`)); }
  for (const [half, turn] of [[short, 0], [long, Math.PI]]) {
    const side = new THREE.Group(); side.rotation.z = turn; group.add(side);
    for (const p of half.pieces) {
      if (p.inClasp) continue;
      const w = widthAt(p.s), poly = place(pieceProfile(p.y0, p.y1, p.bend), p.at, p.heading), shape = new THREE.Shape(poly.map(([y, z]) => new THREE.Vector2(y, z)));
      const cols = columnsAt(), runs = p.row === 'outer' ? [[-w / 2, cols[0][0] - 0.1], cols[1], cols[3], [cols[4][1] + 0.1, w / 2]] : [cols[0], cols[2], cols[4]];
      for (const [a, b] of runs) { const g = new THREE.ExtrudeGeometry(shape, { depth: b - a, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.rotateX(Math.PI / 2); g.translate(a, 0, 0); side.add(new THREE.Mesh(g, B ? B.band.fold : undefined)); }
    }
  }
  return { group };
}
