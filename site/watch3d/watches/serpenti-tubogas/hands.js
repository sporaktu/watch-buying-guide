import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
function buildHands({ model, trim }) {
  const group = new THREE.Group(); group.name = 'hands'; const made = [];
  for (const [name, len, z] of [['hour', D.hands.hour, D.hands.z], ['minute', D.hands.minute, D.hands.z + 0.35]]) { const g = new THREE.BoxGeometry(0.8, len, 0.15); g.translate(0, len / 2, 0); const m = new THREE.Mesh(g, trim(model).edge); m.name = `${name} hand`; m.position.z = z; group.add(m); made.push(m); }
  const tick = (date) => { const h = date.getHours() % 12, m = date.getMinutes() + date.getSeconds() / 60; made[0].rotation.z = -(h + m / 60) * Math.PI / 6; made[1].rotation.z = -m * Math.PI / 30; };
  return { group, tick };
}
export default { buildHands };
