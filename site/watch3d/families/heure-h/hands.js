// The Heure H's hands: slim blades that widen towards a short pointed tip, folded along the middle so that one half is light and the other
// dark, on large round hubs; the Large adds a thin seconds hand with a short thick tail. One child per hand under the group 'hands'.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';

const BLADE = { at: 0.84, wide: 0.46, root: 0.17, fold: 0.07, thick: 0.05 };      // [R] widest at 0.84 of its length; [E] fold and thickness
const HUBS = { hour: 0.95, minute: 0.74, seconds: 0.42, pin: 0.3 };               // [R] radii on the Small
const RIM = 0.07;                                                                  // [R] the hubs' sloped rim, which draws a dark ring
const NEEDLE = { wide: 0.1, tail: 1.15, tailWide: 0.24, tailFrom: 0.62 };         // [R] the Large's seconds hand

/** A folded blade along +Y from the middle out to `len`: two sloped halves with a ridge, thin walls and a flat underside. */
export function blade(len, wide, root, at, z, { thick, fold }) {
  const edge = [[root / 2, 0], [wide / 2, len * at], [0, len]], P = [], tri = (a, b, c) => P.push(...a, ...b, ...c);
  const ridge = [[0, 0], [0, len * at], [0, len]].map(([x, y], i) => [x, y, z + thick + (i === 2 ? 0 : fold * (i ? 1 : root / wide))]);
  for (const s of [1, -1]) {
    const face = (a, b, c) => (s > 0 ? tri(a, b, c) : tri(a, c, b)), top = edge.map(([x, y]) => [s * x, y, z + thick]), low = edge.map(([x, y]) => [s * x, y, z]);
    for (let i = 0; i < 2; i++) { face(ridge[i], top[i], top[i + 1]); if (i < 1) face(ridge[i], top[i + 1], ridge[i + 1]); else face(ridge[i], top[i + 1], ridge[i + 1]); face(low[i], low[i + 1], top[i + 1]); face(low[i], top[i + 1], top[i]); face([0, edge[i][1], z], low[i + 1], low[i]); if (i < 1) face([0, 0, z], [0, edge[1][1], z], low[1]); }
  }
  const g = new THREE.BufferGeometry(), solid = [];
  for (let i = 0; i < P.length; i += 9) { const [a, b, c] = [0, 3, 6].map((k) => new THREE.Vector3(P[i + k], P[i + k + 1], P[i + k + 2])); if (b.clone().sub(a).cross(c.clone().sub(a)).length() > 1e-9) solid.push(...P.slice(i, i + 9)); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(solid, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(solid.filter((_, i) => i % 3 < 2), 2));
  g.computeVertexNormals();
  return g;
}

export default (size) => {
  const { D, own } = size, B = own('hands', 'BLADE', BLADE), H = own('hands', 'HUBS', HUBS), N = own('hands', 'NEEDLE', NEEDLE);
  /** A round hub with an eased top edge, its underside at z. */
  const hub = (r, z, t) => lathe([[[0.02, z], [r, z]].reverse(), [[r, z], [r, z + t - 0.03]], [[r, z + t - 0.03], [r - RIM, z + t]]], { segs: 72 }).toNonIndexed();
  /** Its level top, which mirrors the plate's room: in the hands' own it went black as the watch was tipped. */
  const cap = (r, z) => lathe([[[r - RIM, z], [0.02, z]]], { segs: 72 }).toNonIndexed();

  async function buildHands({ trim, model, frozen }) {
    const group = new THREE.Group(), T = trim(model); group.name = 'hands';
    const add = (name, list, r, z) => {
      const g = new THREE.Group(); g.name = name; group.add(g);
      for (const [label, geometry, material] of [[`${name} hand`, merge(list), T.hand], [`${name} hub`, cap(r, z), T.hub]]) { const m = new THREE.Mesh(geometry, material); m.name = label; m.castShadow = m.receiveShadow = true; g.add(m); }
      return g;
    };
    const hour = add('hour', [blade(D.hourLen, B.wide * 1.06, B.root * 1.5, B.at * 0.97, D.hourZ, B), hub(H.hour, D.hourZ, B.thick + 0.05)], H.hour, D.hourZ + B.thick + 0.05);
    const minute = add('minute', [blade(D.minuteLen, B.wide, B.root, B.at, D.minuteZ, B), hub(H.minute, D.minuteZ, B.thick + 0.05)], H.minute, D.minuteZ + B.thick + 0.05);
    let seconds = null;
    if (D.secondsLen) {
      const z = D.secondsZ, tail = blade(N.tail, N.tailWide, N.wide, N.tailFrom, z, { thick: 0.04, fold: 0.02 }); tail.rotateZ(Math.PI);
      seconds = add('seconds', [blade(D.secondsLen, N.wide, N.wide * 1.2, 0.98, z, { thick: 0.04, fold: 0.015 }), tail, hub(H.seconds, z, 0.09)], H.seconds, z + 0.09);
    }
    const pin = new THREE.Mesh(merge([hub(H.pin, D.minuteZ, D.pinZ - D.minuteZ), cap(H.pin, D.pinZ)]), T.pin); pin.name = 'hands pin'; group.add(pin);
    const tick = (date) => {
      const h = date.getHours(), m = date.getMinutes(), s = date.getSeconds(), turn = (o, deg) => { o.rotation.z = (-deg * Math.PI) / 180; };
      turn(hour, ((h % 12) + m / 60 + s / 3600) * 30); turn(minute, (m + s / 60) * 6); if (seconds) turn(seconds, s * 6);      // quartz: the seconds hand steps once a second
    };
    tick(new Date(2026, 0, 1, 10, 8, 30)); void frozen;
    return { group, tick };
  }
  return { buildHands };
};
