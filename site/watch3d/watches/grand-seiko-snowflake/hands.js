// The hands. Hour and minute are dauphines pointed at both ends: a flat mirror top with a razor bevel down each side.
// The seconds hand is blue tempered steel, thin, with a paddle for a tail, on a blue hub under a bright cap. It GLIDES: a
// Spring Drive has no beat, so its angle follows the time without a step, and the other two follow it.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { facets, plain } from './facet.js';

/** A dauphine: tip, two shoulders at the pivot, tail. The flat keeps `keep` of the width all the way to both points. */
function dauphine(len, tail, half, z, keep) {
  const ring = (k, e, zz) => [[0, len - e, zz], [-half * k, 0, zz], [0, -tail + e, zz], [half * k, 0, zz]];
  const t = D.handThick;
  return facets([ring(1, 0, z - t), ring(1, 0, z - t * 0.72), ring(keep, 0.35, z)], true, true);
}
/** A round boss from z0 up to z1 with its top edge broken. */
const boss = (r, z0, z1, segs = 64, e = 0.04) => plain(lathe([[[r, z0], [r, z1 - e]], [[r, z1 - e], [r - e, z1]], [[r - e, z1], [0, z1]]], { segs }));

export function buildHands({ F }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const add = (name, parts) => {
    const g = new THREE.Group();
    g.name = name;
    for (const [geo, mat] of parts) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.name = name; g.add(m); }
    group.add(g);
    return g;
  };
  const hour = add('hour', [[dauphine(D.hourLen, D.hourTail, D.hourHalf, D.hourZ, 0.62), F.rhodium]]);
  const minute = add('minute', [[merge([dauphine(D.minuteLen, D.minuteTail, D.minuteHalf, D.minuteZ, 0.62), boss(0.75, D.hourZ - 0.02, D.minuteZ + 0.05)]), F.rhodium]]);

  // seconds: [y, half width]; a flat top with a small bevel, so a bright line runs down its edge
  const z = D.secondsZ, t = 0.14, run = [[-D.secondsTail, 0.32], [-1.0, 0.15], [0, 0.13], [D.secondsLen * 0.5, 0.085], [D.secondsLen, 0.035]];
  const outline = (k, zz) => [...run.map(([y, w]) => [w * k, y, zz]), ...run.map(([y, w]) => [-w * k, y, zz]).reverse()];
  const seconds = add('seconds', [
    [merge([facets([outline(1, z - t), outline(1, z - 0.05), outline(0.55, z)], true, true), boss(0.6, D.minuteZ + 0.12, z + 0.05)]), F.blued],
    [boss(0.38, z - 0.02, D.capZ, 48), F.rhodium],
  ]);
  return { group, tick(date) {
    const s = date.getSeconds() + date.getMilliseconds() / 1000, m = date.getMinutes() + s / 60, h = (date.getHours() % 12) + m / 60;
    seconds.rotation.z = -s * 6 * Math.PI / 180;
    minute.rotation.z = -m * 6 * Math.PI / 180;
    hour.rotation.z = -h * 30 * Math.PI / 180;
  } };
}
