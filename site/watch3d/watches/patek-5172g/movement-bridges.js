// What stands still in the calibre: the main plate with its pearling, every bridge and cock, their screws, pins, jewels, engraving and the Patek Philippe Seal.
// Outlines are points read off the maker's straight picture of the bare calibre, ruled in millimetres at each part's own height (tools/grid.py), in the frame of
// movement-data.js; where a part runs on unseen under another it is closed as simply as it can be [E]. The four clamps that hold the calibre in its case are the
// ones of the maker's picture of the cased 5172G.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { H, AXES, SERIAL } from './movement-data.js';
import { Bag, smooth, slab, circle, screw, pin, jewel, engrave, arcPts, at, domed, centred } from './movement-parts.js';
import { words, round, roundFoot, bend } from './movement-letters.js';

const RIM = 14.8, SINK = 0.15;                                  // the plate's radius; how wide a countersink's polished ring is
const hole = (c, r) => circle(c, r + 0.025, Math.max(24, Math.round(r * 64)));
const rev = (l) => l.slice().reverse();
const sharp = (p) => [p[0], p[1], 1];
/** An arc about the middle whose two ends are sharp corners. */
const rimArc = (r, from, to) => arcPts([0, 0], r, from, to, 0.35).map((p, i, l) => (i === 0 || i === l.length - 1 ? sharp(p) : p));

