// The hands. Hour and minute are the Supersede's (../horage-supersede/hands.js): two facets falling from a ridge, a slot, a block of lume, here
// in the kit's faceted metal. The seconds hand is this watch's: a red needle that narrows to its tip, with a broad square-ended tail.
import * as THREE from '../../vendor/three.module.js';
import { lathe, bevelPlate, merge } from '../../kit/geo.js';
import { crown } from '../../kit/facet.js';
import { blade, boss, flatten, SLOPE } from '../horage-supersede/hands.js';
import { D } from './dims.js';

export async function buildHands({ F, report }) {
  const group = new THREE.Group(), H = {};
  const hand = (name, meshes) => { const g = new THREE.Group(); g.name = name; for (const [geo, mat] of meshes) g.add(new THREE.Mesh(geo, mat)); group.add(g); H[name] = g; };
  for (const [name, h, z0] of [['hour', D.hour, D.hourZ], ['minute', D.minute, D.minuteZ]]) {
    const top = z0 + D.handT - SLOPE * h.in / 2 - 0.02, [a, b] = h.lume, k = h.in / 2 + 0.01;
    const lume = bevelPlate([[-k, a - 0.01], [k, a - 0.01], [k, b + 0.01], [-k, b + 0.01]], z0 + 0.04, top, 0.05, { drop: 0.025, under: true });
    hand(name, [[merge([crown(blade(h, z0, D.handT), { length: h.len, width: h.w1 / 2 }), flatten(boss(h.hub, z0, z0 + D.handT + 0.03))]), F.hands], [lume, F.lume]]);
  }
  H.minute.add(new THREE.Mesh(lathe([[[0.75, D.dialZ - 0.2], [0.75, D.hourZ + 0.02]], [[0.5, D.hourZ], [0.5, D.minuteZ + 0.02]], [[0.28, D.minuteZ], [0.28, D.secondsZ + 0.02]]], { segs: 40 }), F.hands));

  const s = D.seconds, z = D.secondsZ, t = 0.16, plate = (o) => bevelPlate(o, z, z + t, 0.03);
  const red = merge([
    plate([[-s.w0 / 2, 0.3], [s.w0 / 2, 0.3], [s.w1 / 2, s.len], [-s.w1 / 2, s.len]]),
    plate([[-s.tailW / 2, -s.tail], [s.tailW / 2, -s.tail], [s.tailW0 / 2, -0.3], [-s.tailW0 / 2, -0.3]]),
    lathe([[[s.hub, z - 0.05], [s.hub, z + t + 0.06]], [[s.hub, z + t + 0.06], [s.hub - 0.1, z + t + 0.13]], [[s.hub - 0.1, z + t + 0.13], [0.2, z + t + 0.13]], [[0.2, z + t + 0.13], [0.17, z + t + 0.08]]], { segs: 64 }),
  ].map(flatten));
  hand('seconds', [[red, F.red], [lathe([[[0.18, z + t + 0.02], [0.18, z + t + 0.08]], [[0.18, z + t + 0.08], [0, z + t + 0.09]]], { segs: 24 }), F.hands]]);

  if (D.minuteZ + D.handT + 0.03 > z - 0.05) report.warnings.push('hands: the minute hand\'s boss touches the seconds hand');
  // 3.5 Hz: seven steps a second. All three run on: on this watch it is the disc at 9 that jumps, not the hour hand.
  const tick = (d) => {
    const s1 = Math.floor((d.getSeconds() + d.getMilliseconds() / 1000) * 7) / 7, m = d.getMinutes() + s1 / 60, h = d.getHours() % 12 + m / 60;
    H.seconds.rotation.z = -s1 * Math.PI / 30; H.minute.rotation.z = -m * Math.PI / 30; H.hour.rotation.z = -h * Math.PI / 6;
  };
  return { group, tick };
}
