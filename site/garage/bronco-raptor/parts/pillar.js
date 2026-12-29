// Baja Designs' XL80 lamps at the foot of the windshield pillars, 447751UP: 4.43 in. square, 3.65 in. deep [M], each in its bare steel bracket on a
// plate that goes under the two bolts beside the mirror. Ford's antenna stands just inside the passenger's lamp.
import { Bag } from '../../bag.js';
import { plate, roundBox, tube } from '../../shapes.js';
import { lay } from './steel.js';
import { front, strap, xl, hex } from './hardware.js';

const X = 566, Y = 984, Z = 748;
export function build(M) {
  const B = new Bag(M, 'pillar');
  for (const s of [1, -1]) {
    const to = front(X, Y, s * Z), turned = (g) => to(g.rotateY(s * 0.05)); lay(B, xl('80', 92), turned);
    // the bracket goes round the lamp from below, its two arms bolted to the housing
    B.add(turned(strap([[-60, 20, -46], [-60, -63, -46], [60, -63, -46], [60, 20, -46]], 24, 3, { r: 7 })), 'steel');
    for (const q of [-1, 1]) for (const [y, r] of [[8, 5], [-20, 4]]) B.add(turned(hex(r).rotateY(q * Math.PI / 2).translate(q * 61.4, y, -46)), 'ringbolt');
    B.add(turned(plate([[-26, -14, 6], [26, -14, 6], [26, 14, 6], [-26, 14, 6]], 4, { e: 1, corner: 6, n: 1 }).rotateX(-Math.PI / 2).translate(0, -69, -46)), 'hammer');
    B.add(turned(hex(6.5).rotateX(-Math.PI / 2).translate(0, -61.4, -46)), 'ringbolt');
    // the plate it stands on, over the cowl's corner and under the two accessory bolts
    B.add(roundBox(112, 6, 66, 2.4, 2).translate(622, 911, s * 752), 'hammer'); for (const x of [650, 667]) B.add(hex(6).rotateX(-Math.PI / 2).translate(x, 914, s * (x < 660 ? 738 : 766)), 'satin');
    B.add(tube([[X + 88, Y - 20, s * Z], [X + 118, Y - 34, s * (Z - 8)], [X + 116, 915, s * (Z - 20)]], 3.4, { r: 24, n: 8 }), 'rubber');
  }
  return B.done();
}
