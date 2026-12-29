// RTR's rock sliders for the four-door: a 1.75 in. tube round a 4 in. tread of plate with five slots, 7 in. wide at its rear end, where RTR's mark is
// cut through [M]; three folded mounts a side reach in to the frame. The outline is read off RTR's picture from above (2.93 mm a pixel) [P].
import { Bag } from '../../bag.js';
import { plate, tube, roundBox } from '../../shapes.js';
import { slot, wound, rtr, hex, strap } from './hardware.js';
import { weld } from './steel.js';

const IN = 842, OUT = 926, KICK = 1000, Y = -14, R = 22.2;
export function build(M) {
  const B = new Bag(M, 'sliders'), flat = (g) => g.rotateX(-Math.PI / 2);         // a sheet drawn as (x, -z)
  const rim = [[742, Y, IN - 4], [818, Y, OUT], [2050, Y, OUT], [2140, Y, KICK], [2432, Y, KICK], [2432, Y, IN - 6]];
  B.both(tube(rim, R, { r: 62, n: 16, steps: 8 }), 'hammer');
  B.both(flat(plate(wound([[752, -IN + 6, 4], [2424, -IN + 6, 4], [2424, -KICK + 6, 60], [2146, -KICK + 6, 60], [2056, -OUT + 4, 60], [822, -OUT + 4, 40]]), 5, { e: 1, corner: 6, n: 1, back: true, holes: [[873, 1075], [1195, 1395], [1512, 1717], [1834, 2040], [2160, 2364]].map(([a, b]) => slot((a + b) / 2, -(IN + 32), b - a, 24)) })).translate(0, Y + 9, 0), 'hammer');
  // folded down along its inner edge
  B.both(plate([[748, -40, 6], [2428, -40, 6], [2428, 14, 3], [748, 14, 3]], 5, { e: 1, corner: 4, n: 1, back: true }).translate(0, Y, IN - 9), 'hammer');
  B.both(flat(rtr(40, { rise: 0.3, sink: 0.1, weight: 0.13 }).rotateZ(0)).translate(2268, Y + 14.2, 962), 'dark');
  for (const [a, b, z] of [[1110, 1160, OUT - 21], [1440, 1490, OUT - 21], [1770, 1820, OUT - 21], [2190, 2230, KICK - 21], [2330, 2370, KICK - 21]]) B.both(weld([[a, Y + 14, z], [b, Y + 14, z]], 3), 'hammer');
  for (const x of [1007, 1711, 2230]) {
    // each mount: a channel under the tread, a wedge up to the frame's side and its plate
    B.both(roundBox(150, 6, 190, 2, 1).translate(x, Y - 20, 760), 'hammer'); for (const s of [-1, 1]) B.both(plate([[-690, -36, 6], [-IN, -36, 6], [-IN, 6, 6], [-700, 58, 10], [-640, 58, 6], [-640, 10, 6]], 5, { e: 1, corner: 5, n: 1, back: true }).rotateY(-Math.PI / 2).scale(1, 1, 1).rotateY(Math.PI).translate(x + s * 72, Y, 0), 'hammer');
    B.both(roundBox(170, 96, 7, 2, 1).translate(x, Y + 24, 642), 'hammer'); for (const s of [-1, 1]) B.both(hex(9).translate(x + s * 54, Y + 44, 646), 'satin');
  }
  void strap; return B.done();
}
