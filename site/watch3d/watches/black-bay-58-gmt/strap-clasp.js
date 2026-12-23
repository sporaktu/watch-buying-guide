// The rubber strap's clasp: Tudor's T-fit (families/tudor/tfit-clasp.js). End piece, catch and width are the three-link bracelet's; the
// cover is 2 mm longer, and the strap itself runs in under the catch's lip and under the cover's open end.
import { tfitClasp } from '../../families/tudor/tfit-clasp.js';
import { STRAP, solveStrap } from './strap-band.js';
import { shield } from './emblem.js';

export const buildClasp = tfitClasp({
  width: STRAP.claspWidth, thickness: STRAP.thickness, centre: 9, claspOut: STRAP.claspOut, arc: solveStrap().clasp, shield,
  ends: { kind: 'rubber' }, figures: { windowS: [38.2, 42.6], wordsS: 23.2 },     // [E] moved with the longer cover
});
