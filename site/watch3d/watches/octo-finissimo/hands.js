// The hands: hour and minute, skeletonised, and the small seconds, all polished rhodium with no lume; the pin in the middle.
//
// Read off the macro (Monochrome 4), each hand flattened in its own frame. A hand is two flat faces meeting in a ridge that
// runs from the point of the tail to the point of the tip: each side is one plane, so one flashes over its whole length
// while the other is dark. The "diamond" hub is only the outline: it is widest at a shoulder behind the pin, runs to a
// point behind that and tapers straight to the tip in front. The slot is cut through the ridge.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { Faces, mirror, unit } from './solid.js';

// tail: the point behind the pin; hub: half width and place of the shoulder; tip: half width and place where the point
// starts; len: the point; slot: from (half width, y) to (half width, y). All [R], mm from the pin's axis.
const SLOPE = 0.12;       // [E] fall of each face sideways. From the front, in the classic light, one face then mirrors a dark card of the
                          // room while the other stays bright at nearly every hour; from 0.14 up both are often dark at once.
const HOUR = { tail: -2.4, hub: [1.13, -1.25], tip: [0.32, 8.12], len: D.hourLen, slot: [[0.33, 2.24], [0.13, 7.26]], z0: D.hourZ0, z1: D.hourZ1, slope: SLOPE };
const MINUTE = { tail: -2.45, hub: [0.98, -1.28], tip: [0.34, 12.93], len: D.minuteLen, slot: [[0.32, 3.77], [0.105, 11.36]], z0: D.minuteZ0, z1: D.minuteZ1, slope: SLOPE };
const SMALL = { tail: -1.32, hub: [0.6, -0.65], tip: [0.18, 4.12], len: D.subHandLen, slot: null, z0: D.subHandZ0, z1: D.subHandZ1, slope: SLOPE };
const HAIR = 0.02;        // [E] the light line on every edge
const PIN_R = 0.355;      // [R] the pin in the middle
const SUB_PIN_R = 0.19, SUB_PIN_Z = 3.73;   // [R], [E] the small seconds' own pin; the hour hand's tip passes 0.5 short of it
const BEATS = 6;          // steps a second: 21,600 an hour

/** One hand along +Y, its ridge at x = 0. */
function hand(faces, { tail, hub, tip, len, slot, z0, z1, slope }) {
  const loop = [[0, tail], hub, tip, [0, len]];
  if (slot) loop.push([0, slot[1][1]], slot[1], slot[0], [0, slot[0][1]]);
  const n = loop.length, face = unit([slope, 0, 1]), top = ([x, y], down = 0) => [x, y, z1 - slope * x - down];
  const side = loop.map((p, i) => { const q = loop[(i + 1) % n], k = Math.hypot(q[0] - p[0], q[1] - p[1]); return { ridge: p[0] === 0 && q[0] === 0, out: [(q[1] - p[1]) / k, (p[0] - q[0]) / k] }; });
  // the face stops a hair inside the outline; along the ridge it does not
  const inner = loop.map((p, i) => {
    const a = side[(i + n - 1) % n], b = side[i], da = a.ridge ? 0 : -HAIR, db = b.ridge ? 0 : -HAIR, x = a.out[0] * b.out[1] - a.out[1] * b.out[0];
    if (Math.abs(x) < 1e-6) return [p[0] + b.out[0] * db, p[1] + b.out[1] * db];
    return [p[0] + (da * b.out[1] - db * a.out[1]) / x, p[1] + (db * a.out[0] - da * b.out[0]) / x];
  });
  for (const s of [1, -1]) {
    faces.place(mirror(s, 1));
    faces.face(inner.map(p => top(p)), face);
    faces.face(loop.map(([x, y]) => [x, y, z0]), [0, 0, -1]);
    for (let i = 0; i < n; i++) {
      if (side[i].ridge) continue;
      const j = (i + 1) % n, p = loop[i], q = loop[j], o = [...side[i].out, 0], along = [q[0] - p[0], q[1] - p[1], 0], a = top(p, HAIR), b = top(q, HAIR);
      faces.face([a, b, top(inner[j]), top(inner[i])], unit([o[0] + face[0], o[1] + face[1], face[2]]), along);
      faces.face([[...p, z0], [...q, z0], b, a], o, along);
    }
  }
  faces.place(null);
}

/** A round pin with a rounded rim and a shallow dimple. */
function pin(faces, r, z0, z1, dimple) {
  const c = r * 0.1, d = r * 0.86, rows = [[r, z0, 1, 0], [r, z1 - c, 1, 0], [r - c * 0.3, z1 - c * 0.3, 0.7, 0.7], [r - c, z1, 0, 1]];
  faces.turned(rows, 48);
  faces.turned([[r - c, z1, 0, 1], [d, z1, 0, 1]], 48);
  const k = 2 * dimple / d;   // a part of a ball: the slope grows with the distance from the middle
  faces.turned(Array.from({ length: 7 }, (_, i) => { const t = 1 - i / 6, x = Math.max(d * t, 0.002); return [x, z1 - dimple * (1 - t * t), -k * t, 1]; }), 48);
}

export function buildHands({ F }) {
  const group = new THREE.Group();
  const add = (name, make, x = 0, y = 0) => {
    const f = new Faces(), g = new THREE.Group();
    make(f);
    g.add(f.mesh(F.rhodium, `${name} hand`)); g.name = name; g.position.set(x, y, 0);
    group.add(g);
    return g;
  };
  const hour = add('hour', f => hand(f, HOUR)), minute = add('minute', f => hand(f, MINUTE));
  const seconds = add('seconds', f => { hand(f, SMALL); pin(f, SUB_PIN_R, D.dialZ - 0.02, SUB_PIN_Z, 0.02); }, D.subX, D.subY);
  add('cap', (f) => {
    pin(f, PIN_R, D.minuteZ0, D.capZ, 0.03);
    f.turned([[0.62, D.dialZ - 0.02, 1, 0], [0.62, D.hourZ0 - 0.01, 1, 0]], 40);            // the hour wheel's pipe under the hands
    f.turned([[0.5, D.hourZ0 - 0.01, 1, 0], [0.5, D.minuteZ0 + 0.01, 1, 0]], 40);
  });

  /** From the date alone: hour and minute creep, the small seconds take six steps a second. */
  function tick(date) {
    const s = date.getSeconds() + date.getMilliseconds() / 1000, m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60;
    hour.rotation.z = -h * Math.PI / 6;
    minute.rotation.z = -m * Math.PI / 30;
    seconds.rotation.z = -Math.floor(s * BEATS) / BEATS * Math.PI / 30;
  }
  return { group, tick };
}
