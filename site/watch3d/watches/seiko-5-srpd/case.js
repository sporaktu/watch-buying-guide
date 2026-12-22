// STAND-IN: replaced by the real part.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { flankX } from './dims.js';
export function buildCase({ M }) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(lathe([[[D.deckR, D.deckZ], [19.5, 4.9]], [[19.5, 4.9], [19.5, D.underZ]], [[19.5, D.underZ], [D.backR, D.underZ]]], { segs: 96 }), M.brushed));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.4, 8, 5), M.brushed); m.position.set(sx * 12.95, sy * 19, 1); group.add(m);
  }
  const c = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR, D.crownR, D.crownU2 - D.crownU0 + 1, 40), M.polished);
  const u = (D.crownU0 + D.crownU2) / 2, a = D.crownA * Math.PI / 180; c.position.set(u * Math.cos(a), u * Math.sin(a), D.crownZ); c.rotation.z = a - Math.PI / 2; group.add(c);
  return { group };
}
