// The hands: rhodium hour and minute hands with a house-shaped point, diamond-cut into slopes that fall away from the lume,
// and the light blue seconds hand shaped like a bolt of lightning, on a dark round hub. Each is drawn pointing at 12, its
// underside at the height dims.js gives. Outlines are [R] off the shop's straight-on front, each hand turned upright.
import * as THREE from '../../vendor/three.module.js';
import { TAU, bevelPlate, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const BEAT = 7;                     // [M] 3.5 Hz: seven steps a second
const FALL = 0.09;                  // [E] how far the slopes of the hour and minute hands fall from lume to edge
const HUB = { hour: 1.0, minute: 0.9 };   // [R] the round bosses that show round the seconds hand's hub

/** The seconds hand as two blades that overlap in the bolt's middle: the first ends in the tooth at the left, the second
 *  begins with the tooth at the right and carries the barbs and the point. Anticlockwise. */
const BLADES = [
  [[-0.37, -D.secondsTail], [0.37, -D.secondsTail], [0.3, -0.6], [0.3, 0.8], [0.36, 5.58], [-0.31, 6.34], [-0.28, 0.8], [-0.3, -0.6]],
  [[0.88, 4.31], [0.33, 12.44], [0.88, 11.77], [0, D.secondsTip], [-0.46, 11.68], [0.02, 12.33], [0.13, 5.08]],
];

const disc = (r, z0, z1, bevel = 0.03, segs = 96) => lathe([[[r, z0], [r, z1 - bevel]], [[r, z1 - bevel], [r - bevel, z1]], [[r - bevel, z1], [0, z1]]], { segs });

/** An hour or minute hand: { steel, lume }. */
function sword({ tip, shoulder, w, lumeW, lume: [y0, y1], z, hub }) {
  const h = w / 2, l = lumeW / 2, top = z + D.handT;
  const outline = [[-h, 0.2], [h, 0.2], [h, shoulder], [0, tip], [-h, shoulder]];
  return {
    steel: merge([bevelPlate(outline, z, top, h - l - 0.03, { drop: FALL, under: true }), disc(hub, z, top + 0.01).toNonIndexed()]),
    lume: bevelPlate([[-l, y0], [l, y0], [l, y1], [-l, y1]], top - 0.02, top + 0.02, 0),
  };
}

export function buildHands({ M, F }) {
  const group = new THREE.Group();
  const add = (to, geo, mat, name, casts = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = casts; m.receiveShadow = true; to.add(m); };
  const hand = (name) => { const g = new THREE.Group(); g.name = name; group.add(g); return g; };

  const hour = hand('hour'), minute = hand('minute'), seconds = hand('seconds');
  for (const [g, spec] of [
    [hour, { tip: D.hourTip, shoulder: D.hourShoulder, w: D.hourW, lumeW: D.hourLumeW, lume: D.hourLume, z: D.hourZ, hub: HUB.hour }],
    [minute, { tip: D.minuteTip, shoulder: D.minuteShoulder, w: D.minuteW, lumeW: D.minuteLumeW, lume: D.minuteLume, z: D.minuteZ, hub: HUB.minute }],
  ]) {
    const { steel, lume } = sword(spec);
    add(g, steel, F.rhodium, `${g.name} hand`);
    add(g, lume, F.lume, `${g.name} lume`, false);
  }
  const z = D.secondsZ, top = z + D.handT;
  add(seconds, merge(BLADES.map((b, i) => bevelPlate(b, z, top - 0.001 * i, 0.045, { drop: 0.04, under: true }))), F.blue, 'seconds hand');
  add(seconds, merge([disc(D.hubR + 0.06, z - 0.02, top + 0.03, 0.05), disc(D.hubR - 0.1, top, top + 0.06, 0.04)]), F.hub, 'seconds hub');
  add(seconds, lathe([[[0.19, top], [0.19, top + 0.09]], [[0.19, top + 0.09], [0.15, top + 0.11], [0.09, top + 0.11]], [[0.09, top + 0.11], [0.09, top + 0.04]]], { segs: 64 }), F.rhodium, 'seconds pin');
  // the post they turn on, standing still
  add(group, merge([disc(0.8, D.dialZ - 0.1, D.hourZ - 0.04), disc(0.6, D.hourZ, D.minuteZ + 0.04), disc(0.35, D.minuteZ, D.secondsZ + 0.02)]), F.hub, 'cannon');

  return {
    group,
    tick(date) {
      const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * BEAT + 1e-6) / BEAT, m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60;
      seconds.rotation.z = -TAU * s / 60; minute.rotation.z = -TAU * m / 60; hour.rotation.z = -TAU * h / 12;
    },
  };
}
