// KMC KM235 Grenade Crawl Beadlock, 17 x 8.5 in., six lugs at 135 mm. Read off KMC's own picture of the six-lug wheel (1.65 px to a mm, 23.5 degrees
// aslant) and square-on pictures of the five-lug one: a flat face 49 mm behind the ring, with eight house-shaped windows and eight triangles;
// a ring with 24 bolts and a pocket between each two; a cap with its own plate round the nuts. The axle is along z, z out of the truck.
import * as THREE from '../../../watch3d/vendor/three.module.js';
import { plate, merge, bolt } from '../../shapes.js';
import { lathe, roundPoly } from '../../../watch3d/kit/geo.js';
import { facing, circle } from '../../bag.js';
import { detail, fewer } from '../../detail.js';
import { many, PLACES } from '../wheels.js';

const FRONT = 118, FACE = 69, polar = (r, a) => [r * Math.sin(a * Math.PI / 180), r * Math.cos(a * Math.PI / 180)], turn = (P, a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return P.map(([x, y, r]) => [x * c + y * s, y * c - x * s, r]); }, segs = (n) => ({ segs: fewer(n, 16) });
const HOUSE = [[-22, 184.5, 6], [22, 184.5, 6], [28, 139, 11], [6, 117.5, 5], [-6, 117.5, 5], [-28, 139, 11]], TENT = [[-30, 178.5, 7], [0, 181.5, 60], [30, 178.5, 7], [0, 130, 7]];
const grow = (P, k) => { const c = [0, 1].map(i => P.reduce((s, p) => s + p[i], 0) / P.length); return P.map(([x, y, r]) => { const l = Math.hypot(x - c[0], y - c[1]); return [c[0] + (x - c[0]) * (l + k) / l, c[1] + (y - c[1]) * (l + k) / l, r + k * 0.6]; }); };
const cut = (P) => roundPoly(P, 5, fewer(4, 1)).map(p => [p[0], p[1], 0]);
/** The letters K, M and C as KMC draws them: one stroke, square shoulders, the M and C open below and at the side. Height 1, foot at 0. */
const K = [[[0, 0], [0.2, 0], [0.2, 0.37], [0.36, 0.37], [0.66, 0], [0.92, 0], [0.55, 0.47], [0.9, 1], [0.64, 1], [0.36, 0.57], [0.2, 0.57], [0.2, 1], [0, 1]], [[1.12, 0], [1.33, 0], [1.33, 0.8], [1.62, 0.8], [1.62, 0.3], [1.82, 0.3], [1.82, 0.8], [2.02, 0.8], [2.12, 0.7], [2.12, 0], [2.33, 0], [2.33, 0.8], [2.13, 1], [1.12, 1]], [[2.72, 0], [3.5, 0], [3.5, 0.33], [3.3, 0.33], [3.3, 0.2], [2.8, 0.2], [2.75, 0.26], [2.75, 0.74], [2.8, 0.8], [3.3, 0.8], [3.3, 0.68], [3.5, 0.68], [3.5, 1], [2.72, 1], [2.54, 0.8], [2.54, 0.2]]];
const kmc = (h, t, e = 0.3, wide = 1.12) => K.map(L => plate(L.map(([x, y]) => [(x - 1.75) * h * wide, (y - 0.5) * h, h * 0.03]), t, { e, corner: 0.3, n: 1, steps: 1 }));

