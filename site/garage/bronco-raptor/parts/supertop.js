// Bestop's Supertop for the four-door Bronco (54731): a fabric top over bows, side panels and a rear panel with tinted vinyl windows. Outline, bows
// and windows read off Bestop's pictures of it on a Raptor and its fitting sheets (sections 22 and 23) [R]; the fabric's folds are drawn by eye [E].
import * as D from '../dims.js';
import { Bag, drape } from '../../bag.js';
import { geometry, plate, sweep, tube, roundBox } from '../../shapes.js';
import { panel, knots } from '../../panel.js';
import { strokes, solid } from '../../letters.js';
import { fewer, detail } from '../../detail.js';
import * as THREE from '../../../watch3d/vendor/three.module.js';

const LOW = 1340, REACH = 9, END = D.uOfZ2(0), q = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], a1 = [0, 0, 0], b1 = [0, 0, 0];
/** Height of the stretched fabric in the middle: bows at 1760 and 2640, a slack in between, down to the rear bow. */
const RIDGE = D.spline([[1026, 1431], [1080, 1443], [1200, 1455], [1450, 1468], [1700, 1480], [1760, 1482.5], [1820, 1481.5], [2000, 1478], [2200, 1476.5], [2420, 1479], [2580, 1485.5], [2640, 1487.5], [2700, 1485], [2900, 1473], [3150, 1459], [3380, 1447], [3480, 1441], [3560, 1435]]);
const bow = (x) => Math.exp(-(((x - 1760) / 70) ** 2)) + Math.exp(-(((x - 2640) / 70) ** 2));
const skin = (x, z) => RIDGE(x) - (15 + 5 * (1 - bow(x))) * (Math.abs(z) / 640) ** 2 + 1.1 * Math.sin(x / 47 + z / 90) * Math.sin(z / 130 + 1) * D.smooth(1150, 1500, x);
/** The foot of the top's edge, by the length round it: along the doors, round the rear corner, across the back. */
function foot(u, o) { D.topShell(u, LOW - 4, o); D.topShell(u + 2, LOW - 4, a1); D.topShell(u - 2, LOW - 4, b1); const dx = a1[0] - b1[0], dz = a1[2] - b1[2], l = Math.hypot(dx, dz) || 1, k = REACH + 5 * D.smooth(3380, 3560, u) * (1 - D.smooth(END - 520, END - 300, u)); o[3] = -dz / l; o[4] = dx / l; o[0] += o[3] * k; o[2] += o[4] * k; return o; }
/** The top itself: u along its edge, v from the hem (0) up and over to the middle (1). */
const HEM = 0.30;
function top(u, v, o) {
  const f = foot(Math.min(u, END), [0, 0, 0, 0, 0]), far = 2960, I = u < far ? f[0] : far + (Math.min(u, END) - far) * 0.42 * (1 - Math.abs(f[2]) / 720 * 0.4);
  const front = 1 - D.smooth(1094, 1420, f[0]), inX = (d) => f[0] - f[3] * d, inZ = (d) => f[2] - f[4] * d, R = 40 + 6 * Math.sin(u / 61);
  let x, y, z;
  if (v <= HEM) {                                      // up the side and over the shoulder
    const t = v / HEM, S = 92, L = S - R + R * Math.PI / 2, s = t * L, ex = inX(R), ez = inZ(R), topY = skin(ex, ez), foot0 = LOW - 5 * D.smooth(3420, 3600, u) + 1.6 * Math.sin(u / 83), h = topY - foot0;
    const up = h - R; if (s < S - R) { const k = s / (S - R), swell = 2.2 * Math.sin(k * Math.PI) * Math.sin(u / 137 + 0.6); x = inX(-swell); z = inZ(-swell); y = foot0 + up * k; } else { const w = (s - (S - R)) / R, d = R * (1 - Math.cos(w)); x = inX(d); z = inZ(d); y = foot0 + up + R * Math.sin(w); }
  } else { const t = (v - HEM) / (1 - HEM), sx = inX(R), sz = inZ(R); x = D.lerp(sx, I, t); z = sz * (1 - t); y = skin(x, z); if (u >= far) y = D.lerp(skin(sx, sz), skin(I, 0), 1 - (1 - t) ** 1.6) * 0.5 + y * 0.5; }
  if (front > 0) { const az = Math.abs(z), lip = D.LIP_X(Math.min(700, az)) + 3 - (D.LIP_X(700) + 3); x += lip * front; const g = 1 - D.smooth(0, 230, x - D.LIP_X(Math.min(700, az)) - 3); if (v > HEM * 0.55) y = D.lerp(y, D.LIP_Y(Math.min(700, az)) + 8 + (x - D.LIP_X(Math.min(700, az))) * 0.10, g * D.smooth(HEM * 0.55, HEM, v)); }
  o[0] = x; o[1] = y; o[2] = z; return o;
}
/** A net over a surface, seen from its outer side. */
function net(surf, U, V) {
  const pos = [], nor = [], idx = [], m = V.length, e = 1e-3; for (const u of U) for (const v of V) { surf(u, v, q); const p = [...q]; surf(u + 1.5, v, a); surf(u - 1.5, v, b); const s = a.map((w, i) => w - b[i]); surf(u, Math.min(1, v + e), a); surf(u, Math.max(0, v - e), b); const t = a.map((w, i) => w - b[i]); let n = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]; let l = Math.hypot(...n); if (l < 1e-6) { n = [0, 1, 0]; l = 1; } pos.push(...p); nor.push(...n.map(w => w / l)); }
  for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < m - 1; j++) { const k = i * m + j; idx.push(k, k + m, k + m + 1, k, k + m + 1, k + 1); }
  const g = geometry(pos, nor, new Array(pos.length / 3 * 2).fill(0), idx); const n = g.attributes.normal, c = Math.floor(U.length / 4) * m + 1;
  const want = [0, 0, Math.sign(pos[3 * c + 2])], d = n.getX(c) * want[0] + n.getY(c) * want[1] + n.getZ(c) * want[2], ix = g.index.array;
  if (d < 0) for (let i = 0; i < n.array.length; i++) n.array[i] *= -1;
  { const T = (i) => [0, 1, 2].map(k => pos[3 * i + k]), [p0, p1, p2] = [ix[6 * (m - 1) * Math.floor(U.length / 4)], ix[6 * (m - 1) * Math.floor(U.length / 4) + 1], ix[6 * (m - 1) * Math.floor(U.length / 4) + 2]], P0 = T(p0), s = T(p1).map((w, i) => w - P0[i]), t = T(p2).map((w, i) => w - P0[i]), w = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]; if (w[0] * n.getX(p0) + w[1] * n.getY(p0) + w[2] * n.getZ(p0) < 0) for (let i = 0; i < ix.length; i += 3) { const h = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = h; } }
  return g;
}
const side = (u, v, o) => { D.topShell(u, v, o); const k = D.smooth(931, 990, v) * (1 - D.smooth(1290, 1345, v)), w = 1.4 * Math.sin(u / 71 + v / 160) * k; if (u < 3420) o[2] += Math.sign(o[2]) * (w - 1); else o[0] += w - 1; return o; };
/** A row of stitches along a line on a surface: short flat dashes. */
function stitches(P, surf, s = 1, dash = 4.6, step = 7.4, wide = 0.95) { const L = []; let left = 0; for (let i = 1; i < P.length; i++) { const p = P[i - 1], r = P[i], l = Math.hypot(r[0] - p[0], r[1] - p[1]); if (l < 1e-6) continue; const d = [(r[0] - p[0]) / l, (r[1] - p[1]) / l], n = [-d[1] * wide / 2, d[0] * wide / 2]; for (let t = left; t + dash < l; t += step) { const c = [p[0] + d[0] * t, p[1] + d[1] * t], e = [c[0] + d[0] * dash, c[1] + d[1] * dash]; L.push([[c[0] - n[0], c[1] - n[1]], [e[0] - n[0], e[1] - n[1]], [e[0] + n[0], e[1] + n[1]], [c[0] + n[0], c[1] + n[1]]]); } left = 0; }
  const pos = [], nor = [], idx = []; for (const Q of L) { const k = pos.length / 3, W = Q.map(([u, v]) => { surf(u, v, q); return [...q]; }), s1 = W[1].map((w, i) => w - W[0][i]), s2 = W[3].map((w, i) => w - W[0][i]); let N = [s1[1] * s2[2] - s1[2] * s2[1], s1[2] * s2[0] - s1[0] * s2[2], s1[0] * s2[1] - s1[1] * s2[0]]; const l = Math.hypot(...N) || 1; N = N.map(w => w / l * s); for (const w of W) { pos.push(...w.map((x, i) => x + N[i] * 0.7)); nor.push(...N); } if (s > 0) idx.push(k, k + 1, k + 2, k, k + 2, k + 3); else idx.push(k, k + 2, k + 1, k, k + 3, k + 2); } return geometry(pos, nor, new Array(pos.length / 3 * 2).fill(0), idx); }

