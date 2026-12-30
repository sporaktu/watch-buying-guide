// The face of the truck: grille and its letters, headlamps, front bumper with its hooks, fog lamps, silver plate and skid. Seen from in
// front: u runs to the driver's side (z), v up. Every place is read off Ford's front picture (0.5 mm a step at 7 times its size) [R].
import * as THREE from '../../watch3d/vendor/three.module.js';
import { plate, sweep, bolt, roundBox, geometry } from '../shapes.js';
import { panel, knots, mirrorZ } from '../panel.js';
import { lathe, roundPoly, gridGeo } from '../../watch3d/kit/geo.js';
import { Bag, NOSE, drape, dense, flipX, box, circle, facing, turnOver, stand } from '../bag.js';
import { word } from '../letters.js';
import { mark } from '../marks.js';
import * as D from './dims.js';
import { detail, fewer } from '../detail.js';
import { only } from '../cuts.js';
import { nose } from './room.js';

export const grille = (u, v, o) => { o[0] = D.grilleX(u); o[1] = v; o[2] = u; return o; };
export const LAMP = { u: 697, v: 599, r: 116 };
export const mirrored = (half) => [...half, ...flipX(half).map(([x, y, r]) => [x, y, r])];         // a half outline from the middle's foot round to its top

/** The frame's face: a band along its outer edge stands proud, and the plane round the lamps lies deeper. */
export const FRAME = [[0, 445, 0], [452, 445, 14], [498, 422, 18], [560, 424, 0], [760, 440, 40], [812, 462, 46], [829, 520, 30], [830, 640, 60], [812, 726, 30], [780, 743, 20], [0, 745, 0]], EDGE = roundPoly(FRAME, 0, 8);
export const band = (u, v) => {
  const a = Math.abs(u); let d = 1e9; for (let i = 0; i < EDGE.length - 1; i++) { const p = EDGE[i], q = EDGE[i + 1], ex = q[0] - p[0], ey = q[1] - p[1], t = Math.max(0, Math.min(1, ((a - p[0]) * ex + (v - p[1]) * ey) / (ex * ex + ey * ey || 1))), h = (a - p[0] - t * ex) ** 2 + (v - p[1] - t * ey) ** 2; if (h < d) d = h; }
  d = Math.sqrt(d); const w = D.lerp(D.lerp(19, 30, D.smooth(470, 580, v)), 19, D.smooth(640, 725, v)); return 9 * (1 - D.smooth(w - 3, w + 15, d));
};
/** The frame's side: it runs on round the truck's corner to where the fender begins. f: along the edge from below to the top, t: 0 at the face, 1 at the fender. */
const along = (P) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return (f) => { const s = Math.max(0, Math.min(1, f)) * L[L.length - 1]; let i = 1; while (i < P.length - 1 && L[i] < s) i++; const k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return [D.lerp(P[i - 1][0], P[i][0], k), D.lerp(P[i - 1][1], P[i][1], k)]; }; };
const FACE_EDGE = along(EDGE.filter(([z]) => z > 700)), BODY_EDGE = along(roundPoly(D.NOSE_EDGE, 0, 8).filter(([s], i, L) => { void L; return s < 265 && i >= 0; }));
export const wrap = (f, t, o) => {
  const [z, y] = FACE_EDGE(f), [s, v] = BODY_EDGE(f), a = [0, 0, 0], b = [0, 0, 0]; D.fender(D.NOSE.x - s - 2.5, v, a); D.fender(D.NOSE.x - s - 10, v, b);
  const x = D.grilleX(z) - 11, d = Math.hypot(a[0] - x, a[2] - z), l = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2, k = d * 0.95;
  o[0] = h0 * x + h1 * k + h2 * a[0] + h3 * k * (a[0] - b[0]) / l; o[1] = h0 * y + h2 * v; o[2] = h0 * z + h2 * a[2] + h3 * k * (a[2] - b[2]) / l; return o;
};
/** The same skin by height, and on over the fender: a = mm behind the frame's edge. */
export const corner = (a, v, o) => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (BODY_EDGE(m)[1] < v) lo = m; else hi = m; } if (a <= 0) return wrap(lo, 1 + a / 78, o); D.fender(D.NOSE.x - BODY_EDGE(lo)[0] - 2.5 + a, v, o); return o; };
export const RING = LAMP.r + 5;
/** A cell of the honeycomb, cut off by the field it stands in and by the lamp's round. */
function cell(cu, cv, h, v0, v1, w = 1.9) {
  const a = 39.5, b = h, k = w * 1.2, hex = [[cu - a - b + k * 1.3, cv], [cu - a + k * 0.3, cv - b + w], [cu + a - k * 0.3, cv - b + w], [cu + a + b - k * 1.3, cv], [cu + a - k * 0.3, cv + b - w], [cu - a + k * 0.3, cv + b - w]];
  const cut = (P, s, lim) => { const o = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], dp = s * (p[1] - lim), dq = s * (q[1] - lim); if (dp >= 0) o.push(p); if (dp * dq < 0) { const t = dp / (dp - dq); o.push([p[0] + (q[0] - p[0]) * t, lim]); } }); return o; };
  let P = cut(cut(hex, 1, v0 + w), -1, v1 - w); if (P.length < 3) return null;
  const side = Math.sign(cu) || 1, near = P.some(p => Math.hypot(p[0] - side * LAMP.u, p[1] - LAMP.v) < RING + 4 + w);
  if (near) {      // what lies in the lamp's round is left out, and the cell closes along an arc
    const r = RING + 4 + w, c = [side * LAMP.u, LAMP.v], Q = dense(P, 2.5), inside = Q.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]) < r), i0 = Q.findIndex((_, i) => !inside[i] && inside[(i + Q.length - 1) % Q.length]); if (inside.every(Boolean)) return null;
    if (Q.filter((_, i) => !inside[i] && inside[(i + Q.length - 1) % Q.length]).length > 1) return null;
    if (i0 >= 0) { P = []; for (let k = 0; k < Q.length; k++) { const i = (i0 + k) % Q.length; if (!inside[i]) P.push(Q[i]); } const ang = (p) => Math.atan2(p[1] - c[1], p[0] - c[0]), a1 = ang(P[P.length - 1]); let da = ang(P[0]) - a1; da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI; const m = Math.max(1, Math.round(Math.abs(da) * r / 5)); for (let k = 0; k <= m; k++) P.push([c[0] + r * Math.cos(a1 + da * k / m), c[1] + r * Math.sin(a1 + da * k / m)]); }
  } else P = dense(P, 40);
  P = P.map(([x, y]) => [x, y, 0]); let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A / 2 < 110) return null;
  return P.filter((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.9; });
}
export const back = (d) => (a, b, o) => { grille(a, b, o); o[0] += d; return o; };
/** The frame round the lamps and whatever stands between them, and its sides round the truck's corners. */
export function shell(B, hole, note, mat = 'face', outline = FRAME) {
  const out = mirrored(outline);
  { const g = panel({ surf: back(-4), outline: out, holes: [hole], ku: knots(-832, 832, 40, [[-660, 172, 42], [660, 172, 42]]), kv: knots(420, 746, 5), gap: 0, roll: 2.6, flange: 48, back: true, corner: 0, steps: 5, note }), p = g.attributes.position, q = g.attributes.uv;
    const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const u = q.getX(i), v = q.getY(i), h = band(u, v), deep = p.getX(i) - D.grilleX(p.getZ(i)); if (deep > 4 && p.getY(i) > 730) p.setY(i, p.getY(i) - 8 * D.smooth(4, 14, deep));      // its top folds in under the hood's lip
      p.setX(i, p.getX(i) - h); if (n.getX(i) < -0.8) { const a = (band(u + 1.5, v) - band(u - 1.5, v)) / 3, b = (band(u, v + 1.5) - band(u, v - 1.5)) / 3, x = n.getX(i), y = n.getY(i) + b, z = n.getZ(i) + a, l = Math.hypot(x, y, z); n.setXYZ(i, x / l, y / l, z / l); } } B.add(g, mat); }
  { const n = 90, m = 12, g = gridGeo(n + 1, m + 2, (i, j, o) => { wrap(i / n, Math.min(1, j / m), o); if (j > m) { o[2] -= 14; o[0] -= 4; } }, (i, j, o) => { o[0] = i; o[1] = j; }), q = g.attributes.normal; let up = 0; for (let i = 0; i < q.count; i++) up += q.getZ(i); if (up < 0) turnOver(g); B.both(g, mat); }
}
function buildGrille(B, note) {
  // the frame: a stepped outline, one opening that runs into both lamp rounds
  const hole = mirrored([[0, 466, 0], [446, 466, 14], [488, 452, 14], [600, 462, 20], ...circle(LAMP.u, LAMP.v, RING, 44, -118, 112), [610, 717, 8], [0, 717, 0]]);
  shell(B, hole, note);
  // behind it all: dark, and the plain plate behind the camera
  B.add(drape(plate(dense(box(-812, 812, 420, 740), 50), 4, { e: 1, corner: 0, n: 1 }), back(96)), 'dark');
  B.add(drape(plate(dense(box(-89, 79, 424, 712), 40), 10, { e: 2, corner: 3 }), back(74)), 'trim');
  // honeycomb: one web, its long cells staggered [R] off the square photograph of the grille, 4.1 px to a mm
  for (const [v0, v1, h, even, odd] of [[466.5, 541, 15.1, 500.8, 515.9], [650, 716.5, 14.2, 677.6, 691.8]]) {
    const holes = []; for (let n = -6; n <= 6; n++) for (let k = -3; k <= 3; k++) { const c = cell(-2 + 92.7 * n, (n & 1 ? odd : even) + 2 * h * k, h, v0, v1); if (c && c.every(p => Math.abs(p[0]) < 655)) holes.push(c); }
    const rim = dense(mirrored([[0, v0 - 8, 0], [660, v0 - 8, 0], [660, v1 + 8, 0], [0, v1 + 8, 0]]), 6).map(([x, y]) => { const s = Math.sign(x) || 1, dx = x - s * LAMP.u, dy = y - LAMP.v, l = Math.hypot(dx, dy); return l < RING + 1 ? [s * LAMP.u + dx / l * (RING + 1), LAMP.v + dy / l * (RING + 1), 0] : [x, y, 0]; }).filter((p, i, P) => { const q = P[(i + 1) % P.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.3; });
    B.add(drape(plate(rim, 22, { e: 1.2, corner: 0, n: 2, holes, note }), back(36)), 'mesh');
  }
  // towards the lamps the cells have a floor
  for (const v of [[646, 718], [462, 543]]) B.add(drape(plate(dense(box(424, 600, v[0], v[1]), 40), 3, { e: 1, corner: 0, n: 1 }), back(47)), 'mesh', true);
  // two ribbed strips carry the letters
  for (const [u0, u1, y0, y1] of [[-430, 430, 624.5, 648], [-430, 430, 543, 566], [430, 592, 634, 649], [430, 592, 551, 571]]) {
    const two = u0 > 0; B.add(drape(plate(dense(box(u0, u1, y0, y1), 40), 40, { e: 1.6, corner: 0, n: 2 }), back(31)), 'face', two);
    const n = two ? 4 : 5, p = (y1 - y0 - 1) / n; for (let k = 0; k < n; k++) { const y = y0 + 0.5 + p * (k + 0.5); B.add(drape(plate(dense(box(u0 + 2, u1 - 2, y - p * 0.31, y + p * 0.31), 40), 2.4, { e: 0.9, corner: 0, n: 2 }), back(-8)), 'face', two); }
  }
  // the letters [R] off the same photograph
  const L = (X, r = 1.5) => X.map(([x, y, q]) => [(x / 0.9268 - 1948) / 4.096, 645 - (y - 333) / 3.624, q ?? r]), G = (X, r = 1.5) => X.map(([x, y, q]) => [(x / 0.4907 - 1948) / 4.096, 645 - (y / 0.4907 - 1219) / 3.91, q ?? r]);
  const flat = (o, h = []) => B.add(drape(plate(dense(o, 40), 26, { e: 2.4, corner: 2.6, n: 3, holes: h }), back(6)), 'face');
  flat(L([[188, 692], [325, 692], [325, 591], [921, 591], [921, 505], [319, 505], [319, 425], [933, 425], [933, 335], [272, 335], [200, 386]]));
  flat(L([[1140, 692], [1625, 692], [1746, 606], [1746, 416], [1615, 335], [1140, 335], [1014, 408], [1014, 606]]), [L([[1134, 423], [1628, 423], [1628, 607], [1134, 607]], 1)]);
  flat(G([[975, 788], [1037, 788], [1037, 735], [1300, 735], [1300, 788], [1363, 788], [1363, 742], [1322, 716], [1363, 688], [1363, 640], [1302, 600], [975, 600], [975, 645], [997, 658], [997, 728], [975, 740]]), [G([[1045, 643], [1291, 643], [1291, 691], [1045, 691]], 1)]);
  flat(G([[1407, 788], [1802, 788], [1802, 630], [1752, 600], [1407, 600]]), [G([[1478, 643], [1690, 643], [1725, 668], [1725, 742], [1478, 742]], 1)]);
  for (let k = -9; k <= 10; k++) B.add(drape(plate(box(k * 41 + 5.4 - 1.6, k * 41 + 5.4 + 1.6, 560, 630), 20, { e: 0.8, corner: 0, n: 1 }), back(52)), 'face');
  for (const v of [592, 604]) B.add(drape(plate(dense(box(-430, 430, v - 1.6, v + 1.6), 40), 20, { e: 0.8, corner: 0, n: 1 }), back(60)), 'trim');
  // the camera between O and R: a hooded housing with a small lens
  B.add(drape(plate([[-24, 572, 7], [22, 572, 7], [23, 621, 9], [-25, 621, 9]], 26, { e: 5, corner: 7, n: 4 }), back(16)), 'trim'); B.add(drape(plate([[-19, 605, 4], [17, 605, 4], [18, 618, 6], [-20, 618, 6]], 9, { e: 4, corner: 4, n: 3 }), back(-8)), 'trim');
  { const c = [-1, 588]; B.add(drape(plate(circle(...c, 10.8, 28), 5, { e: 1.1, corner: 0, n: 2, holes: [circle(...c, 7.6, 28)] }), back(-9)), 'gloss'); B.add(drape(plate(circle(...c, 7.6, 24), 2, { e: 1.2, corner: 0, n: 2 }), back(-9)), 'satin'); B.add(drape(plate(circle(...c, 4.4, 20), 3.4, { e: 3, corner: 0, n: 4 }), back(-10)), 'lensball'); B.add(drape(plate(box(c[0] - 4, c[0] + 4, 574, 578, 1), 4, { e: 0.8, corner: 1 }), back(-9)), 'gloss'); }
  // three marker lights in a housing under the frame's top edge: its face leans back between them
  { const bay = (u) => Math.max(...[-183, 0, 183].map(c => 1 - D.smooth(32, 58, Math.abs(u - c)))), top = 713, low = 684, surf = (u, v, o) => { grille(u, v, o); const q = bay(u), t = D.smooth(701, 709, v); o[0] += D.lerp(-9 + 16 * (1 - q) * (1 - t), -13, t) + 0.30 * Math.max(0, 692 - v) * q; return o; };
    { const g = panel({ surf, outline: mirrored([[0, low, 0], [232, low, 6], [278, 716, 3], [0, 717, 0]]), ku: knots(-282, 282, 14), kv: knots(680, 718, 5), gap: 0, roll: 2.4, flange: 50, back: true, corner: 0, note }), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 724) p.setY(i, 724); B.add(g, 'face'); }      // its fold stays under the frame, or it comes out through the hood's lip
    for (const u of [-183, 0, 183]) { const m = (k, dy = 0) => [[u - 21 * k, 703 + dy, 3], [u - 19 * k, 697 - dy, 5], [u - 12 * k, 691 - dy, 5], [u + 12 * k, 691 - dy, 5], [u + 19 * k, 697 - dy, 5], [u + 21 * k, 703 + dy, 3]]; B.add(drape(plate(m(1.08, 1), 3, { e: 1, corner: 4, n: 2 }), back(-9)), 'gloss'); B.add(drape(plate(m(0.98), 5, { e: 2.4, corner: 4, n: 3 }), back(-10)), 'pipe'); for (const d of [-9, -3, 3, 9]) B.add(drape(plate(circle(u + d, 698.5, 2, 10), 1, { e: 0.8, corner: 0, n: 2 }), back(-14.6)), 'glow'); } }
  // low in the opening: slats
  for (const v of [426, 436]) B.add(drape(plate(dense(box(-470, 470, v - 1.6, v + 1.6), 40), 16, { e: 0.8, corner: 0, n: 1 }), back(48)), 'trim');
}

