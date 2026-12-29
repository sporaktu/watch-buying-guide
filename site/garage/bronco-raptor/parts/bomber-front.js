// Addictive Desert Designs' Bomber front bumper for the Bronco Raptor, with its skid plate, three of Baja Designs' LP4 lamps and two Squadrons,
// as on ADD's own truck. Corners measured from two of ADD's pictures through solved cameras (within about 12 mm) [P].
import { Bag, NOSE } from '../../bag.js';
import { steel, slab3, sensor, button, weld, add, lp4, pod, frameEnds, lay, towTab, flatWord, box, circle, plate, roundBox } from './steel.js';

const LOW = 9;       // the pictures' cameras put all heights this much too high: the beam sits just under the body
const flip = (P) => P.map(([x, y, z]) => [x, y, -z]);
export function build(M) {
  const B = new Bag(M, 'bomber-front', NOSE('bomber-front-middle'));
  const V = {
    A0: [-752, 371, 0], A1: [-748, 371, 373], A2: [-482, 377, 862], A3: [-434, 374, 886], Z0: [-690, 374, 0], Z1: [-686, 374, 373], Z2: [-450, 380, 846], Z3: [-408, 377, 870],
    P0: [-794, 331, 0], P1: [-786, 331, 264], X: [-794, 351, 335], W1: [-774, 269, 290], P2: [-742, 183, 247], Q2: [-662, 126, 283],
    O: [-740, 283, 461], N: [-768, 244, 392], W: [-655, 232, 541], G: [-650, 188, 498], FO: [-640, 124, 377], E1: [-490, 342, 868], E2: [-474, 318, 852], E4: [-436, 344, 890], E5: [-440, 322, 872],
  };
  const cr = (t) => V.O.map((v, i) => v + (V.E1[i] - v) * t), hi = (t, k) => cr(t).map((v, i) => { const a = V.A1[i] + (V.A2[i] - V.A1[i]) * (0.12 + t * 0.88); return v + (a - v) * k; }), lo = (t, k) => cr(t).map((v, i) => { const a = V.W[i] + (V.E2[i] - V.W[i]) * Math.max(0, (t - 0.18) / 0.82); return v + (a - v) * k; });
  Object.assign(V, { c1: cr(0.16), c2: cr(0.76), h1: hi(0.10, 0.76), h2: hi(0.71, 0.76), h3: hi(0.765, 0.45), d1: lo(0.21, 0.74), d2: lo(0.70, 0.62) });
  const S = steel(V, {
    band: ['P0', 'P1', 'X', 'A1', 'A0'], lip: ['A0', 'A1', 'Z1', 'Z0'], lip2: ['A1', 'A2', 'Z2', 'Z1'], lip3: ['A2', 'A3', 'Z3', 'Z2'],
    leg: ['P2', 'Q2', 'FO', 'N', 'X', 'P1', 'W1'], dark: ['X', 'N', 'A1'], lit: ['A1', 'N', 'O'], up: ['A1', 'O', 'c1', 'h1', 'h2', 'h3', 'c2', 'E1', 'A2'], down: ['O', 'N', 'W', 'E2', 'E1', 'c2', 'd2', 'd1', 'c1'], end: ['E1', 'E4', 'A3', 'A2'], end2: ['E2', 'E5', 'E4', 'E1'], knee: ['N', 'FO', 'G', 'W'],
  }, { t: 5, r: 4 });
  B.both(S.geo, 'hammer'); const eye = (f, z, y) => { const [a, b] = sensor(); B.both(S.stand(a, f, z, y), 'trim'); B.both(S.stand(b, f, z, y), 'trim'); }; eye('leg', 303, 322); eye('up', 772, 352);
  for (const other of [false, true]) B.add(S.stand(add(66), 'up', 822, 361, { other, lift: 0.1 }), 'dark');
  B.both(slab3([V.G, V.FO, [-540, 124, 377], [-540, 188, 498]].reverse(), 5).geo, 'hammer'); B.both(slab3([V.W, V.G, [-540, 188, 498], [-540, 232, 541]].reverse(), 5).geo, 'hammer');
  // in the wing's window: a bent sheet with the lamp's opening and three slots
  { const in2 = (p, x = 12) => [p[0] + x, p[1], p[2]], round = (f, high, A) => A.map(a => { const w = a * Math.PI / 180; return in2(f(0.285 + 0.112 * Math.cos(w), 45 * Math.sin(w) / high)); });      // round the lamp the sheet is cut out in a circle
    const T = { a: in2(cr(0.397)), b: in2(cr(0.80)), c: in2(hi(0.74, 0.86)), d: in2(hi(0.06, 0.86)), d2: in2(hi(0.12, 0.72)), e: in2(lo(0.74, 0.74)), f: in2(lo(0.335, 0.84)) }, up = round(hi, 66, [100, 80, 60, 40, 20]), dn = round(lo, 56, [15, 30, 45, 58]); up.forEach((p, k) => { T['u' + k] = p; }); dn.forEach((p, k) => { T['l' + k] = p; });
    const I = steel(T, { u: { p: ['a', 'b', 'c', 'd', 'd2', 'u0', 'u1', 'u2', 'u3', 'u4'], holes: [[[640, 321, 3], [728, 333, 3], [724, 342, 3], [640, 334, 3]], [[642, 342, 3], [700, 351, 2], [646, 358, 3]]] }, l: { p: ['f', 'e', 'b', 'a', 'l0', 'l1', 'l2', 'l3'], holes: [[[640, 290, 3], [716, 303, 3], [724, 315, 3], [640, 304, 3]]] } }, { t: 4, r: 3 }); B.both(I.geo, 'satinblack');
    lay(B, pod('baja'), (g) => g.scale(0.94, 0.94, 0.94).rotateY(-Math.PI / 2 + 0.42).translate(-668, 311, 577), true); B.both(roundBox(3, 90, 200, 1, 1).rotateY(0.55).translate(-562, 318, 680), 'dark');
    for (const [z, y, f] of [[510, 361, 'up'], [620, 366, 'up'], [738, 370, 'up']]) B.both(S.stand(button(5), f, z, y), 'bolt'); for (const [z, y] of [[566, 254], [652, 277], [732, 296]]) B.both(S.stand(button(5), 'down', z, y), 'bolt'); }
  // the panel of the three lamps, set back a little, and under it the one with the maker's name
  { const o = 13, p = (q, x = o) => [q[0] + x, q[1], q[2]], L = [p(V.P1), p(V.W1), p(V.P2)], ring = [...L.slice().reverse().map(v => v), ...flip(L)], holes = [-183, 0, 183].map(z => circle(z, 256, 69, 48).map(([a, b]) => [a, b, 0]));
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const y = 206 + k * 20, m = 91.5 * s, d = Math.sqrt(Math.max(0, 76 ** 2 - (y - 256) ** 2)), h = Math.min(40, 91.5 - d); if (h > 6) holes.push([[m - h, y - 4.5, 4], [m + h, y - 4.5, 4], [m + h, y + 4.5, 4], [m - h, y + 4.5, 4]]); }
    const pan = steel(Object.fromEntries(ring.map((v, i) => ['p' + i, v])), { a: { p: ring.map((_, i) => 'p' + i), holes } }, { t: 5, seam: false }); if (pan.faces.a.n[0] > 0) throw new Error('the lamp panel faces inwards'); B.add(pan.geo, 'satinblack');
    for (const [z, g] of [[-183, 'lens'], [0, 'amberlens'], [183, 'lens']]) lay(B, lp4(g), (q) => pan.stand(q, 'a', z, 256, { lift: -1 })); B.both(pan.stand(button(7), 'a', 268, 256), 'bolt');
    B.add(plate(box(-300, 300, 128, 336, 4), 4, { e: 1, corner: 4, back: true }).rotateY(-Math.PI / 2).translate(-640, 0, 0), 'dark');
    const a = p(V.P2, 6), b = p(V.Q2, 6), sl = []; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) sl.push(box(...(s > 0 ? [96, 214 + k * 5] : [-214 - k * 5, -96]), 138 + k * 11, 143 + k * 11, 2.4));
    const low = steel({ a, b, c: flip([b])[0], d: flip([a])[0] }, { m: { p: ['c', 'b', 'a', 'd'], holes: sl } }, { t: 5, seam: false }); B.add(low.geo, 'hammer'); B.add(low.stand(add(128), 'm', 0, 163, { lift: 0.1 }), 'dark'); B.add(low.stand(flatWord('BOMBER', 9, { lean: 0.35, weight: 0.2 }), 'm', 44, 142, { lift: 0.1 }), 'dark'); B.both(low.stand(button(6.4), 'm', 252, 150), 'bolt');
    B.add(slab3(flip([[-642, 124, -284], [-560, 116, -284], [-560, 116, 284], [-642, 124, 284]]), 4).geo, 'satinblack'); }
  B.add(roundBox(4, 60, 560, 1, 1).translate(-612, 112, 0), 'dark');      // nothing shows between the panel and the skid
  B.both(weld([V.P1, V.W1, V.P2, V.Q2].map(p => [p[0] + 6, p[1], p[2] - 1]), 2.4), 'hammer');
  // the tow tabs, one through each leg
  B.both(towTab(25).translate(-768, 226, 352), 'satinblack'); B.both(weld([[-772, 270, 366], [-752, 188, 366]], 3), 'satinblack');
  // the skid: a folded sheet with a wider middle over it, and cheeks up to the frame
  const F = { a: [-640, 100, 0], b: [-640, 100, 398], c: [-214, -50, 404], d: [-214, -50, 0], e: [-652, 122, 398], f: [-652, 122, 0], g: [-560, 196, 412], h: [-300, 60, 412] };
  const K = steel(F, { main: ['d', 'c', 'b', 'a'], lip: ['a', 'b', 'e', 'f'], cheek: ['c', 'h', 'g', 'e', 'b'] }, { t: 5, r: 4 }); B.both(K.geo, 'satinblack');
  const over = [[-648, 104, -262], [-222, -52, -180], [-222, -52, 180], [-648, 104, 262]], mid = slab3(over, 5); B.add(mid.geo, 'satinblack'); for (const [x, y, z] of [[-616, 92, 240], [-616, 92, 196], [-616, 92, 288], [-616, 92, 330], [-236, -47, 160], [-236, -47, 60], [-236, -47, 230], [-236, -47, 380]]) B.both(button(5.4).rotateX(Math.PI / 2 + 0.0).rotateZ(-0.35).translate(x, y - 7, z), 'bolt');
  B.both(plate(circle(0, 0, 21, 32), 4, { e: 1.4, corner: 0, n: 2 }).rotateX(Math.PI / 2).rotateZ(-0.35).translate(-447, 24, 374), 'ringbolt'); B.both(plate(Array.from({ length: 6 }, (_, i) => [11 * Math.cos(i * Math.PI / 3), 11 * Math.sin(i * Math.PI / 3), 1]), 9, { e: 1.4, corner: 1, n: 1 }).rotateX(Math.PI / 2).rotateZ(-0.35).translate(-448, 21, 374), 'ringbolt');
  B.shift(0, -LOW, 0);
  frameEnds(B);
  return B.done();
}
