// The pin buckle in the case's own gold, a shape Henri Stern drew for the American market: a five-sided frame whose front bar comes to a
// point, flat and mirror polished on top, with a wide polished bevel all round its outer edge that meets in crisp mitres, satin beneath; a
// round-ended notch for the tang in the bar's inner edge, and a slim half-round tang. The maker shows it closed and from close by
// (DESKTOP-KEY-POINT-06 of the 6119G page); no straight picture of this very buckle was found, so its proportions are read off an old Patek
// Philippe buckle of the same design, photographed from behind (29 px a mm for the 17 mm strap here), good to about half a millimetre.
// No picture shows any engraving on it, so it carries none.
//
// Worked in the buckle's own millimetres from its pivot bar, which lies in the fold of the short piece at S.uP: x across, a along the strap
// towards 6 o'clock, h out from the wrist.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, merge } from '../../kit/geo.js';
import { sheet } from './strap.js';

// NOT IN DIMS: [R] from the old buckle, but for the bevel and the notch, which are from the maker's picture
const END = [9.75, -1.15], SHOULDER = [11.15, 11.05], POINT = [0, 16.2];      // the outline's corners on one side
const OPEN = 8.75, EDGE = 11.35, BOW = 0.5, CORNER = 1.5;                      // half the opening, its front edge at the sides, how far that bows, its corners
const BEVEL = 0.72, DROP = 0.72;                                               // the bevel's width seen from above, and how far it falls
const NOTCH = 1.0, NOTCH_TO = 13.75, DEEP = 0.95;                              // half the notch's width, where its round end lies, its depth
const THICK = 1.5, ARM = 0.95, FLAT = 9.6;                                     // [E] the bar's thickness; half an arm's height at the pivot; the bar is level from here on
const TANG = [1.35, 0.8], TALL = 0.42;                                         // half the tang's width at its foot and at its tip; [E] half its height

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), mix = (a, b, t) => a + (b - a) * t;

