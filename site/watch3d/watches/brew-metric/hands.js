// PLACEHOLDER: plain bars for hands, until their builder writes them.
import * as THREE from '../../vendor/three.module.js';
import { D, DEG } from './dims.js';
export async function buildHands({ F, chrono }) {
  const group = new THREE.Group(), hands = new THREE.Group(); hands.name = 'hands'; group.add(hands);
  const bar = (l, w, z, m, into) => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(w, l + 2, z[1] - z[0]), m); b.position.y = l / 2 - 1; g.add(b); g.position.z = (z[0] + z[1]) / 2; into.add(g); return g; };
  const h = bar(D.hourL, D.handW, D.hourZ, F.yellow, hands), mi = bar(D.minuteL, D.handW, D.minuteZ, F.yellow, hands), s = bar(D.sweepL, 0.4, D.sweepZ, F.orange, group);
  return { group, tick(date) { const t = date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds() + date.getMilliseconds() / 1000; h.rotation.z = -t / 120 * DEG; mi.rotation.z = -t / 10 * DEG; s.rotation.z = -chrono.read().seconds * DEG; } };
}
