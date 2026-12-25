// Measures of the Heure H Large in mm. x right, y up to 12, z out of the dial, z 0 the underside of the mid-case.
// Across and down: read off the maker's front of W404257WW00, the square body set to 30.5 mm.
// Heights (z): estimates, held to the one published thickness, 7 mm for the Medium [P]; see research/watch3d/hermes-heure-h.md.
import { sizeOf } from '../../families/heure-h/size.js';

export const D = {
  bodyX: 15.25, barY: 15.021, footX1: 17.27, footX0: 9.2, notchX: 11.46, footY: 20.1, footEnd: 1.8, hollowY: 16.2, notchY: 16.4, notchR: 0.5, rimX: 12.05, openX: 11.6, frameX: 7.05, frameY: 7.15, strapW: 22.6, minuteLen: 9.6, hourLen: 6.1, secondsLen: 9.9,
  crownR: 2.17, crownL: 2.4, crownZ: 2.65,
  backZ: -1.6, dialZ: 3.6, hourZ: 3.95, minuteZ: 4.2, secondsZ: 4.45, pinZ: 4.6, glassUnder: 4.9, topZ: 5.5, footZ: 3.5, glassTop: 5.6,
};

export const size = sizeOf({ D, over: { body: 30.5, feet: 34.6, tall: 40.2 }, band: { STRAP: { heading0: -28 * Math.PI / 180 } } });
