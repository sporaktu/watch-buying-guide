// PLACEHOLDER: the kit's Jubilee on this watch's real loop. The real links are lenses from the side (band.js), not half-moons.
import * as THREE from '../../vendor/three.module.js';
import { reportLoop } from '../../kit/loop.js';
import { buildJubilee } from '../../kit/jubilee.js';
import { BAND, rowsAt, rowsOf, bandWidth, solveBand } from './band.js';
import { lugSlope, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  if (report) { report.bracelet = summary; reportLoop(report, 'bracelet', failures); }
  const plain = new THREE.MeshBasicMaterial(), m = M || { brushedAO: plain, polishedAO: plain };
  const { group } = buildJubilee({ band: BAND, rowsAt, rowsOf, bandWidth, loop: L, dims: { underLugTop, lugUnder, lugSlope }, materials: { outerTop: m.brushedAO, outerEdge: m.polishedAO, centreTop: m.polishedAO, centreUnder: m.brushedAO }, screwLinks: 0, merged: true });
  return { group };
}
