// PLACEHOLDER: the mid-case as a plain block, until its builder writes it.
import * as THREE from '../../vendor/three.module.js';
import { D, flankX } from './dims.js';
export async function buildCase({ F, chrono }) {
  const group = new THREE.Group(), s = new THREE.Shape();
  const ys = [-D.tipY, -15, -9, 0, 9, 15, D.tipY]; ys.forEach((y, i) => (i ? s.lineTo(flankX(y), y) : s.moveTo(flankX(y), y))); ys.slice().reverse().forEach(y => s.lineTo(-flankX(y), y));
  group.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false }), F.polished));
  const press = [1, -1].map((k) => {
    const g = new THREE.Group(), a = 30 * k * Math.PI / 180, m = new THREE.Mesh(new THREE.CylinderGeometry(D.pusherR, D.pusherR, 5, 32), F.polished);
    m.rotation.z = Math.PI / 2; m.position.x = -2.5; g.add(m); g.position.set(D.pusherEnd[0], k * D.pusherEnd[1], D.axisZ); g.rotation.z = a; group.add(g);
    return { object: g, down() { (k > 0 ? chrono.startStop : chrono.reset)(); } };
  });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR, D.crownR, 3, 32), F.polished); c.rotation.z = Math.PI / 2; c.position.set(19.4, 0, D.axisZ); group.add(c);
  return { group, press };
}
