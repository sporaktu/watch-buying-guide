// Hands: matt black with inlaid lume. The dwarf hour hand and the broad minute hand are the watch's signature; the
// seconds hand carries a luminous square. Each is drawn pointing at 12 and turned about Z by the time passed to tick().
import * as THREE from '../../vendor/three.module.js';
import { DEG, bevelPlate, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { alike, part } from './shapes.js';

const BEAT = 8;       // 28,800 beats an hour [M]: eight steps of the seconds hand a second
const T = 0.17;       // thickness of a hand [E]
const sym = (half) => [...half.map(p => [-p[0], p[1]]), ...half.slice().reverse()];
const box = (w, a, b) => [[-w, a], [w, a], [w, b], [-w, b]];

// [R] aquamarine-479111, mm from the middle: right-hand halves of the outlines, from tail to tip
const HOUR = { body: [[0.5, 0], [0.5, 1.2], [0.6, 7.9], [0.46, 8.3], [0.17, 8.5]], lume: [[0.35, 1.85], [0.41, 5.45]], boss: 1.15 };
const MINUTE = { body: [[0.6, -1.2], [0.62, 0.9], [1.04, 5.0], [1.04, 10.75], [0.12, 11.5]], lume: [[0.725, 5.35], [0.725, 8.85], [0.02, 9.45]] };
const SECONDS = { tail: [0.275, -2.25], stem: [0.14, 7.8], square: [0.975, 7.7, 9.65], lume: [0.76, 8.1, 9.15], tip: [0.21, 11.55] };

const plate = (out, z0, z1, bevel = 0.045) => bevelPlate(out, z0, z1, bevel, { drop: 0.035, under: true });
const inlay = (out, z1) => bevelPlate(out, z1 - 0.04, z1 + 0.012, 0.012);

export async function buildHands({ M, F, report }) {
  const group = new THREE.Group(); group.name = 'hands';
  const hand = (name, body, lume) => {
    const g = new THREE.Group(); g.name = name;
    g.add(part(merge(alike(body)), F.hand, name), part(merge(alike(lume)), F.lume, `${name} lume`, { cast: false }));
    group.add(g); return g;
  };
  const h = D.hourZ, m = D.minuteZ, s = D.secondsZ;
  const hour = hand('hour hand', [plate(sym(HOUR.body), h, h + T), plate(box(HOUR.boss, -HOUR.boss, HOUR.boss), h - 0.02, h + T + 0.06)], [inlay(sym(HOUR.lume), h + T)]);
  const minute = hand('minute hand', [plate(sym(MINUTE.body), m, m + T)], [inlay(sym(MINUTE.lume), m + T)]);
  const S = SECONDS;
  const seconds = hand('seconds hand', [
    plate(sym([[S.tail[0], S.tail[1]], [S.tail[0], 0.3], [S.stem[0], 0.9], [S.stem[0], S.stem[1]]]), s, s + 0.11, 0.03),
    plate(box(S.square[0], S.square[1], S.square[2]), s - 0.01, s + 0.13, 0.04),
    plate(box(S.tip[0], S.square[2] - 0.05, S.tip[1]), s, s + 0.11, 0.03),
  ], [inlay(box(S.lume[0], S.lume[1], S.lume[2]), s + 0.13)]);
  const ring = (r0, r1, z0, z1) => lathe([[[r1, z0], [r1, z1 - 0.04]], [[r1, z1 - 0.04], [r1 - 0.04, z1]], [[r1 - 0.04, z1], [r0, z1]]], { segs: 48 });
  seconds.add(part(ring(0, 0.52, s, s + 0.22), F.hand, 'seconds hub'));
  // the arbor's end, a small steel point in the middle of the hub
  seconds.add(part(lathe([[[0.2, s + 0.2], [0.2, D.hubZ - 0.05]], [[0.2, D.hubZ - 0.05], [0.12, D.hubZ], [0, D.hubZ]]], { segs: 32 }), M.polished, 'arbor'));
  group.add(part(lathe([[[0.45, D.dialZ - 0.05], [0.45, h]]], { segs: 32 }), F.hand, 'hand post'));

  const gaps = [['hour hand over the indexes', h - 0.02 - (D.dialZ + 0.16)], ['minute hand over the hour hand', m - (h + T + 0.06)], ['seconds hand over the minute hand', s - 0.01 - (m + T + 0.012)], ['arbor under the crystal', D.glassInZ - D.hubZ]];
  for (const [what, g] of gaps) if (g < 0.045) report.warnings.push(`hands: ${what}: ${g.toFixed(3)} mm`);

  const turn = (o, deg) => { o.rotation.z = -deg * DEG; };
  return {
    group,
    tick(now) {
      const sec = now.getSeconds() + now.getMilliseconds() / 1000, min = now.getMinutes() + sec / 60, hr = now.getHours() % 12 + min / 60;
      const at = { hour: hr * 30, minute: min * 6, seconds: Math.floor(sec * BEAT + 1e-6) / BEAT * 6 };
      turn(hour, at.hour); turn(minute, at.minute); turn(seconds, at.seconds);
      report.hands = Object.fromEntries(Object.entries(at).map(([k, v]) => [k, +v.toFixed(3)]));
    },
  };
}