export async function buildBridges({ S }) {
  const group = new THREE.Group(), low = new Bag(), up = new Bag();

  // --- the main plate: pearled floor, the ring round it with its gilt recesses, raised decks
  slab(low, circle([0, 0], RIM - 0.4, 160), { h: [0.6, H.floor], bevel: 0.02, top: S.perlage, edge: S.bevel });
  const pits = [[6.7, 22], [-31.7, -19.5], [-77, -67.7], [-87.6, -81.8], [-110.8, -102], [-142.2, -135.5], [-167.2, -157.7]].sort((a, b) => a[0] - b[0]);
  const wall = [[14.8, 0], [14.8, H.rim[1] - 0.18], [14.62, H.rim[1]], [14.41, H.rim[1]], [14.33, H.rim[1] - 0.08], [14.33, H.floor - 0.1]];
  pits.forEach((p, i) => { const q = pits[(i + 1) % pits.length], to = q[0] + (i === pits.length - 1 ? 360 : 0); low.add(S.bevel, lathe([wall], { segs: Math.max(6, Math.round((to - p[1]) / 2)), phi0: p[1] * Math.PI / 180, phiLen: (to - p[1]) * Math.PI / 180 })); });
  for (const [a, b] of pits) low.add(S.pit, lathe([[[14.72, 0], [14.72, 1.9], [14.2, 1.9]]], { segs: 16, phi0: (a - 1) * Math.PI / 180, phiLen: (b - a + 2) * Math.PI / 180 }));
  low.add(S.rim, centred(lathe([[[14.4, 2.5], [14.0, 2.5]]], { segs: 160 }), [0, 0]));
  slab(low, smooth([...rimArc(14.3, 38, 160), [-11.5, 4.5], [-8, 5], [0, 5.4], [6, 7.5]]), { h: [H.floor, H.deck], bevel: 0.06, top: S.perlage, edge: S.bevel });
  slab(low, smooth([...rimArc(14.3, -17.5, 43), [8.6, 8.6], [9, 3], [9.4, -3.2]]), { h: [H.floor, 2.95], bevel: 0.08, top: S.perlage, edge: S.bevel });
  slab(low, smooth([...rimArc(14.3, 171, 190), [-11.25, -2.4], [-11.0, -1.3], [-10.7, 0.3], [-11.5, 1.4]]), { h: [H.floor, H.deck], bevel: 0.06, top: S.perlage, edge: S.bevel });
  // under the balance: three pearled fields parted by two milled channels, and at its right the foot that takes the lower clamp
  const FIELD = [H.floor, H.floor + 0.3], field = (pts) => slab(low, smooth(pts), { h: FIELD, bevel: 0.05, top: S.perlage, edge: S.bevel });
  field([[-3.07, -14.0, 1], [-3.2, -12.3], [-3.2, -11.6], [-2.8, -10.8], [-2.2, -10.4], [-0.6, -10.4, 1], [-0.16, -12.3], [0, -14.2, 1]]);
  field([[-3.62, -13.85, 1], [-3.78, -12.2], [-3.87, -10.9], [-3.95, -10.15, 1], [-4.5, -9.4, 1], [-5.6, -9.6], [-6.1, -10.9], [-6.3, -12.7, 1]]);
  field([[0.52, -14.2, 1], [0.36, -12.3], [0.2, -10.5, 1], [1.7, -10.6], [3.0, -11.6], [4.2, -13.3, 1], [2.6, -13.9]]);
  slab(low, smooth([[1.08, -14.15, 1], [1.02, -13.2], [1.15, -12.45], [1.85, -11.65, 1], [4.0, -12.6], [4.7, -13.4, 1], [2.9, -14.0, 1]]), { h: [H.floor, 1.95], bevel: 0.1, holes: [], top: S.steel(17), edge: S.bevel });
  // the gilt corner where the lower pusher's lever turns, and the grained block below it
  slab(low, smooth([[11.3, -5.2], [12.0, -4.5], [13.65, -4.6, 1], [13.95, -5.0], [12.5, -7.3, 1], [11.4, -7.0], [11.1, -6.2]]), { h: [H.floor, 1.95], bevel: 0.05, top: S.pit, edge: S.pit });
  slab(low, smooth([[7.0, -8.6, 1], [7.2, -7.0], [8.8, -6.2], [10.7, -6.3], [11.2, -6.9], [12.05, -7.55, 1], ...rev(rimArc(14.2, -41.6, -32.6)), [8.6, -9.4]]), { h: [H.floor, 2.9], bevel: 0.1, holes: [hole([10.5, -8.4], 0.26)], holeBevel: 0.08, top: S.steel(113), edge: S.bevel });
  low.add(S.dark, (() => { const g = new THREE.CircleGeometry(0.3, 24); g.translate(10.5, -8.4, 2.2); return g; })());

  // --- the striped lower bridges. Cut round the big second wheel (it turns in their plane) and round the column wheel; a bay at the left takes a clamp
  const LOW = H.low;
  const bay = [[-13.5, 4.38, 1], [-12.7, 4.1], [-12.1, 4.02], [-11.72, 4.3], [-11.46, 4.61], [-11.4, 5.23], [-11.72, 5.71], [-12.13, 5.94], [-12.76, 6.2, 1]];
  const lower = [
    [-14.05, 2.36, 1], ...bay, ...rev(arcPts([0, 0], 14.12, 144.5, 152, 0.5)).slice(1), [-11.0, 8.85, 1], [-9.6, 9.9], [-7.6, 10.55], [-5.4, 10.6], [-4.0, 10.0], [-3.62, 9.2], [-3.68, 8.2], [-3.45, 7.0], [-2.95, 6.15], [-1.6, 5.62], [0, 5.5], [1.5, 5.8], [2.6, 6.7], [3.0, 8.0], [3.3, 9.0], [4.6, 9.6],
    [6.8, 9.5], [8.9, 8.2], [10.4, 6], [11.4, 3.6], [11.75, 1.5], [11.7, -1], [11.6, -3.4], [11.1, -4.5], [9.8, -4.6], [8.7, -5.0], [8.6, -6.2], [9.3, -7.2], [10.35, -7.75, 1], [10.35, -8.15, 1], [7.1, -7.8, 1], [7.0, -7.0], [6.75, -5.9], [6.4, -4.7], [5.9, -3.6], [5.1, -2.4],
    ...arcPts([0, 0], 4.66, -19.5, 194, 0.3).map((p, i, l) => (i === 0 || i === l.length - 1 ? sharp(p) : p)),
    [-5.4, -1.95], [-7, -1.75], [-8.5, -1.25], [-9.99, -0.67], [-10.76, -0.41], [-11.84, 0.05], [-12.56, 0.48], [-13.07, 1.12], [-13.76, 1.92]];
  // its feet, clear of the third and fourth wheels that turn under it
  const cutAt = lower.findIndex((p) => p[0] === 5.1 && p[1] === -2.4);
  slab(low, smooth([[-14.05, 2.36, 1], ...lower.slice(1, cutAt + 1), ...arcPts([0, 0], 4.66, -19.5, 95, 0.3).map((p, i, l) => (i === 0 || i === l.length - 1 ? sharp(p) : p)), [-2, 4.3], [-5, 3.8], [-8.6, 3.4], [-10.4, 1.4], [-11.2, 0.1], [-12.56, 0.48], [-13.07, 1.12], [-13.76, 1.92]], 0.25), { h: [1.6, LOW[0] + 0.05], bevel: 0, top: S.bevel, edge: S.bevel });
  const big = [-12.62, 2.71], ruby = [-8.02, 1.64];
  slab(low, smooth(lower, 0.16), { holes: [hole(big, 0.7), hole(ruby, 0.62), hole([5.15, 2.5], 0.4), hole([6.95, 6.2], 0.4)], h: LOW, holeBevel: SINK, top: S.stripes, edge: S.bevel });
  screw(low, S, big, 0.7, LOW[1] - 0.01, 113); jewel(low, S, ruby, 0.62, LOW[1] - 0.06); jewel(low, S, [5.15, 2.5], 0.4, LOW[1] - 0.05); pin(low, S, [6.95, 6.2], 0.24, LOW[1] - 0.1); pin(low, S, [7.75, 5.75], 0.2, LOW[1] + 0.02);
  domed(slab(low, circle([4.75, 8.2], 0.88, 48), { h: [LOW[1], LOW[1] + 0.25], bevel: 0.07, top: S.cap, edge: S.bevel }).top, [4.75, 8.2], 0.88, 0.12);
  // the arm that reaches over the second wheel to the middle; the third wheel's jewel sits in it
  slab(low, smooth([[-6.6, -1.5], [-5.6, -2.15], [-4.57, -2.07], [-3.5, -1.88], [-2.6, -1.86], [-1.3, -1.7], [0.4, -1.75], [1.6, -0.9], [1.75, 0.4], [0.9, 1.4], [-0.8, 1.45], [-2.2, 1.36], [-3.43, 1.33], [-4.8, 1.5], [-6.3, 1.2], [-7, 0]]), { holes: [hole(AXES.third, 0.68), hole([-2.1, -0.25], 0.36)], holeBevel: 0.08, h: [3.65, 4.0], bevel: 0.1, top: S.steel(95), edge: S.bevel });
  jewel(low, S, AXES.third, 0.48, 3.97, { chaton: 0.18 }); pin(low, S, [-2.1, -0.25], 0.3, 3.9);

  // --- lower left: the escape wheel's bridge
  const escape = smooth([[-11.42, -8.56, 1], [-11.33, -8.25], [-11.06, -7.78], [-10.67, -7.22], [-10.22, -6.72], [-9.72, -6.33], [-9.0, -5.85], [-8.2, -5.35], [-7.3, -5.02], [-6.4, -4.98], [-5.95, -5.25], [-5.74, -5.8], [-5.74, -6.35], [-5.94, -6.86], [-6.25, -7.25], [-6.7, -7.53], [-6.94, -7.78], [-7.0, -8.22], [-6.94, -9.17], [-6.78, -9.89], [-6.44, -10.61], [-6.11, -11.28], [-5.97, -11.78], [-5.97, -12.44], [-6.06, -12.93, 1], ...rev(rimArc(14.28, 217, 244.5)).slice(1, -1)]);
  slab(low, escape, { holes: [hole([-8.61, -9.61], 0.7), hole(AXES.escape, 0.68)], h: H.bridgeEscape, bevel: 0.11, holeBevel: SINK, top: S.stripes, edge: S.bevel });
  screw(low, S, [-8.61, -9.61], 0.7, 3.3, 78); jewel(low, S, AXES.escape, 0.52, 3.27, { chaton: 0.18 });
  slab(low, smooth([[-11.42, -8.56, 1], [-10.9, -7.7], [-10.0, -7.3], [-9.0, -8.1], [-8.3, -9.0], [-7.0, -9.3], [-6.78, -9.89], [-6.44, -10.61], [-6.11, -11.28], [-5.97, -11.78], [-5.97, -12.44], [-6.06, -12.93, 1], ...rev(rimArc(14.28, 217, 244.5)).slice(1, -1)], 0.25), { h: [H.floor, 2.15], bevel: 0, top: S.bevel, edge: S.bevel });
  for (const [c, q] of [[[-4.32, -5.73], 0.77], [[-5.34, -8.19], 0.6]]) { const g = new THREE.CircleGeometry(q, 40); g.translate(c[0], c[1], H.floor + 0.012); low.add(S.pit, g); }   // the gilt pits under the rubies of the pallets

  // --- the pallets' bridge, low under the balance
  slab(low, smooth([[-4.92, -7.0], [-4.62, -6.65], [-4.1, -6.52], [-3.5, -6.6], [-3.0, -6.45], [-2.4, -6.7], [-2.1, -8], [-2.5, -9.4], [-3.3, -10.0], [-3.95, -9.9], [-4.12, -9.2], [-4.15, -8.5], [-4.5, -8.05], [-4.9, -7.65]]), { holes: [hole(AXES.pallet, 0.38)], holeBevel: 0.09, h: [H.pallet[0], H.pallet[1]], bevel: 0.1, top: S.steel(95), edge: S.bevel });
  jewel(low, S, AXES.pallet, 0.38, H.pallet[1] - 0.02);

  // --- the gilt cock with three pins
  slab(low, smooth([[6.95, -4.8, 1], [7.45, -4.75], [7.9, -4.6, 1], [8.05, -4.93], [8.45, -5.22, 1], [8.4, -5.88], [8.58, -6.62], [8.95, -7.12], [9.58, -7.5], [10.6, -7.66, 1], [10.6, -8.12, 1], [7.65, -7.78, 1]]), { h: [LOW[1], 4.25], bevel: 0.1, top: S.giltFlat(130), edge: S.giltEdge, holes: [hole([7.6, -5.28], 0.18), hole([7.88, -6.32], 0.18), hole([8.05, -7.4], 0.18)], holeBevel: 0.05 });
  for (const c of [[7.6, -5.28], [7.88, -6.32], [8.05, -7.4]]) pin(low, S, c, 0.18, 4.25);

  // --- clamps: blasted steel, as on the cased watch
  const tab = (c, w, dir, far) => { const [x, y] = [Math.cos(dir * Math.PI / 180), Math.sin(dir * Math.PI / 180)], n = [-y, x]; return [...arcPts(c, w, dir + 90, dir + 270), [c[0] + x * far - n[0] * w * 1.08, c[1] + y * far - n[1] * w * 1.08], [c[0] + x * far + n[0] * w * 1.08, c[1] + y * far + n[1] * w * 1.08]]; };
  slab(low, tab([-2.28, 12.75], 0.95, 98, 1.45), { h: [H.deck, 2.85], bevel: 0.14, top: S.steel(95), edge: S.bevel }); slab(low, tab([-2.28, 12.88], 0.6, 98, 1.75), { h: [2.7, 3.12], bevel: 0.05, top: S.blast, edge: S.blast });
  domed(slab(low, circle([2.05, -13.05], 0.72, 48), { h: [1.9, 1.99], bevel: 0.04, top: S.cap, edge: S.bevel }).top, [2.05, -13.05], 0.72, 0.12); slab(low, tab([2.1, -13.3], 0.58, -82, 1.3), { h: [1.95, 2.35], bevel: 0.05, top: S.blast, edge: S.blast });
  slab(low, [...bay.map((p) => [p[0] * 1.004, p[1]]), [-13.2, 6.1], [-14.1, 4.4]], { h: [2.0, 2.75], bevel: 0.05, top: S.blast, edge: S.blast, holes: [hole([-12.3, 5.0], 0.6)], holeBevel: 0.05 }); screw(low, S, [-12.3, 5.0], 0.6, 3.05, 8);
  slab(low, smooth([[10.55, -7.0], [11.3, -6.95], [12.0, -7.5, 1], [12.2, -7.9], [11.2, -9.0, 1], [10.75, -8.4], [10.45, -7.7]]), { h: [2.85, 3.05], bevel: 0.05, top: S.blast, edge: S.blast }); screw(low, S, [11.1, -7.6], 0.62, 3.4, 14, { deep: 0.36 });

  // --- PATEK PHILIPPE
  const notch = [[4.37, 9.19, 1], [4.37, 9.5], ...rev(arcPts([4.95, 9.87], 0.58, 0, 180, 0.14)), [5.53, 9.5], [5.53, 9.12, 1]];
  const pp = smooth([...rimArc(14.12, 43.7, 95.5), [-1.0, 13.43], [-0.57, 12.87], [0, 12.43], [0.67, 12.25], [1.0, 11.97], [1.19, 11.67], [1.17, 11.23], [0.93, 10.7, 1], [1.47, 10.4], [1.93, 9.97], [2.23, 9.5], [2.6, 9.1], [3.13, 8.97], [3.67, 9.08], ...notch, [6.47, 8.97, 1], [6.6, 9.27], [6.93, 9.59], [7.33, 9.71], [7.87, 9.63], [8.4, 9.4], [9.0, 9.35], [9.67, 9.5]]);
  slab(up, pp, { holes: [hole(AXES.hammer, 0.58), hole([1.6, 10.97], 0.17), hole([6.04, 9.67], 0.16)], h: H.bridges, bevel: 0.13, holeBevel: SINK, top: S.stripes, edge: S.bevel });
  // it stands on a foot at the rim: the hammers and the start lever swing under it
  slab(up, [...arcPts([0, 0], 14.1, 62, 80, 0.4), ...arcPts([0, 0], 12.75, 80, 62, 0.4)], { h: [H.deck, H.bridges[0] + 0.05], bevel: 0, top: S.bevel, edge: S.bevel });
  slab(up, [...arcPts([4.95, 9.87], 0.66, 0, 180, 0.14), [4.29, 9.2], [5.61, 9.13]], { h: [4.3, 5.0], bevel: 0.08, top: S.mirror, edge: S.bevel });
  jewel(up, S, AXES.hammer, 0.58, H.bridges[1] - 0.02, { pivot: false }); screw(up, S, [4.96, 9.87], 0.47, H.screw - 0.03, 108); pin(up, S, [1.6, 10.97], 0.17, H.bridges[1]); pin(up, S, [6.04, 9.67], 0.16, H.bridges[1]);
  { const ball = new THREE.SphereGeometry(0.27, 24, 14); ball.scale(1, 1, 0.5); ball.translate(AXES.hammer[0], AXES.hammer[1], H.bridges[1] - 0.04); up.add(S.mirror, ball); }     // the steel ball in the hammers' ruby

  // --- the stopwatch's bridge, 29-535
  const middle = smooth([...arcPts([0.02, 0.01], 1.555, 40, 200, 0.4), [-1.38, -1.06], [-1.12, -1.59], [-0.82, -2.0], [-0.35, -2.41], [0.23, -2.76], [0.76, -3.06], [1.29, -3.47], [1.88, -4.06], [2.47, -4.82], [2.94, -5.59], [3.23, -6.18], [3.44, -6.7], [3.59, -7.12, 1], [6.63, -7.72, 1], [6.56, -7.18], [6.44, -6.35], [6.24, -5.59], [5.94, -4.82], [5.59, -4.12], [5.06, -3.29], [4.59, -2.7], [4.12, -2.15], [3.65, -1.65], [3.18, -1.2], [2.47, -0.68], [1.82, -0.29], [1.6, 0.02], [1.53, 0.53]]);
  slab(up, middle, { holes: [hole(AXES.centre, 0.7), hole([4.87, -6.26], 0.62)], h: H.bridges, bevel: 0.12, holeBevel: SINK, top: S.stripes, edge: S.bevel });
  slab(up, smooth([[3.3, -5.9], [3.62, -7.12, 1], [6.6, -7.7, 1], [6.35, -6.2], [5.6, -4.5], [4.4, -4.6]]), { h: [H.floor, 5.0], bevel: 0, top: S.steel(95), edge: S.steel(95) });   // its foot
  jewel(up, S, AXES.centre, 0.7, H.bridges[1] - 0.02); screw(up, S, [4.87, -6.26], 0.62, H.screw, 111);

  // --- the minute counter's bridge with the Seal
  const shield = smooth([...arcPts([8.06, 1.68], 1.59, 5, 190, 0.4), [6.49, 1.2], [6.6, 0.8], [6.72, 0.2], [6.72, -0.62], [6.61, -1.62], [6.44, -2.37], [6.25, -3.0], [6.16, -3.5], [6.25, -3.87], [6.5, -4.28], [6.94, -4.56], [7.37, -4.55], [7.81, -4.42], [8.25, -4.44], [8.69, -4.62], [8.97, -4.94], [9.06, -5.37], [9.16, -5.87], [9.37, -6.37], [9.75, -6.72], [10.31, -6.87], [10.81, -6.69], [11.16, -6.31], [11.28, -5.75], [11.25, -5.1], [11.47, -4.72], [11.69, -4.5, 1], [11.47, -3.75], [11.0, -2.62], [10.37, -1.37], [9.75, -0.44], [9.37, 0.09], [9.28, 0.44], [9.41, 0.81], [9.62, 1.19]]);
  const m = AXES.minute, screwM = [9.19, -2.28];
  slab(up, shield, { holes: [hole([8.06, 1.71], 0.7), hole(AXES.mid, 0.57), hole(AXES.jumper, 0.57), hole(screwM, 0.62)], h: H.bridges, bevel: 0.12, holeBevel: SINK - 0.02, top: S.stripes, edge: S.bevel });
  slab(up, smooth([[9.3, -0.6], [10.2, -1.5], [11.2, -3.6], [11.3, -4.4], [9.6, -4.2], [8.2, -3.2], [8.3, -1.6]]), { h: [LOW[1], 5.0], bevel: 0, top: S.steel(95), edge: S.steel(95) });
  jewel(up, S, [m[0], 1.71], 0.7, H.bridges[1] - 0.02); jewel(up, S, AXES.mid, 0.57, H.bridges[1] - 0.02); jewel(up, S, AXES.jumper, 0.57, H.bridges[1] - 0.02); screw(up, S, screwM, 0.62, H.screw, -30);
  // the Patek Philippe Seal: a gilt shield raised a hair, the two Ps in it
  const outer = smooth([[8.02, 0.72, 1], [8.55, 0.5], [9.03, 0.29, 1], [8.94, 0.02], [8.9, -0.26], [8.89, -0.7], [8.89, -1.12], [8.85, -1.26], [8.7, -1.35], [8.33, -1.49], [8.02, -1.68, 1], [7.72, -1.5], [7.33, -1.37], [7.18, -1.27], [7.14, -1.12], [7.14, -0.7], [7.14, -0.26], [7.09, 0.02], [7.0, 0.29, 1], [7.5, 0.5]], 0.06);
  const inner = smooth([[7.3, 0.15, 1], [7.63, 0.235], [8.02, 0.27], [8.4, 0.235], [8.72, 0.15, 1], [8.72, -1.15, 1], [8.33, -1.32], [8.02, -1.43, 1], [7.66, -1.31], [7.3, -1.17, 1]], 0.06);
  slab(up, outer, { holes: [inner], h: [5.2, H.bridges[1] + 0.025], bevel: 0.045, holeBevel: 0.045, top: S.giltFlat(95), edge: S.cut });
  const seal = (strokes, w, lift) => engrave(up, S.cut, strokes, H.bridges[1] + lift, w, 0.55);
  seal([[[7.57, 0.145, 0.045], [7.8, 0.145, 0.05], [7.96, 0.14, 0.05], [8.14, 0.09, 0.075], [8.27, 0, 0.11], [8.32, -0.13, 0.13], [8.27, -0.27, 0.115], [8.17, -0.39, 0.08], [8.06, -0.46, 0.055], [7.94, -0.49, 0.04], [7.78, -0.49, 0.04]], [[7.57, -1.05, 0.045], [7.89, -1.05, 0.045]]], 0.05, 0);
  seal([[[7.73, 0.14], [7.73, -1.05]]], 0.135, 0.004);
  seal([[[7.86, -0.055, 0.045], [8.1, -0.05, 0.05], [8.3, -0.08, 0.06], [8.46, -0.15, 0.1], [8.55, -0.26, 0.14], [8.57, -0.38, 0.14], [8.5, -0.51, 0.115], [8.37, -0.62, 0.08], [8.23, -0.68, 0.05], [8.08, -0.7, 0.04]], [[7.86, -1.25, 0.045], [8.17, -1.25, 0.045]]], 0.05, 0.008);
  seal([[[8.015, -0.05], [8.015, -1.25]]], 0.135, 0.012);

  // --- the fourth wheel's cock, straight-grained steel
  const cock4 = smooth([[-14.18, -1.39, 1], [-13.72, -2.01], [-12.95, -2.63], [-12.18, -2.93], [-11.41, -3.09], [-10.64, -3.16], [-9.87, -3.18], [-9.46, -3.11], [-9.26, -2.88], [-9.1, -2.52], [-8.85, -2.11], [-8.38, -1.8], [-7.78, -1.61], [-7.0, -1.79], [-6.46, -2.25], [-6.19, -2.87], [-6.23, -3.49], [-6.54, -4.11], [-7.16, -4.5], [-8.01, -4.74], [-8.79, -5.05], [-9.57, -5.51], [-10.34, -6.13], [-11.12, -6.91], [-11.66, -7.69], [-11.8, -7.95, 1], ...rev(rimArc(14.24, 185.6, 213.9)).slice(1, -1)]);
  const s4 = [-12.34, -3.88], t4 = [-11.48, -5.54], p4 = [-10.44, -4.43];
  slab(up, cock4, { holes: [hole(AXES.fourth, 0.73), hole(s4, 0.7), hole(t4, 0.48), hole(p4, 0.2)], h: H.cockFourth, bevel: 0.13, holeBevel: 0.09, top: S.steel(17), edge: S.bevel });
  slab(up, smooth([[-14.1, -1.6, 1], [-13, -2.6], [-11.5, -3.05], [-11.35, -4.0], [-10.95, -5.0], [-10.7, -6.2], [-11.75, -7.8, 1], ...rev(arcPts([0, 0], 14.15, 187, 213, 0.5)).slice(1, -1)]), { h: [H.floor, 4.9], bevel: 0, top: S.steel(17), edge: S.steel(17) });
  jewel(up, S, AXES.fourth, 0.48, H.cockFourth[1] - 0.02, { chaton: 0.23 }); screw(up, S, s4, 0.7, 5.2, 106); screw(up, S, t4, 0.48, 5.2, 107); pin(up, S, p4, 0.2, H.cockFourth[1]);

  // --- the balance cock: 33 jewels, adjusted to heat, cold, isochronism and six positions
  const T = H.cock[1], cock = smooth([[-3.61, -8.41], [-3.55, -7.9], [-3.38, -7.48], [-2.69, -6.83], [-1.94, -6.57], [-1.11, -6.65], [0, -6.93], [1.48, -7.34], [3.33, -7.82], [6.57, -8.43], [8.89, -8.73], [10.74, -8.89], [11.26, -8.92, 1], ...rev(rimArc(14.36, 286.8, 321.6)).slice(1, -1), [4.12, -13.72, 1], [3.33, -12.76], [2.41, -12.02], [1.48, -11.46], [0.74, -11.14], [0.09, -10.86, 1], [0.05, -10.44], [-0.19, -9.98], [-0.65, -9.72], [-1.11, -9.74], [-1.76, -9.78], [-2.31, -9.56], [-2.78, -9.19], [-3.1, -8.96], [-3.4, -8.85]]);
  const b = [-1.64, -8.32], e1 = [0.08, -8.42], e2 = [-0.03, -9.12], eye = [...arcPts(e1, 0.43, -9, 171, 0.12), ...arcPts(e2, 0.43, 171, 351, 0.12)], s1 = [1.5, -9.21], s2 = [4.86, -10.49];
  slab(up, cock, { holes: [hole(b, 0.8), eye, hole(s1, 0.45), hole(s2, 0.74)], h: H.cock, bevel: 0.12, holeBevel: SINK, top: S.stripes, edge: S.bevel });
  slab(up, smooth([[3.6, -8.9], [10.7, -9.1, 1], ...rev(rimArc(14.25, 288, 320.6)).slice(1, -1), [4.2, -13.4, 1], [3.0, -11.6]]), { h: [H.floor, H.cock[0] + 0.05], bevel: 0, top: S.steel(95), edge: S.steel(95) });
  screw(up, S, s1, 0.45, T + 0.05, -18); screw(up, S, s2, 0.74, T + 0.05, 61);
  // the balance's jewel in its shock spring
  up.add(S.bevel, lathe([[[0.8, T - 0.3], [0.8, T - 0.1], [0.72, T - 0.02], [0.6, T - 0.02], [0.56, T - 0.06], [0.56, T - 0.3]]], { segs: 48 }).translate(b[0], b[1], 0)); jewel(up, S, b, 0.44, T - 0.1);
  up.add(S.bevel, lathe([[[0.86, T - 0.2], [0.8, T - 0.13], [0.62, T - 0.13], [0.58, T - 0.17], [0.49, T - 0.2], [0.47, T - 0.4]]], { segs: 64 }).translate(b[0], b[1], 0));
  for (const k of [90, 270]) engrave(up, S.mirror, [arcPts([b[0] + 0.5 * Math.cos(k * Math.PI / 180), b[1] + 0.5 * Math.sin(k * Math.PI / 180)], 0.2, k + 110, k + 250, 0.05), arcPts(b, 0.5, k + 24, k + 62, 0.06), arcPts(b, 0.5, k - 62, k - 24, 0.06)], T - 0.05, 0.07, 0.4);
  // the eyelet that sets the balance's end play, with its screw
  slab(up, [...arcPts(e1, 0.4, -9, 171, 0.12), ...arcPts(e2, 0.4, 171, 351, 0.12)], { h: [T - 0.4, T - 0.08], bevel: 0.06, holes: [circle([0.092, -8.31], 0.12, 20), circle([-0.042, -9.23], 0.12, 20)], holeBevel: 0.04, top: S.steel(17), edge: S.bevel });
  for (const c of [[0.092, -8.31], [-0.042, -9.23]]) { const g = new THREE.CircleGeometry(0.17, 20); g.translate(c[0], c[1], T - 0.35); up.add(S.dark, g); }
  screw(up, S, [0.025, -8.77], 0.3, T + 0.02, 24);
  // the little plate that holds the hairspring's stud
  slab(up, smooth([[-3.47, -9.98], [-3.15, -9.7], [-2.69, -9.66], [-2.22, -9.92], [-1.57, -10.06], [-1.11, -10.12], [-0.85, -10.44], [-0.88, -10.81], [-1.3, -11.14], [-1.94, -11.09], [-2.69, -10.81], [-3.33, -10.5]]), { holes: [hole([-2.96, -10.19], 0.29), hole([-1.39, -10.63], 0.29)], holeBevel: 0.05, h: [3.72, 4.0], bevel: 0.1, top: S.steel(17), edge: S.bevel });
  screw(up, S, [-2.96, -10.19], 0.29, 4.04, 48); screw(up, S, [-1.39, -10.63], 0.29, 4.04, 5);

  // --- the engraving, cut and gilt
  const top = H.bridges[1], cut = (text, cap, place, h, w) => engrave(up, S.cut, words(text, cap, place), h, w);
  cut('PATEKPHILIPPE', 0.7, round(13.43, [1.5, 4.7, 7.55, 10.4, 13.7, 19.0, 22.3, 25.2, 27.9, 30.6, 32.9, 35.7, 39.0]), top, 0.135);
  cut('GENEVE', 0.55, round(12.43, [10.35, 12.9, 15.4, 18.15, 20.35, 22.6]), top, 0.115);
  cut('SWISS', 0.5, round(11.52, [12.2, 14.4, 16.6, 18.7, 21.1]), top, 0.105);
  cut('29-535', 0.41, bend([2.59, -1.85], [3.56, -2.72], [4.35, -3.76], 6), top, 0.1);
  cut(SERIAL, 0.49, bend([1.19, -2.14], [2.58, -3.4], [3.68, -4.93], 7), top, 0.115);
  cut('THIRTY-THREE 33 JEWELS', 0.4, bend([0.63, -7.56], [3.98, -8.39], [7.48, -9.0], 22), T, 0.085);
  cut('ADJUSTED TO HEAT COLD', 0.4, roundFoot(12.82, 16.3, 44.6, 21), T, 0.085);
  cut('ISOCHRONISM', 0.4, roundFoot(13.35, 22.8, 38.3, 11), T, 0.085);
  cut('AND SIX 6 POSITIONS', 0.4, roundFoot(13.87, 18.5, 42.6, 19), T, 0.085);

  low.into(group, 'plate'); up.into(group, 'bridges');
  return { group };
}