/** One headlamp in its own flat axes: x outwards, y up, z out of the truck; then set in the grille. All of it [R] off a square close-up, 4.4 px to a mm. */
function buildLamp(B) {
  const put = (g, m) => B.add(stand(g, grille, LAMP.u, LAMP.v, 1, 0), m, true), round = (run, segs = 96) => lathe([run], { segs });
  // the bezel: a dished ring of the frame's own plastic, then a black gap
  put(facing(round([[RING + 3, 4], [RING + 1, 6], [118.5, 4], [113, -10], [111, -26]]), -40, 150), 'face'); put(facing(round([[112, -20], [107, -21], [107, -34]]), -40, 150), 'gloss');
  // the ring: a clear outer band and the light guide inside it. The bar breaks it on the side of the grille.
  const arc = (run, a0, a1, m, z0, r0) => put(facing(lathe([run], { segs: fewer(88, 12), phi0: a0, phiLen: a1 - a0 }), z0, r0), m), A = Math.PI / 180, from = -168 * A, to = 166 * A, bead = (r, z, a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * Math.PI; return [r + a * Math.cos(t), z + b * Math.sin(t)]; });
  arc([[107.5, -26], [107.2, -13], [106, -8.2], [103.8, -6.6], [101.9, -8], [101.4, -15]], from, to, 'clear', -10, 104);      // its clear skirt
  // the pipe itself is 6 mm wide [R], with clear edges on both sides of it
  arc(bead(98.2, -14, 2.7, 5, 6), from, to, 'clear', -14, 98.2); arc(bead(94.6, -14.5, 0.9, 4, 5), from, to, 'frost', -14.5, 94.4); arc(bead(90, -13, 3.5, 6.5, 12), from, to, 'pipe', -13, 90); arc(bead(85.6, -14, 1, 5, 5), from, to, 'clear', -14, 85.7);
  put(facing(round([[84.6, -14], [84.2, -18], [83.4, -36]]), -20, 200), 'inner');
  // the plate inside the ring with its two windows, fine ribs beside them
  const upper = [[-56, 60, 8], [-39, 73, 10], [-18, 80, 16], [27, 80, 20], [52, 72, 16], [70, 54, 12], [72, 33, 8], [61, 25, 10], [-7, 23, 30], [-43, 24, 10], [-55, 35, 10]], lower = [[-55, -28, 6], [-50, -20, 4], [59, -20, 4], [75, -28, 8], [74, -47, 10], [52, -67, 12], [14, -76, 20], [-25, -75, 12], [-50, -54, 14]];
  const soft = (P, n = 3) => { let Q = P.map(p => [p[0], p[1]]); for (let i = 0; i < n; i++) Q = Q.flatMap((p, j) => { const q = Q[(j + 1) % Q.length], w = i ? 0.25 : 0.2; return [[p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w], [q[0] - (q[0] - p[0]) * w, q[1] - (q[1] - p[1]) * w]]; }); return Q.map(p => [...p, 0]); };
  const held = (P) => P.map(p => { const l = Math.hypot(p[0], p[1]), k = Math.min(1, 83 / l); return [p[0] * k, p[1] * k, 0]; });
  const grow = (P, k) => { const c = [0, 1].map(i => P.reduce((s, p) => s + p[i], 0) / P.length); return P.map(([x, y, r]) => [x + Math.sign(x - c[0]) * k, y + Math.sign(y - c[1]) * k, r + k]); };
  put(plate(circle(0, 0, 86.5, 72), 8, { e: 0.5, corner: 0, n: 1, holes: [held(soft(grow(upper, 3.4))), held(soft(grow(lower, 3.4)))] }).translate(0, 0, -34), 'inner');
  for (const P of [upper, lower]) put(plate(held(soft(grow(P, 3.6))), 26, { e: 1.2, corner: 0, n: 2, holes: [soft(P).map(p => { const l = Math.hypot(p[0], p[1]), k = Math.min(1, 79.5 / l); return [p[0] * k, p[1] * k, 0]; })] }).translate(0, 0, -50.5), 'gloss');
  for (let k = -10; k <= 10; k++) { const y = k * 7.4, x1 = Math.sqrt(Math.max(0, 84.5 ** 2 - y * y)); if (Math.abs(y - 3) < 19) continue; for (const s of [-1, 1]) { const x0 = y > 0 ? (s < 0 ? 62 : 77) : (s < 0 ? 61 : 80); const e = y > 60 || y < -58 ? 48 + (Math.abs(y) - 58) * -1.2 : x0; if (x1 - e > 4) put(plate(s < 0 ? box(-x1, -e, y - 1.6, y + 1.6) : box(e, x1, y - 1.6, y + 1.6), 1.8, { e: 0.8, corner: 0, n: 2 }).translate(0, 0, -26.4), 'inner'); } }
  // mirrors behind the windows: cushions, each at its own lean; the plate in front trims them
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  const facet = (x0, x1, y0, y1, z0, lean, tip, bulge = 1.6, m = 'mirror') => {
    const n = detail.k < 0.4 ? 3 : 5, pos = [], nor = [], uv = [], idx = [], ax = lean[0] + rnd() * tip, ay = lean[1] + rnd() * tip, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = (x1 - x0) / 2, h = (y1 - y0) / 2;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * j / n, dx = ax - 2 * bulge * a * (1 - b * b) / w, dy = ay - 2 * bulge * b * (1 - a * a) / h, l = Math.hypot(dx, dy, 1); pos.push(cx + a * w, cy + b * h, z0 + ax * a * w + ay * b * h + bulge * (1 - a * a) * (1 - b * b)); nor.push(-dx / l, -dy / l, 1 / l); uv.push(0, 0); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); } put(geometry(pos, nor, uv, idx), m); };
  { const X = [-58, -46, -34, -22, -9, 3, 12, 21, 30, 39, 47, 55, 63, 73], Y = [36, 48, 59, 70, 82]; for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < 4; j++) { const c = (X[i] + X[i + 1]) / 2 - 8, q = (Y[j] + Y[j + 1]) / 2 - 34; facet(X[i], X[i + 1] - 0.5, Y[j] + (j && rnd() * 5), Y[j + 1] - 0.5, -66 + 0.0062 * (c * c + q * q), [0.0118 * c, 0.021 * q], X[i] > 2 ? 0.62 : 0.26, 0.5 + 1.8 * Math.abs(rnd())); } }
  { const X = [-58, -43, -29, -15, -1, 12, 24, 34, 43, 51, 59, 67, 77]; for (let i = 0; i < X.length - 1; i++) for (const [y0, y1] of [[-78, -52], [-51, -27]]) { const c = (X[i] + X[i + 1]) / 2; facet(X[i], X[i + 1] - 0.6, y0, y1, -62 + 0.0052 * c * c, [0.0098 * c, y0 < -60 ? -0.40 : -0.12], X[i] > 10 ? 0.6 : 0.22, 0.4 + 2.2 * Math.abs(rnd())); } }
  // the shelf in front of each mirror, with fine slanting lines, and the shade over the lamp's lower half
  for (const [y0, y1, tilt, x0, x1] of [[22, 37, -0.7, -57, 73], [-29, -19, 0.7, -56, 76]]) { const s = plate(box(x0, x1, 0, y1 - y0), 2, { e: 0.4, corner: 0, n: 1 }).rotateX(tilt).translate(0, y0, tilt < 0 ? -40 : -50); put(s, 'steel'); for (let k = 0; k < 44; k += detail.k < 0.4 ? 2 : 1) { const x = x0 + 2 + k * (x1 - x0 - 6) / 44; put(plate([[x, 0.4], [x + 1.4, 0.4], [x + 5.4, y1 - y0 - 0.4], [x + 4, y1 - y0 - 0.4]], 2.8, { e: 0.5, corner: 0, n: 1 }).rotateX(tilt).translate(0, y0, tilt < 0 ? -40 : -50), 'steel'); } }
  put(plate([[20, -40, 5], [58, -40, 6], [62, -28, 6], [18, -28, 6]], 14, { e: 4, corner: 5, n: 3 }).translate(0, 0, -50), 'gloss');
  // a dark cup behind all of it, closed from both sides, so that no daylight shows past the bowls
  for (const inside of [0, 1]) { const cup = facing(round([[108, -20], [108, -78], [0, -80]], 40), -40, 0); put(inside ? turnOver(cup) : cup, 'dark'); }
  // clear dome over it
  const domed = fewer(11, 6); put(facing(round(Array.from({ length: domed }, (_, i) => { const r = 107 * (1 - i / (domed - 1)); return [r, -5 + 15 * (1 - (r / 107) ** 2)]; }), 80), -200, 0), 'lens');
  // the bar that runs from the lamp to the letters: a black trough, a clear rim, the light guide and its bright core
  const at = (d) => (a, b, o) => { grille(a, b, o); o[0] += d; return o; }, strip = (u0, u1, y0, y1, t, e, r, d, m) => { const n = Math.ceil((u1 - u0) / (detail.k < 0.4 ? 40 : 14) - 1e-6), P = Array.from({ length: n + 1 }, (_, i) => { const u = u0 + (u1 - u0) * i / n; return new THREE.Vector3(D.grilleX(u), 0, u); }); B.both(sweep(roundPoly([[d - t, y0, e], [d - t, y1, e], [d, y1, 0], [d, y0, 0]], 0, 5), P, { up: [0, 1, 0], caps: true }), m); };
  strip(434, 779, 579, 626, 34, 4, 6, 37, 'gloss'); for (const y of [579, 620.5]) strip(434, 779, y, y + 5.5, 30, 2, 3, 24, 'gloss'); strip(437, 790, 586.5, 618.5, 8, 4, 5, 9, 'gloss'); strip(439, 742, 588, 617, 8, 3.4, 5, 5.5, 'clear');
  { const n = 22, P = Array.from({ length: n + 1 }, (_, i) => { const u = 442.5 + 296 * i / n; return new THREE.Vector3(D.grilleX(u), 0, u); }), S = Array.from({ length: 19 }, (_, i) => { const a = (-90 + 10 * i) * A; return [-0.5 - 5 * Math.cos(a), 602.5 + 9 * Math.sin(a)]; }); B.both(sweep(S, P, { up: [0, 1, 0], caps: true }), 'pipe'); }
  for (const y of [589.6, 612.6]) strip(440, 742, y, y + 2.6, 5, 1.2, 1, 0.5, 'frost'); for (const [u0, u1] of [[438.5, 440.5], [742, 744.5]]) strip(u0, u1, 589.6, 615.2, 5, 0.8, 1, 0.5, 'frost');      // the clear case's own edges
  strip(436, 788, 585, 620, 12, 4, 5, -1.5, 'lens');
  for (const s of [1, -1]) for (const g of mark('HORSE', { size: 19, t: 0.5, e: 0.15, n: 1 })) B.add(drape(g, (a, b, o) => at(-7.2)(s * 762 + a, 593 + b, o)), 'print');
}

