// The body behind the doors, seen when they are off (or are tubes): one painted frame a side with the two doorways in it, the walls between it and the
// outer skin, the sill with its step pads, hinges, catches, plug and labels, and the black covers of the pillars.
// Read off a side picture of a Code Orange Raptor without doors and top (stage-3/reference/interior/doors-off), its door seams as the scale [P].
import { Bag, drape, dense } from '../bag.js';
import { plate, roundBox, tube, bend, bolt, twoFaced, geometry } from '../shapes.js';
import { roundPoly } from '../../watch3d/kit/geo.js';
import { panel, knots, step } from '../panel.js';
import * as D from './dims.js';
import { detail, fewer } from '../detail.js';

const fine = () => detail.k > 0.5, DEEP = 62;
/** The frame lies a door's thickness inside the skin, and comes out to it along the sill. */
const lie = (d = 0) => (u, v, o) => { o[0] = u; o[1] = v; o[2] = D.sideZ(Math.min(2640, u), Math.max(130, v)) - 8 - (DEEP - 8) * step(140, 224, v) + d; return o; };
const pane = (d = 0) => (u, v, o) => { o[0] = u; o[1] = v; o[2] = D.lerp(D.sideZ(Math.min(2640, u), v), D.glassZ(u, v), step(840, 900, v)) + d; return o; };
// the seam of each door, and the two doorways: [x, y, corner]
const FORE = [[712, 884], [697, 846], [684, 806], [677, 740], [674, 676], [676, 541], [682, 395], [691, 294], [707, 192], [726, 128]], AFT = [[2312, 128], [2329, 250], [2360, 350], [2414, 450], [2491, 550], [2546, 600], [2628, 650], [2663, 676], [2662, 770], [2656, 850], [2653, 884]];
const FRONT = [[1644, 884, 0], [1640, 800, 60], [1620, 560, 90], [1600, 462, 60], [1548, 345, 90], [1482, 244, 60], [1420, 226, 40], [850, 226, 90], [776, 300, 70], [772, 600, 60], [764, 740, 60], [776, 884, 0]], BACK = [[2490, 884, 0], [2486, 700, 60], [2472, 612, 60], [2424, 520, 60], [2322, 372, 60], [2258, 258, 40], [2214, 232, 40], [1932, 232, 60], [1856, 312, 60], [1853, 560, 60], [1863, 884, 0]];
/** A wall along a line on the frame: from `a` to `b` out of the frame's own depth. */
const wall = (L, a, b) => { const P = dense(L.map(([x, y]) => [x, y, 0]), fine() ? 40 : 90), end = P.findIndex(p => p[0] === L[L.length - 1][0] && p[1] === L[L.length - 1][1]); P.length = end + 1; const pos = [], idx = [], o = [0, 0, 0]; P.forEach(([x, y], i) => { a(x, y, o); pos.push(...o); b(x, y, o); pos.push(...o); if (i) { const q = 2 * i - 2; idx.push(q, q + 1, q + 3, q, q + 3, q + 2); } }); const g = geometry(pos, new Array(pos.length).fill(0), new Array(pos.length / 3 * 2).fill(0), idx); g.computeVertexNormals(); return twoFaced(g); };
const way = (L) => roundPoly(L.map(([x, y, r]) => [x, y, Math.max(0.01, r)]), 0.01, fewer(7, 3));

