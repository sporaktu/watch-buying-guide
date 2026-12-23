// The three-link riveted bracelet: families/tudor/rivet-link.js with the figures of rivet-band.js, in steel or with a gold centre row.
import { rivetLink } from '../../families/tudor/rivet-link.js';
import { GOLD, STEEL, rivetBand } from './rivet-band.js';

export const BRACELET = STEEL;

const make = {};
export const buildBracelet = (o) => (make[o.gold ? 'gold' : 'steel'] ||= rivetLink(rivetBand(o.gold ? GOLD : STEEL)))(o);
