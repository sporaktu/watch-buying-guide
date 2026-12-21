// PLACEHOLDER: a plain bar between the two halves. Its builder replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { extrude, merge } from '../../kit/geo.js';
import { BAND, solveBand } from './band.js';
export function buildClasp({ M }) {
  const group = new THREE.Group(), { clasp } = solveBand(), n = 24, top = [], under = [];
  for (let i = 0; i <= n; i++) {
    const y = clasp.y6 + (clasp.y12 - clasp.y6) * i / n;
    under.push([y, clasp.at(y) - BAND.claspOut]); top.push([y, clasp.at(y) - 0.6]);
  }
  const e = extrude(under.concat(top.reverse()), BAND.claspWidth);
  group.add(new THREE.Mesh(merge([e.skin, e.capA, e.capB]), M.brushed));
  return { group };
}