export function buildBuckle({ F, S, report }) {
  const group = new THREE.Group(); group.name = 'buckle';
  const o = S.o, q = S.loop(S.uP), at = (x, a, h, t) => { t[0] = x; t[1] = q.P[0] + q.T[0] * a + q.N[0] * h; t[2] = q.P[1] + q.T[1] * a + q.N[1] * h; };
  const way = (x, a, h) => [x, q.T[0] * a + q.N[0] * h, q.T[1] * a + q.N[1] * h];
  const lie = (a) => S.lift(S.sP - a) + S.faces(S.sP - a).top;                                 // the long piece's outside at a, under the bar
  const rest = Math.max(...range(EDGE, POINT[1], 12).map(lie)) + 0.04, climb = (a) => { const t = Math.min(1, Math.max(0, (a - END[1]) / (FLAT - END[1]))); return 1 - (1 - t) ** 1.8; };
  const lo = (a) => mix(-ARM, rest, climb(a)), hi = (a) => mix(ARM, rest + THICK, climb(a)), HT = rest + THICK;
  const drop = (a) => mix(0.42, DROP, climb(a));
  if (Math.abs(o.frame0 - EDGE) > 0.3 || Math.abs(o.frame1 - POINT[1]) > 0.3) report.warnings.push('buckle: band.js has its front bar elsewhere');

  // --- contours on the right side (x > 0), each a list of [x, a]
  const cross = (p, u, r, v) => { const d = u[0] * v[1] - u[1] * v[0], t = ((r[0] - p[0]) * v[1] - (r[1] - p[1]) * v[0]) / d; return [p[0] + u[0] * t, p[1] + u[1] * t]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], unit = (v) => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l]; };
  const u1 = unit(sub(SHOULDER, END)), u2 = unit(sub(POINT, SHOULDER)), n1 = [u1[1], -u1[0]], n2 = [u2[1], -u2[0]], off = (p, n, w) => [p[0] - n[0] * w, p[1] - n[1] * w];
  const inShoulder = cross(off(END, n1, BEVEL), u1, off(SHOULDER, n2, BEVEL), u2), inPoint = [0, cross(off(SHOULDER, n2, BEVEL), u2, [0, 0], [0, 1])[1]], inEnd = [END[0] - 0.42, END[1]];
  const seg = (a, b, n) => range(0, 1, n).map((t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)]);
  const bow = (x) => EDGE + BOW * (1 - (x / OPEN) ** 2), turnX = OPEN - CORNER;
  const inner = [...seg([OPEN, END[1]], [OPEN, FLAT], 14), ...range(0, 90, 10).map((w) => [OPEN - CORNER * (1 - Math.cos(w * DEG)), mix(FLAT, bow(turnX), Math.sin(w * DEG))]).slice(1), ...range(turnX, NOTCH, 10).slice(1).map((x) => [x, bow(x)])];
  const slot = [[NOTCH, bow(NOTCH)], ...range(0, 90, 10).map((w) => [NOTCH * Math.cos(w * DEG), NOTCH_TO - NOTCH + NOTCH * Math.sin(w * DEG)])];
  const both = (list) => [...list, ...list.slice().reverse().filter((p) => p[0] > 1e-6).map(([x, a]) => [-x, a])];

  const flat = [], bright = [], cut = [], satin = [], put = (list, g) => list.push(g);
  /** A strip between two contours of equal length, at heights f and g of their points. */
  const strip = (list, A, f, B, g, out) => put(list, sheet(A.length, 2, (i, j, t) => { const p = j ? B[i] : A[i]; at(p[0], p[1], (j ? g : f)(p[1]), t); }, null, out));
  /** A flat polygon at height h, facing k. */
  const plane = (list, P, h, k) => {
    const g = new THREE.BufferGeometry(), v = [], n = [], u = [], t = [0, 0, 0], N = way(0, 0, k), tri = THREE.ShapeUtils.triangulateShape(P.map((p) => new THREE.Vector2(...p)), []);
    for (const p of P) { at(p[0], p[1], h, t); v.push(...t); n.push(...N); u.push(0, 0); }
    const [a, b, c] = tri[0].map((i) => new THREE.Vector3(v[3 * i], v[3 * i + 1], v[3 * i + 2])), turn = b.sub(a).cross(c.sub(a)).dot(new THREE.Vector3(...N)) < 0;
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setIndex(tri.flatMap((f) => (turn ? [f[0], f[2], f[1]] : f))); put(list, g);
  };
  const m = (list, k) => list.map(([x, a]) => [k * x, a]);

  // --- the bar: level, one plane above and one beneath
  const onArm = (P, Q) => { const t = (FLAT - P[1]) / (Q[1] - P[1]); return [mix(P[0], Q[0], t), FLAT]; };
  const topCut = onArm(inEnd, inShoulder), lowCut = onArm(END, SHOULDER), bar = inner.filter((p) => p[1] >= FLAT - 1e-9);
  const ring = (cut, sh, pt, notched) => { const right = [cut, sh, pt], left = m([cut, sh], -1).reverse(), back = notched ? both([...bar, ...slot.slice(1)]) : both(bar); return [...right, ...left, ...back.slice().reverse()]; };
  plane(flat, ring(topCut, inShoulder, inPoint, true), HT, 1);
  plane(satin, ring(lowCut, SHOULDER, POINT, false), rest, -1);
  plane(bright, [...both(slot)], HT - DEEP, 1);                                                // the notch's floor, and its wall
  put(bright, sheet(both(slot).length, 2, (i, j, t) => { const p = both(slot)[i]; at(p[0], p[1], j ? HT : HT - DEEP, t); }, null, way(0, -1, 0)));
  put(bright, sheet(2, 2, (i, j, t) => at((2 * i - 1) * NOTCH, bow(NOTCH), j ? HT - DEEP : rest, t), null, way(0, -1, 0)));
  for (const k of [1, -1]) {
    // the arms
    const n = 14, I = seg([OPEN, END[1]], [OPEN, FLAT], n), T = seg(inEnd, topCut, n), E = seg(END, lowCut, n), high = (a) => hi(a) - drop(a);
    strip(flat, m(I, k), hi, m(T, k), hi, way(0, 0, 1)); strip(satin, m(I, k), lo, m(E, k), lo, way(0, 0, -1));
    // the bevel and the outer wall, in two runs with a mitre at the shoulder and at the point
    const arm = [[...T, ...seg(topCut, inShoulder, 2).slice(1)], [...E, ...seg(lowCut, SHOULDER, 2).slice(1)]], front = [seg(inShoulder, inPoint, 6), seg(SHOULDER, POINT, 6)];
    for (const [[top, low], out] of [[arm, [n1[0] * k, n1[1]]], [front, [n2[0] * k, n2[1]]]]) {
      strip(cut, m(top, k), hi, m(low, k), high, way(...out, 1)); strip(cut, m(low, k), high, m(low, k), lo, way(...out, 0));
    }
    strip(bright, m(inner, k), hi, m(inner, k), lo, way(-k, -0.3, 0));
    // the arm's square end
    const c = [[OPEN, hi], [inEnd[0], hi], [END[0], high], [END[0], lo], [OPEN, lo]].map(([x, f]) => [k * x, f(END[1])]), v = [], idx = [], t = [0, 0, 0], N = way(0, -1, 0);
    c.forEach(([x, h]) => { at(x, END[1], h, t); v.push(...t); }); for (let i = 1; i < 4; i++) idx.push(0, i, i + 1);
    const g = new THREE.BufferGeometry(), V = (i) => new THREE.Vector3(...v.slice(3 * i, 3 * i + 3)), turn = V(1).sub(V(0)).cross(V(2).sub(V(0))).dot(new THREE.Vector3(...N)) < 0;
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(c.flatMap(() => N), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(c.flatMap(() => [0, 0]), 2));
    g.setIndex(turn ? idx.flatMap((_, i) => (i % 3 ? [] : [idx[i], idx[i + 2], idx[i + 1]])) : idx); put(bright, g);
  }
  // --- the pivot bar
  for (const k of [1, -1]) put(bright, sheet(2, 25, (i, j, t) => { const w = TAU * j / 24; at(k * (i ? OPEN + 0.1 : 0), o.pivotR * Math.cos(w), o.pivotR * Math.sin(w), t); }, null, way(0, -1, 0)));

  // --- the tang: round the pivot, beneath the long piece, up through the hole in use and over into the notch
  const HOLE = S.sP - S.holeS[o.inUse], tip = NOTCH_TO - 0.12, floor = HT - DEEP, below = (a) => S.lift(S.sP - a) - S.faces(S.sP - a).under - TALL - 0.12;
  const keys = [[0.3, 0.05], [1.6, -0.02], [4, Math.min(-0.12, below(4.4))], [HOLE - 1.5, Math.min(-0.45, below(HOLE - 1.5))], [HOLE - 0.6, -0.2], [HOLE - 0.05, 0.85], [HOLE + 0.45, lie(HOLE) + 0.3], [HOLE + 1.35, floor + TALL + 0.55], [HOLE + 2.4, floor + TALL + 0.62], [EDGE + 1, floor + TALL + 0.3], [tip - TANG[1], floor + TALL + 0.05]], spine = [];
  keys.slice(0, -1).forEach((_, i) => { const P = [-1, 0, 1, 2].map((d) => keys[Math.min(keys.length - 1, Math.max(0, i + d))]); for (const t of range(0, 1, 8).slice(0, -1)) spine.push([0, 1].map((c) => 0.5 * (2 * P[1][c] + (P[2][c] - P[0][c]) * t + (2 * P[0][c] - 5 * P[1][c] + 4 * P[2][c] - P[3][c]) * t * t + (3 * P[1][c] - P[0][c] - 3 * P[2][c] + P[3][c]) * t ** 3))); });
  spine.push(keys[keys.length - 1]);
  const slope = spine.map((_, i) => unit(sub(spine[Math.min(spine.length - 1, i + 1)], spine[Math.max(0, i - 1)])));
  const base = spine.length - 1, line = [...spine.map((_, i) => [i, 0, 1]), ...range(0, 90, 10).slice(1).map((w) => [base, Math.sin(w * DEG), Math.max(0.02, Math.cos(w * DEG))])], NS = 24;
  const wide = (a) => mix(TANG[0], TANG[1], Math.min(1, Math.max(0, (a - 2.2) / 2.2)) ** 0.8);
  // its section: rounded on top, flat beneath
  const sect = range(0, TAU, NS).map((w) => { const c = Math.cos(w), s = Math.sin(w); return [Math.sign(c) * Math.abs(c) ** 0.8, s > 0 ? s ** 0.85 : -(Math.abs(s) ** 0.45)]; });
  const tang = sheet(line.length, NS + 1, (i, j, t) => { const [n, s, c] = line[i], [v, w] = sect[j % NS], h = w * TALL * Math.min(1, c ** 0.5), W = wide(spine[n][0]), d = s * W; at(v * W * c, spine[n][0] + slope[n][0] * d - slope[n][1] * h, spine[n][1] + slope[n][1] * d + slope[n][0] * h, t); }, null, [0, 0, 0]);
  { const n = tang.attributes.normal, i = base - 6, c = i * (NS + 1) + NS / 4, u = way(0, -slope[i][1], slope[i][0]); if (n.getX(c) * u[0] + n.getY(c) * u[1] + n.getZ(c) * u[2] < 0) { const x = tang.index.array; for (let e = 0; e < x.length; e += 3) [x[e + 1], x[e + 2]] = [x[e + 2], x[e + 1]]; for (let e = 0; e < n.array.length; e++) n.array[e] *= -1; } }
  put(bright, tang);
  const W = TANG[0], R = o.pivotR, eye = [[-W, R - 0.05], [-W, R + 0.36], [-W + 0.1, R + 0.46], [W - 0.1, R + 0.46], [W, R + 0.36], [W, R - 0.05]];
  eye.slice(1).forEach((c, i) => put(bright, sheet(33, 2, (n, j, t) => { const w = TAU * n / 32, [x, r] = j ? c : eye[i]; at(x, r * Math.cos(w), r * Math.sin(w), t); }, null, way((c[0] + eye[i][0]) * 2, c[1] === eye[i][1] ? -1 : -0.3, 0))));

  let triangles = 0;
  for (const [name, list, mat] of [['buckle, top', flat, F.goldFlat], ['buckle, bevels', cut, F.goldSharp], ['buckle, tang', bright, F.gold], ['buckle, underside', satin, F.goldSatin]]) {
    const o3 = new THREE.Mesh(merge(list), mat); o3.name = name; o3.castShadow = o3.receiveShadow = true; group.add(o3); triangles += o3.geometry.index.count / 3;
  }
  report.buckle = { triangles, wide: 2 * SHOULDER[0], long: POINT[1] - END[1], high: +HT.toFixed(2) };
  return { group };
}