export function build(M) {
  const B = new Bag(M, 'supertop'), full = detail.k >= 1;
  // the top
  const U = knots(1097, END, full ? 34 : 70, [[1760, 90, 14], [2640, 90, 14], [3560, 170, 16], [1120, 40, 12]]), V = [0, 0.03, 0.09, 0.14, 0.17, 0.195, 0.22, 0.245, 0.27, HEM, 0.33, 0.38, 0.46, 0.56, 0.68, 0.80, 0.9, 1].filter((v, i) => full || ![1, 3, 5, 7, 10, 12, 14, 16].includes(i));
  const T = net(top, U, V); B.both(T, 'canvas'); B.both(T.clone(), 'lining');
  // its hem: a doubled edge with a rolled foot, turned in
  const hem = (u, v, o) => { const f = foot(Math.min(u, END), [0, 0, 0, 0, 0]); top(u, 0, o); const [w, h] = [[0.2, 30], [2.4, 29], [2.6, 2], [1.4, -1.5], [-1.5, -1.5], [-3, 2], [-3, 26]][v]; o[0] += f[3] * w; o[2] += f[4] * w; o[1] += h; return o; };
  { const L = U, m = 7, pos = [], idx = []; for (const u of L) for (let j = 0; j < m; j++) { hem(u, j, q); pos.push(...q); } for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < m - 1; j++) { const k = i * m + j; idx.push(k, k + m, k + m + 1, k, k + m + 1, k + 1); } const g0 = geometry(pos, pos.slice(), new Array(pos.length / 3 * 2).fill(0), idx).toNonIndexed(); g0.computeVertexNormals(); g0.setIndex(Array.from({ length: g0.attributes.position.count }, (_, i) => i)); const n = g0.attributes.normal; let s = 0; for (let i = 0; i < n.count; i += 1) if (g0.attributes.position.getX(i) < 2500) { const f = Math.floor(i / 6) % (m - 1); if (f === 1) s += n.getZ(i); } if (s < 0) { const ix = g0.index.array; for (let i = 0; i < ix.length; i += 3) { const h = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = h; } for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; } B.both(g0, 'canvas'); }
  // the front edge, rolled over the header's seal
  { const P = []; for (let z = 700; z >= -700; z -= 35) P.push(new THREE.Vector3(D.LIP_X(Math.abs(z)) + 7, D.LIP_Y(Math.abs(z)) + 2.5, z)); B.add(sweep(Array.from({ length: fewer(12, 6) }, (_, i) => [7 * Math.cos(i / fewer(12, 6) * 2 * Math.PI), 7 * Math.sin(i / fewer(12, 6) * 2 * Math.PI)]), P, { up: [0, 1, 0], smooth: -1 }), 'canvas'); }
  // the piping where the roof cloth is sewn to its sides
  { const P = []; for (let u = 1110; u <= END; u += u > 3380 && u < 3900 ? 14 : 45) { top(u, 0.205, q); const f = foot(u, [0, 0, 0, 0, 0]); P.push(new THREE.Vector3(q[0] + f[3] * 0.4, q[1] + 0.6, q[2] + f[4] * 0.4)); } B.both(sweep(Array.from({ length: fewer(6, 4) }, (_, i) => [2 * Math.cos(i / fewer(6, 4) * 2 * Math.PI), 2 * Math.sin(i / fewer(6, 4) * 2 * Math.PI)]), P, { up: [0, 1, 0], smooth: -1, caps: false }), 'canvas'); }
  // side panels with their windows, and the panel across the back
  const E = 3456, flip = (u) => 2 * END - u, win = [[2694, 1000, 42], [3374, 1000, 42], [3366, 1296, 42], [2690, 1298, 42]], band = (P, w) => { const c = P.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]); return P.map(([x, y, r]) => [x + Math.sign(x - c[0]) * w, y + Math.sign(y - c[1]) * w, r + w]); };
  const kv = knots(925, 1352, full ? 40 : 90), cloth = (o, holes, two) => { const g = panel({ surf: side, outline: o, holes, ku: knots(Math.min(...o.map(p => p[0])), Math.max(...o.map(p => p[0])), full ? 40 : 80, [[3530, 120, 18], [flip(3530), 120, 18]]), kv, corner: 0, gap: 1, roll: 1.6, flange: 4, rollSteps: 2 }); if (two) { B.both(g, 'canvas'); B.both(g.clone(), 'lining'); } else { B.add(g, 'canvas'); B.add(g.clone(), 'lining'); } };
  cloth([[2588, 933, 3], [E, 933, 3], [E - 22, 1352, 2], [2586, 1352, 2]], [win], true);
  const zL = D.uOfZ2(556), zT = D.uOfZ2(528), rear = [[zL, 992, 44], [flip(zL), 992, 44], [flip(zT), 1288, 44], [zT, 1288, 44]];
  cloth([[E, 940, 3], [flip(E), 940, 3], [flip(E) + 22, 1352, 2], [E - 22, 1352, 2]], [rear], false);
  const pane = (o, two) => { const g = panel({ surf: side, outline: o, ku: knots(Math.min(...o.map(p => p[0])), Math.max(...o.map(p => p[0])), 60), kv: knots(985, 1305, 60), gap: 0.5, roll: 0.5, flange: 1, lift: -0.6, corner: 0, rollSteps: 1 }); two ? B.both(g, 'tint') : B.add(g, 'tint'); }; pane(win, true); pane(rear, false);
  const dense = (P, s) => P.flatMap((p, i) => { const r = P[(i + 1) % P.length], n = Math.max(1, Math.round(Math.hypot(r[0] - p[0], r[1] - p[1]) / s)); return Array.from({ length: n }, (_, j) => [p[0] + (r[0] - p[0]) * j / n, p[1] + (r[1] - p[1]) * j / n, 0]); }), arc = (P, n = 5) => P.flatMap(([x, y, r], i) => { const p = P[(i + 3) % 4], s = P[(i + 1) % 4], u = [p[0] - x, p[1] - y], v = [s[0] - x, s[1] - y], lu = Math.hypot(...u), lv = Math.hypot(...v); return Array.from({ length: n + 1 }, (_, k) => { const t = k / n, A = [x + u[0] / lu * r, y + u[1] / lu * r], C = [x + v[0] / lv * r, y + v[1] / lv * r], w = (1 - t) ** 2, m = 2 * t * (1 - t) * 0.86, z = t * t, h = w + m + z; return [(A[0] * w + x * m + C[0] * z) / h, (A[1] * w + y * m + C[1] * z) / h, 0]; }); });
  const lay = (P, holes, t, mat, two) => { const g = drape(plate(dense(P, 40), t, { e: Math.min(0.5, t / 2), corner: 0, n: 1, holes: holes.map(h => dense(h, 40)) }), side); two ? B.both(g, mat) : B.add(g, mat); };
  for (const [o, two] of [[win, true], [rear, false]]) { lay(arc(band(o, 3)), [arc(band(o, -9))], 1.1, 'weld', two); }
  // the strip that holds the panel at the door, the flaps over the zips at the corners, and the band along the belt
  lay([[2562, 934, 0], [2586, 934, 0], [2584, 1348, 0], [2558, 1348, 0]], [], 9, 'trim', true); lay([[E - 20, 936, 0], [E + 22, 940, 0], [E, 1346, 0], [E - 42, 1346, 0]], [], 2.2, 'canvas', true);
  lay([[2590, 934, 0], [E - 22, 934, 0], [E - 23, 958, 0], [2590, 958, 0]], [], 1.8, 'canvas', true); lay([[E + 24, 941, 0], [flip(E + 24), 941, 0], [flip(E + 23), 965, 0], [E + 23, 965, 0]], [], 1.8, 'canvas', false); lay([[D.uOfZ2(620), 931, 0], [flip(D.uOfZ2(620)), 931, 0], [flip(D.uOfZ2(620)), 942, 0], [D.uOfZ2(620), 942, 0]], [], 6, 'trim', false);
  if (full) {
    const line = (y, u0, u1) => Array.from({ length: 60 }, (_, i) => [D.lerp(u0, u1, i / 59), y]);
    const lift = (n) => (u, v, o) => { side(u, v, o); const s = [...o]; side(u + 1, v, a); side(u - 1, v, b); const dx = a[0] - b[0], dz = a[2] - b[2], l = Math.hypot(dx, dz) || 1; o[0] = s[0] - dz / l * n; o[2] = s[2] + dx / l * n; return o; };
    B.both(stitches(line(954, 2594, E - 26), lift(1.9)), 'thread'); B.add(stitches(line(961, E + 28, flip(E + 28)), lift(1.9)), 'thread'); for (const d of [4, 38]) B.both(stitches([[E - 20 + d, 940], [E - 42 + d, 1342]], lift(2.3)), 'thread');
    B.both(stitches([...arc(band(win, 7), 6), arc(band(win, 7), 6)[0]], lift(0.1)), 'thread'); B.add(stitches([...arc(band(rear, 7), 6), arc(band(rear, 7), 6)[0]], lift(0.1)), 'thread');
    const P = []; for (let u = 1112; u < END - 1; u += 7.6) P.push(u); const pos = [], nor = [], idx = []; for (const u of P) { const k = pos.length / 3; for (const [w, y] of [[u, 24], [u + 4.6, 24], [u + 4.6, 25.1], [u, 25.1]]) { const f = foot(w, [0, 0, 0, 0, 0]); top(w, 0, q); pos.push(q[0] + f[3] * 3.0, q[1] + y, q[2] + f[4] * 3.0); nor.push(f[3], 0, f[4]); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); } B.both(geometry(pos, nor, new Array(pos.length / 3 * 2).fill(0), idx), 'thread');
  }
  // Bestop's label at the back: a script name in white on the hanging edge, on the driver's side
  B.add(solid(strokes('BESTOP', { gap: 0.24, wide: 0.78, lean: 0.34 }).strokes, { weight: 0.17, rise: 0.8, sink: 0.4, place: (x, y, h, o) => { const f = foot(D.uOfZ2(556 - x * 19), [0, 0, 0, 0, 0]); top(D.uOfZ2(556 - x * 19), 0.12, q); o[0] = q[0] + f[3] * (1.4 + h); o[1] = q[1] - 6 + y * 19; o[2] = q[2] + f[4] * (1.4 + h); } }), 'white');
  // what holds it up: two rails over the doors, and the bows across
  const tubeAt = (x, dy) => { const P = []; for (let z = 660; z >= -660; z -= 55) P.push(new THREE.Vector3(x, skin(x, z) - dy - (Math.abs(z) > 600 ? (Math.abs(z) - 600) * 0.9 : 0), z)); return tube(P, 11, { r: 30, n: 10 }); };
  for (const [x, d] of [[1760, 16], [2640, 16], [3400, 22]]) B.add(tubeAt(x, d), 'satin'); B.both(tube([[1120, 1352, 690], [1800, 1358, 700], [2640, 1360, 694], [3300, 1352, 676]].map(p => new THREE.Vector3(...p)), 12, { r: 60, n: 10 }), 'satin'); B.both(roundBox(1460, 20, 30, 6, 2).translate(1830, 1338, 716), 'satin');
  B.both(tube([[3300, 1352, 676], [3440, 1300, 640], [3500, 960, 660]].map(p => new THREE.Vector3(...p)), 12, { r: 50, n: 10 }), 'satin');
  return B.done();
}