// ------------------------------------------------------------------------------------------------ bumper
/** Where the bumper's front stands: x at a place across the truck. */
export const bx = D.spline([[0, -790], [250, -787], [420, -777], [577, -754], [690, -731], [806, -702], [862, -660], [902, -568], [932, -468]]), noseX = (z) => bx(Math.abs(z));
const fold = (z) => 113 + 52 * D.smooth(318, 236, Math.abs(z));                  // the silver plate's crease: low at the sides, high in the middle
const silver = (u, v, o) => { const f = fold(u), below = D.hinge(f - v, 3), low = D.hinge(78 - v, 5); o[0] = noseX(u) + 16 + 0.36 * below + 0.5 * low + 0.55 * D.hinge(Math.abs(u) - 566, 3); o[1] = v; o[2] = u; return o; };
// the skid: s runs down and back from the plate's foot
const CHIN = [[-724, 92], [-708, 62], [-696, 26], [-672, -8], [-622, -33], [-530, -53], [-400, -80], [-226, -118], [-120, -126]], RUN = [0]; for (let i = 1; i < CHIN.length; i++) RUN.push(RUN[i - 1] + Math.hypot(CHIN[i][0] - CHIN[i - 1][0], CHIN[i][1] - CHIN[i - 1][1]));
const SK = D.spline(CHIN.map((p, i) => [RUN[i], p[0]])), SKY = D.spline(CHIN.map((p, i) => [RUN[i], p[1]])), FOOT = RUN[RUN.length - 1];
const rib = (z, s) => { const a = Math.abs(z), q = a / 112, t = Math.abs(q - Math.round(q)) * 2, w = D.smooth(318, 262, a) * D.smooth(18, 150, s); return 15 * w * D.smooth(0.86, 0.30, t) - 15 * Math.exp(-(((a - 394) / 46) ** 2) - ((s - 128) / 40) ** 2); };
const skid = (u, v, o) => { const s = -v, h = rib(u, s), x = SK(s), y = SKY(s), dx = SK(s + 1) - SK(s - 1), dy = SKY(s + 1) - SKY(s - 1), l = Math.hypot(dx, dy); o[0] = x + dy / l * h + (noseX(u) - noseX(0)) * D.lerp(1, 0, D.smooth(0, 220, s)) * 0.8; o[1] = y - dx / l * h; o[2] = u; return o; };

