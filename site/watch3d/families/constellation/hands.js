// STAND-IN: replaced by the builder of the hands.
import * as THREE from '../../vendor/three.module.js';
export default (size) => {
  const { D } = size;
  function buildHands({ face, model, frozen }) {
    const group = new THREE.Group(); group.name = 'hands'; const gold = face(model).gold.facet, turn = {};
    const add = (name, long, wide, z) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(wide, long, 0.1).translate(0, long / 2, 0), gold); m.position.z = z; g.name = name; g.add(m); group.add(g); turn[name] = g; };
    add('hour', D.hourLen, 0.7, D.hourZ); add('minute', D.minuteLen, 0.5, D.minuteZ); if (D.secondsZ) add('seconds', D.secondsLen, 0.12, D.secondsZ);
    const tick = (date) => {
      const s = date.getSeconds() + (frozen ? 0 : date.getMilliseconds() / 1000), m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60, rad = Math.PI / 180;
      turn.hour.rotation.z = -h * 30 * rad; turn.minute.rotation.z = -m * 6 * rad; if (turn.seconds) turn.seconds.rotation.z = -Math.floor(s * 7) / 7 * 6 * rad;
    };
    return { group, tick };
  }
  return { buildHands };
};
