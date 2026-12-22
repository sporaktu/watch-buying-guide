import * as THREE from '../../vendor/three.module.js';
import { gridGeo } from '../../kit/geo.js';
import { solveStrap, halfWidthAt, STRAP, table } from './band.js';
export async function buildStrap({ F, report }) {
  const group = new THREE.Group(), S = solveStrap(); report.warnings.push(...S.failures.map(f => `strap: ${f}`)); report.strap = S.summary;
  const piece = (at, len) => { const n = Math.round(len), P = (i, j, o) => { const s = i / n * len, c = at(s), w = halfWidthAt(s), [x, k] = [[-w, table(STRAP.outer, s)], [w, table(STRAP.outer, s)], [w, table(STRAP.inner, s)], [-w, table(STRAP.inner, s)]][j]; o[0] = x; o[1] = c.y + c.ny * k; o[2] = c.z + c.nz * k; };
    return gridGeo(n + 1, 4, P, (i, j, o) => { o[0] = j; o[1] = i / 5; }, { closedJ: true }); };
  const a = new THREE.Mesh(piece(S.loop, S.short.len), F.resin), b = new THREE.Mesh(piece(S.long.centre, S.long.len), F.resin); a.material = b.material = F.resin.clone(); a.material.side = THREE.DoubleSide; group.add(a, b);
  return { group };
}
