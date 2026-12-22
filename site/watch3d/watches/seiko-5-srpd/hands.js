// Seiko 5 Sports SRPD51: the three centre hands. Hours: a broad blade that widens outward to a blunt point with a fine
// tip. Minutes: a stepped blade that ends in a large arrow head, with a broad pointed tail behind the middle. Both are
// steel round one sunk field of lume. Seconds: a white needle on a black hub, whose black tail carries a disc of lume.
// Outlines [R]: read off the maker's front picture, turned so that each hand points up, with a half-millimetre grid
// laid on it (tools/handgrid.py in the pictures folder); both sides averaged about the hand's own middle line.
// Each hand is drawn pointing at 12 and turned clockwise as a whole; the group holds nothing but the three hands.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, roundPoly } from '../../kit/geo.js';
import { plate } from '../../kit/finishes.js';
import { D } from './dims.js';

const DEG = Math.PI / 180;
const BEAT = 6;              // [M] 21,600 half-swings an hour: the seconds hand steps six times a second
const THICK = 0.2;           // the hour and minute blades
const SUNK = 0.05;           // the lume lies this far under the steel's face
const BEVEL = 0.075;

// Right-hand halves from the tip down, [x, y, corner radius]; mirrored to close.
const HOUR = [[0.17, D.hourLen, 0.05], [0.17, 8.02, 0.12], [1.21, 7.02, 0.06], [0.9, 2.12, 0.12], [0.5, 1.68, 0.12], [0.5, 1.3, 0.2]];
const HOUR_HUB = 1.15;
const HOUR_FILL = [[0.07, 7.62, 0.03], [0.86, 6.93, 0.04], [0.6, 2.36, 0.04]];
const MINUTE = [[0.16, D.minuteLen, 0.05], [0.16, 11.5, 0.12], [1.78, 8.82, 0.1], [1.72, 8.6, 0.1], [0.71, 8.6, 0.05], [0.71, 4.4, 0.3], [1.0, 3.75, 0.25], [1.18, 0.7, 0.6], [1.4, 0, 0.4], [1.4, -1.65, 0.06], [0, -2.41, 0.05]];
const MINUTE_FILL = [[0.04, 11.28, 0.03], [1.42, 8.93, 0.05], [1.36, 8.86, 0.04], [0.42, 8.86, 0.05], [0.42, 4.3, 0.3], [0.72, 3.62, 0.25], [0.86, 1.47, 0.05]];
const NEEDLE = { half: 0.145, tip: D.secondsLen, thick: 0.12 };
const HUB = { r: 0.84, thick: 0.17 };
const TAIL = { half0: 0.2, half1: 0.13, disc: 0.94, lume: 0.75 };
const PIN = { r: 0.27, hole: 0.12 };

const mirror = (right) => [...right, ...right.filter(p => p[0] > 1e-6).map(([x, y, r]) => [-x, y, r]).reverse()];
const circle = (cy, r, n = 56) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * 2 * Math.PI), cy + r * Math.sin(i / n * 2 * Math.PI)]);

/** The hour hand's outline: the blade runs into a round hub that the minute hand covers. */
function hourOutline() {
  const top = roundPoly([...HOUR, [0.5, 0.9, 0], [-0.5, 0.9, 0], ...HOUR.map(([x, y, r]) => [-x, y, r]).reverse()], 0, 5)
    .filter(p => Math.hypot(p[0], p[1]) > HOUR_HUB || p[1] > HOUR_HUB);
  // from the right-hand foot of the blade, clockwise round the hub, to its left-hand foot
  const a = Math.asin(0.5 / HOUR_HUB), hub = Array.from({ length: 41 }, (_, i) => { const t = a + (2 * Math.PI - 2 * a) * i / 40; return [HOUR_HUB * Math.sin(t), HOUR_HUB * Math.cos(t)]; });
  const right = top.filter(p => p[0] > 0).sort(() => 0), left = top.filter(p => p[0] < 0);
  return [...right, ...hub, ...left];
}

/** A flat polished face seen straight on mirrors only the dark behind the viewer, so its normals lean out to either side,
    evenly with the distance from the hand's middle line: one flank of the hand then catches a light as the watch turns. */
function lean(g, half, tilt) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    if (n.getZ(i) < 0.9) continue;
    const x = Math.max(-1.4, Math.min(1.4, p.getX(i) / half)) * tilt, y = 0.06, l = Math.hypot(x, y, 1);
    n.setXYZ(i, x / l, y / l, 1 / l);
  }
  return g;
}

