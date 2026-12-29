// Rough Country's tube doors 10658: a bent frame, a rail with a kink, a leg and a brace, flat plates that close the gap to the body, and a plate with
// RC cut through it. Traced off Rough Country's side picture of a four-door Bronco (0.756 px to a mm, the door seams as the scale) [P]. The tubes are
// 48 mm there, thicker than the 1.25 in. of the listing. With the doors off the truck shows its sills, pillars and floor, which stand here too, plainly [E].
import { Bag, drape, dense, box } from '../../bag.js';
import { plate, tube, roundBox, twoFaced, geometry } from '../../shapes.js';
import { rc, wound, hex } from './hardware.js';
import * as D from '../dims.js';
import { fewer } from '../../detail.js';

const px = (X) => 1743 + (X / 0.97365 - 863) / 0.756, py = (Y) => 124 + (1009.6 - Y / 0.97365) / 0.756, R = 24;
const at = ([X, Y, r = 0]) => [Math.min(2652, px(X)), Math.min(884, py(Y)), r];
const skin = (d) => (u, v, o) => { o[0] = u; o[1] = v; o[2] = D.sideZ(Math.min(u, 2600), Math.max(130, v)) + d; return o; };
/** A pipe through traced points, held at the body's own curve. */
const pipe = (L, caps = true) => { const P = L.map(at), Q = []; P.forEach((p, i) => { Q.push(p); const q = P[i + 1]; if (q) { const n = Math.floor(Math.hypot(q[0] - p[0], q[1] - p[1]) / 260); for (let k = 1; k <= n; k++) Q.push([p[0] + (q[0] - p[0]) * k / (n + 1), p[1] + (q[1] - p[1]) * k / (n + 1)]); } }); return tube(Q.map(([x, y]) => [x, y, D.sideZ(x, Math.max(130, y)) - 15]), R, { r: 62, n: 16, steps: 7, caps, up: [0, 0, 1] }); };
export function build(M) {
  const B = new Bag(M, 'tubedoors'), sheet = (L, d = -30, t = 5, holes = []) => plate(dense(wound(L.map(at)), 60), t, { e: 1, corner: 0, n: 1, back: true, holes });
  // front door
  B.both(pipe([[153, 474], [153, 938], [664, 938], [797, 768], [797, 500]]), 'hammer'); B.both(pipe([[153, 496], [258, 496], [335, 530], [797, 530]]), 'hammer'); B.both(pipe([[160, 785], [352, 785], [432, 708], [588, 536]]), 'hammer'); B.both(pipe([[486, 672], [750, 822]]), 'hammer');
  B.both(drape(sheet([[52, 489], [140, 489], [140, 940], [176, 960], [176, 983], [96, 984], [62, 910], [48, 720], [47, 580]]), skin(-24)), 'hammer'); B.both(drape(sheet([[800, 513], [838, 513], [838, 984], [636, 984], [636, 952], [668, 940], [800, 770]]), skin(-24)), 'hammer');
  // rear door
  B.both(pipe([[930, 500], [930, 938], [1246, 938], [1306, 878], [1348, 768], [1503, 616], [1503, 498]]), 'hammer'); B.both(pipe([[930, 530], [1503, 530]]), 'hammer'); B.both(pipe([[938, 782], [1078, 782], [1140, 722], [1252, 538]]), 'hammer'); B.both(pipe([[1178, 672], [1346, 768]]), 'hammer');
  B.both(drape(sheet([[844, 513], [926, 513], [926, 930], [960, 950], [1240, 950], [1300, 890], [1352, 776], [1500, 626], [1500, 500], [1512, 500], [1512, 640], [1440, 724], [1380, 830], [1310, 984], [844, 984]]), skin(-24)), 'hammer');
  // the plates with the name: cut through, so each side has its own that reads
  for (const s of [1, -1]) for (const [L, c] of [[[[700, 540], [792, 540], [792, 776], [748, 812], [642, 744], [642, 622]], [714, 661]], [[[1392, 540], [1496, 540], [1496, 622], [1364, 750], [1318, 716], [1318, 650]], [1408, 622]]]) {
    const [cx, cy] = at(c), P = L.map(at), m = s > 0 ? P : P.map(([x, y, r]) => [-x, y, r]), surf = s > 0 ? skin(-17) : (u, v, o) => { skin(-17)(-u, v, o); o[2] = -o[2]; return o; };
    B.add(drape(plate(dense(wound(m), 60), 4, { e: 0.9, corner: 0, n: 1, back: true, holes: rc(s * cx, cy, 40) }), surf), 'hammer');
  }
  for (const [x, y] of [[59, 520], [59, 600], [70, 900], [858, 545], [858, 700], [858, 940]]) B.both(drape(hex(6.5).translate(...at([x + 8, y]).slice(0, 2), 0), skin(-19)), 'satin');

  // ---- the body round the openings, plainly: painted returns, the black pillar trims, sills, floor and seat bases
  const run = (L, d0, d1, m, y0 = 0) => { const pos = [], idx = []; L.forEach(([x, y], i) => { const z = (y > 884 ? D.glassZ(x, y) : D.sideZ(Math.min(2600, x), Math.max(130, y))) - 16; pos.push(x, y + y0, z - d0, x, y + y0, z - d1); if (i) { const q = 2 * i - 2; idx.push(q, q + 1, q + 3, q, q + 3, q + 2); } }); const g = geometry(pos, new Array(pos.length).fill(0), new Array(pos.length / 3 * 2).fill(0), idx); g.computeVertexNormals(); B.both(twoFaced(g), m); };
  const F = [[716, 884], [700, 846], [690, 740], [688, 560], [696, 330], [722, 190], [772, 142], [1652, 142], [1698, 190], [1700, 500], [1712, 884]], Q = [[1806, 884], [1794, 500], [1794, 190], [1836, 142], [2268, 142], [2316, 176], [2388, 330], [2480, 470], [2584, 610], [2606, 740], [2600, 884]];
  for (const L of [F, Q]) { const S = []; L.forEach((p, i) => { S.push(p); const q = L[i + 1]; if (q) S.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]); }); run(S, 22, 122, 'paint'); }
  B.both(drape(plate(dense([[1700, 132, 0], [1794, 132, 0], [1794, 520, 0], [1806, 884, 0], [1712, 884, 0], [1700, 520, 0]], 60), 3, { e: 0.8, corner: 0, n: 1 }), skin(-46)), 'paint');
  const glass = (d) => (u, v, o) => { o[0] = u; o[1] = v; o[2] = D.glassZ(u, v) + d; return o; }, trim = (P, d, t, m, e = 3) => B.both(drape(plate(dense(P, 70), t, { e, corner: 0, n: 2, back: true }), glass(d)), m);
  trim([[1660, 862, 6], [1842, 862, 6], [1822, 960, 8], [1812, 1346, 4], [1700, 1346, 4], [1684, 960, 8]], -46, 34, 'coarse', 6); trim([[1694, 936, 10], [1812, 936, 10], [1802, 1336, 6], [1710, 1336, 6]], -14, 8, 'trim', 3);
  trim([[2478, 880, 8], [2566, 928, 8], [2562, 1346, 4], [2500, 1346, 10], [2496, 1000, 40]], -46, 34, 'coarse', 6); trim([[1066, 1320, 4], [2560, 1320, 4], [2560, 1346, 4], [1082, 1346, 4]], -40, 22, 'rubber', 4); trim([[762, 884, 4], [800, 884, 4], [1104, 1324, 4], [1076, 1340, 4]], -36, 20, 'rubber', 4);
  // floor, scuff plates, the wall in front of the feet, what the seats stand on
  B.add(roundBox(1900, 10, 1500, 3, 1).translate(1640, 124, 0), 'lined'); B.both(roundBox(900, 8, 76, 3, 2).translate(1212, 141, 790), 'trim'); B.both(roundBox(440, 8, 76, 3, 2).translate(2052, 141, 790), 'trim'); for (const z of [774, 790, 806]) B.both(roundBox(820, 3, 5, 1, 1).translate(1212, 146, z), 'coarse');
  B.add(roundBox(16, 720, 1500, 4, 1).translate(676, 490, 0), 'lined'); B.add(roundBox(260, 12, 1480, 4, 1).rotateZ(-0.9).translate(760, 210, 0), 'lined'); B.both(roundBox(420, 130, 420, 24, 3).translate(1270, 186, 375), 'seat'); B.both(roundBox(470, 7, 60, 2, 1).translate(1290, 246, 560), 'trim');
  B.add(roundBox(430, 170, 1360, 30, 3).translate(2130, 206, 0), 'seat'); B.add(roundBox(12, 420, 1480, 4, 1).rotateZ(-0.25).translate(2420, 330, 0), 'lined');
  void box; void fewer; return B.done();
}