export function off(M, { note = () => {}, name = 'openings' } = {}) {
  const B = new Bag(M, name), low = detail.k < 0.4, say = (s) => note('openings: ' + s), on = (P, t, d, m, e = 2) => B.both(drape(plate(dense(P, 60), t, { e, corner: 0, n: fewer(2, 1), back: true }), lie(d)), m), up = (P, t, d, m, e = 3) => { const X = P.map(p => p[0]), Y = P.map(p => p[1]); B.both(panel({ surf: pane(d + t), outline: P, ku: knots(Math.min(...X) - 2, Math.max(...X) + 2, 70), kv: knots(Math.min(...Y) - 2, Math.max(...Y) + 2, 90, [[870, 60, 10]]), gap: 0, roll: e, flange: t + 6, rollSteps: fewer(3, 1), corner: 0, note: say }), m); };
  B.both(panel({ surf: lie(), outline: [[726, 128, 0], [2350, 128, 0], [2368, 250, 0], [2398, 350, 0], [2452, 450, 0], [2530, 550, 0], [2586, 600, 0], [2664, 650, 0], [2668, 884, 0], ...BACK, [1862, 884, 0], ...FRONT, ...FORE.slice(0, -1).map(([x, y]) => [x, y, 0])].filter((p, i, A) => !i || Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > 2), ku: knots(670, 2670, 60), kv: knots(124, 886, 50, [[180, 50, 9]]), gap: 0, roll: 3, flange: 8, rollSteps: fewer(3, 1), corner: 0, note: say }), 'paint');
  const skin = (e) => (u, v, o) => { o[0] = u + e; o[1] = v; o[2] = D.sideZ(Math.min(2640, u), Math.max(130, v)) - 9; return o; };      // begins behind the edge of the panel before it
  B.both(wall(FORE, skin(-12), lie(-2)), 'paint'); // behind the rear doors a painted flange first, level with the skin's own edge, then the wall
  { const deep = (e, d) => (x, y, q) => { skin(e)(x, y, q); q[2] -= d; return q; }; B.both(wall(AFT, deep(12, 1), deep(-26, 4)), 'paint'); B.both(wall(AFT, deep(-26, 4), (x, y, q) => lie(-2)(x - 30, y, q)), 'paint'); }
  // the rubber on the doorway's edge, and the trim that goes in from it
  for (const L of [FRONT, BACK]) { const P = way(L), o = [0, 0, 0], deep = (d) => (x, y, q) => { lie(0)(x, y, q); q[2] = Math.max(700, q[2] + d); return q; }; B.both(tube(P.filter((p, i) => i === 0 || i === P.length - 1 || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > (low ? 30 : 13)).map(([x, y]) => { lie(1)(x, y, o); return [...o]; }), 9, { n: low ? 3 : fewer(7, 5) }), 'rubber'); B.both(wall(P, lie(-3), deep(-118)), 'cabin'); }
  // the sill: a black pad to step on under each doorway
  for (const [a, b, y0, y1] of [[948, 1386, 150, 192], [1982, 2207, 158, 198]]) { on([[a, y0, 0], [b, y0, 0], [b - 14, y1, 0], [a + 14, y1, 0]], 5, 0, 'trim', 1.4); if (fine()) for (let y = y0 + 8; y < y1 - 4; y += 7) on([[a + 18, y, 0], [b - 18, y, 0], [b - 18, y + 3, 0], [a + 18, y + 3, 0]], 1.6, 4.6, 'coarse', 0.5); }
  if (low) B.least = 40;
  // hinges: the front doors' on the wall behind the fender, the rear doors' on the pillar between
  const o = [0, 0, 0];
  for (const y of [770, 262]) { const x = D.lerp(674, 694, step(500, 250, y)); lie()(x, y, o); const z = o[2]; B.both(roundBox(9, 66, 46, 3, 2).translate(x + 8, y, z + 30), 'paint'); for (const d of [-20, 20]) B.both(roundBox(38, 16, 26, 4, 1).translate(x + 24, y + d, z + 38), 'paint'); B.both(tube([[x + 38, y - 30, z + 42], [x + 38, y + 30, z + 42]], 8, { n: fewer(12, 7) }), 'zincbolt'); for (const d of [-18, 18]) B.both(bolt(7, 5, { socket: true }).rotateY(Math.PI / 2).translate(x + 12, y + d, z + 18), 'zincbolt'); }
  for (const [x, y] of [[1812, 772], [1800, 304]]) { on([[x - 44, y - 26, 0], [x + 36, y - 26, 0], [x + 36, y + 26, 0], [x - 44, y + 26, 0]], 7, 0, 'paint'); lie()(x, y, o); for (const d of [-15, 15]) B.both(roundBox(34, 14, 24, 4, 1).translate(x + 24, y + d, o[2] + 16), 'paint'); B.both(tube([[x + 34, y - 26, o[2] + 20], [x + 34, y + 26, o[2] + 20]], 7.5, { n: fewer(12, 7) }), 'zincbolt'); for (const [a, b] of [[-32, -14], [-32, 14], [-8, 0]]) B.both(bolt(6.5, 5, { socket: true }).translate(x + a, y + b, o[2] + 7), 'zincbolt'); }
  // on the front wall: the plug of the wires, and the pads that keep the wind out
  for (const [y, h] of [[633, 42], [525, 64], [377, 92], [168, 46]]) { const x = D.lerp(676, 712, step(420, 170, y)); lie()(x, y, o); B.both(roundBox(30, h, 44, 6, 2).translate(x + 14, y, o[2] + 30), y === 525 ? 'coarse' : 'rubber'); if (y === 525) B.both(roundBox(8, h - 16, 26, 5, 2).translate(x + 31, y, o[2] + 30), 'trim'); }
  on(way([[1781, 572, 15], [1813, 572, 15], [1813, 650, 15], [1781, 650, 15]]).map(p => [...p, 0]), 7, 0, 'trim'); on(way([[1788, 582, 8], [1806, 582, 8], [1806, 640, 8], [1788, 640, 8]]).map(p => [...p, 0]), 2, 7, 'coarse', 0.8);
  // catches: a plate with two bolts and a loop
  for (const [x, y] of [[1700, 614], [2560, 716]]) { on(way([[x - 20, y - 36, 14], [x + 16, y - 36, 14], [x + 20, y + 36, 14], [x - 16, y + 36, 14]]).map(p => [...p, 0]), 5, 0, 'chromed', 1.4); lie()(x, y, o); B.both(tube(bend([[x - 8, y - 11, o[2] + 3], [x - 8, y - 11, o[2] + 34], [x - 8, y + 11, o[2] + 34], [x - 8, y + 11, o[2] + 3]], 9, fewer(3, 2)), 5, { n: fewer(7, 5) }), 'chromed'); for (const d of [-26, 26]) B.both(bolt(7, 3, { socket: true }).translate(x + 1, y + d, o[2] + 5), 'zincbolt'); }
  // the labels: only their fields, their print is too small to read here
  if (fine()) for (const [x, y, w, h, a] of [[1692, 520, 34, 96, 0], [1664, 396, 34, 84, -0.35], [2556, 800, 26, 42, 0]]) { const c = Math.cos(a), s = Math.sin(a), at = (p) => p.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c, 0]), r = (u0, u1, v0, v1) => at([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); on(r(-w / 2, w / 2, -h / 2, h / 2), 0.6, 0.2, 'white', 0.1); for (let v = -h / 2 + 7, i = 0; v < h / 2 - 5; v += i % 5 === 4 ? 9 : 4, i++) on(r(-w / 2 + (a ? 10 : 4), w / 2 - (i * 7 % 5) * 3 - 4, v, v + 1.1), 0.3, 0.8, 'grey', 0.05); if (h === 84) on(r(-w / 2, -w / 2 + 8, -h / 2, h / 2), 0.3, 0.8, 'ochre', 0.05); }
  // black covers: on the pillar between the doors, on the one behind them, and at the foot of the windshield's
  up([[1650, 832, 0], [1870, 832, 0], [1862, 900, 0], [1874, 1346, 0], [1714, 1346, 0], [1672, 960, 0], [1664, 900, 0]], 22, -50, 'trim', 5); up([[1688, 912, 0], [1846, 912, 0], [1856, 1334, 0], [1730, 1334, 0], [1692, 970, 0]], 5, -26, 'coarse', 2);
  up([[2480, 832, 0], [2664, 832, 0], [2662, 940, 0], [2622, 1346, 0], [2474, 1346, 0], [2482, 960, 0]], 22, -54, 'trim', 5); for (const [x, y] of [[2616, 1262], [2624, 1150], [2634, 1030]]) { pane(-32)(x, y, o); B.both(bolt(9, 4, { socket: true }).translate(...o), 'iron2'); }
  up([[694, 836, 0], [780, 836, 0], [790, 900, 0], [724, 902, 0]], 20, -52, 'trim', 5);
  return B.done();
}
