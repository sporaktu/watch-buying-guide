import * as THREE from '../../vendor/three.module.js';

// PLACEHOLDER until the real part is built.
export default (size) => {
  const { D } = size;
  async function buildHands({ F }) {
    const group = new THREE.Group(); group.name = 'hands';
    const bar = (name, len, w, z) => { const g = new THREE.Group(); g.name = name; const o = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.1).translate(0, len / 2, z - 0.05), F.facet); g.add(o); group.add(g); return g; };
    const hour = bar('hour', 9.3, 1.4, D.hourZ), minute = bar('minute', 14, 1.1, D.minuteZ), seconds = bar('seconds', 14.5, 0.3, D.secondsZ);
    return { group, tick(date) {
      const s = date.getSeconds() + date.getMilliseconds() / 1000, m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60;
      hour.rotation.z = -h * Math.PI / 6; minute.rotation.z = -m * Math.PI / 30; seconds.rotation.z = -s * Math.PI / 30;
    } };
  }
  return { buildHands };
};
