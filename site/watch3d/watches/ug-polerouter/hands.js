// STAND-IN: plain shapes at the right sizes, so the page runs before this part is built.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';

/** Degrees clockwise from 12. The seconds hand steps eight times a second: 28,800 beats an hour. */
export function handAngles(date) {
  const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * 8) / 8, m = date.getMinutes() + s / 60;
  return { hour: ((date.getHours() % 12) + m / 60) * 30, minute: m * 6, seconds: s * 6 };
}

export function buildHands({ F }) {
  const group = new THREE.Group(), hands = {};
  for (const [name, len, w, z] of [['hour', D.hourLen, 1.6, D.hourZ], ['minute', D.minuteLen, 1.4, D.minuteZ], ['seconds', D.secondsLen, 0.25, D.secondsZ]]) {
    const hand = hands[name] = new THREE.Group();
    hand.name = name;
    hand.add(new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.1).translate(0, len / 2, z - 0.05), F.hand));
    group.add(hand);
  }
  return { group, tick(date) { const a = handAngles(date); for (const k of Object.keys(hands)) hands[k].rotation.z = -a[k] * Math.PI / 180; } };
}
