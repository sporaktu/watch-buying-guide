// Warn's VR EVO 10-S (103253) on Turn Offroad's plate EAW-M1, which bolts on where Ford's tow hooks were. The winch by Warn's drawing: 21.02 in. wide,
// 10.08 high, 7.1 deep, drum 2.54 by 10 [M]; the plate read off Turn's pictures and an owner's Raptor from in front (about 3.1 mm a pixel) [P].
import { Bag, circle, box, facing } from '../../bag.js';
import { plate, roundBox, sweep, tube, bend } from '../../shapes.js';
import { lathe, roundPoly } from '../../../watch3d/kit/geo.js';
import { steel, flatWord } from './steel.js';
import { front, strap, hex, warn, wound, slot } from './hardware.js';
import { fewer } from '../../detail.js';
import { word } from '../../letters.js';

const X = -886, Y = 128;      // the winch's middle and its foot
export function build(M) {
  const B = new Bag(M, 'winch'), to = front(X, Y, 0), put = (g, m) => B.add(to(g), m);
  // ---- the plate: a trough of sheet steel, high in the middle, its ends folded back to the bumper
  {
    const V = {}; for (const [n, x, y, z] of [['a1', -992, 120, 285], ['a2', -968, 120, 396], ['a3', -880, 120, 468], ['c3', -716, 128, 474], ['b1', -1004, 258, 268], ['b2', -976, 212, 392], ['b3', -884, 212, 466], ['d3', -716, 220, 474]]) { V[n] = [x, y, z]; V[n + 'm'] = [x, y, -z]; }
    const F = { front: { p: ['a1m', 'a1', 'b1', 'b1m'], holes: [[[-150, 172, 14], [150, 172, 14], [150, 208, 14], [-150, 208, 14]]] } }; for (const [n, L] of Object.entries({ w: ['a1', 'a2', 'b2', 'b1'], e: ['a2', 'a3', 'b3', 'b2'], s: ['a3', 'c3', 'd3', 'b3'] })) { F[n] = L; F[n + 'm'] = [...L].reverse().map(q => q + 'm'); }
    const S = steel(V, F, { t: 6, r: 6, seam: false }); B.add(S.geo, 'hammer');
    B.add(plate(wound([[-990, 284, 4], [-966, 394, 4], [-878, 466, 4], [-790, 470, 4], [-790, -470, 4], [-878, -466, 4], [-966, -394, 4], [-990, -284, 4]].map(([x, z, r]) => [x, -z, r])), 6, { e: 1, corner: 4, n: 1, back: true }).rotateX(-Math.PI / 2).translate(0, 119, 0), 'hammer');
    for (const s of [1, -1]) { const o = { other: s < 0 }; B.add(S.stand(plate(circle(0, 0, 21, 36), 4, { e: 1.8, corner: 0, n: 2 }), 'e', 432, 166, o), 'grey'); for (const [x, y] of [[-800, 188], [-800, 146], [-748, 168]]) B.add(hex(8).rotateY(s > 0 ? 0 : Math.PI).translate(x, y, s * 474), 'satin'); }
  }
  // ---- the winch: motor and gears at its two ends, each drawn in towards the drum
  for (const s of [-1, 1]) {
    const P = (L) => wound(L.map(([x, y, r]) => [s * x, y, r]));
    put(plate(P([[176, 8, 14], [266, 14, 14], [266, 154, 14], [176, 160, 14]]), 168, { e: 16, corner: 14, n: 4, back: true }).translate(0, 0, -80), 'satinblack');
    put(plate(P([[122, 30, 10], [184, 10, 8], [184, 158, 8], [122, 140, 10]]), 146, { e: 12, corner: 10, n: 3, back: true }).translate(0, 0, -72), 'satinblack');
    for (const y of [26, 38, 132, 144]) put(roundBox(96, 4.5, 150, 1.8, 1).translate(s * 216, y, 7), 'trim'); put(roundBox(12, 86, 100, 5, 2).translate(s * 264, 84, 4), 'trim'); for (const y of [22, 146]) put(hex(5).translate(s * 142, y, 72), 'ringbolt');
    put(plate(P([[186, 48, 4], [256, 48, 4], [256, 122, 4], [186, 122, 4]]), 1.4, { e: 0.5, corner: 4, n: 1 }).translate(0, 0, 87.4), 'trim');
    put(facing(lathe([[[36, 0], [71, 0], [73, 2], [73, 7], [71, 9], [36, 9]]], { segs: fewer(48, 14) }), 4.5, 50).rotateY(Math.PI / 2).translate(s * 122 - 4.5, 84, 0), 'satin');
  }
  // the rope lies in 24 turns on the drum; a tie bar runs above and below it
  { const n = 24, w = 236 / n, run = []; for (let i = 0; i <= n * (fewer(4, 2)); i++) { const t = i / fewer(4, 2); run.push([57 + 4.6 * Math.abs(Math.sin(Math.PI * t)), -118 + t * w]); } put(facing(lathe([run.map(([r, z]) => [r, z])], { segs: fewer(30, 14) }), 0, 0).rotateY(Math.PI / 2).translate(0, 84, 0), 'rope'); }
  put(roundBox(250, 14, 20, 5, 2).translate(0, 152, 40), 'satinblack'); put(roundBox(250, 12, 20, 5, 2).translate(0, 16, 40), 'satinblack');
  { const L = warn(52); for (const [m, G] of Object.entries(L)) for (const g of G) put(g.translate(0, 30, 74), m === 'red' ? 'badge' : m); put(plate(box(-34, 34, 12, 48, 6), 14, { e: 4, corner: 6, n: 2 }).translate(0, 0, 59.6), 'satinblack'); }
  // names on both ends
  put(flatWord('VR', 27, { lean: 0.28, weight: 0.26, wide: 1.05, gap: 0.3, rise: 0.5 }).translate(-224, 97, 89), 'badge'); put(plate(box(-252, -196, 53, 69, 1), 0.7, { e: 0.2, corner: 1, n: 1 }).translate(0, 0, 88.6), 'white'); put(flatWord('EVO', 9.5, { weight: 0.26, wide: 1.5, gap: 0.6, rise: 0.4 }).translate(-224, 61, 89.4), 'dark');
  put(flatWord('10', 23, { lean: 0.24, weight: 0.26, gap: 0.3, rise: 0.5 }).translate(218, 96, 89), 'badge'); put(flatWord('S', 17, { lean: 0.2, weight: 0.26, rise: 0.5 }).translate(233, 72, 89), 'white');
  // the control pack over the drum, with Warn's shield
  put(plate([[-104, 152, 10], [104, 152, 10], [94, 184, 14], [66, 250, 16], [-66, 250, 16], [-94, 184, 14]], 118, { e: 14, corner: 12, n: 4, back: true }).translate(0, 0, -44), 'satinblack'); put(plate([[-60, 176, 6], [60, 176, 6], [50, 240, 8], [-50, 240, 8]], 5, { e: 2.4, corner: 6, n: 2 }).translate(0, 0, 73), 'satinblack');
  { const L = warn(84); for (const [m, G] of Object.entries(L)) for (const g of G) put(g.translate(0, 211, 78), m === 'red' ? 'badge' : m); } for (const s of [-1, 1]) put(hex(6).translate(s * 98, 160, 70), 'ringbolt');
  // clutch handle, cables
  put(roundBox(14, 24, 14, 3, 2).translate(172, 168, 20), 'satin'); put(roundBox(74, 15, 24, 6, 3).translate(172, 186, 20), 'silver'); put(tube([[-96, 190, 10], [-150, 196, 10], [-196, 178, 4], [-206, 150, -6]], 5, { r: 26, n: 10 }), 'rubber'); put(tube([[-96, 178, 20], [-146, 182, 20], [-186, 168, 14], [-192, 150, 4]], 5, { r: 26, n: 10 }), 'rubber');
  // ---- the hawse in the plate's slot, the rope's end and Warn's hook with its red strap
  const hawse = front(-1006, 190, 0), on = (g, m) => B.add(hawse(g), m);
  on(plate([[-146, -14, 14], [-98, -36, 20], [98, -36, 20], [146, -14, 14], [146, 14, 14], [98, 36, 20], [-98, 36, 20], [-146, 14, 14]], 17, { e: 5, corner: 14, n: 4, steps: 5, holes: [slot(0, 0, 178, 32, 15)] }), 'satin'); on(plate(slot(0, 0, 184, 38, 17), 1, { e: 0.3, corner: 0, n: 1 }).translate(0, 0, 1), 'dark'); for (const s of [-1, 1]) on(hex(8).translate(s * 121, 0, 16), 'ringbolt');
  on(tube([[34, 2, -8], [30, 0, 18], [4, -6, 30], [-14, -8, 32]], 6, { r: 18, n: 10 }), 'rope');
  { const L = bend([[-10, -8, 32], [-34, -10, 34], [-70, -6, 34], [-96, -20, 34], [-98, -52, 34], [-76, -72, 34], [-46, -66, 34], [-38, -48, 34]], 22, fewer(6, 3)); on(sweep(roundPoly([[-8, -8, 5], [8, -8, 5], [8, 8, 5], [-8, 8, 5]], 5, 3), L, { up: [0, 0, 1], smooth: 0.3, scale: (t) => 1.25 - 0.55 * t }), 'silver'); }
  on(strap([[-62, 6, 40], [-40, -14, 48], [6, -40, 52], [52, -66, 48], [96, -76, 44]], 25, 2.4, { up: [0.42, 0.9, 0], r: 40 }), 'webbing'); for (const [x, y, z] of [[2, -36.5, 53.4], [66, -66.5, 51]]) on(word('WARN', { o: [0, 0, 0], x: [Math.cos(0.42), -Math.sin(0.42), 0], y: [Math.sin(0.42), Math.cos(0.42), 0], size: 9, mid: true, weight: 0.26, wide: 1.05, rise: 0.8, sink: 0.6 }).translate(x - 3, y - 4, z), 'white');
  return B.done();
}