function face() {
  const holes = [circle(0, 0, 105, 96)], L = []; for (let k = 0; k < 8; k++) { holes.push(cut(turn(HOUSE, 45 * k))); holes.push(cut(turn(TENT, 45 * k + 22.5))); }
  L.push(plate(circle(0, 0, 200, 144), 30, { e: 3, corner: 0, n: fewer(3, 1), holes, back: true }).translate(0, 0, FACE - 30));
  // the bowl the cap sits in, and the long curve from the face up to the ring
  L.push(facing(lathe([[[109.6, FACE - 3], [108.8, FACE + 0.5], [106, FACE - 1], [97, FACE - 10], [86, FACE - 20], [78, FACE - 24], [44, FACE - 24]]], segs(96)), -200, 0));
  L.push(facing(lathe([[[189.6, FACE - 2], [191.4, FACE + 0.6], [195, FACE + 6], [198.5, FACE + 18], [199.5, FRONT - 14]]], segs(96)), 90, 400));
  L.push(facing(lathe([[[193, FACE - 4], [200, FACE + 10], [206, FRONT - 20], [232, FRONT - 14]]], segs(72)), 40, 0));
  // barrel behind, with its two humps and the lip
  L.push(facing(lathe([[[236, -118], [234, -106], [216, -101], [206, -92], [201, -70], [190, -52], [190, FACE - 30]]], segs(72)), 0, 400), facing(lathe([[[244, -106], [246, -112], [243, -118], [236, -118]]], segs(72)), -100, 236));
  return merge(L);
}
function ring() {
  const L = [], holes = [circle(0, 0, 198, 96)], pockets = []; for (let i = 0; i < 24; i++) { holes.push(circle(...polar(214, 7.5 + 15 * i), 10.8, 18)); if (i % 12) { const P = [[-9.2, 221.5, 4], [9.2, 221.5, 4], [7.6, 212, 0], [9.2, 203.6, 4], [-9.2, 203.6, 4], [-7.6, 212, 0]]; holes.push(cut(turn(P, 15 * i))); pockets.push(P.map(p => p) && turn(grow(P, 1.5), 15 * i)); } }
  L.push(plate(circle(0, 0, 234, 144), 16, { e: 1.3, corner: 0, n: fewer(2, 1), holes }).translate(0, 0, FRONT - 16));
  L.push(facing(lathe([[[233, FRONT - 0.2], [237.5, FRONT - 1.6], [240.5, FRONT - 5], [241, FRONT - 14], [238, FRONT - 20], [226, FRONT - 20]]], segs(144)), FRONT - 14, 220), facing(lathe([[[198.4, FRONT - 0.6], [197.4, FRONT - 3], [197.4, FRONT - 20]]], segs(96)), 90, 400));
  const floor = (P, z) => plate(cut(P), 2, { e: 0.6, corner: 0, n: 1 }).translate(0, 0, z);
  // the pockets are scooped: deepest at the inner side
  for (const P of pockets) { const g = floor(P, FRONT - 8.5), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + (Math.hypot(p.getX(i), p.getY(i)) - 204) * 0.26); g.computeVertexNormals(); L.push(g); }
  for (let i = 0; i < 24; i++) L.push(plate(circle(...polar(214, 7.5 + 15 * i), 12.4, 12), 1, { e: 0.3, corner: 0, n: 1 }).translate(0, 0, FRONT - 10));
  return merge(L);
}
const bolts = () => { const L = []; for (let i = 0; i < 24; i++) { const [x, y] = polar(214, 7.5 + 15 * i); L.push(plate(circle(0, 0, 10.4, 16), 1.6, { e: 0.5, corner: 0, n: 1 }).translate(x, y, FRONT - 9), plate(Array.from({ length: 6 }, (_, j) => [...polar(9.2, 60 * j + 11 * i), 0.8]), 7, { e: 1, corner: 0, n: 1, steps: 1 }).translate(x, y, FRONT - 7.6)); if (detail.k >= 1) for (let j = 0; j < 6; j++) L.push(plate(turn([[-0.45, 3.2, 0], [0.45, 3.2, 0], [0.45, 6.4, 0], [-0.45, 6.4, 0]], 60 * j + 11 * i + 30), 0.35, { e: 0.15, corner: 0, n: 1 }).translate(x, y, FRONT - 0.7)); } return merge(L); };
function cap() {
  const holes = [circle(0, 0, 50, 64)], z = FACE - 22; for (let k = 0; k < 6; k++) holes.push(circle(...polar(67.5, 30 + 60 * k), 17.5, 32));
  // the plate is scalloped round the nuts: its outer edge runs between them
  const plateOut = circle(0, 0, 74, 96), base = plate(plateOut, 9, { e: 1.4, corner: 0, n: 2, holes: [holes[0]] }).translate(0, 0, z), L = [base]; void holes;
  L.push(facing(lathe([[[54, z + 6], [53.6, z + 16], [51, z + 24], [47.4, z + 27.4], [45.4, z + 27], [44.6, z + 23]]], segs(72)), z + 10, 40), facing(lathe([[[44.8, z + 25], [44, z + 21.4], [0, z + 21.4]]], segs(64)), -300, 0));
  for (let k = 0; k < 5; k++) { const [x, y] = polar(62, [0, 60, 120, 240, 300][k]); L.push(plate(circle(x, y, 6.6, 20), 1.6, { e: 0.5, corner: 0, n: 1 }).translate(0, 0, z + 8.6), bolt(4.8, 2.6, { sides: 12, socket: 2.1 }).translate(x, y, z + 9.6)); }
  for (const g of kmc(6.2, 0.9)) L.push(g.translate(0, -62, z + 8.8));
  return merge(L);
}
/** The disc's two dark fields above and below the name, and the small names on the ring. */
const fields = () => { const z = FACE - 0.8, arc = (s) => { const L = []; for (let i = 0; i <= 14; i++) { const a = Math.asin(20.6 / 43.4), t = a + (Math.PI - 2 * a) * i / 14; L.push([43.4 * Math.cos(t), s * 43.4 * Math.sin(t), 0]); } return s > 0 ? L : L.reverse(); }; return merge([...[1, -1].map(s => plate(arc(s), 0.9, { e: 0.35, corner: 0, n: 1 }).translate(0, 0, z + 0.2)), ...[0, Math.PI].flatMap(a => kmc(7.4, 0.3, 0.1).map(g => g.translate(0, 213.5, FRONT - 0.05).rotateZ(a)))]); };
const nut = () => { const L = []; for (let k = 0; k < 6; k++) { const [x, y] = polar(67.5, 30 + 60 * k), z = FACE - 16; L.push(facing(lathe([[[17.4, z], [17.4, z + 2.4], [15, z + 5], [12, z + 5.6]]], segs(24)), 0, 0).translate(x, y, 0), plate(Array.from({ length: 6 }, (_, j) => [...polar(12.6, 60 * j), 1]), 17, { e: 1.6, corner: 1, n: 2, steps: 1 }).translate(x, y, z + 3), facing(lathe([[[10.6, z + 17], [10.4, z + 21], [8.6, z + 25], [5, z + 27.4], [0, z + 28.2]]], segs(20)), 0, 0).translate(x, y, 0)); } return merge(L); };
const wells = () => { const L = []; for (let k = 0; k < 6; k++) { const [x, y] = polar(67.5, 30 + 60 * k); L.push(facing(lathe([[[19.4, FACE - 13], [18.8, FACE - 12.4], [17.8, FACE - 14], [17.4, FACE - 22]]], segs(28)), FACE - 17, 26).translate(x, y, 0)); } return merge(L); };

export function build(M) {
  const G = new THREE.Group(), all = [...PLACES.road, PLACES.spare], put = (n, g, m) => many(G, n, g, m, all);
  const f = put('face', face(), M.satinblack); put('ring', ring(), M.machined); put('ring-bolts', bolts(), M.zinc);
  const c = put('cap', merge([cap(), wells()]), M.satinblack); put('nuts', nut(), M.chrome); put('fields', fields(), M.gloss); const w = put('name', merge(kmc(17, 1.4, 0.4)).translate(0, 0, FACE - 0.6), M.machined);
  G.userData.finish = (kind) => { const m = kind === 'machined'; f.material = m ? M.machined : M.satinblack; c.material = m ? M.machined : M.satinblack; w.material = m ? M.gloss : M.machined; };
  return G;
}
