// The bracelet: the Supersede's (../horage-supersede/bracelet.js) with this watch's joints and rounding (dims.js, BAND) and its centre links by a
// name of their own, since they are sold polished or brushed. Not async and paints nothing: tools/watch3d-loopcheck.mjs runs it in node.
import { buildBracelet as links } from '../horage-supersede/bracelet.js';
import { BAND } from './dims.js';

export const BRACELET = BAND;
export const buildBracelet = (o) => links({ ...o, F: o.F || {}, B: BAND, face: 'centre' });
