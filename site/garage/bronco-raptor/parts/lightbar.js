// Ford Performance by Rigid's bar over the windshield, M-15200K-BRL: one row of 28 lamps, the name inside the glass at both ends and on both end
// caps. Ford gives no size; its length is read off Ford's own front picture against the glass (1200 mm), its height is that of Rigid's SR bars, 69 mm.
import { Bag, drape, box, circle } from '../../bag.js';
import { plate, bolt, roundBox } from '../../shapes.js';
import { cup, rigid, lay } from './steel.js';
import { front, strap, hex } from './hardware.js';
import { fewer } from '../../detail.js';
import * as D from '../dims.js';

const HALF = 600, H = 69, N = 28, PITCH = 37.5, X = 1000, Y = 1487;
export function build(M) {
  const B = new Bag(M, 'lightbar'), L = { satinblack: [], hammer: [], bowl: [], bulb: [], lens: [], ringbolt: [], white: [], inner: [] }, x = HALF - 11, h = H / 2;
  L.satinblack.push(plate(box(-x, x, -h, h, 4), 24, { e: 1.4, corner: 4, back: true, holes: [box(-x + 8, x - 8, -22, 22, 3)] }).translate(0, 0, -20)); L.inner.push(plate(box(-x + 6, x - 6, -24, 24, 0), 1, { e: 0.3, corner: 0, n: 1 }).translate(0, 0, -18));
  L.satinblack.push(roundBox(2 * x, H - 18, 30, 3, 1).translate(0, 0, -36)); for (let k = 0; k < fewer(5, 3); k++) L.satinblack.push(roundBox(2 * x, 3, 40, 0.8, 1).translate(0, -h + 6 + k * (H - 12) / (fewer(5, 3) - 1), -54));
  for (let i = 0; i < N; i++) { const u = (i - (N - 1) / 2) * PITCH; L.bowl.push(cup(16.2, 15, 18).translate(u, 0, 0)); L.bulb.push(plate(circle(0, 0, 4, 10), 1.2, { e: 0.3, corner: 0, n: 1 }).translate(u, 0, -14.4)); L.hammer.push(plate(circle(u, 0, 18, 24), 2, { e: 0.6, corner: 0, n: 1, holes: [circle(u, 0, 16.1, 24)] }).translate(0, 0, -1.4)); }
  L.lens.push(plate(box(-x + 8, x - 8, -22, 22, 3), 2, { e: 0.6, corner: 3, n: 1 }).translate(0, 0, 1)); for (const s of [-1, 1]) L.white.push(rigid(8.4, 0.3).translate(s * (x - 36), 0, -3));
  for (let i = 0; i < 14; i++) for (const y of [-h + 5, h - 5]) L.ringbolt.push(bolt(2.3, 1.2, { sides: 10 }).translate(-x + 26 + i * (2 * x - 52) / 13, y, 4));
  for (const s of [-1, 1]) { L.satinblack.push(roundBox(11, H + 3, 72, 3, 2).translate(s * (HALF - 5.5), 0, -34)); for (const y of [-26, 26]) L.ringbolt.push(bolt(3, 1.6, { sides: 6 }).rotateY(s * Math.PI / 2).translate(s * HALF, y, -10)); L.white.push(rigid(9, 0.3).rotateZ(Math.PI / 2).rotateY(s * Math.PI / 2).translate(s * (HALF + 0.2), 0, -12)); }
  lay(B, L, front(X, Y, 0));
  // each bracket: a foot on the header's bolts, a wing that climbs beside the bar, and the bar's own stud through it
  B.both(drape(plate([[540, 1362, 6], [612, 1362, 6], [612, 1404, 3], [540, 1404, 10]], 5, { e: 1.2, corner: 6, n: 2 }), D.shield), 'hammer');
  B.both(plate([[1010, 1378, 4], [1052, 1408, 6], [1082, 1444, 16], [1078, 1500, 22], [1052, 1518, 20], [1020, 1512, 20], [1010, 1470, 26], [1016, 1420, 30]], 5, { e: 1.2, corner: 8, n: 2, back: true }).translate(0, 0, 607), 'hammer');
  for (const z of [558, 592]) { const g = hex(6.5); B.both(drape(g.translate(z, 1384, 5), D.shield), 'satin'); } B.both(hex(9).translate(1034, 1487, 612), 'satin'); void strap;
  return B.done();
}
