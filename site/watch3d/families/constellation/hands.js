// The hands: hour and minute as skeleton leaves with a ridge along the middle, their hubs folded over the same ridge, on the tube that
// carries them; the 29's seconds hand, a plain taper on a disc; the pin in the middle. Read off the maker's close-up of 131.10.28.60.02.002
// (picture 2, 155 px a mm, each hand turned upright) and the front of 131.20.29.20.02.002 [R]; thicknesses are [E].
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, lathe, merge, arc } from '../../kit/geo.js';
import { relief } from '../../kit/gems.js';

const HAND_ROOM = `return mix( 0.42, 0.95, smoothstep( - 0.22, 0.24, dot( d.xy, vec2( - 0.45, 0.8 ) ) + 0.12 * d.z ) );`;

export default (size) => {
  const { D, own } = size;
  // half widths and the radii they stand at. wide: at the shoulder `at`; neck: where it leaves the hub; tip: just before the point;
  // cut: the opening [its half width at the shoulder, at its far end, where that is as a share of the length, how far its foot points inward]
  const HOUR = own('hands', 'HOUR', { hub: 0.92, neck: 0.33, wide: 0.555, at: 2.03, tip: 0.115, point: 0.13, cut: [0.33, 0.062, 0.7, 0.31] });
  const MINUTE = own('hands', 'MINUTE', { hub: 0.72, neck: 0.27, wide: 0.465, at: 2.03, tip: 0.105, point: 0.14, cut: [0.24, 0.056, 0.615, 0.28] });
  const PIN = own('hands', 'PIN', 0.35);
  const SECOND = own('hands', 'SECOND', { hub: 0.6, neck: 0.15, tip: 0.055 });
  const HIGH = 0.13, FALL = 0.17;       // [E] a plate at its ridge, and how steeply its two sides fall from there

  /** One leaf pointing to 12, its middle height z 0. The two sides are planes that meet on the ridge, hub and all. */
  function leaf({ hub, neck, wide, at, tip, point, cut: [cutWide, cutTip, far, inward] }, long) {
    const end = long * far, P = [], U = [];
    const leave = Math.sqrt(hub * hub - neck * neck);                                    // where the hub's circle meets the neck
    const out = (y) => {
      if (y <= leave) return Math.sqrt(Math.max(0, hub * hub - y * y));
      if (y <= at) return neck + (wide - neck) * (y - leave) / (at - leave);
      if (y <= long - point) return wide + (tip - wide) * (y - at) / (long - point - at);
      return tip * (long - y) / point;
    };
    const cut = (y) => {
      if (y <= at - inward || y >= end) return 0;
      if (y <= at) return cutWide * (y - at + inward) / inward;
      const straight = cutWide + (cutTip - cutWide) * (y - at) / (end - cutTip - at);
      return y <= end - cutTip ? straight : Math.sqrt(Math.max(0, cutTip ** 2 - (y - end + cutTip) ** 2));
    };
    const rows = new Set([leave, at - inward, at, end - cutTip, end, long - point, long]);
    for (let i = 0; i <= 40; i++) rows.add(-hub * Math.cos(Math.PI * i / 40) <= leave ? -hub * Math.cos(Math.PI * i / 40) : leave);
    for (let i = 1; i < 6; i++) rows.add(end - cutTip + cutTip * Math.sin(i * 15 * DEG));
    const ys = [...rows].sort((a, b) => a - b).filter((y, i, l) => !i || y - l[i - 1] > 1e-5);
    const tri = (a, b, c) => { for (const v of [a, b, c]) { P.push(...v); U.push(v[0], v[1]); } };
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    const top = (x) => HIGH / 2 - FALL * Math.abs(x), low = -HIGH / 2;
    for (const s of [1, -1]) for (let i = 1; i < ys.length; i++) {
      const [y0, y1] = [ys[i - 1], ys[i]], o0 = s * out(y0), o1 = s * out(y1), c0 = s * cut(y0), c1 = s * cut(y1);
      const put = (a, b, c, d) => (s > 0 ? quad(a, b, c, d) : quad(d, c, b, a));
      put([c0, y0, top(c0)], [o0, y0, top(o0)], [o1, y1, top(o1)], [c1, y1, top(c1)]);
      put([o0, y0, top(o0)], [o0, y0, low], [o1, y1, low], [o1, y1, top(o1)]);
      put([o0, y0, low], [c0, y0, low], [c1, y1, low], [o1, y1, low]);
      if (c0 || c1) put([c0, y0, low], [c0, y0, top(c0)], [c1, y1, top(c1)], [c1, y1, low]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.computeVertexNormals();     // no shared corners: flat facets, sharp ridge
    return g;
  }
  const plain = (g) => { const h = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(n)) h.deleteAttribute(n); return h; };
  const tube = (r, z0, z1) => lathe([[[r, z0], [r, z1]]], 48);
  const up = (g, z) => g.translate(0, 0, z);

  function seconds() {
    const { hub, neck, tip } = SECOND, y0 = Math.sqrt(hub * hub - neck * neck) - 0.1, z = 0.045, P = [], long = D.secondsLen;
    const quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
    const A = [-neck, y0], B = [neck, y0], C = [tip, long], E = [-tip, long];
    quad([...A, z], [...B, z], [...C, z], [...E, z]);
    for (const [p, q] of [[B, C], [C, E], [E, A]]) quad([...p, -z], [...q, -z], [...q, z], [...p, z]);
    quad([...E, -z], [...C, -z], [...B, -z], [...A, -z]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 2), 2)); g.computeVertexNormals();
    return [g, lathe([[[hub, -0.05], [hub, 0.02]], arc(hub - 0.04, 0.02, 0.04, 0, TAU / 4, 5), [[hub - 0.04, 0.06], [0.2, 0.075]]], 72)];
  }

  function buildHands({ metals, face, model, frozen }) {
    const group = new THREE.Group(); group.name = 'hands';
    // [R] the two faces of a hand: the one that looks to the upper left light, the other a middle tone, on every dial
    const gold = relief(face(model).gold.facet, { room: HAND_ROOM, share: 0.8, name: 'constellation hand' }), turn = {};
    const add = (name, list, z, material = gold) => {
      const g = new THREE.Group(), m = new THREE.Mesh(merge(list.map(plain)), material);
      m.position.z = z; m.name = `${name} hand`; m.castShadow = m.receiveShadow = true; g.name = name; g.add(m); group.add(g); turn[name] = g; return g;
    };
    add('hour', [leaf(HOUR, D.hourLen), up(tube(HOUR.hub * 0.66, D.dialZ - 0.05, D.hourZ), -D.hourZ)], D.hourZ);
    add('minute', [leaf(MINUTE, D.minuteLen), up(tube(MINUTE.hub * 0.76, D.hourZ, D.minuteZ), -D.minuteZ)], D.minuteZ);
    if (D.secondsZ) {
      add('seconds', [...seconds(), up(tube(0.36, D.minuteZ, D.secondsZ), -D.secondsZ)], D.secondsZ);
      // the seconds hand's own tube, open at its end
      const r = 0.2, hole = 0.1, top = D.capZ - D.secondsZ + 0.03;
      turn.seconds.add(Object.assign(new THREE.Mesh(lathe([[[r, 0], [r, top - 0.03]], [[r, top - 0.03], [r - 0.03, top]], [[r - 0.03, top], [hole, top]], [[hole, top], [hole, top - 0.08]]], 36), gold), { name: 'seconds tube' }));
      turn.seconds.add(Object.assign(new THREE.Mesh(new THREE.CircleGeometry(hole, 24).translate(0, 0, top - 0.075), metals.steel.facet), { name: 'seconds pivot' }));
      for (const m of turn.seconds.children.slice(1)) m.position.z = D.secondsZ;
    } else {
      // the pin: a low steel dome standing in the minute hub [R: grey on the gold hands too]
      const base = D.minuteZ + HIGH / 2 - 0.06, h = D.capZ - base, R = (PIN * PIN + (h * 0.62) ** 2) / (2 * h * 0.62), a = Math.asin(PIN / R);
      const pin = new THREE.Mesh(lathe([[[PIN, base], [PIN, D.capZ - h * 0.62]], arc(0, D.capZ - R, R, TAU / 4 - a, TAU / 4, 12)], 48), metals.steel.facet), still = new THREE.Group();
      pin.name = 'pin'; still.name = 'pin'; still.add(pin); group.add(still);
    }
    const tick = (date) => {
      const s = date.getSeconds() + (frozen ? 0 : date.getMilliseconds() / 1000), m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60;
      turn.hour.rotation.z = -h * 30 * DEG; turn.minute.rotation.z = -m * 6 * DEG;
      if (turn.seconds) turn.seconds.rotation.z = -Math.floor(s * 7) / 7 * 6 * DEG;      // seven steps a second [M: 25,200 an hour]
    };
    return { group, tick, dispose() { gold.dispose(); } };
  }
  return { buildHands };
};
