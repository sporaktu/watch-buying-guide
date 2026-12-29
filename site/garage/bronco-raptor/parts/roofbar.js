// Baja Designs' XL Linkable roof bar for the Bronco, 447756UP: eight XL Sport lamps joined by links, 51.52 in. from end to end [M], on two bent
// brackets that take the bolts in the windshield header, with one prop under the middle.
import { Bag, drape } from '../../bag.js';
import { plate, roundBox } from '../../shapes.js';
import { lay } from './steel.js';
import { front, strap, xl, hex } from './hardware.js';
import * as D from '../dims.js';

const LONG = 1308.6, N = 8, X = 1000, Y = 1506, STEP = (LONG - 112.5 - 62) / (N - 1);
export function build(M) {
  const B = new Bag(M, 'roofbar'); for (let i = 0; i < N; i++) lay(B, xl('SPORT', 70), front(X, Y, (i - (N - 1) / 2) * STEP));
  // the links: a yoke of two plates with a window between each two lamps, and half a one at both ends
  for (let i = 0; i <= N; i++) { const z = (i - N / 2) * STEP, end = i === 0 || i === N, s = i ? 1 : -1, w = end ? 38 : STEP - 92, c = end ? s * ((N - 1) / 2 * STEP + 56 + 14) : z;
    for (const y of [-17, 17]) B.add(roundBox(26, 7, w, 1.6, 1).translate(X + 34, Y + y, c), 'hammer'); if (!end) for (const q of [-1, 1]) B.add(roundBox(24, 40, 6, 1.5, 1).translate(X + 34, Y, c + q * (w / 2 - 4)), 'hammer'); else { B.add(roundBox(30, 46, 7, 1.6, 1).translate(X + 34, Y, c + s * 15), 'hammer'); B.add(hex(8).rotateY(s * Math.PI / 2).translate(X + 34, Y, c + s * 19), 'steel'); } }
  // the end brackets: up from the header, out under the last lamp and up again to the link's bolt
  const q = (LONG / 2 - 14);
  B.both(drape(plate([[548, 1360, 8], [622, 1360, 8], [622, 1410, 4], [548, 1410, 20]], 4.5, { e: 1.2, corner: 8, n: 2 }), D.shield), 'hammer');
  // a broad plate that faces forward behind the last two lamps: bolted to the header at its inner end, its outer end stands up to the bar's bolt
  B.both(plate([[500, 1396, 8], [q - 28, 1396, 26], [q + 10, 1424, 22], [q + 10, 1524, 8], [q - 30, 1524, 8], [q - 40, 1462, 14], [500, 1450, 10]], 5, { e: 1.4, corner: 8, n: 2, back: true }).rotateY(-Math.PI / 2).translate(1050, 0, 0), 'hammer');
  B.both(roundBox(36, 5, 112, 2, 1).rotateZ(0.7).translate(1036, 1404, 562), 'hammer');
  for (const z of [566, 604]) B.both(drape(hex(6.5).translate(z, 1384, 4.5), D.shield), 'satin');
  B.add(strap([[1042, 1432, 0], [1036, 1450, 0], [1034, 1494, 0]], 46, 4.5), 'hammer'); B.add(roundBox(50, 6, 70, 2, 1).rotateZ(0.5).translate(1034, 1431, 0), 'rubber');
  return B.done();
}
