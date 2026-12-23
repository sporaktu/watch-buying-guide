// Three hands: matt black middles, the hour and minute hands white with lume from part of the way out to the tip, the
// seconds hand thin, white or red, with a broad black tail. Figures [R]: Sinn's front picture at 23.12 px/mm. The 556 A RS's
// hands measure the same, to 0.04 mm across and 0.1 along: they are the 556 I's, and only the seconds hand's colour differs.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate, roundPoly, merge, lathe } from '../../kit/geo.js';
import { ringPts } from '../../kit/finishes.js';
import { D } from './dims.js';

const HOUR = { hub: 1.38, shaft: [1.0, 0.625], base: [3.44, 0.735], shoulder: [5.72, 0.94], tip: [8.15, 0.13] };
const MINUTE = { hub: 1.15, shaft: [0.9, 0.46], base: [4.2, 0.55], shoulder: [8.8, 0.745], tip: [12.95, 0.12] };
const SECOND = { hub: 0.9, white: [1.9, 0.275], tip: [13.24, 0.14], tail: [4.83, 0.385], neck: 0.26 };
const BEAT = 8;        // [M] 28,800 an hour: eight steps a second

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = true; o.receiveShadow = true; return o; };

/** An hour or minute hand lying toward 12: the black plate with its hub, and the white from the base to the tip. */
function hand(h, z, F, name) {
  const g = new THREE.Group(); g.name = name;
  const t = D.handThick, sym = pts => [...pts.map(([y, w]) => [w, y]), ...pts.slice().reverse().map(([y, w]) => [-w, y])];
  const black = [
    bevelPlate(sym([[-0.2, h.shaft[1] * 0.8], h.shaft, [h.base[0] + 0.02, h.base[1]]]), z, z + t - 0.012, 0.025, { under: true }),
    bevelPlate(ringPts(h.hub, 56), z, z + t, 0.05, { under: true }),
  ];
  const white = bevelPlate(roundPoly(sym([h.base, h.shoulder, h.tip]).map((p, i) => [p[0], p[1], i === 2 || i === 3 ? 0.1 : 0.04]), 0.04, 3), z, z + t, 0.03, { under: true });
  g.add(mesh(merge(black), F.black, `${name} middle`), mesh(white, F.lume, `${name} lume`));
  return g;
}

function seconds(z, F, colour) {
  const g = new THREE.Group(); g.name = 'seconds hand';
  const s = SECOND, t = D.handThick;
  const black = [
    bevelPlate([[s.neck, -0.5], [s.white[1], s.white[0]], [-s.white[1], s.white[0]], [-s.neck, -0.5], [-s.tail[1], -s.tail[0]], [s.tail[1], -s.tail[0]]], z, z + t - 0.012, 0.025, { under: true }),
    bevelPlate(ringPts(s.hub, 48), z, z + t, 0.05, { under: true }),
  ];
  const white = bevelPlate(roundPoly([[s.white[1], s.white[0]], [s.tip[1], s.tip[0]], [-s.tip[1], s.tip[0]], [-s.white[1], s.white[0]]], 0.03, 3), z, z + t, 0.025, { under: true });
  g.add(mesh(merge(black), F.black, 'seconds hand middle'), mesh(white, F[colour], `seconds hand ${colour}`));
  // the little pin in the middle
  g.add(mesh(lathe([[[0.24, z + t - 0.02], [0.24, D.pinTop - 0.03]], [[0.24, D.pinTop - 0.03], [0.2, D.pinTop], [0, D.pinTop]]], { segs: 24 }), F.pin, 'centre pin'));
  return g;
}

export async function buildHands({ F, look }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const hour = hand(HOUR, D.hourZ, F, 'hour hand'), minute = hand(MINUTE, D.minuteZ, F, 'minute hand'), second = seconds(D.secondZ, F, look.second);
  group.add(hour, minute, second);
  const turn = (o, share) => { o.rotation.z = -share * Math.PI * 2; };
  const tick = (date) => {
    const s = date.getSeconds() + date.getMilliseconds() / 1000, m = date.getMinutes() + s / 60, h = (date.getHours() % 12) + m / 60;
    turn(hour, h / 12); turn(minute, m / 60); turn(second, Math.floor(s * BEAT + 1e-6) / BEAT / 60);
  };
  tick(new Date());
  return { group, tick };
}
