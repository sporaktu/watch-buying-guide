// The five-link bracelet of ref. M7939G1A0NRU-0003 (five-band.js has its figures): Tudor's own, shared with the Black Bay Chrono.
import { fiveLink } from '../../families/tudor/five-link.js';
import { FIVE, FINISH, SCREWS, LUGS, END, rowsAt, rowsOf, bandWidth, solveFive } from './five-band.js';

export const BRACELET = FIVE;

export const buildBracelet = fiveLink({ band: FIVE, rows: { rowsAt, rowsOf, finish: FINISH }, bandWidth, solveBand: solveFive, lugs: LUGS, end: END, screws: SCREWS });
