// The flat sapphire: an upright edge that stands a hair over the bezel, a bevel, the plane face. Only reflections are drawn, added
// to what lies under them. A flat pane mirrors a whole lamp at once and would veil the dial, so its return is kept low, as a
// coated crystal's is; the edge and bevel keep more. The lens on it is lens.js's.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCrystal({ M }) {
  const group = new THREE.Group(), R = D.glassR, B = D.glassBevel, quiet = (m, v) => { const c = m.clone(); c.specularIntensity = v; return c; };
  const add = (g, m, name, order) => { const o = new THREE.Mesh(g, m); o.name = name; o.renderOrder = order; group.add(o); };
  add(lathe([[[R, D.bezelTop - 0.25], [R, D.glassTop - B * 0.4]], [[R, D.glassTop - B * 0.4], [R - B, D.glassTop]]], { segs: 200 }), quiet(M.crystal, 0.5), 'crystal edge', 20);
  add(new THREE.CircleGeometry(R - B, 160).translate(0, 0, D.glassTop), quiet(M.crystal, 0.025), 'crystal', 20);
  add(new THREE.CircleGeometry(D.rehautR, 160).translate(0, 0, D.glassUnder), quiet(M.crystalInner, 0.012), 'crystal underside', 19);
  return { group };
}
