// IAG's X-Brace for the Raptor, F3191: one casting in place of both of Ford's gate hinges, on the gate's outer face, with the spare's carrier bolted
// over its inner end. Traced off IAG's square picture of a Raptor without its spare (0.88 px to a mm, the horse and the gate's seam as the scale) [P].
import { Bag, circle, box } from '../../bag.js';
import { plate, roundBox, tube } from '../../shapes.js';
import { insetPoly, roundPoly } from '../../../watch3d/kit/geo.js';
import { hex, wound } from './hardware.js';
import { detail } from '../../detail.js';

const MID = 675, at = ([x, y, r = 5]) => [644 - (1036 - x) / 0.88, 621 - (y - MID) / 0.89, r], flip = (L) => [...L].reverse().map(([x, y, ...r]) => [x, 2 * MID - y, ...r]);
export function build(M) {
  const B = new Bag(M, 'xbrace'), put = (P, x, t, m, o = {}) => B.add(plate(wound(P), t, { e: 3, corner: 5, n: 3, ...o }).rotateY(Math.PI / 2).translate(x, 0, 0), m);
  // the base: from under the carrier out to the hinges, with a window at each side of the cross
  const low = [[1036, 675, 0], [1036, 886, 3], [902, 886, 22], [818, 878, 18], [800, 862, 26], [770, 808, 20], [738, 808, 20], [716, 840, 16], [600, 850, 10]].slice(1), half = [...low].map(at);
  const inner = [[908, 780, 14], [922, 818, 20], [946, 834, 14], [1036, 834, 3]];
  const right = [...flip(inner), ...inner].map(at), left = [...flip(low), ...low];
  void left; void half;
  const outline = [...inner.map(at), ...low.map(at), ...flip(low).map(at), ...flip(inner).map(at)]; void right;
  const winL = [[678, 626, 6], [696, 622, 10], [728, 675, 6], [696, 728, 10], [678, 724, 6]].map(at), winR = [[833, 675, 6], [860, 634, 8], [880, 644, 8], [886, 664, 8], [886, 686, 8], [880, 706, 8], [860, 716, 8]].map(at);
  put(outline, 3632, 26, 'hammer', { holes: [winL, winR].map(wound), e: 6, n: 4 });
  // the cross itself stands out of it
  const armLow = [[830, 675, 8], [838, 692, 8], [922, 818, 20], [946, 836, 14], [1034, 836, 3], [1034, 884, 3], [918, 884, 14], [898, 873, 14], [812, 742, 12], [800, 727, 12], [784, 727, 12], [770, 740, 12], [716, 832, 10], [668, 836, 8], [664, 786, 10], [746, 690, 8], [752, 675, 8]];
  put([...armLow.map(at), ...flip(armLow).slice(1, -1).map(at)], 3650, 28, 'hammer', { e: 8, n: 4 });
  // shallow pockets along both arms and the upright between them: a fine raised rim round a floor that lies lower
  const POCK = [[[814, 712], [838, 720], [838, 738], [831, 744]], [[848, 736], [868, 756], [850, 770], [842, 764]], [[858, 782], [878, 774], [878, 798], [872, 802]], [[886, 800], [902, 818], [888, 831], [880, 825]], [[902, 832], [918, 825], [919, 858], [914, 862]]];
  for (const P of [...POCK, ...POCK.map(flip)]) { const L = roundPoly(wound(P.map(p => at([...p, 4]))), 4, 3).map(p => [...p, 0]); put(L, 3677.4, 1.8, 'hammer', { e: 0.7, corner: 0, n: 1, holes: [insetPoly(L, 2.6).map(p => [p[0], p[1], 0])] }); }
  for (const P of [[[880, 626], [900, 600], [900, 648]], [[880, 724], [900, 702], [900, 750]], [[894, 655], [900, 655], [900, 696], [894, 696]]]) { const L = wound(P.map(p => at([...p, 3]))); put(L, 3657.4, 1.2, 'trim', { e: 0.5, corner: 3, n: 1 }); }
  // hinges: each arm ends in a knuckle over the gate's seam, held by a bolt in a long recess
  for (const s of [1, -1]) {
    const y = at([0, MID + s * 184])[1], bolted = (x, yy, r, m = 'satin', d = 3678) => B.add(hex(r).rotateY(Math.PI / 2).translate(d, yy, -at([x, 0])[0]), m);
    put(box(at([963, 0])[0], at([1010, 0])[0], y - 17, y + 17, 17), 3677.4, 1.2, 'dark', { e: 0.4, corner: 0, n: 1 }); bolted(976, y, 8); put(circle(at([940, 0])[0], y, 4, 14), 3677.4, 0.9, 'dark', { e: 0.3, corner: 0, n: 1 }); bolted(844, y + s * 1, 8, 'satin', 3658);
    B.add(roundBox(44, 56, 26, 8, 3).translate(3654, y, -652), 'hammer'); B.add(tube([[3668, y - 27, -646], [3668, y + 27, -646]], 12, { n: 16 }), 'hammer'); B.add(plate([[-62, -24, 4], [0, -27, 4], [0, 27, 4], [-62, 24, 6]], 13, { e: 3, corner: 5, n: 2 }).rotateY(Math.PI / 2).translate(3646, y, -716 - 0), 'hammer');
  }
  // the carrier's two bolts through its inner end, where it can be seen beside the spare
  for (const s of [1, -1]) B.add(hex(9).rotateY(Math.PI / 2).translate(3659, at([0, MID + s * 110])[1], -at([640, 0])[0]), 'satin'); void detail;
  return B.done();
}
