// PLACEHOLDER, to be replaced by the bracelet builder. The loop and its checks are real.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand, bandWidth } from './band.js';
import { Faces, mirror } from './solid.js';
export const BRACELET = BAND;   // the written figures, for the loop check
export function buildBracelet({ F = {}, report }) {
  const g = new THREE.Group(), { L, failures, summary } = solveBand(BRACELET);
  report.bracelet = summary;
  for (const f of failures) (report.warnings = report.warnings || []).push(`bracelet: ${f}`);
  const r = BRACELET.r, p = BRACELET.pitch;
  for (let k = 0; k < BRACELET.segments; k++) for (const sy of [1, -1]) {
    const f = new Faces(), w = bandWidth((k + 0.5) * p) / 2, A = L.pins[k], h = L.heading[k], c = Math.cos(h), s = Math.sin(h), y0 = -r + 0.05, y1 = p - r - 0.05;
    const at = mirror(1, sy), to = ([x, y, z]) => [x, A[0] + y * c - z * s, A[1] + y * s + z * c], nn = ([x, y, z]) => [x, y * c - z * s, y * s + z * c];
    f.place({ p: (q) => at.p(to(q)), n: (q) => at.n(nn(q)) });
    f.face([[-w, y0, r], [w, y0, r], [w, y1, r], [-w, y1, r]], [0, 0, 1]); f.face([[-w, y0, -r], [w, y0, -r], [w, y1, -r], [-w, y1, -r]], [0, 0, -1]);
    for (const x of [-w, w]) f.face([[x, y0, r], [x, y1, r], [x, y1, -r], [x, y0, -r]], [x, 0, 0]);
    for (const [y, n] of [[y0, -1], [y1, 1]]) f.face([[-w, y, r], [w, y, r], [w, y, -r], [-w, y, -r]], [0, n, 0], [1, 0, 0]);
    g.add(f.mesh(F.brushed, `link ${k + 1}`));
  }
  return { group: g };
}
