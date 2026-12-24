// Three hands of gold. Hour and minute are 'dauphine' with three facets: a flat one of one width from tail to tip, and a slope at either
// side, so that one of the three always answers the light. The slopes are true planes that run on over the round hub, as the maker's front
// picture shows, which is why the hub is cut in three tones too. The seconds hand is a fine bar on a plain round hub.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';

const BEAT = 8;             // [M] 28,800 an hour: eight steps a second
const FLAT = 0.255;         // [R] half the middle facet's width, the same on both hands, front 104 px a mm straightened
const FALL = 0.2;           // [E] how far a slope falls for each mm outwards
// [R] outlines, half width by y, from the straightened front picture (+-0.03)
const MINUTE = { tail: [[-2.93, 0.25], [-0.72, 0.74]], hub: 1.06, blade: [[0.62, 0.9], [14.95, 0.27]] };
const HOUR = { tail: [[-2.97, 0.25], [-1.12, 0.62]], hub: 1.24, blade: [[1.06, 0.83], [9.42, 0.26]] };

/** The hand's outline on its right side, from the tail's end to the tip: [half width, y]. */
function side({ tail, hub, blade }, length) {
  const out = [[tail[0][1], tail[0][0]]], on = (a, b, y) => a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]);
  // where the straight edges meet the hub's circle
  const cross = (a, b, from, to) => { let p = from, q = to; for (let i = 0; i < 40; i++) { const m = (p + q) / 2; (Math.hypot(on(a, b, m), m) > hub) ? p = m : q = m; } return (p + q) / 2; };
  const y0 = cross(tail[0], tail[1], tail[0][0], -0.1), y1 = cross(blade[0], blade[1], blade[1][0], 0.1);
  const a0 = Math.atan2(y0, on(tail[0], tail[1], y0)), a1 = Math.atan2(y1, on(blade[0], blade[1], y1));
  for (let i = 0; i <= 28; i++) { const a = a0 + (a1 - a0) * i / 28; out.push([hub * Math.cos(a), hub * Math.sin(a)]); }
  out.push([blade[1][1], blade[1][0]], [0.02, length]);
  return out;
}
function dauphine(shape, length, z, t) {
  const S = side(shape, length), top = z + t, P = [], tri = (a, b, c) => P.push(...a, ...b, ...c), quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const h = (x) => top - Math.max(0, x - FLAT) * FALL;
  for (const k of [1, -1]) {
    const v = (x, y, zz) => [k * x, y, zz], q = (...p) => (k > 0 ? quad(...p) : quad(...p.reverse()));
    for (let i = 0; i < S.length - 1; i++) {
      const [x0, y0] = S[i], [x1, y1] = S[i + 1], f0 = Math.min(x0, FLAT), f1 = Math.min(x1, FLAT);
      q(v(0, y0, top), v(f0, y0, top), v(f1, y1, top), v(0, y1, top));                                                     // the middle facet
      if (x0 > FLAT || x1 > FLAT) q(v(f0, y0, top), v(x0, y0, h(x0)), v(x1, y1, h(x1)), v(f1, y1, top));                   // the slope
      q(v(x0, y0, h(x0)), v(x0, y0, z), v(x1, y1, z), v(x1, y1, h(x1)));                                                   // the wall
      q(v(0, y1, z), v(x1, y1, z), v(x0, y0, z), v(0, y0, z));                                                             // the underside
    }
    const [x, y] = S[0]; q(v(0, y, z), v(x, y, z), v(x, y, h(x)), v(0, y, top));                                           // the tail's end
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  return g;
}

export function buildHands({ F, D }) {
  const group = new THREE.Group(); group.name = 'hands';
  const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };
  const make = (name, parts, y = 0) => { const g = new THREE.Group(); g.name = name; g.position.y = y; for (const p of parts) g.add(p); group.add(g); return g; };
  const tz = D.minuteZ + D.handT;
  const post = (r, z0, z1) => lathe([[[r, z0], [r, z1]]], { segs: 40 });
  const hour = make('hour', [mesh(dauphine(HOUR, D.hourL, D.hourZ, D.handT), F.goldSharp, 'hour hand')]);
  // the minute hand carries the pinion's end: a gold rim, a dark step, a domed steel tip with a turned dimple
  const minute = make('minute', [
    mesh(dauphine(MINUTE, D.minuteL, D.minuteZ, D.handT), F.goldSharp, 'minute hand'),
    mesh(lathe([[[0.35, tz - 0.02], [0.345, tz + 0.03], [0.32, tz + 0.05], [0.295, tz + 0.045], [0.28, tz + 0.01]]], { segs: 40 }), F.gold, 'minute collar'),
    mesh(lathe([[[0.285, tz + 0.012], [0.19, tz + 0.012]]], { segs: 40 }), F.dark, 'pinion step'),
    mesh(lathe([[[0.2, tz], [0.2, tz + 0.02], [0.185, tz + 0.042], [0.14, tz + 0.06], [0.085, tz + 0.066], [0.06, tz + 0.05], [0, tz + 0.045]]], { segs: 32 }), F.steel, 'pinion tip'),
  ]);
  const L = D.secL, s = D.secZ, w = 0.087, st = 0.12, rows = [[0.4, w], [L - 0.36, w], [L - 0.17, w * 0.62], [L, 0.012]];      // [R] 0.17 wide, front 157 px a mm
  const P = [], bar = (a, b) => { for (const k of [1, -1]) {
    const pt = (r, u, z) => [k * r[1] * u, r[0], z], face = (p) => { const f = k > 0 ? p : p.reverse(); P.push(...f[0], ...f[1], ...f[2], ...f[0], ...f[2], ...f[3]); };
    face([pt(a, 0, s + st), pt(a, 0.45, s + st), pt(b, 0.45, s + st), pt(b, 0, s + st)]); face([pt(a, 0.45, s + st), pt(a, 1, s + st * 0.6), pt(b, 1, s + st * 0.6), pt(b, 0.45, s + st)]);
    face([pt(a, 1, s + st * 0.6), pt(a, 1, s), pt(b, 1, s), pt(b, 1, s + st * 0.6)]); } };
  for (let i = 0; i < 3; i++) bar(rows[i], rows[i + 1]);
  const fine = new THREE.BufferGeometry(); fine.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fine.computeVertexNormals();
  const H = D.secHubR, u = s + 0.14;
  const seconds = make('seconds', [
    mesh(fine, F.goldSharp, 'seconds hand'),
    mesh(lathe([[[H, s - 0.03], [H, u - 0.03]], [[H, u - 0.03], [H - 0.03, u]], [[H - 0.03, u], [0.29, u]], [[0.29, u], [0.28, u + 0.07], [0.25, u + 0.1], [0.16, u + 0.1], [0.12, u + 0.06]]], { segs: 56 }), F.gold, 'seconds hub'),
    mesh(lathe([[[0.125, u + 0.05], [0.12, u + 0.09], [0.08, u + 0.12], [0, u + 0.13]]], { segs: 24 }), F.steel, 'seconds pivot'),
    mesh(post(0.2, D.dialTop - 0.05, s), F.steel, 'seconds arbor'),
  ], D.subY);
  const pipe = mesh(post(0.5, D.dialTop - 0.05, D.hourZ + 0.02), F.gold, 'hour pipe'); hour.add(pipe);
  minute.add(mesh(post(0.34, D.hourZ, D.minuteZ + 0.02), F.gold, 'minute pipe'));

  const turn = (g, share) => { g.rotation.z = -2 * Math.PI * share; };
  const tick = (date) => {
    const sec = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * BEAT) / BEAT, m = date.getMinutes() + sec / 60;
    turn(seconds, sec / 60); turn(minute, m / 60); turn(hour, ((date.getHours() % 12) + m / 60) / 12);
  };
  return { group, tick };
}
