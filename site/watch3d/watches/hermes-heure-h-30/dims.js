// Measures of the Heure H Medium in mm. x right, y up to 12, z out of the dial, z 0 the underside of the mid-case.
// Across and down: read off the maker's front of W404389WW00 (gold plated), the square body set to 26 mm.
// Heights (z): estimates, held to the one published thickness, 7 mm for the Medium [P]; see research/watch3d/hermes-heure-h.md.
import { sizeOf } from '../../families/heure-h/size.js';

export const D = {
  bodyX: 13, barY: 12.805, footX1: 14.55, footX0: 7.8, notchX: 9.65, footY: 16.95, footEnd: 1.6, hollowY: 13.7, notchY: 13.9, notchR: 0.45, rimX: 9.85, openX: 9.4, frameX: 5.6, frameY: 5.65, strapW: 19, minuteLen: 7.7, hourLen: 4.6,
  crownR: 1.78, crownL: 2.0, crownZ: 2.7,
  backZ: -1.5, dialZ: 3.7, hourZ: 4.05, minuteZ: 4.3, pinZ: 4.5, glassUnder: 4.8, topZ: 5.4, footZ: 3.4, glassTop: 5.5,
};

export const size = sizeOf({ D, over: { body: 26, feet: 29.2, tall: 33.9 }, band: { STRAP: { heading0: -22 * Math.PI / 180 } } });
