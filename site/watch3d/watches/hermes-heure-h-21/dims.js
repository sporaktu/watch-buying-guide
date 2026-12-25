// Measures of the Heure H Mini in mm. x right, y up to 12, z out of the dial, z 0 the underside of the mid-case.
// Across and down: read off the maker's front of W403480WW00, the square body set to 17.2 mm.
// Heights (z): estimates, held to the one published thickness, 7 mm for the Medium [P]; see research/watch3d/hermes-heure-h.md.
import { sizeOf } from '../../families/heure-h/size.js';

export const D = {
  bodyX: 8.6, barY: 8.471, footX1: 9.98, footX0: 5.13, notchX: 6.44, footY: 12.1, footEnd: 1.4, hollowY: 9.2, notchY: 9.3, notchR: 0.35, rimX: 6.8, openX: 6.26, frameX: 3.85, frameY: 3.9, strapW: 12.7, minuteLen: 5, hourLen: 3,
  figureY: -0.1, crownR: 1.68, crownL: 1.85, crownZ: 2.4,
  backZ: -1.3, dialZ: 3.1, hourZ: 3.45, minuteZ: 3.7, pinZ: 3.9, glassUnder: 4.2, topZ: 4.8, footZ: 3.1, glassTop: 4.9,
};

export const size = sizeOf({ D, over: { body: 17.2, feet: 20, tall: 24.2 }, band: { STRAP: { heading0: -12 * Math.PI / 180 } }, bracelet: { LINKS: { heading0: -10 * Math.PI / 180, pitch: 4.5, segments: 16, flat: 2, width: 12.5, gapX: 0.12, gapA: 0.6, corner: 0.6, round: 0.26 } } });
