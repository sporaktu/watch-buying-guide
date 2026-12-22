// The three hands: hour and minute are bars with a blunt point and a channel of lume, on a neck and a boss; the seconds hand is a
// needle whose tail is a small paddle with lume of its own. Shapes and lengths off the maker's front picture and its macro.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { Sheets } from './solids.js';
import { piece, stadium } from './applied.js';

const HANDS = {
  boss: 1.07, neck: 0.83,           // [R] hour and minute
  hour: { w: 1.42, from: 1.9, point: 0.52, tip: 0.5, slot: [2.28, 8.5, 0.52] },       // [R]
  minute: { w: 1.2, from: 2.0, point: 0.5, tip: 0.46, slot: [2.36, 13.3, 0.46] },      // [R]
  sec: { boss: 0.7, w0: 0.26, w1: 0.13, neck: 0.34, tail: [1.66, 5.9, 0.78], slot: [2.05, 5.55, 0.42] },   // [R]
};
const STEEL = { metal: 'flat', facet: 'bevel' };   // finishes, finish.js
const arc = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [r * Math.cos(a), r * Math.sin(a)]; });

/** Boss, neck, shoulders, bar and blunt point, anticlockwise, pointing along +Y. */
function bar({ w, from, point, tip }, length) {
  const n = HANDS.neck / 2, a = Math.asin(n / HANDS.boss), h = w / 2, s = 0.22;
  const right = [[n, from - s], [h, from + 0.06], [h, length - point], [tip / 2, length]];
  return [...right, ...right.map(([x, y]) => [-x, y]).reverse(), ...arc(HANDS.boss, Math.PI / 2 + a, 2.5 * Math.PI - a, 40)];
}
function needle() {
  const s = HANDS.sec, b = s.boss, a0 = Math.asin(s.w0 / 2 / b), a1 = Math.asin(s.neck / 2 / b), [t0, t1, tw] = s.tail, r = 0.3, h = tw / 2;
  const tail = [[-s.neck / 2, -t0 + 0.2], [-h, -t0], [-h, -t1 + r], ...Array.from({ length: 7 }, (_, i) => { const a = Math.PI + Math.PI / 2 * i / 6; return [-h + r + r * Math.cos(a), -t1 + r + r * Math.sin(a)]; })];
  return [[s.w1 / 2, D.secLen], [-s.w1 / 2, D.secLen], ...arc(b, Math.PI / 2 + a0, 1.5 * Math.PI - a1, 16), ...tail, ...tail.map(([x, y]) => [-x, y]).reverse(), ...arc(b, -Math.PI / 2 + a1, Math.PI / 2 - a0, 16)];
}

export async function buildHands({ F }) {
  const group = new THREE.Group(), metal = F.bevel; group.name = 'hands';
  const made = {};
  for (const [name, make] of Object.entries({
    hour: (S) => piece(S, { outline: bar(HANDS.hour, D.hourLen), z0: D.hourZ[0], z1: D.hourZ[1], cut: 0.1, drop: 0.09, slot: stadium(0, ...HANDS.hour.slot), ...STEEL }),
    minute: (S) => piece(S, { outline: bar(HANDS.minute, D.minuteLen), z0: D.minuteZ[0], z1: D.minuteZ[1], cut: 0.09, drop: 0.08, slot: stadium(0, ...HANDS.minute.slot), ...STEEL }),
    seconds: (S) => piece(S, { outline: needle(), z0: D.secZ[0], z1: D.secZ[1], cut: 0.03, drop: 0.03, slot: stadium(0, -HANDS.sec.slot[1], -HANDS.sec.slot[0], HANDS.sec.slot[2]), sunk: 0.02, ...STEEL }),
  })) {
    const S = new Sheets(), hand = new THREE.Group(); make(S); hand.name = name;
    for (const [key, g] of Object.entries(S.geometries())) { const m = new THREE.Mesh(g, { lume: F.lume, flat: F.flat, bevel: F.bevel }[key]); m.name = `${name} ${key}`; m.castShadow = true; m.receiveShadow = true; hand.add(m); }
    group.add(hand); made[name] = hand;
  }
  // the seconds hand's tube and the pin turn with it: a stepped cap with a small dimple
  // runs with their own normals, so the faces stay flat and catch the light one by one
  const top = D.secZ[1], cap = (runs) => lathe(runs, { segs: 48 });
  const pin = new THREE.Mesh(cap([[[0.62, top - 0.02], [0.62, top + 0.03]], [[0.62, top + 0.03], [0.59, top + 0.05]], [[0.59, top + 0.05], [0.24, top + 0.05]], [[0.24, top + 0.05], [0.22, top + 0.03], [0.2, top + 0.05]],
    [[0.2, top + 0.05], [0.2, D.pinTopZ - 0.03]], [[0.2, D.pinTopZ - 0.03], [0.17, D.pinTopZ]], [[0.17, D.pinTopZ], [0.06, D.pinTopZ]], [[0.06, D.pinTopZ], [0.04, D.pinTopZ - 0.05], [0, D.pinTopZ - 0.06]]]), F.pin);
  pin.name = 'pin'; pin.castShadow = true; made.seconds.add(pin);
  const tube = new THREE.Mesh(cap([[[0.95, D.dialZ], [0.95, D.hourZ[0]]], [[0.95, D.hourZ[0]], [0.72, D.hourZ[0]]], [[0.72, D.hourZ[0]], [0.72, D.minuteZ[0]]], [[0.72, D.minuteZ[0]], [0.5, D.minuteZ[0]]], [[0.5, D.minuteZ[0]], [0.5, D.secZ[0]]]]), metal);
  tube.name = 'tube'; made.hour.add(tube);
  const turn = (hand, deg) => { hand.rotation.z = -deg * Math.PI / 180; };
  return {
    group,
    /** Quartz: the seconds hand rests on each second in turn. */
    tick(date) {
      const s = date.getSeconds(), m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60;
      turn(made.hour, h * 30); turn(made.minute, m * 6); turn(made.seconds, s * 6);
    },
  };
}