/** A closed flat face at height z, facing up or down. */
function face(outline, z, up = true) {
  const s = new THREE.Shape(outline.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ShapeGeometry(s).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { p.setZ(i, z); n.setXYZ(i, 0, 0, up ? 1 : -1); }
  if (!up) for (let i = 0; i < p.count; i += 3) for (const a of [p, g.attributes.uv]) {
    const k = a.itemSize; for (let j = 0; j < k; j++) { const t = a.array[(i + 1) * k + j]; a.array[(i + 1) * k + j] = a.array[(i + 2) * k + j]; a.array[(i + 2) * k + j] = t; }
  }
  return g;
}

/** One steel blade with its field cut in, and the lume a little under its face. */
function blade(outline, fill, z, tilt) {
  const field = roundPoly(mirror(fill), 0.04, 4);
  const m = plate(outline, { holes: [field], z0: z - THICK, z1: z, bevel: BEVEL, holeBevel: 0.035, steps: 3 });
  return { metal: [lean(m.top, 1.2, tilt), m.edge, face(outline, z - THICK, false)], lume: face(field.map(p => p), z - SUNK) };
}
const pipe = (r, z0, z1) => lathe([[[r, z0], [r, z1]]], { segs: 40 }).toNonIndexed();

export async function buildHands({ F, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const add = (parent, list, mat, name, cast = true) => {
    const m = new THREE.Mesh(merge(list), mat);
    m.name = name; m.castShadow = cast; m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const hand = (name) => { const g = new THREE.Group(); g.name = `${name} hand`; group.add(g); return g; };

  const hour = hand('hour'), h = blade(hourOutline(), HOUR_FILL, D.hourZ, 0.3);
  add(hour, [...h.metal, pipe(0.6, D.dialZ - 0.05, D.hourZ - THICK + 0.02)], F.hand, 'hour hand steel');
  add(hour, [h.lume], F.lume, 'hour hand lume', false);

  const minute = hand('minute'), m = blade(roundPoly(mirror(MINUTE), 0.05, 5), MINUTE_FILL, D.minuteZ, 0.26);
  add(minute, [...m.metal, pipe(0.5, D.hourZ - 0.05, D.minuteZ - THICK + 0.02)], F.hand, 'minute hand steel');
  add(minute, [m.lume], F.lume, 'minute hand lume', false);

  const seconds = hand('seconds'), z = D.secondsZ;
  const n = plate([[-NEEDLE.half, 0.5], [NEEDLE.half, 0.5], [NEEDLE.half, NEEDLE.tip], [-NEEDLE.half, NEEDLE.tip]], { z0: z - NEEDLE.thick, z1: z, bevel: 0.03 });
  add(seconds, [lean(n.top, NEEDLE.half, 0.18), n.edge, face([[-NEEDLE.half, 0.5], [NEEDLE.half, 0.5], [NEEDLE.half, NEEDLE.tip], [-NEEDLE.half, NEEDLE.tip]], z - NEEDLE.thick, false)], F.seconds, 'seconds hand needle');
  const tail = [[-TAIL.half0, -0.5], [-TAIL.half1, -D.discR + 0.84], [TAIL.half1, -D.discR + 0.84], [TAIL.half0, -0.5]];
  const t = plate(tail, { z0: z - NEEDLE.thick, z1: z, bevel: 0.03 }), disc = plate(circle(-D.discR, TAIL.disc), { holes: [circle(-D.discR, TAIL.lume)], z0: z - NEEDLE.thick, z1: z + 0.01, bevel: 0.04, holeBevel: 0.02 });
  const hub = plate(circle(0, HUB.r), { holes: [circle(0, PIN.r)], z0: z - 0.06, z1: z + HUB.thick - 0.06, bevel: 0.05, holeBevel: 0.02 });
  add(seconds, [t.top, t.edge, disc.top, disc.edge, hub.top, hub.edge, face(circle(-D.discR, TAIL.disc), z - NEEDLE.thick, false), face(circle(0, HUB.r), z - 0.06, false), pipe(0.35, D.minuteZ - 0.05, z)], F.tail, 'seconds hand tail');
  add(seconds, [face(circle(-D.discR, TAIL.lume + 0.01), z - 0.02)], F.lume, 'seconds hand lume', false);
  const top = D.capZ;
  add(seconds, [lathe([[[PIN.r - 0.01, z - 0.05], [PIN.r - 0.01, top - 0.04]], [[PIN.r - 0.01, top - 0.04], [PIN.r - 0.05, top]], [[PIN.r - 0.05, top], [PIN.hole, top - 0.01]], [[PIN.hole, top - 0.01], [0.001, top - 0.06]]], { segs: 32 }).toNonIndexed()], F.hand, 'seconds hand pin');

  for (const [what, gap] of [['hour hand over the markers', D.hourZ - THICK - D.markerTop - 0.1], ['minute over hour', D.minuteZ - THICK - D.hourZ], ['seconds over minute', z - NEEDLE.thick - D.minuteZ], ['pin under the crystal', D.glassUnder - top]]) {
    if (gap < 0.1) report.warnings.push(`hands: ${what}: ${gap.toFixed(2)} mm of air`);
  }

  const shown = report.hands = { hour: 0, minute: 0, seconds: 0 };
  const turn = (g, deg) => { g.rotation.z = -deg * DEG; };
  return {
    group,
    tick(now) {
      const s = now.getSeconds() + now.getMilliseconds() / 1000, min = now.getMinutes() + s / 60, hr = (now.getHours() % 12) + min / 60;
      shown.hour = +(hr * 30).toFixed(3); shown.minute = +(min * 6).toFixed(3); shown.seconds = +(Math.floor(s * BEAT + 1e-6) / BEAT * 6).toFixed(3);
      turn(hour, shown.hour); turn(minute, shown.minute); turn(seconds, shown.seconds);
    },
  };
}
