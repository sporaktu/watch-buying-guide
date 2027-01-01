// The domed sapphire over the dial: a side that leans in and stands clear of the bezel, a broad rounded shoulder, and the dome. Only
// reflections are drawn, added to what lies under them, so the return is kept low, as a coated crystal's is.
// [R] 049427WW00_side_105, 049430WW00_side_105.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D, glassZ, glassInZ } from './dims.js';

export function buildCrystal({ M }) {
  const group = new THREE.Group(), quiet = (m, v) => { const c = m.clone(); c.specularIntensity = v; return c; };
  const add = (g, m, name, order) => { const o = new THREE.Mesh(g, m); o.name = name; o.renderOrder = order; group.add(o); };
  const over = (f, R, n) => Array.from({ length: n + 1 }, (_, i) => { const r = R * (1 - i / n); return [r, f(r)]; });
  // close together over the shoulder, further apart over the crown
  const round = [...Array.from({ length: 13 }, (_, i) => D.glassTopR - 0.05 - (D.shoulderR - 0.05) * (1 - Math.cos(i / 12 * Math.PI / 2))).map((r) => [r, glassZ(r)]), ...over(glassZ, D.glassTopR - D.shoulderR, 24).slice(1)];
  const lean = (D.glassR - D.glassTopR) / (D.glassEdgeZ - 7.42), s = 0.08;
  add(lathe([
    [[D.glassR, 7.42], [D.glassTopR + s * lean, D.glassEdgeZ - s]],
    [[D.glassTopR + s * lean, D.glassEdgeZ - s], [D.glassTopR + 0.03, D.glassEdgeZ - 0.02], [D.glassTopR - 0.05, glassZ(D.glassTopR - 0.05)]],
  ], { segs: 200 }), quiet(M.crystal, 0.45), 'crystal side', 21);
  add(lathe([round], { segs: 160 }), quiet(M.crystal, 0.13), 'crystal dome', 21);
  add(lathe([over(glassInZ, D.dialR - 0.1, 20)], { segs: 128 }), quiet(M.crystalInner, 0.05), 'crystal underside', 20);
  return { group };
}
