// The hands. Hour and minute: rhodium-plated, two facets falling from a centre ridge, an open slot near the hub, a block of lume let
// into the outer part, and a plain pointed tip. Seconds: painted orange, a needle with a square set on its corner, lume in the square,
// and a broad square-ended tail. Outlines read on the maker's front picture; the heights in section are estimates.
// Each hand is built pointing at 12 in its own frame; tick() turns them. Clockwise is negative rotation about Z.
import * as THREE from '../../vendor/three.module.js';
import { lathe, bevelPlate, merge } from '../../kit/geo.js';
import { crown } from '../../kit/facet.js';
import { D } from './dims.js';

export const SLOPE = Math.tan(13 * Math.PI / 180);   // [E] fall of each facet from the ridge

/** Flat faces: polygons of [x, y, z], convex, turned to look towards `out`. */
function faces(list) {
  const pos = [], uv = [], v = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  for (const [p0, out] of list) {
    const a = v(p0[0], p0[1]), b = v(p0[0], p0[2]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const p = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? p0.slice().reverse() : p0;
    for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0], p[i], p[i + 1]]) { pos.push(...q); uv.push(q[1] / 9, q[0] / 9); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}

/** One faceted hand lying from z0 up to its ridge at z0 + t. */
export function blade(h, z0, t) {
  const top = z0 + t, w = (y) => (h.w0 + (h.w1 - h.w0) * y / h.shoulder) / 2, k = h.in / 2, list = [], z = (x) => top - SLOPE * Math.abs(x);
  const rows = [[0, h.slot[0], 0], [h.slot[0], h.slot[1], k], [h.slot[1], h.lume[0], 0], [h.lume[0], h.lume[1], k], [h.lume[1], h.shoulder, 0]];
  for (const s of [1, -1]) {
    const P = (x, y) => [s * x, y, z(x)];
    for (const [a, b, x0] of rows) list.push([[P(x0, a), P(w(a), a), P(w(b), b), P(x0, b)], [0, 0, 1]]);
    list.push([[P(0, h.shoulder), P(w(h.shoulder), h.shoulder), P(0, h.len)], [0, 0, 1]]);
    const edge = [[w(0), 0], [w(h.shoulder), h.shoulder], [0, h.len]];
    for (let i = 0; i < 2; i++) { const [a, b] = [edge[i], edge[i + 1]]; list.push([[[s * a[0], a[1], z0], [s * b[0], b[1], z0], P(...b), P(...a)], [s, i, 0]]); }
    for (const [a, b] of [h.slot, h.lume]) list.push([[[s * k, a, z0], [s * k, b, z0], P(k, b), P(k, a)], [-s, 0, 0]]);
  }
  for (const [a, b] of [h.slot, h.lume]) for (const [y, o] of [[a, 1], [b, -1]]) for (const s of [1, -1]) list.push([[[0, y, z0], [s * k, y, z0], [s * k, y, z(k)], [0, y, top]], [0, o, 0]]);
  return faces(list);
}
export const boss = (r, z0, z1, c = 0.09) => lathe([[[r, z0], [r, z1 - c]], [[r, z1 - c], [r - c, z1]], [[r - c, z1], [0, z1 + 0.004]]], { segs: 72 });
export const flatten = (g) => (g.index ? g.toNonIndexed() : g);

export async function buildHands({ F, report }) {
  const group = new THREE.Group(), H = {};
  const hand = (name, meshes) => { const g = new THREE.Group(); g.name = name; for (const [geo, mat] of meshes) g.add(new THREE.Mesh(geo, mat)); group.add(g); H[name] = g; };
  for (const [name, h, z0] of [['hour', D.hour, D.hourZ], ['minute', D.minute, D.minuteZ]]) {
    const top = z0 + D.handT - SLOPE * h.in / 2 - 0.02, [a, b] = h.lume, k = h.in / 2 + 0.01;
    const lume = bevelPlate([[-k, a - 0.01], [k, a - 0.01], [k, b + 0.01], [-k, b + 0.01]], z0 + 0.04, top, 0.05, { drop: 0.025, under: true });
    hand(name, [[merge([crown(blade(h, z0, D.handT), { length: h.len, width: h.w1 / 2 }), flatten(boss(h.hub, z0, z0 + D.handT + 0.03))]), F.hands], [lume, F.lume]]);
  }
  // the posts, seen from the side between the hands
  H.minute.add(new THREE.Mesh(lathe([[[0.75, D.dialZ - 0.2], [0.75, D.hourZ + 0.02]], [[0.5, D.hourZ], [0.5, D.minuteZ + 0.02]], [[0.28, D.minuteZ], [0.28, D.secondsZ + 0.02]]], { segs: 40 }), F.hands));

  const s = D.seconds, z = D.secondsZ, t = 0.16, n = s.w / 2, q = s.boxD / 2, l = s.lumeD / 2;
  const plate = (o, z1 = z + t, b = 0.03) => bevelPlate(o, z, z1, b);
  const orange = merge([
    plate([[-n * 1.25, 0.3], [n * 1.25, 0.3], [n, s.box - q + n], [-n, s.box - q + n]]),
    plate([[-n, s.box + q - n], [n, s.box + q - n], [n * 0.85, s.len], [-n * 0.85, s.len]]),
    plate([[-s.tailW / 2, -s.tail], [s.tailW / 2, -s.tail], [0.23, -0.3], [-0.23, -0.3]]),
    // the square is a frame: four mitred bars round the lume
    ...[0, 1, 2, 3].map(i => { const a = i * Math.PI / 2, b = a + Math.PI / 2, c = (r, v) => [r * Math.sin(v), s.box + r * Math.cos(v)]; return plate([c(q, b), c(q, a), c(l, a), c(l, b)]); }),
    flatten(lathe([[[s.hub, z - 0.05], [s.hub, z + t + 0.06]], [[s.hub, z + t + 0.06], [s.hub - 0.1, z + t + 0.13]], [[s.hub - 0.1, z + t + 0.13], [0.2, z + t + 0.13]], [[0.2, z + t + 0.13], [0.17, z + t + 0.08]]], { segs: 64 })),
  ].map(flatten));
  const pad = bevelPlate([[0, s.box - l - 0.02], [l + 0.02, s.box], [0, s.box + l + 0.02], [-l - 0.02, s.box]], z + 0.02, z + t - 0.03, 0.05, { drop: 0.025, under: true });
  hand('seconds', [[orange, F.orange], [pad, F.lume], [lathe([[[0.18, z + t + 0.02], [0.18, z + t + 0.08]], [[0.18, z + t + 0.08], [0, z + t + 0.09]]], { segs: 24 }), F.hands]]);

  if (D.minuteZ + D.handT + 0.03 > z - 0.05) report.warnings.push('hands: the minute hand\'s boss touches the seconds hand');
  // 3.5 Hz: seven steps a second. The hour hand creeps as on any page of the site, so the time always reads true.
  const tick = (d) => {
    const s1 = Math.floor((d.getSeconds() + d.getMilliseconds() / 1000) * 7) / 7, m = d.getMinutes() + s1 / 60, h = d.getHours() % 12 + m / 60;
    H.seconds.rotation.z = -s1 * Math.PI / 30; H.minute.rotation.z = -m * Math.PI / 30; H.hour.rotation.z = -h * Math.PI / 6;
  };
  return { group, tick };
}
