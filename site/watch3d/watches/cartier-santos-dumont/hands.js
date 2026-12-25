// The two hands in their three sorts (faces.js, `hands`): heat-blued steel, yellow gold, polished steel. Swords that widen toward the tip and
// end in a point, with a ridge down the middle whose two facets fall away to the sides; each carries its own hub. A steel pin holds them.
import * as THREE from '../../vendor/three.module.js';
import { mesher } from '../../families/santos/hands.js';
import { polish } from '../../families/santos/faces.js';
import { faceOf } from './faces.js';

const TAU = Math.PI * 2, BLUE = 0x07397c;   // [R] reads (0, 50, 105) in the light
// NOT IN DIMS: [R] m/sd-rect-s.png and m/sd-dial-a.png. [half width at the hub, its distance, half width at the shoulder, its distance]
const SHAPE = { hour: [0.2, 0.9, 0.33, 6.3], minute: [0.13, 0.7, 0.34, 10.1] };
const HUB = { hour: 1.1, minute: 0.9, rim: 0.1, pin: 0.25 }, LOW = 0.05, RIDGE = 0.022;

export default function (size) {
  const { D } = size, H = D.handT;
  /** A sword from its hub to its tip: walls, two facets a side, the narrow top of the ridge. */
  function sword(m, [w0, y0, w1, y1], tip, z, ridge) {
    const o = [[w0, y0], [w1, y1], [0, tip], [-w1, y1], [-w0, y0]], i = [[RIDGE, y0], [RIDGE, y1], [0, tip - 0.25], [-RIDGE, y1], [-RIDGE, y0]], at = (p, h) => [p[0], p[1], h];
    for (let k = 0; k < 5; k++) {
      const n = (k + 1) % 5;
      m.flat([at(o[k], z), at(o[n], z), at(o[n], z + LOW), at(o[k], z + LOW)], 0.8);
      m.flat([at(o[k], z + LOW), at(o[n], z + LOW), at(i[n], z + H), at(i[k], z + H)]);
    }
    m.flat([4, 3, 2, 1, 0].map((k) => at(o[k], z)), 0.6);
    m.flat(i.map((p) => at(p, z + H)), ridge);
  }
  /** A flat hub: r to its broken edge, a sunk ring inside its rim. */
  const hub = (m, r, z, bore, from) => m.turn([[bore, from], [bore, z], [r, z], [r, z + H - 0.035], [r - 0.035, z + H], [r - HUB.rim, z + H], [r - HUB.rim - 0.03, z + H - 0.02], [0.1, z + H - 0.02]], [0.5, 0.5, 0.75, 1, 1, 0.55, 0.95]);

  function buildHands({ metals, model }) {
    const sort = faceOf(model.dial).hands, own = [];
    const like = (from, color, ...tones) => { const c = polish(from.clone(), ...tones); c.vertexColors = true; if (color) c.color.set(color); c.roughness = 0.18; own.push(c); return c; };
    const steel = like(metals.steel.polished, 0xf0f1f1, 0.5, 0.95, 0.4);
    const main = sort === 'blue' ? like(metals.steel.polished, BLUE, 0.6, 1, 0.3) : sort === 'gold' ? like(metals.gold.polished, null, 0.6, 1, 0.42) : steel;
    const set = new THREE.Group(); set.name = 'hands';
    const hand = (name, parts) => { const g = new THREE.Group(); g.name = name; for (const [m, mat, title] of parts) { const o = new THREE.Mesh(m.geometry(), mat); o.name = title; o.castShadow = o.receiveShadow = true; g.add(o); } set.add(g); return g; };
    const a = mesher(), b = mesher(), pin = mesher(), ridge = sort === 'blue' ? 0.5 : 0.85;
    sword(a, SHAPE.hour, D.hourLen, D.hourZ, ridge); hub(a, HUB.hour, D.hourZ, 0.55, D.dialZ - 0.1);
    sword(b, SHAPE.minute, D.minuteLen, D.minuteZ, ridge); hub(b, HUB.minute, D.minuteZ, 0.45, D.hourZ);
    pin.turn([[HUB.pin, D.minuteZ], [HUB.pin, D.capZ - 0.04], [HUB.pin - 0.05, D.capZ], [0, D.capZ + 0.01]], [0.8, 1, 1], 40);
    const h = hand('hour hand', [[a, main, 'hour hand']]), m = hand('minute hand', [[b, main, 'minute hand'], [pin, steel, 'hands pin']]);
    return {
      group: set,
      tick(date) { const whole = date.getMinutes() * 60 + date.getSeconds(); h.rotation.z = -((date.getHours() % 12) * 3600 + whole) / 43200 * TAU; m.rotation.z = -whole / 3600 * TAU; },
      dispose() { for (const x of own) x.dispose(); },
    };
  }
  return { buildHands };
}
