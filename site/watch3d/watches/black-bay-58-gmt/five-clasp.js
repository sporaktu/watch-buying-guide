// The five-link bracelet's clasp: Tudor's T-fit (families/tudor/tfit-clasp.js), 19.7 wide where the other two bands' is 18.1, its
// centre panel and the catch's plate mirror-polished. Along the clasp its pieces are read on Tudor's flat picture as differences from
// the three-link bracelet's on its own (both 28.3 px/mm).
import { tfitClasp } from '../../families/tudor/tfit-clasp.js';
import { FIVE, rowsAt, solveFive } from './five-band.js';
import { shield } from './emblem.js';

const rows = rowsAt(FIVE.widthClasp), RHO = (FIVE.pitch - FIVE.endGap) / 2;

export const buildClasp = tfitClasp({
  width: FIVE.claspWidth, thickness: 3.3, centre: 9.75, claspOut: FIVE.claspOut, arc: solveFive().clasp, shield, panel: 'polished',
  ends: { kind: 'five', knuckle: [rows[4].x0, rows[4].x1], middle: rows[2].x1 },
  figures: {
    nose: RHO, step: 4.55, endS1: 10.9, coverS0: 11.15, panelS0: 13.9, cornerOut: -2.8, cornerIn: -5.2,     // [R]
    lipS0: 2.3, lipS1: 5.7, catchS0: 6.5, catchS1: 10.7, shieldWide: 1.09, block: rows[3].x1 + FIVE.rowGap / 2,   // [R]
    coverPin: 13.7, hS0: 1.8, hS1: 9.5, forkS: 18.1, windowS: [38.4, 42.8], fold: 2.7, wordsS: 24,          // [E] moved with the pieces round them
    wideO: [-2.75, -2.27], slimO: [-2.22, -1.82],                                                            // [E] clear of the thicker links
  },
});
