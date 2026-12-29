// Addictive Desert Designs' Phantom front bumper for the Bronco Raptor, with the skid plate that belongs to it and Rigid's 20 in. bar, as on ADD's
// own truck. Corners measured from two of ADD's pictures through solved cameras (within about 10 mm) [P]; the skid's facets off the fitting sheet.
import { Bag, NOSE } from '../../bag.js';
import { steel, net, slab3, sensor, button, weld, add, rigidBar, frameEnds, lay, tube, box, circle, plate, merge, roundBox } from './steel.js';

/** ADD's beam sits just under the body's lower edge: all heights below were read 24 mm too high, for which the cameras are to blame. */
const LOW = 24;
const mirror = (L) => L.map(([z, y, r]) => [-z, y, r]);
export function build(M) {
  const B = new Bag(M, 'phantom-front', NOSE('phantom-front-middle'));
  // the beam: foot, fold and top, from the middle outwards; the ends turn back
  const beam = [[[-798, 320, 0], [-812, 348, 0], [-776, 386, 0], [-715, 389, 0]], [[-772, 314, 395], [-787, 349, 395], [-752, 385, 395], [-690, 388, 395]], [[-741, 288, 545], [-766, 351, 545], [-729, 386, 545], [-668, 389, 545]], [[-690, 291, 640], [-714, 352, 645], [-680, 388, 640], [-622, 391, 632]], [[-468, 316, 880], [-502, 361, 882], [-484, 396, 880], [-448, 399, 862]], [[-408, 327, 924], [-432, 362, 930], [-426, 393, 926], [-402, 396, 912]]];
  const [V, F] = net(beam);
  // two windows in the wing, each across the fold: one half in either face
  const cut = (a, b, up, dn, k) => { const at = (z, j) => { const s = (z - 640) / 240, p = V['n3.' + j], q = V['n4.' + j]; return p.map((v, i) => v + (q[i] - v) * s); }; void up; void dn; V[`c${k}a`] = at(a, 1); V[`c${k}b`] = at(b, 1); const mix = (z, f, j) => { const p = at(z, 1), q = at(z, j); return p.map((v, i) => v + (q[i] - v) * f); }; V[`u${k}a`] = mix(up[0], up[2], 2); V[`u${k}b`] = mix(up[1], up[2], 2); V[`d${k}a`] = mix(dn[0], dn[2], 0); V[`d${k}b`] = mix(dn[1], dn[2], 0); };
  cut(672, 768, [698, 768], [688, 738], 1); V.u1a = V.u1a; for (const [k, a, b, u, d] of [[1, 676, 764, [700, 768, 0.55], [690, 728, 0.42]], [2, 786, 846, [806, 852, 0.55], [776, 812, 0.3]]]) cut(a, b, u, d, k);
  F['3.1'] = ['n3.1', 'c1a', 'u1a', 'u1b', 'c1b', 'c2a', 'u2a', 'u2b', 'c2b', 'n4.1', 'n4.2', 'n3.2']; F['3.0'] = ['n3.0', 'n4.0', 'n4.1', 'c2b', 'd2b', 'd2a', 'c2a', 'c1b', 'd1b', 'd1a', 'c1a', 'n3.1'];
  const S = steel(V, F, { t: 5, r: 4 }); B.both(S.geo, 'hammer');
  // behind the windows a second sheet with the smaller openings, and what is dark behind that
  { const P = (z, f, j) => { const s = (z - 640) / 240, a = V['n3.1'], b = V['n4.1'], c = V['n3.' + j], d = V['n4.' + j]; return [0, 1, 2].map(i => { const l = a[i] + (b[i] - a[i]) * s, h = c[i] + (d[i] - c[i]) * s; return l + (h - l) * f + (i ? 0 : 7); }); }; const W = { a: P(664, 0, 1), b: P(866, 0, 1), c: P(866, 0.8, 2), d: P(664, 0.8, 2), e: P(840, 0.75, 0), f: P(664, 0.75, 0) }, h = (z0, z1, y0, y1, s = 0) => [[z0, y0, 3], [z1, y0, 3], [z1 + s, y1, 3], [z0 + s, y1, 3]];
    B.both(steel(W, { u: { p: ['a', 'b', 'c', 'd'], holes: [h(700, 756, 355, 370, 8), h(806, 842, 361, 377, 6)] }, l: { p: ['f', 'e', 'b', 'a'], holes: [h(696, 732, 338, 349, 14)] } }, { t: 4, r: 3 }).geo, 'satinblack'); }
  for (const [z, y, f] of [[672, 383, '3.1'], [862, 390, '3.1'], [690, 306, '3.0'], [838, 326, '3.0']]) B.both(S.stand(button(5.4), f, z, y), 'bolt');
  const eye = (st, f, z, y) => { const [a, b] = sensor(); B.both(st.stand(a, f, z, y), 'trim'); B.both(st.stand(b, f, z, y), 'grey'); }; eye(S, '3.1', 652, 370);
  for (const other of [false, true]) B.add(S.stand(add(48), '4.1', 906, 378, { other, lift: 0.1 }), 'dark');
  // the two legs, welded on
  const back = (P, x, z = 0) => P.map((p, j) => [x + (j ? 0 : 12), p[1] + (j ? 0 : 10), p[2] + z]), li = [[-744, 152, 321], [-782, 206, 322], [-808, 349, 398]], lo = [[-718, 150, 451], [-752, 209, 462], [-788, 351, 541]], [LV, LF] = net([back(li, -668), li, lo, back(lo, -650)], 'l'), leg = steel(LV, LF, { t: 5, r: 4 });
  B.both(leg.geo, 'hammer'); eye(leg, '1.1', 455, 318); B.both(weld([li[1], li[2]].map(p => [p[0] + 6, p[1], p[2] - 2]), 3), 'hammer'); B.both(weld([li[2], lo[2]].map(p => [p[0] + 5, p[1] + 1, p[2]]), 2.6), 'hammer'); B.both(weld([lo[1], lo[2]].map(p => [p[0] + 14, p[1], p[2] + 2]), 3), 'hammer');
  const gus = [[-757, 262, 499], [-712, 152, 452], [-684, 198, 541], [-692, 274, 543]]; B.both(slab3(gus.slice().reverse().length ? [gus[1], gus[2], gus[3], gus[0]] : gus, 5).geo, 'hammer'); B.both(weld([gus[0], gus[1]], 3), 'hammer'); B.both(slab3([[-684, 198, 541], [-560, 200, 541], [-560, 276, 543], [-692, 274, 543]], 5).geo, 'hammer');
  // the lower bar between them, and the dark behind
  { const row = (z) => [[-700, 186, z], [-768, 189, z], [-794, 202, z], [-766, 230, z], [-690, 233, z]], [a, b] = net([row(0), row(338)], 'b'); B.both(steel(a, b, { t: 4, r: 4 }).geo, 'hammer'); }
  B.add(plate(box(-396, 396, 186, 384, 4), 4, { e: 1, corner: 4, back: true }).rotateY(-Math.PI / 2).translate(-664, 0, 0), 'dark');
  { const to = (g) => g.rotateY(-Math.PI / 2).translate(-756, 276, 0); lay(B, rigidBar(546, 72), to); for (const s of [-1, 1]) { B.add(plate([[-26, -30, 6], [16, -30, 6], [30, 6, 8], [26, 34, 8], [-10, 34, 8], [-26, 10, 6]], 5, { e: 1, corner: 6, n: 1, back: true }).rotateY(Math.PI / 2).translate(-716, 274, s * 296), 'satinblack'); B.add(button(8).rotateY(s * Math.PI / 2).translate(-718, 274, s * 302), 'ringbolt'); } }
  // the skid plate: a raised middle, folded under, and a lower panel on each side
  const mid = [[-352, -82], [-622, 30], [-776, 184]], up = (z) => mid.map(([x, y], j) => [x, y, z[j]]), side = (z, t = 0.52) => [[-343, -64, z[0]], [-604, 48, z[1]], [-604 - 154 * t, 48 + 154 * t, z[2]]], [KV, KF] = net([up([0, 0, 0]), up([115, 150, 207]), side([141, 178, 206]), side([296, 366, 344])], 'k');
  KV['k0.2'] = [-776, 184, 0]; const lower = steel(KV, KF, { t: 5, r: 4 });
  // cut-outs in the middle of the upper panel, on both halves at once: that panel is one plate over the folded one
  B.both(lower.geo, 'satinblack'); const z2 = (P) => P.map(([z, y, r]) => [z, y, r]), H = [[[-112, 131, 4], [-60, 100, 6], [60, 100, 6], [112, 131, 4], [112, 140, 4], [88, 140, 4], [50, 120, 6], [-50, 120, 6], [-88, 140, 4], [-112, 140, 4]], [[72, 93, 3], [110, 93, 3], [116, 120, 3]], mirror([[72, 93, 3], [110, 93, 3], [116, 120, 3]]).reverse()].map(z2);
  const top = steel({ a: [-634, 34, -140], b: [-634, 34, 140], c: [-784, 184, 200], d: [-784, 184, -200] }, { m: { p: ['a', 'b', 'c', 'd'], holes: H } }, { t: 5, seam: false }); B.add(top.geo, 'satinblack'); B.add(slab3([[-628, 40, -136], [-628, 40, 136], [-776, 188, 190], [-776, 188, -190]], 2).geo, 'dark');
  for (const k of [0, 1]) B.add(roundBox(5, 5, 190 - k * 34, 1.5, 1).translate(-702 + k * 12, 118 - k * 12, 0), 'satinblack');
  B.add(top.stand(add(64), 'm', 0, 150, { lift: 0.1 }), 'dark'); for (const [z, y] of [[-188, 175], [0, 177], [188, 175], [-104, 152], [0, 158], [104, 152], [-98, 82], [0, 84], [98, 82], [-134, 46], [0, 46], [134, 46]]) B.add(top.stand(button(5.6), 'm', z, y), 'bolt');
  for (const [z, y, f] of [[240, 118, '2.1'], [318, 112, '2.1'], [330, 66, '2.1'], [236, 64, '2.1'], [226, 20, '2.0'], [318, 20, '2.0']]) B.both(lower.stand(button(5), f, z, y), 'bolt');
  B.both(slab3([[-604, 48, 366], [-520, 60, 380], [-560, 170, 372], [-684, 128, 344]], 5).geo, 'satinblack');
  B.shift(0, -LOW, 0);
  // Ford's tow loops and the ends of his frame, which stay, and the beam between them
  frameEnds(B);
  B.both(tube([[-610, 128, 366], [-712, 120, 366], [-750, 118, 402], [-712, 120, 438], [-610, 128, 438]], 8, { r: 30, n: 12 }), 'gloss');
  void merge; void circle; const G = B.done(); return G;
}
