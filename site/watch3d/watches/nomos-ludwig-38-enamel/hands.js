// PLACEHOLDER
import * as THREE from '../../vendor/three.module.js';
export function buildHands({ F, D }) {
  const group = new THREE.Group(); group.name = 'hands';
  const bar = (name, len, w, z, y = 0) => { const g = new THREE.Group(); g.name = name; const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.1).translate(0, len / 2, 0), F.hand); g.add(m); g.position.set(0, y, z); group.add(g); return g; };
  const hour = bar('hour', D.hourLen, D.hourWide, D.hourZ), minute = bar('minute', D.minuteLen, D.minuteWide, D.minuteZ), seconds = bar('seconds', D.smallLen, D.smallWide, D.smallZ, D.subY), cap = bar('cap', 0.3, 0.3, D.dialTop + D.pinTop);
  const turn = (g, share) => { g.rotation.z = -2 * Math.PI * share; };
  return { group, tick(date) { const s = date.getSeconds(), m = date.getMinutes() + s / 60; turn(seconds, s / 60); turn(minute, m / 60); turn(hour, ((date.getHours() % 12) + m / 60) / 12); } };
}
