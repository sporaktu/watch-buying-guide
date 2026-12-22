// The blued hands: a pear-shaped hour hand, a slim minute hand with two swellings, and the small seconds with its round
// counterweight. Outlines: half widths read off the maker's straight front picture [R]. Section: Monochrome's photographs, where
// the metal is nearly flat with a thin rolled edge that catches the light. They are steel heated to a dark blue.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge, arc, BRUSH_TILE } from '../../kit/geo.js';
import { D, curve } from './dims.js';

// [distance from the middle, half width], maker-front.png
const HOUR = [[1.0, 0.25], [1.6, 0.29], [2.0, 0.36], [2.4, 0.4], [2.8, 0.42], [3.2, 0.4], [3.6, 0.38], [4.0, 0.35], [4.4, 0.32], [4.8, 0.27], [5.2, 0.23], [5.6, 0.19], [6.0, 0.165], [6.35, 0.155],
  [6.55, 0.2], [6.8, 0.36], [7.0, 0.54], [7.2, 0.69], [7.4, 0.79], [7.6, 0.845], [8.0, 0.875], [8.4, 0.785], [8.8, 0.575], [9.2, 0.37], [9.6, 0.245], [10.0, 0.175], [10.4, 0.14], [11.6, 0.14]];
const MINUTE = [[0.6, 0.36], [1.3, 0.34], [1.8, 0.26], [2.3, 0.3], [2.8, 0.345], [3.3, 0.375], [3.8, 0.385], [4.8, 0.385], [5.3, 0.365], [5.8, 0.335], [6.3, 0.295], [6.8, 0.255], [7.3, 0.215], [7.8, 0.185], [8.3, 0.17], [8.8, 0.16], [9.8, 0.17], [10.3, 0.18],
  [10.8, 0.205], [11.3, 0.235], [11.8, 0.275], [12.3, 0.305], [13.3, 0.305], [13.8, 0.28], [14.3, 0.245], [14.8, 0.2], [15.3, 0.16], [15.8, 0.14], [16.3, 0.125], [16.8, 0.115]];
const HUB = { hour: 1.38, minute: 0.95, second: 0.68 };      // [R]
const PIN = 0.5;                                             // [R] the steel end of the pinion
const WEIGHT = { at: 1.88, r: 0.34 };                        // [R] the counterweight of the small seconds
const BEAT = 5;                                              // 18,000 beats an hour [P]: five steps a second
const EDGE = 0.075, CROWN = 0.02;                            // [R] the rolled edge and the little the top rises between

/**
 * A hand's blade along +y from table[0] to len, its underside at z: rolled edges and a nearly flat top, with true normals.
 * Returns { top, edge }: the rolled edge is a mesh of its own, because it takes the lighter colour.
 */
function blade(table, len, z, t, step) {
  const from = table[0][0], n = Math.ceil((len - from) / step), ys = [], end = curve(table, len);
  for (let i = 0; i < n; i++) ys.push(from + (len - end - from) * i / n);
  for (let i = 0; i <= 6; i++) ys.push(len - end + end * Math.sin(Math.PI / 2 * Math.min(0.985, i / 6)));      // a round tip
  const half = (y) => { const over = y - (len - end); return over > 0 ? Math.sqrt(Math.max(0.0004, end * end - over * over)) : curve(table, y); };
  const roll = (w) => Math.min(EDGE, w * 0.45, t * 0.7);
  const uv = (i, j, out) => { out[0] = ys[i] / BRUSH_TILE; out[1] = j / 40; };
  const A = 5, C = 6;
  const top = gridGeo(ys.length, C + 1, (i, j, out) => {
    const w = half(ys[i]), e = roll(w), s = 2 * j / C - 1;
    out[0] = -s * (w - e); out[1] = ys[i]; out[2] = z + t + CROWN * (1 - s * s) * Math.min(1, w / 0.3);
  }, uv);
  const side = (sx) => gridGeo(ys.length, A + 3, (i, j, out) => {
    const w = half(ys[i]), e = roll(w), a = Math.PI / 2 * Math.min(1, j / A);
    if (j <= A) { out[0] = sx * (w - e + e * Math.sin(a)); out[2] = z + t - e + e * Math.cos(a); }
    else { out[0] = sx * (j === A + 1 ? w : 0); out[2] = z; }                                                  // down the flank, then the underside
    out[1] = ys[i];
  }, uv, { flip: sx > 0 });
  return { top, edge: merge([side(1), side(-1)]) };
}

