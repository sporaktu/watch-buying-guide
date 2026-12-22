import * as THREE from '../../vendor/three.module.js';
import { gridGeo } from '../../kit/geo.js';

export async function buildStrap({ F, S, report }) {
  const group = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: F.COL.leather, side: THREE.DoubleSide });
  for (const [line, len, half] of [[S.shortLine, S.uP, (s) => S.width(s) / 2], [S.longLine, S.o.long, S.longHalf]]) for (const f of [1, -1]) {
    group.add(new THREE.Mesh(gridGeo(120, 2, (i, j, out) => { const s = len * i / 119, q = line(s), o = f > 0 ? S.faces(s).top : -S.faces(s).under; out[0] = (j ? 1 : -1) * half(s); out[1] = q.P[0] + q.N[0] * o; out[2] = q.P[1] + q.N[1] * o; }), m));
  }
  report.strap = S.summary;
  return { group };
}
