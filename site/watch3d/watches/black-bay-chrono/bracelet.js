// The five-link bracelet's links and its two end links. How they are made is families/tudor/five-link.js, which the Black Bay 58
// GMT shares; the figures and the loop are band.js's (solveBand). The clasp, from pin 17 of one half to pin 17 of the other, is clasp.js's.
import { fiveLink } from '../../families/tudor/five-link.js';
import { BAND, ROW_FINISH, rowsAt, rowsOf, bandWidth, solveBand } from './band.js';
import { lugSlope, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

export const buildBracelet = fiveLink({ band: BAND, rows: { rowsAt, rowsOf, finish: ROW_FINISH }, bandWidth, solveBand, lugs: { lugSlope, lugUnder, underLugTop } });