/** A round boss with a rolled edge, from z0 to z1. */
const boss = (r, z0, z1, e, segs = 72, y = 0) => ({
  top: lathe([[[r - e, z1], [0, z1 + 0.004]]], { segs }).translate(0, y, 0),
  edge: lathe([[[r, z0], [r, z1 - e]], arc(r - e, z1 - e, e, 0, Math.PI / 2, 6), [[0, z0], [r, z0]]], { segs }).translate(0, y, 0),
});

export function buildHands({ F, report }) {
  const group = new THREE.Group(); group.name = 'hands';
  const mesh = (list, m, name) => { const o = new THREE.Mesh(merge(list), m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };
  const hand = (name, parts, y = 0) => {
    const g = new THREE.Group(); g.name = name; g.position.y = y;
    g.add(mesh(parts.map((p) => p.top), F.hand, `${name} hand`), mesh(parts.map((p) => p.edge), F.handEdge, `${name} hand's edge`));
    group.add(g);
    return g;
  };
  const Z = { hourHub: D.hourZ + D.hourT + 0.08, minuteHub: D.dialTop + D.pinTop - 0.1, secondHub: D.secondZ + D.secondT + 0.1 };
  const hour = hand('hour', [blade(HOUR, D.hourLen, D.hourZ, D.hourT, 0.12), boss(HUB.hour, D.hourZ - 0.05, Z.hourHub, 0.09)]);
  const minute = hand('minute', [blade(MINUTE, D.minuteLen, D.minuteZ, D.minuteT, 0.2), boss(HUB.minute, D.minuteZ - 0.02, Z.minuteHub, 0.09)]);
  // the small seconds: a thin straight pointer, its tail and the counterweight
  const thin = [[0.4, 0.105], [D.secondLen, 0.085]], tail = [[0.4, 0.1], [WEIGHT.at, 0.09]];
  const back = blade(tail, WEIGHT.at, D.secondZ, D.secondT, 0.3);
  for (const g of Object.values(back)) g.rotateZ(Math.PI);
  const seconds = hand('seconds', [blade(thin, D.secondLen, D.secondZ, D.secondT, 0.4), back, boss(WEIGHT.r, D.secondZ - 0.005, D.secondZ + D.secondT + 0.005, 0.04, 40, -WEIGHT.at), boss(HUB.second, D.secondZ - 0.03, Z.secondHub, 0.06, 56)], D.subY);
  // the pinions' steel ends: flat, with a small rounded lip and a centre dot
  const pin = (r, z0, z1) => lathe([[[r, z0], [r, z1 - 0.05]], arc(r - 0.05, z1 - 0.05, 0.05, 0, Math.PI / 2, 5), [[r - 0.05, z1], [0.11, z1 - 0.004]], [[0.11, z1 - 0.004], [0.05, z1 - 0.05], [0, z1 - 0.06]]], { segs: 40 });
  const middle = new THREE.Group(); middle.name = 'pin';
  middle.add(mesh([pin(PIN, D.hourZ - 0.4, D.dialTop + D.pinTop)], F.post, 'pinion'));
  group.add(middle);
  seconds.add(mesh([pin(0.3, D.subFloor - 0.2, Z.secondHub + 0.04)], F.post, 'seconds pinion'));
  if (Z.secondHub + 0.04 + 0.08 > D.hourZ) report.warnings.push('hands: the hour hand runs into the small seconds');
  if (Z.hourHub + 0.08 > D.minuteZ - 0.02) report.warnings.push('hands: the minute hand runs into the hour hand');

  const tick = (date) => {
    const s = date.getSeconds() + Math.floor(date.getMilliseconds() * BEAT / 1000) / BEAT, m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60;
    seconds.rotation.z = -s * Math.PI / 30; minute.rotation.z = -m * Math.PI / 30; hour.rotation.z = -h * Math.PI / 6;
  };
  return { group, tick };
}
