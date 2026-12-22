// Placeholder: mid-case and lugs as plain blocks.
import * as THREE from '../../vendor/three.module.js';
import { lathe, xform } from '../../kit/geo.js';
import { D } from './dims.js';
export function buildCase({ F }) {
  const group = new THREE.Group(), add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  add(lathe([[[21.4, 1.4], [21.4, D.bezelLowZ]], [[17.1, D.bezelLowZ], [17.1, 1.4], [21.4, 1.4]]]), F.ti);
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const a = D.lugCreaseIn, b = D.lugTipIn, g = new THREE.BoxGeometry(2.6, 14, 3.2); g.rotateX(-0.3);
    add(g, F.ti).position.set(sx * (D.lugGap + 1.35), sy * (a[1] - 6.6), (a[2] + b[2]) / 2 + 2);
    group.children.at(-1).rotation.x = sy > 0 ? 0 : 0.6;
  }
  add(xform(lathe([[[D.crownR, 0], [D.crownR, D.crownX1 - D.crownX0]], [[D.crownR, D.crownX1 - D.crownX0], [D.crownFaceR, D.crownFaceX - D.crownX0]], [[D.crownFaceR, D.crownFaceX - D.crownX0], [0.001, D.crownFaceX - D.crownX0]]], { segs: 48 }), { ry: Math.PI / 2, t: [D.crownX0, 0, D.crownZ] }), F.ti);
  return { group };
}
