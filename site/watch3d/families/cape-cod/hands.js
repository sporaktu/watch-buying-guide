// placeholder: a plain shape in the right place, replaced by the part's builder
import * as THREE from '../../vendor/three.module.js';
export default (size) => ({ buildHands({ metals }) {
  const { D } = size, group = new THREE.Group(); group.name = 'hands';
  const hand = (name, len, z) => { const h = new THREE.Group(); h.name = name; const g = new THREE.BoxGeometry(D.handW, len, 0.15); g.translate(0, len / 2, z + 0.075); h.add(new THREE.Mesh(g, metals.hand)); group.add(h); return h; };
  const hour = hand('hour', D.hourLen, D.hourZ), minute = hand('minute', D.minuteLen, D.minuteZ), turn = (d) => -d * Math.PI / 180;
  return { group, tick(date) { const m = date.getMinutes() + date.getSeconds() / 60, h = date.getHours() % 12 + m / 60; hour.rotation.z = turn(h * 30); minute.rotation.z = turn(m * 6); } };
} });
