// The steel Royal Oak "Jumbo" Extra-Thin, ref. 16202ST.OO.1240ST.02. Everything is in make.js; this file says which
// watch it is. Nothing here is pressed or turned by the reader.
import { makeRoyalOak } from './make.js';

export const about = {
  id: 'royal-oak-jumbo',
  label: '3D model of a steel Audemars Piguet Royal Oak "Jumbo" with an eight-sided bezel, eight hexagonal screws, brushed surfaces with polished bevels, a dark blue dial of small raised squares, a date at 3, a tapering steel bracelet and a display caseback over the automatic movement with its pink gold rotor. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Audemars Piguet Royal Oak "Jumbo" Extra-Thin, ref. 16202ST.OO.1240ST.02.',
  views: { side: { dir: [1, 0.06, 0.1], dist: 182, target: [0, 0, -17] } },
};

export const build = makeRoyalOak({
  id: about.id,
  metal: 'steel',
  dial: { base: '#26333d', light: '#788b99', groove: '#586166', frame: '#3d4e5c', dark: '#0b1721', print: '#eef1f2', marks: '#eef1f2', ring: '#d6d8da', date: '#101b26', dateInk: '#eef1f2', smoke: null },
  back: { serial: null, marks: null },
  rotor: 'pink',
});
