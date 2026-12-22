// The dial and hands of the 134300 and 134303, the current Oyster Perpetual 41: only what differs from the first reference, the 124300, whose
// figures stand in the part files (site/watch3d/families/oyster-perpetual/). For dims-134300.js: D goes into its D, tables into sizeOf().
// [R] print off the bare black dial 134300-0008 at 29.25 px a mm, its scale set by the hour squares of the front; markers and hands off the
// fronts at 45.81 px a mm, put back square on from 6.2 degrees. Heights are not here: they are the body's.

/** The figures of dims.js's D that belong to the dial and the hands. */
export const D = {
  dialR: 15.2,                        // where the dial ends and the rehaut starts
  trackR0: 14.03, trackR1: 14.82,     // minute strokes
  pipMid: 14.4,                       // middle of the hour squares
  batonR0: 9.51, batonR1: 13.36,      // single batons
  doubleR0: 9.205, doubleR1: 13.505,  // the pairs at 3, 6 and 9
  hourLen: 9.11, hourTail: 2.75,
  minuteLen: 14.18, minuteTail: 2.62,
  secondsLen: 14.66, secondsTail: 3.87,
};

export const tables = {
  dial: {
    ROLEX: { y0: 6.24, cap: 0.837, at: { R: [-2.77, -1.71], O: [-1.55, -0.58], L: [-0.37, 0.49], E: [0.66, 1.6], X: [1.72, 2.77] } },
    LINES: [
      { text: 'OYSTERPERPETUAL', y0: 5.19, cap: 0.642, w: 0.108, at: [[-5.07, -4.49], [-4.49, -3.85], [-3.78, -3.2], [-3.1, -2.55], [-2.43, -1.92], [-1.79, -1.19],
        [-0.79, -0.18], [-0.12, 0.41], [0.53, 1.14], [1.23, 1.85], [1.89, 2.41], [2.51, 3.05], [3.13, 3.74], [3.8, 4.5], [4.61, 5.07]] },
      { text: 'SUPERLATIVECHRONOMETER', y0: -5.755, cap: 0.587, w: 0.088, at: [[-4.76, -4.4], [-4.35, -3.97], [-3.89, -3.52], [-3.45, -3.12], [-3.01, -2.66], [-2.56, -2.26],
        [-2.21, -1.8], [-1.79, -1.45], [-1.38, -1.28], [-1.22, -0.8], [-0.73, -0.41], [-0.1, 0.26], [0.34, 0.71], [0.81, 1.17], [1.23, 1.6], [1.7, 2.07], [2.17, 2.53],
        [2.63, 3.05], [3.15, 3.48], [3.55, 3.9], [3.97, 4.29], [4.4, 4.76]] },
      { text: 'OFFICIALLYCERTIFIED', y0: -6.655, cap: 0.585, w: 0.088, at: [[-3.66, -3.29], [-3.21, -2.89], [-2.78, -2.46], [-2.36, -2.26], [-2.17, -1.81], [-1.72, -1.63],
        [-1.55, -1.13], [-1.04, -0.75], [-0.68, -0.38], [-0.35, 0.05], [0.31, 0.67], [0.76, 1.08], [1.19, 1.55], [1.6, 1.94], [2.03, 2.12], [2.22, 2.54], [2.66, 2.75],
        [2.86, 3.18], [3.29, 3.66]] },
    ],
    EDGE: { r: 14.562, cap: 0.33, w: 0.068, text: 'SWISSMADE',
      at: [[-2.67, -2.28], [-2.26, -1.74], [-1.68, -1.61], [-1.56, -1.17], [-1.12, -0.73], [0.73, 1.22], [1.27, 1.75], [1.8, 2.23], [2.28, 2.67]] },
    EDGE_CORONET: { y: -14.4, h: 0.663, w: 0.7 },
    // the dials of the hundred years (134303-0001): a larger ROLEX, and 100 YEARS in place of SWISS (coronet) MADE
    ROLEX_100: { y0: 6.196, cap: 1.057, at: { R: [-3.48, -2.17], O: [-1.94, -0.75], L: [-0.46, 0.61], E: [0.84, 2.0], X: [2.17, 3.47] } },
    EDGE_100: { r: 14.643, cap: 0.455, w: 0.083, text: '1ooYEARS',
      at: [[-2.56, -2.3], [-2.22, -1.64], [-1.56, -0.99], [-0.73, -0.12], [0, 0.51], [0.57, 1.23], [1.32, 1.93], [2.03, 2.56]] },
    STROKE: { w: 0.165 },
    PIP: { side: 0.8, round: 0.06 },
    // upright ends: the two long sides alone are bevelled, and round the lume lies a flat rim, broad at the ends
    BATON: { w: 1.25, pair: 1.245, bevel: 0.15, end: 0.025, rim: 0.055, rimEnd: 0.175, round: 0.1, tilt: [49, 11], tone: [0.9, 0.8] },
    CREST: { h: 3.65, y: 11.54 },
    INKS: { c: '#32a0cc' },     // the mosaic's pale blue
  },
  hands: {
    SHINE: { lean: 15, fan: 1.5, split: true },     // [R] one facet near white, the other dark
    HOUR: { half: 0.7, taper: 0.0236, lume: [4.86, 8.15, 0.31] },
    MINUTE: { half: 0.665, taper: 0.0166, lume: [4.9, 13.14, 0.255] },
    SECONDS: { half: 0.31, taper: 0.0158 },
    CAP: { r: 0.86, bevel: 0.1, holeR: 0.2, pinR: 0.13 },
  },
};
