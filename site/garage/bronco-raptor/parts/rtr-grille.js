// RTR's grille with its lights, 14011.0010.12.A: Ford's frame in gloss black, scalloped shelves above and below a plain bar, a white blade above and
// below each lamp's bar, three amber lights set over the shelves, RTR's mark on the driver's side. Read off RTR's square picture, 1.677 mm a pixel
// with the headlamps as the scale [P]; RTR gives no sizes.
import { Bag, NOSE, drape, dense, box, circle } from '../../bag.js';
import { plate } from '../../shapes.js';
import { fewer } from '../../detail.js';
import { back, shell, mirrored, LAMP, RING, FRAME } from '../front.js';
import { rtr, wound } from './hardware.js';

const u = (px) => (px - 692.5) * 1.677, v = (py) => 599 - (py - 441) * 1.677;
/** One shelf of scallops: each runs flat and turns up (dir 1) or down into the cusp it shares with its neighbour. y: its flat, off: where a cusp stands. */
function shelf(B, y, off, dir, deep = 58) {
  const P = 141, r = 25, t = 5.6, n = fewer(6, 3), side = 487;
  for (let k = -5; k <= 7; k++) {
    const a = Math.max(-side, off + k * P), b = Math.min(side, off + (k + 1) * P); if (b - a < 60) continue;
    const line = (q) => { const L = [], R = r + 3; for (let i = 0; i <= n; i++) { const w = Math.PI / 2 * i / n; L.push([a + R - (R - q) * Math.cos(w), y + dir * (R - (R - q) * Math.sin(w))]); } for (let i = 0; i <= n; i++) { const w = Math.PI / 2 * (1 - i / n); L.push([b - R + (R - q) * Math.cos(w), y + dir * (R - (R - q) * Math.sin(w))]); } return L; };
    B.add(drape(plate(dense(wound([...line(0), ...line(t).reverse()].map(p => [...p, 0])), 60), deep, { e: 1.3, corner: 0, n: 2 }), back(-2 + 62 - deep)), 'mesh');
  }
}
export function build(M, { note = () => {} } = {}) {
  const B = new Bag(M, 'rtr-grille', NOSE('rtr-grille-middle')), put = (g, d, m, two = false) => B.add(drape(g, back(d)), m, two), W = 492;
  // the frame, cut out for the lamps, their bars and the middle
  shell(B, mirrored([[0, 440, 0], [W, 440, 22], [W, 572, 3], ...circle(LAMP.u, LAMP.v, RING, 44, -167, 167), [W, 632, 3], [W, 722, 22], [0, 722, 0]]), note, 'gloss', [[0, 418, 0], ...FRAME.filter(([x]) => x >= 560)]);
  put(plate(dense(box(-812, 812, 420, 740), 50), 4, { e: 1, corner: 0, n: 1 }), 96, 'dark');
  // lower shelves hang like roof tiles, the upper ones stand the other way up
  for (const [py, o] of [[488, 482], [508, 440], [529, 482]]) shelf(B, v(py), u(o), 1); for (const [py, o] of [[371, 482], [390, 440], [409, 482]]) shelf(B, v(py), u(o), -1);
  // the bar with its camera
  put(plate(dense([[-424, v(463), 8], [424, v(463), 8], [424, v(429), 8], [-424, v(429), 8]], 40), 40, { e: 3, corner: 8, n: 3 }), 32, 'face'); for (const s of [1, -1]) put(plate(dense(wound([[s * 420, v(455), 0], [s * 494, v(452), 0], [s * 494, v(430), 0], [s * 420, v(430), 0]]), 30), 24, { e: 2, corner: 0, n: 1 }), 40, 'face');
  put(plate(box(u(681), u(704), v(462), v(432), 5), 12, { e: 3, corner: 5, n: 3 }), -6, 'trim'); put(plate(circle(0, v(448), 8, 24), 4, { e: 2, corner: 0, n: 3 }), -9, 'lensball');
  // RTR's mark: a black plate with a paler line along it
  for (const [w, h, d, m] of [[0.21, 3.2, -8, 'gloss'], [0.05, 0.8, -11, 'grey']]) put(rtr(46, { weight: w, rise: h, sink: 1 }).translate(352, v(446), 0), d, m);
  // white blades, each behind a clear cover in a black rim
  for (const P of [[[371, 424], [394, 424], [394, 370], [372, 370]], [[336, 530], [356, 535], [394, 490], [394, 471], [373, 471], [373, 491]]]) { const Q = (k) => { const L = P.map(([a, b]) => [-u(a), v(b)]), c = [0, 1].map(i => L.reduce((s, p) => s + p[i], 0) / L.length); return wound(L.map(([x, y]) => [x + Math.sign(x - c[0]) * k, y + Math.sign(y - c[1]) * k, 3 + k])); }; put(plate(dense(Q(3), 30), 6, { e: 2, corner: 3, n: 2 }), -8, 'trim', true); put(plate(dense(Q(-1.5), 30), 4, { e: 1.6, corner: 2, n: 3 }), -12.6, 'drl', true); }
  // Ford's own amber lights, moved over
  for (const px of [608, 692.5, 777]) { const c = [u(px), v(382)]; put(plate(box(c[0] - 25, c[0] + 25, c[1] - 11, c[1] + 11, 10), 26, { e: 2.4, corner: 10, n: 2 }), 6, 'trim'); put(plate(box(c[0] - 19, c[0] + 19, c[1] - 7.5, c[1] + 7.5, 7), 5, { e: 2.6, corner: 7, n: 3 }), -18, 'marker'); for (const d of [-9, -3, 3, 9]) put(plate(circle(c[0] + d, c[1], 2.5, 10), 1, { e: 0.6, corner: 0, n: 1 }), -23.4, 'glow'); }
  return B.done();
}
