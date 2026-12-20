// Dauphine (sword) hands in yellow gold, on their own hubs, with a small gold cap over the pivot.
// Every hand is drawn pointing at 12 (+Y) and turned about Z; heights and lengths come from dims.js.
// The time comes from the Date passed to tick(); nothing here moves by dt, so a frozen clock needs no special case.
// Calibre 3235 beats at 28,800 an hour: the seconds hand steps 8 times a second.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, bevelPlate, merge, xform } from '../../kit/geo.js';
import { D } from './dims.js';
import { makeGold } from './finish.js';

const THICK = 0.11;
const BEAT = 8;

function mesh(geo, mat, name, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
}

/** A disc with a chamfered top edge, from z0 to z1, centred on (0, y). */
function boss(r, z0, z1, { chamfer = 0.04, segs = 64, y = 0 } = {}) {
  const g = lathe([
    [[0, z0], [r, z0]],
    [[r, z0], [r, z1 - chamfer]],
    [[r, z1 - chamfer], [r - chamfer, z1]],
    [[r - chamfer, z1], [0, z1]],
  ], { segs });
  return y ? xform(g, { t: [0, y, 0] }) : g;
}

/** A dauphine blade: a tapered diamond from the hub to a point, with a centre ridge. */
function dauphine(len, half, z1) {
  const z0 = z1 - THICK;
  const outline = [[-half * 0.45, -0.6], [-half, len * 0.55], [0, len], [half, len * 0.55], [half * 0.45, -0.6]];
  const blade = bevelPlate(outline, z0, z1, 0.05, { drop: 0.04, under: true });
  // Centre ridge: a thin raised strip along the blade.
  const ridge = bevelPlate([[-0.12, -0.4], [-0.12, len * 0.8], [0, len * 0.92], [0.12, len * 0.8], [0.12, -0.4]], z1 - 0.02, z1 + 0.05, 0.02, { drop: 0.01 });
  return merge([blade, ridge]);
}

function secondsHand(gold) {
  const g = new THREE.Group();
  g.name = 'seconds hand';
  const z1 = D.secondsZ, z0 = z1 - THICK;
  // A slim pointer with a round counterweight tail.
  const outline = [[-0.14, -4.6], [-0.14, D.secondsLen - 1.2], [0, D.secondsLen], [0.14, D.secondsLen - 1.2], [0.14, -4.6]];
  g.add(mesh(bevelPlate(outline, z0, z1, 0.03, { drop: 0.02, under: true }), gold.polished, 'seconds hand blade'));
  g.add(mesh(boss(0.85, z0 - 0.05, z1 + 0.02, { y: -4.6 }), gold.polished, 'seconds hand counterweight'));
  g.add(mesh(boss(0.8, D.minuteZ + 0.02, z1 + 0.03), gold.polished, 'seconds hand hub'));
  return g;
}

export function buildHands({ M }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const gold = makeGold(M);
  const hour = new THREE.Group(); hour.name = 'hour hand';
  hour.add(mesh(dauphine(D.hourLen, 0.62, D.hourZ), gold.polished, 'hour hand blade'));
  hour.add(mesh(boss(1.1, D.hourZ - THICK - 0.02, D.hourZ + 0.04), gold.polished, 'hour hand hub'));
  const minute = new THREE.Group(); minute.name = 'minute hand';
  minute.add(mesh(dauphine(D.minuteLen, 0.55, D.minuteZ), gold.polished, 'minute hand blade'));
  minute.add(mesh(boss(1.0, D.hourZ + 0.02, D.minuteZ + 0.04), gold.polished, 'minute hand hub'));
  const seconds = secondsHand(gold);
  const cap = mesh(boss(0.3, D.secondsZ + 0.02, D.capZ), gold.polished, 'centre cap');
  group.add(hour, minute, seconds, cap);
  const tick = (date) => {
    const h = date.getHours(), mi = date.getMinutes(), s = date.getSeconds();
    hour.rotation.z = -((h % 12) * 30 + mi * 0.5) * DEG;
    minute.rotation.z = -(mi * 6 + s * 0.1) * DEG;
    seconds.rotation.z = -Math.floor(s * BEAT) * (360 / BEAT / 60) * DEG;
  };
  return { group, tick };
}
