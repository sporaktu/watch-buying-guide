// The three-link bracelet's clasp: Tudor's T-fit (families/tudor/tfit-clasp.js) with this bracelet's figures.
import { tfitClasp } from '../../families/tudor/tfit-clasp.js';
import { BAND, rowsAt, solveBand } from './band.js';
import { shield } from './emblem.js';

const { clasp, halves } = solveBand(), outer = rowsAt(BAND.widthClasp)[2];

export const buildClasp = tfitClasp({
  width: BAND.claspWidth, thickness: BAND.thickness, centre: BAND.centreW, claspOut: BAND.claspOut, arc: clasp, shield,
  ends: { kind: 'three', knuckle: [outer.x0, outer.x1], halves },
});
