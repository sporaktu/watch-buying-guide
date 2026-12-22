// Two hands, no seconds: round-ended batons like the markers, each on a narrow neck from its hub, stacked with air
// between them, and the polished cap over the hubs.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { bar, barFace, baton } from './baton.js';

const LUME = 0.45;      // [R] the lume's share of a hand's width
const NECK = 0.2;       // [R] half the width of the neck
const CAP_R = 0.58;     // [R] the cap
const PIN_R = 0.24;     // [R] the round line in the middle of it

function hand(len, w, z0, z1, hubR, F, name) {
  const h = w / 2, b = baton(D.handStart + h, len - h, h, z0, z1, h * LUME), neckTop = z1 - 0.04;
  const metal = merge([
    b.metal,
    bar(0.3, D.handStart + 0.18, NECK, [[[0, z0], [0, neckTop - 0.08]], [[0, neckTop - 0.08], [0.09, neckTop]]]),
    barFace(0.3, D.handStart + 0.18, NECK - 0.09, neckTop),
    lathe([[[hubR, z0], [hubR, z1 - 0.07]], [[hubR, z1 - 0.07], [hubR - 0.1, z1 + 0.02]], [[hubR - 0.1, z1 + 0.02], [0.05, z1 + 0.02]]], { segs: 48 }),
  ]);
  const g = new THREE.Group();
  g.name = name;
  for (const [geo, mat, part] of [[metal, F.marker, 'metal'], [b.lume, F.lume, 'lume']]) {
    const m = new THREE.Mesh(geo, mat);
    m.name = `${name} ${part}`; m.castShadow = part === 'metal'; m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

export async function buildHands({ F }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const hour = hand(D.hourLen, D.hourW, D.hourZ0, D.hourZ1, D.hubR + 0.06, F, 'hour hand');
  const minute = hand(D.minuteLen, D.minuteW, D.minuteZ0, D.minuteZ1, D.hubR, F, 'minute hand');
  const z = D.capZ;
  const cap = new THREE.Mesh(merge([
    lathe([[[0.3, D.grooveZ], [0.3, D.hourZ0 + 0.02]]], { segs: 32 }),       // the post, seen between dial and hands from the side
    lathe([
      [[CAP_R, D.minuteZ1], [CAP_R, z - 0.09]], [[CAP_R, z - 0.09], [CAP_R - 0.12, z]],
      [[CAP_R - 0.12, z], [PIN_R + 0.03, z]], [[PIN_R + 0.03, z], [PIN_R, z - 0.03], [PIN_R - 0.03, z]], [[PIN_R - 0.03, z], [0.002, z]],
    ], { segs: 64 }),
  ]), F.marker);
  cap.name = 'cap'; cap.castShadow = true; cap.receiveShadow = true;
  minute.add(cap);
  group.add(hour, minute);
  const tick = (date) => {
    const m = date.getMinutes() + (date.getSeconds() + date.getMilliseconds() / 1000) / 60;
    minute.rotation.z = -m / 60 * 2 * Math.PI;
    hour.rotation.z = -((date.getHours() % 12) + m / 60) / 12 * 2 * Math.PI;
  };
  return { group, tick };
}
