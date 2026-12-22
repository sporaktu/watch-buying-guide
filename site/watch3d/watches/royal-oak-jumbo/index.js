// The steel Royal Oak "Jumbo" Extra-Thin, ref. 16202ST.OO.1240ST.02. Everything is in make.js; this file says which
// watch it is. Nothing here is pressed or turned by the reader.
import { makeRoyalOak } from './make.js';

export const about = {
  id: 'royal-oak-jumbo',
  label: '3D model of a steel Audemars Piguet Royal Oak "Jumbo": an eight-sided bezel with eight hexagonal screws, brushed faces with polished bevels, a dark blue dial of small raised squares, a date at 3, a tapering steel bracelet and a glass back over the self-winding movement with its pink gold rotor. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the Audemars Piguet Royal Oak "Jumbo" Extra-Thin, ref. 16202ST.OO.1240ST.02.',
  views: { side: { dir: [1, 0.06, 0.1], dist: 182, target: [0, 0, -17] } },
};

export const build = makeRoyalOak({
  id: about.id,
  metal: 'steel',
  dial: { base: '#1d3553', light: '#4f7ba6', dark: '#0d1a2c', print: '#eef1f2', date: '#10203a', dateInk: '#eef1f2', smoke: 0 },
  back: { serial: null, marks: null },
  rotor: 'pink',
});