function buildBumper(B, T, note) {
  const path = Array.from({ length: 65 }, (_, i) => { const z = -931 + 1862 * i / 64; return new THREE.Vector3(noseX(z), 0, z); });
  B.add(sweep(roundPoly([[-2, 281, 5], [-3, 330, 12], [8, 345, 9], [62, 347, 6], [66, 281, 4]], 6, 4), path, { up: [0, 1, 0] }), 'trim');
  // top deck behind the bar, and dark behind everything
  B.add(sweep([[40, 326], [150, 332], [150, 300], [40, 300]], path.slice(3, 62), { up: [0, 1, 0] }), 'dark');
  B.add(roundBox(120, 260, 1100, 6, 1).translate(-590, 220, 0), 'dark'); B.add(roundBox(60, 110, 1300, 6, 1).translate(-640, 380, 0), 'dark');
  // ends with the fog lamp recess
  const end = (u, v, o) => { o[0] = noseX(u) + 3 + 0.24 * (281 - v); o[1] = v; o[2] = u; return o; }, back = (d) => (u, v, o) => { end(u, v, o); o[0] += d; o[2] -= d * 0.3; return o; };
  B.both(panel({ surf: end, outline: [[600, 137, 9], [760, 163, 0], [884, 190, 26], [922, 242, 16], [934, 283, 0], [854, 283, 0], [847, 240, 24], [814, 221, 18], [600, 186, 9]], ku: knots(590, 940, 26), kv: knots(130, 290, 30), gap: 0, roll: 7, flange: 50, back: true, corner: 0, note }), 'trim');
  B.both(drape(plate(dense([[600, 282], [600, 172], [824, 210], [856, 234], [856, 282]], 30), 3, { e: 1, corner: 0, n: 1 }), back(48)), 'dark');
  // two pods each side: a RAPTOR cover inside, a RIGID lamp outside [R] off a square close-up, 5.2 px to a mm
  for (const [u, lit] of [[667, 0], [775, 1]]) {
    const q = (w, h, r, bow = 0) => dense([[u - w, 248 - h, r], [u, 248 - h - bow, 60], [u + w, 248 - h, r], [u + w, 248 + h, r], [u, 248 + h + bow, 60], [u - w, 248 + h, r]].map(([x, y, k]) => [x, y + (x - u) * 0.04, k]), 24), lay = (g, d, m) => B.both(drape(g, back(d)), m);
    lay(plate(q(47, 29, 13, 3), 40, { e: 2.6, corner: 10, n: 3, holes: [q(39, 22, 11, 3)] }), 34, 'trim'); lay(plate(q(40, 24, 10, 3), 3, { e: 1, corner: 8, n: 1 }), 44, 'dark');
    if (lit) {
      lay(plate(q(34, 19.5, 9, 2), 26, { e: 2.6, corner: 8, n: 4, holes: [q(26.5, 13, 5, 1)] }), 22, 'trim'); lay(plate(q(28, 14, 5, 1), 3, { e: 1, corner: 4, n: 1 }), 12, 'lamp');
      for (let k = -12; k <= 12; k++) lay(plate(box(u + k * 2.1 - 0.95, u + k * 2.1 + 0.95, 235.5 + k * 0.08, 260.5 + k * 0.08), 3, { e: 0.9, corner: 0, n: 2 }), 10, k % 3 ? 'frost' : 'lamp'); lay(plate(q(27, 13.5, 5, 1), 2, { e: 1, corner: 4, n: 2 }), 4, 'lens');
      lay(plate([[u - 17, 259, 1], [u + 17, 259, 1], [u + 20, 266, 1], [u - 20, 266, 1]], 6, { e: 1, corner: 1 }), 0.5, 'gloss');
    } else {
      lay(plate(q(33, 19.5, 8, 2), 26, { e: 5, corner: 8, n: 4 }), 20, 'trim'); for (let k = -3; k <= 3; k++) for (const y of [228.6, 267.8]) lay(plate(circle(u + k * 7.2, y, 2.5, 12), 5, { e: 1.6, corner: 0, n: 2 }), -1.2, 'dark');
    }
  }
  for (const s of [1, -1]) { const on = (d, u0, v0) => (a, b, o) => { back(d)(s * a * 1 + u0, b + v0, o); o[2] *= s; return o; }; for (const g of mark('RAPTOR', { size: 5.9, t: 0.5, e: 0.12, n: 1 })) B.add(drape(g, on(-6.4, 666, 245.5), s), 'print'); B.add(drape(word('RIGID', { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], size: 5.2, rise: 1.1, sink: 0.6, mid: true, wide: 1.05, weight: 0.26, gap: 0.36, lean: 0.22 }), on(-6.2, 774, 260), s), 'white'); }
  // winglets below the ends: a sloped border round a flat field
  const wing = (u, v, o) => { const q = (190 - v) / 120; o[0] = noseX(u) + 34 + 26 * q; o[1] = v; o[2] = u - 14 * q; return o; }, W0 = [[597, 138, 6], [600, 100, 14], [626, 70, 18], [840, 90, 34], [876, 120, 30], [899, 189, 6]];
  B.both(panel({ surf: wing, outline: W0, ku: knots(590, 900, 30), kv: knots(60, 190, 30), gap: 0, roll: 6, flange: 60, back: true, corner: 0, note }), 'trim');
  B.both(panel({ surf: wing, outline: [[614, 142, 4], [634, 98, 12], [646, 90, 12], [826, 108, 24], [852, 130, 20], [872, 182, 4]], ku: knots(590, 900, 16), kv: knots(60, 190, 16), gap: 0, roll: 5, rollSteps: 3, flange: 9, lift: 5, corner: 0, note }), 'face');
  // the silver plate with the hook pockets
  const pocket = (s) => { const P = [[346, 268, 4], [346, 150, 6], [407, 134, 6], [468, 150, 6], [468, 268, 4]]; return s > 0 ? P : flipX(P); };
  const half = [[0, 77, 0], [540, 77, 10], [592, 96, 12], [600, 130, 4], [600, 279, 6], [238, 279, 4], [238, 172, 12], [0, 172, 0]];
  B.add(panel({ surf: silver, outline: mirrored(half), holes: [pocket(1), pocket(-1)], ku: knots(-602, 602, 26, [[-277, 42, 8], [277, 42, 8]]), kv: knots(75, 281, 26, [[113, 10, 4], [139, 18, 6], [165, 10, 4]]), gap: 0, roll: 5, flange: 40, back: true, corner: 0, note }), 'silver');
  const deep = (d) => (u, v, o) => { silver(u, v, o); o[0] = noseX(407) + d; return o; };
  for (const s of [1, -1]) {
    B.add(drape(plate(pocket(s).map(([x, y]) => [x + Math.sign(x - s * 407) * 6, y, 0]), 3, { e: 1, corner: 0, n: 1 }), deep(54)), 'dark'); B.add(drape(plate(pocket(s).map(([x, y]) => [s * 407 + (x - s * 407) * 0.87, 206 + (y - 206) * 0.88, 5]), 12, { e: 4, corner: 5, n: 3 }), deep(50)), 'silver');
    // the hook: a cast finger that comes out, forward and down, with an eye at its root
    const H = [[-706, 272, 4], [-772, 272, 24], [-812, 252, 30], [-820, 212, 30], [-808, 164, 30], [-776, 142, 18], [-706, 146, 4]], eye = Array.from({ length: 28 }, (_, i) => { const t = i / 14 * Math.PI; return [-780 + 13 * Math.cos(t), 212 + 25 * Math.sin(t), 0]; });
    T.add(plate(H, 34, { e: 9, corner: 6, n: 5, holes: [eye], back: true }).translate(0, 0, s * 398 - 17), 'cast'); { const g = mirrorZ(plate(H, 10, { e: 9, corner: 6, n: 5, holes: [eye] })); T.add(g.translate(0, 0, s * 398 - 17), 'cast'); }
    T.add(roundBox(26, 122, 74, 11, 4).translate(-716, 206, s * 402), 'cast');
  }
  for (const [u, v] of [[0, 142], [163, 142], [313, 134], [503, 134], [578, 146], [0, 92], [163, 92], [313, 90], [468, 90], [565, 98]]) for (const s of u ? [1, -1] : [1]) B.add(stand(bolt(8, 5, { sides: 14, socket: 3.6 }), silver, s * u, v), 'gloss');
  B.add(panel({ surf: skid, outline: [[-578, 0], [-592, -40, 20], [-586, -128, 50], [-520, -186, 40], [-430, -208, 40], [-384, -262, 40], [-374, -FOOT + 4, 10], [374, -FOOT + 4, 10], [384, -262, 40], [430, -208, 40], [520, -186, 40], [586, -128, 50], [592, -40, 20], [578, 0]], ku: knots(-594, 594, 17), kv: knots(-FOOT, 2, 40, [[-60, 30, 7], [-128, 40, 9]]), gap: 0, roll: 5, flange: 18, back: true, corner: 0, note }), 'silver');
  for (const [u, s] of [[330, 88], [168, 74], [255, 128], [56, 128], [460, 96]]) for (const m of [1, -1]) B.add(stand(bolt(7.5, 4.5, { sides: 14, socket: 3.4 }), skid, m * u, -s), 'silver'); for (const m of [1, -1]) B.add(stand(bolt(13, 11, { sides: 6 }), skid, m * 394, -128), 'steel');
  // the opening in the middle: slats, and the plain cover of the radar
  B.add(roundBox(6, 104, 190, 3, 2).translate(-712, 226, 0), 'trim'); for (let k = 0; k < 5; k++) B.add(roundBox(26, 4, 480, 1.6, 1).translate(-694, 186 + k * 21, 0), 'gloss');
  // parking sensors and bolts on the bar
  const bar = (u, v, o) => { o[0] = noseX(u) - 2.6; o[1] = v; o[2] = u; return o; };
  for (const u of [294, 806]) { B.both(stand(plate(circle(0, 0, 12.4, 36), 2.2, { e: 1.2, corner: 0, n: 2 }), bar, u, 311), 'trim'); B.both(stand(plate(circle(0, 0, 7.4, 32), 1.2, { e: 0.6, corner: 0, n: 1, holes: [circle(0, 0, 5.6, 28)] }), bar, u, 311, 1, 1.8), 'grey'); B.both(stand(plate(circle(0, 0, 5.6, 28), 0.9, { e: 0.5, corner: 0, n: 1 }), bar, u, 311, 1, 1.8), 'trim'); }
  for (const u of [390, 512]) { B.both(stand(bolt(6.5, 5, { sides: 14, socket: 3 }), bar, u, 312), 'gloss'); B.both(bolt(6.5, 7, { sides: 14, socket: 3 }).rotateX(-Math.PI / 2).translate(noseX(u) + 34, 345, u), 'gloss'); }
}
export function buildFront(M, { note = () => {} } = {}) { const B = new Bag(M, 'front', { ...NOSE('front-middle'), seen: (p) => p.x < 700 }), C = new Bag(M, 'bumper-front', NOSE('bumper-front-middle')), F = new Bag(M, 'grille', NOSE('grille-middle')); buildGrille(F, note); buildLamp(B); const T = new Bag(M, 'tow-hooks'); buildBumper(C, T, note); const G = B.done(), K = C.done(); K.add(T.done()); G.add(K, only(F.done(), nose)); return G; }     // bumper and grille are groups of their own, so that others can take their place
