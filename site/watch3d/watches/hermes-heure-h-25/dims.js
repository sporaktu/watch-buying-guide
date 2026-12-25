// Measures of the Heure H Small in mm. x right, y up to 12, z out of the dial, z 0 the underside of the mid-case.
// Across and down: read off the maker's front of W403486WW00, the square body set to 21 mm.
// Heights (z): estimates. No side view and no published thickness was found yet; see research/watch3d/hermes-heure-h.md.
import { sizeOf } from '../../families/heure-h/size.js';

export const D = {
  bodyX: 10.5, barY: 10.342, footX1: 11.98, footX0: 6.27, notchX: 7.86, footY: 14.6, footEnd: 1.36, hollowY: 11.2, notchY: 11.4, notchR: 0.4, rimX: 7.96, openX: 7.5, frameX: 4.5, frameY: 4.63, strapW: 15.4, minuteLen: 6.2, hourLen: 3.8,
  crownR: 1.65, crownL: 1.85, crownZ: 2.15,
  backZ: -1.1, dialZ: 2.6, hourZ: 2.95, minuteZ: 3.2, pinZ: 3.4, glassUnder: 3.7, topZ: 4.3, glassTop: 4.4,
};

export const size = sizeOf({ D, over: { body: 21, feet: 24, tall: 29.2 } });
