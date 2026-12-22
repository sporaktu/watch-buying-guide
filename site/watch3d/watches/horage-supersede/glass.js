// The domed sapphire over the dial and the brushed rehaut round it.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const dome = (r, zEdge, zTop, R) => { const s = (R * R + (zTop - zEdge) ** 2) / (2 * (zTop - zEdge)); return zTop - (s - Math.sqrt(s * s - r * r)); };

export async function buildGlass({ M, F, report }) {
  const group = new THREE.Group();
  const add = (geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; if (order) m.renderOrder = order; group.add(m); return m; };
  const R = D.glassR, e = 0.32, segs = 200, inTop = D.glassUnderZ + 0.45;

  // Turned: the grain runs round it.
  add(lathe([[[D.rehautR1, D.rehautZ1], [D.rehautR0, D.dialZ - 0.15]]], { segs }), F.brushed, 'rehaut');
  add(merge([lathe([[[R + 0.16, D.rehautZ1], [D.rehautR1 - 0.02, D.rehautZ1]]], { segs: 120 }), lathe([[[R + 0.16, D.glassEdgeZ - 0.32], [R - 0.05, D.glassEdgeZ - 0.32]]], { segs: 120 })]), F.shadow, 'glass seat');

  // Outside: a bevelled edge standing just over the bezel, then the dome. Inside: a flatter dome.
  const quiet = (m, v) => { const c = m.clone(); c.specularIntensity = v; return c; };
  const zE = D.glassEdgeZ + 0.12, n = 16, top = [], under = [];
  for (let i = 0; i <= n; i++) top.push([(R - e) * (1 - i / n), dome((R - e) * (1 - i / n), zE + 0.06, D.glassTopZ, R - e)]);
  for (let i = 0; i <= n; i++) under.push([(R - 0.04) * i / n, dome((R - 0.04) * i / n, D.glassUnderZ, inTop, R - 0.04)]);
  add(lathe([[[R, D.glassUnderZ], [R, zE - 0.12]], [[R, zE - 0.12], [R - e, zE + 0.06]]], { segs }), M.crystal, 'crystal edge', 20);
  add(lathe([top], { segs: 128 }), quiet(M.crystal, 0.045), 'crystal', 20);
  add(lathe([under], { segs: 128 }), quiet(M.crystalInner, 0.015), 'crystal underside', 19);
  if (top[0][1] >= D.glassTopZ) report.warnings.push('glass: the dome is upside down');
  return { group };
}
