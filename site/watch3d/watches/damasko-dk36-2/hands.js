// Three polished steel hands: hour and minute with a narrow neck, a frame round a long white lume field and a fine needle
// tip; the seconds hand a slim needle with a broad flat tail; the pin in the middle.
// Outlines [R]: the maker's front picture at 31.7 px/mm, each hand measured along its own axis and made symmetric.
// Heights are undersides from dims.js [E].
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, arc } from '../../kit/geo.js';
import { slab } from './dial.js';
import { D } from './dims.js';

// side: the right-hand outline from the hub to the tip, [half width, distance from the pin, rounding of that corner]
const HOUR = {
  hub: 1.24, pipe: 0.92, neck: 0.42, edge: 0.11,
  side: [[0.38, 3.02, 0.2], [0.84, 3.42, 0.14], [0.84, 9.68, 0.14], [0.67, 9.92, 0.12], [0.205, 9.96, 0.1], [0.155, 11.37, 0.02]],
  field: [0.59, 3.68, 9.68],
};
const MINUTE = {
  hub: 0.98, pipe: 0.7, neck: 0.37, edge: 0.09,
  side: [[0.33, 3.05, 0.2], [0.7, 3.42, 0.14], [0.7, 12.25, 0.14], [0.52, 12.46, 0.12], [0.165, 12.5, 0.1], [0.125, 14.53, 0.02]],
  field: [0.5, 3.48, 12.24],
};
// NOT IN DIMS: the needle's tip: 14.65 on the picture, 14.62 here because it stands nearer the camera; the order said about 14.2.
const SECOND = { hub: 0.68, pipe: 0.36, root: 0.235, tip: [0.042, 14.62], tail: [0.313, 4.82], tailRoot: 0.25 };
const PIN = 0.2;       // [R] radius
const BEAT = 8;        // [M] 28,800 an hour: eight steps a second

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = true; o.receiveShadow = true; return o; };
/** The hub's edge anticlockwise from angle a to b, without its two ends. */
const round = (r, a, b) => arc(0, 0, r, a, b, Math.ceil(Math.abs(b - a) * 14)).slice(1, -1);
/** A pipe under a hub, so that nothing floats: down into whatever lies below. */
const pipe = (r, z0, z1) => lathe([[[r, z0], [r, z1]]], { segs: 48 });
/** The faces are crowned, but the hubs are turned flat: for slab()'s at. room(x, y) is the half width of a needle. */
const hub = (r, room) => (x, y) => (Math.hypot(x, y) < r + 0.01 ? { crown: 4 } : { room: room(x, y) });
const foot = (r, w) => Math.sqrt(r * r - w * w);

/** An hour or minute hand pointing to 12. low: how far its pipe goes down. */
function baton(h, z, low, F, name) {
  const g = new THREE.Group(), top = z + D.handThick, y0 = foot(h.hub, h.neck), a = Math.atan2(y0, h.neck);
  g.name = name;
  // two more points on the neck keep its light even from the hub to the shoulder
  const [n0, y1] = h.side[0], along = y => [h.neck + (n0 - h.neck) * (y - y0) / (y1 - y0), y];
  const right = [[h.neck, y0, 0.12], along(y0 + 0.3), along(y1 - 0.3), ...h.side], left = right.map(([w, y, r]) => [-w, y, r]).reverse();
  const [w, f0, f1] = h.field, slot = (d, r) => [[-w - d, f0 - d, r], [w + d, f0 - d, r], [w + d, f1 + d, r], [-w - d, f1 + d, r]];
  // the frame: broken edges and a face polished a little round, so some of it always has light
  const steel = slab([[...right, ...left, ...round(h.hub, Math.PI - a, 2 * Math.PI + a)], slot(0, 0.07)], z, top, { edge: h.edge, fall: 0.075, holeEdge: 0.04, crown: 24, steps: 7, at: hub(h.hub, (x, y) => (y > h.side[4][1] ? h.side[5][0] : 9)) });
  g.add(mesh(merge([steel, pipe(h.pipe, low, z + 0.03)]), F.hand, `${name} steel`));
  // the lume fills the slot to a hair below the frame's face
  g.add(mesh(slab([slot(0.03, 0.09)], z, top - 0.022, { edge: 0.05, fall: 0.012, steps: 2 }), F.lume, `${name} lume`));
  return g;
}

function seconds(z, low, F) {
  const g = new THREE.Group(), s = SECOND, top = z + D.handThick; g.name = 'seconds hand';
  const y0 = foot(s.hub, s.root), y1 = foot(s.hub, s.tailRoot), wide = y => s.root + (s.tip[0] - s.root) * (y - y0) / (s.tip[1] - y0), a = Math.atan2(y0, s.root), b = Math.atan2(y1, s.tailRoot);
  const blade = slab([[
    [s.root, y0, 0.1], [wide(1.2), 1.2], [s.tip[0], s.tip[1], 0.015], [-s.tip[0], s.tip[1], 0.015], [-wide(1.2), 1.2], [-s.root, y0, 0.1], ...round(s.hub, Math.PI - a, Math.PI + b),
    [-s.tailRoot, -y1, 0.1], [-s.tail[0], -s.tail[1], 0.02], [s.tail[0], -s.tail[1], 0.02], [s.tailRoot, -y1, 0.1], ...round(s.hub, -b, a),
  ]], z, top, { edge: 0.085, fall: 0.07, crown: 24, steps: 7, at: hub(s.hub, (x, y) => (y > 0 ? wide(y) : 9)) });
  // a low collar on the hub, a dark ring, and the pin with a small dimple in its end
  const p = D.pinTop, collar = lathe([[[0.46, top - 0.02], [0.45, top + 0.035], [0.42, top + 0.05], [0.33, top + 0.05], [0.3, top + 0.035], [0.29, top - 0.02]]], { segs: 48 });
  const pin = lathe([[[PIN, top - 0.03], [PIN, p - 0.05], [PIN - 0.015, p - 0.02], [PIN - 0.05, p], [0.09, p], [0.07, p - 0.01], [0.04, p - 0.035], [0, p - 0.045]]], { segs: 40 });
  g.add(mesh(merge([blade, collar, pin, pipe(s.pipe, low, z + 0.03)]), F.hand, 'seconds hand steel'));
  const ring = lathe([[[0.3, top + 0.006], [PIN - 0.02, top + 0.006]]], { segs: 40 });
  g.add(mesh(ring, F.seam, 'ring round the pin'));
  return g;
}

export async function buildHands({ F, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const hour = baton(HOUR, D.hourZ, D.dialZ - 0.2, F, 'hour hand'), minute = baton(MINUTE, D.minuteZ, D.hourZ - 0.1, F, 'minute hand'), second = seconds(D.secondZ, D.minuteZ - 0.1, F);
  group.add(hour, minute, second);
  const turn = (o, share) => { o.rotation.z = -share * Math.PI * 2; };
  const tick = (date) => {
    const s = date.getSeconds() + date.getMilliseconds() / 1000, m = date.getMinutes() + s / 60, h = (date.getHours() % 12) + m / 60;
    turn(hour, h / 12); turn(minute, m / 60); turn(second, (frozen ? s : Math.floor(s * BEAT + 1e-6) / BEAT) / 60);
  };
  group.traverse(o => { if (o.isMesh && !o.geometry.attributes.position.array.every(Number.isFinite)) report.warnings.push(`hands: ${o.name} has broken points`); });
  tick(new Date());
  return { group, tick };
}
