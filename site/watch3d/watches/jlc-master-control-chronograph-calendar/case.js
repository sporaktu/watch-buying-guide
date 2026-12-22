// PLACEHOLDER: a plain stand-in so the watch loads; the real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
export function buildCase({ F }) {
  const group = new THREE.Group(), box = (w, d, h, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, d, h), F.polished); m.position.set(x, y, z); return m; };
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(D.caseR, D.caseR, D.caseTopZ - D.caseLowZ, 96, 1, true), F.brushed); wall.rotation.x = Math.PI / 2; wall.position.z = (D.caseTopZ + D.caseLowZ) / 2; group.add(wall);
  for (const x of [-1, 1]) for (const y of [-1, 1]) group.add(box(2.4, 8, 5, x * 11.2, y * 19.4, -0.6));
  const pushers = {};
  for (const [k, s] of [['start', 1], ['reset', -1]]) { const a = s * D.pusher.deg * Math.PI / 180, o = new THREE.Group(); const m = box(3, D.pusher.wide, D.pusher.tall, D.pusher.reach - 1.5, 0, D.pusher.z); o.add(m); o.rotation.z = a; group.add(o); pushers[k] = { object: o, set(v) { m.position.x = D.pusher.reach - 1.5 - v * D.pusher.travel; } }; }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(D.crown.r, D.crown.r, 2.4, 48), F.polished); crown.rotation.z = Math.PI / 2; crown.position.x = 21.3; group.add(crown);
  return { group, pushers };
}
