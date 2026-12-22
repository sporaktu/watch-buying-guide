// Placeholder: four plain bars.
import * as THREE from '../../vendor/three.module.js';
import { D, HANDS } from './dims.js';
export function buildHands({ F }) {
  const group = new THREE.Group(), bar = (name, len, half, z) => {
    const h = new THREE.Group(); h.name = name;
    const m = new THREE.Mesh(new THREE.BoxGeometry(half * 2, len, z[1] - z[0]), F.lacquer); m.position.set(0, len / 2, (z[0] + z[1]) / 2);
    h.add(m); group.add(h); return h;
  };
  const gmt = bar('24-hour hand', HANDS.gmt.at, 0.15, D.gmtZ), hour = bar('hour hand', HANDS.hour.tip, 0.6, D.hourZ);
  const minute = bar('minute hand', HANDS.minute.tip, 0.5, D.minuteZ), seconds = bar('seconds hand', HANDS.seconds.tip, 0.09, D.secondsZ);
  const tick = (date) => {
    const s = date.getSeconds() + date.getMilliseconds() / 1000, m = date.getMinutes() + s / 60, h = date.getHours() + m / 60, turn = (o, share) => { o.rotation.z = -share * 2 * Math.PI; };
    turn(seconds, s / 60); turn(minute, m / 60); turn(hour, (h % 12) / 12); turn(gmt, (date.getUTCHours() + m / 60) / 24);
  };
  return { group, tick };
}
