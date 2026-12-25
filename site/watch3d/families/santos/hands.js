// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { extrude, bevelPlate } from '../../kit/geo.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  return { buildHands: ({ M }) => {
    const set = group('hands'), one = (name, len, w, z) => { const g = group(name, mesh(new THREE.BoxGeometry(w, len, 0.14).translate(0, len / 2, z + 0.07), M.polished, name)); set.add(g); return g; };
    const h = one('hour hand', D.hourLen, 1, D.hourZ), m = one('minute hand', D.minuteLen, 0.8, D.minuteZ), s = one('seconds hand', D.secondsLen, 0.2, D.secondsZ);
    return { group: set, tick(date) { const t = date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds(); h.rotation.z = -t / 43200 * 2 * Math.PI; m.rotation.z = -t / 3600 * 2 * Math.PI; s.rotation.z = -t / 60 * 2 * Math.PI; } };
  } };
}
