// The Tubogas bracelet: two strips wound side by side round a flat tube, which is itself wound round the wrist as a spring.
// No link, no pin, no clasp. It is drawn flat and bent by the kit (site/watch3d/kit/coil.js, which says what u, s and v are).
// Measurements in mm, read off the maker's front pictures (18.4 px a mm) and its true side view (21.2 px a mm); how they were
// read is in research/watch3d/serpenti-tubogas.md.
import { makeBand } from '../../kit/coil.js';

export const RIB = {
  pitch: 2.55,               // from rib to rib on the tube's middle line: 65 ribs a turn  [R]
  step: 0.36,                 // how far each rib stands over the ledge behind it  [R]
  flat: 0.84,                // the share of the pitch its flat face takes  [R]
  cap: 2.6,                  // the plain steel ring where the strips begin  [R]
  tail: 8,                   // the rounded end  [R]
  round: 0.95,               // the tube's long edges
  crown: 0.034,              // how far its broad faces are domed, as a share of the width
};

const SHAPE = {
  start: { at: [0, -19.6, 3.8], away: [-0.951, -0.309] },      // the neck looks 18 degrees down
  centre: [-3.8, -14.9], round: 26.3, within: 21.5,            // the free spring: 24.1 mm inside, 28.5 outside  [R] side
  thick: [[0, 5.5], [3, 5.1], [10, 4.7], [40, 4.45], [120, 4.3], [420, 3.9]],
};

/** wraps: 1 or 2, how many whole turns lie beside the watch. lead: how far along the arm the middle line is, by degrees round it. */
export const BANDS = {
  1: () => makeBand({
    ...SHAPE, length: 240, turns: 1,
    width: [[0, 17], [15, 16], [40, 14.4], [80, 12.8], [147, 10.6], [200, 8.8], [240, 7.2]],
    lead: [[130, 0], [180, -1], [225, -2.5], [270, -5], [315, -9], [360, -13.5], [405, -17], [450, -19.3], [495, -20.6], [540, -21.3], [600, -22.4], [657, -23.5]],
  }),
  2: () => makeBand({
    ...SHAPE, length: 404, turns: 2,
    width: [[0, 17], [15, 16.2], [60, 14.8], [147, 12.5], [312, 9], [404, 7.2]],
    lead: [[130, 0], [180, -1], [225, -2.7], [270, -5.5], [315, -9.8], [360, -14.5], [405, -18.3], [450, -21], [540, -24], [630, -27.8], [720, -32], [810, -35.1], [900, -38], [1010, -42]],
  }),
};
