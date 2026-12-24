// Placeholder: replaced by its builder.
import * as THREE from '../../vendor/three.module.js';

export async function buildHands({ D, look }) {
  const group = new THREE.Group(), more = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xdddddd }); more.name = 'stopwatch hands';
  let chrono = null;
  const hand = (name, to, len, z, x = 0, y = 0) => { const h = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(0.5, len, 0.2), m); b.position.y = len / 2; h.add(b); h.name = name; h.position.set(x, y, z + 2); to.add(h); return h; };
  const hour = hand('hour', group, D.hourLen, D.dialTop + D.hourUp), minute = hand('minute', group, D.minuteLen, D.dialTop + D.minuteUp), seconds = hand('seconds', group, D.subLen, D.dialTop + D.subUp, -D.subX, D.subY);
  const sweep = hand('stopwatch', more, D.chronoLen, D.dialTop + D.chronoUp), counter = hand('minute counter', more, D.subLen, D.dialTop + D.subUp, D.subX, D.subY), turn = (h, deg) => { h.rotation.z = -deg * Math.PI / 180; };
  return { group, more, follow(c) { chrono = c; }, tick(date) {
    const s = date.getSeconds() + Math.floor(date.getMilliseconds() / 125) / 8, mi = date.getMinutes() + s / 60, h = date.getHours() % 12 + mi / 60;
    turn(hour, h * 30); turn(minute, mi * 6); turn(seconds, s * 6);
    const r = chrono ? chrono.read() : { seconds: 0, minutes: 0 }; turn(sweep, r.seconds); turn(counter, r.minutes);
  } };
}
