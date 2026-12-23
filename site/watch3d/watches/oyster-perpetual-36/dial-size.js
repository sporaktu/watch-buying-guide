// The dial and hands of the Oyster Perpetual 36 (126000 and 126003): only what differs from the 41's first reference, whose figures stand
// in the part files (site/watch3d/families/oyster-perpetual/). For dims.js: D goes into its D, tables into sizeOf().
// [R] print off the bare black dial 126000-0014 at 32.47 px a mm, its scale set by the hour squares of the front; markers and hands off the
// fronts at 45.81 px a mm, put back square on from 6.2 degrees. Heights are not here: they are the body's.

/** The figures of dims.js's D that belong to the dial and the hands. */
export const D = {
  dialR: 13.8,                        // where the dial ends and the rehaut starts
  trackR0: 12.735, trackR1: 13.515,   // minute strokes
  pipMid: 13.145,                     // middle of the hour squares
  batonR0: 9.275, batonR1: 12.335,    // single batons
  doubleR0: 8.83, doubleR1: 12.485,   // the pairs at 3, 6 and 9
  hourLen: 8.0, hourTail: 2.5,
  minuteLen: 12.31, minuteTail: 2.49,
  secondsLen: 13.44, secondsTail: 4.36,
};

export const tables = {
  dial: {
    ROLEX: { y0: 6.48, cap: 0.794, at: { R: [-2.59, -1.61], O: [-1.45, -0.55], L: [-0.35, 0.46], E: [0.62, 1.5], X: [1.61, 2.59] } },
    LINES: [
      { text: 'OYSTERPERPETUAL', y0: 5.48, cap: 0.587, w: 0.1, at: [[-4.64, -4.11], [-4.11, -3.52], [-3.46, -2.92], [-2.84, -2.32], [-2.23, -1.76], [-1.63, -1.08],
        [-0.73, -0.16], [-0.1, 0.36], [0.48, 1.03], [1.12, 1.68], [1.72, 2.21], [2.28, 2.79], [2.86, 3.4], [3.47, 4.1], [4.2, 4.64]] },
      { text: 'SUPERLATIVECHRONOMETER', y0: -5.89, cap: 0.587, w: 0.09, at: [[-4.74, -4.38], [-4.32, -3.95], [-3.86, -3.5], [-3.43, -3.1], [-3, -2.63], [-2.55, -2.25],
        [-2.2, -1.78], [-1.78, -1.45], [-1.36, -1.27], [-1.21, -0.8], [-0.75, -0.42], [-0.1, 0.26], [0.34, 0.71], [0.8, 1.16], [1.22, 1.59], [1.69, 2.06], [2.15, 2.52],
        [2.61, 3.04], [3.12, 3.46], [3.53, 3.87], [3.95, 4.27], [4.38, 4.74]] },
      { text: 'OFFICIALLYCERTIFIED', y0: -6.79, cap: 0.586, w: 0.09, at: [[-3.65, -3.28], [-3.19, -2.87], [-2.76, -2.45], [-2.35, -2.25], [-2.17, -1.8], [-1.73, -1.62],
        [-1.55, -1.12], [-1.06, -0.75], [-0.67, -0.38], [-0.35, 0.05], [0.3, 0.66], [0.75, 1.07], [1.18, 1.55], [1.59, 1.93], [2.01, 2.11], [2.21, 2.53], [2.63, 2.73],
        [2.83, 3.16], [3.26, 3.65]] },
    ],
    EDGE: { r: 13.277, cap: 0.33, w: 0.07, text: 'SWISSMADE',
      at: [[-2.45, -2.06], [-2.05, -1.52], [-1.47, -1.39], [-1.34, -0.94], [-0.91, -0.51], [0.5, 1.01], [1.04, 1.54], [1.58, 2.03], [2.07, 2.45]] },
    EDGE_CORONET: { y: -13.11, h: 0.669, w: 0.71 },
    // the dials of the hundred years (126003-0001): a larger ROLEX, and 100 YEARS in place of SWISS (coronet) MADE
    ROLEX_100: { y0: 6.444, cap: 0.961, at: { R: [-3.18, -1.98], O: [-1.77, -0.68], L: [-0.415, 0.575], E: [0.77, 1.85], X: [2.0, 3.18] } },
    EDGE_100: { r: 13.363, cap: 0.413, w: 0.078, text: '1ooYEARS',
      at: [[-2.33, -2.09], [-2.02, -1.49], [-1.43, -0.9], [-0.66, -0.11], [0, 0.46], [0.51, 1.11], [1.2, 1.75], [1.84, 2.33]] },
    STROKE: { w: 0.15 },
    PIP: { side: 0.745, round: 0.06 },
    // a bevel all round with mitred corners, down to the lume with hardly a rim
    BATON: { w: 1.07, pair: 1.035, bevel: 0.15, end: 0.15, rim: 0.025, rimEnd: 0.035, round: 0.05, tilt: [49, 49], tone: [1, 0.8] },
    CREST: { h: 3.38, y: 10.53 },
    RIM: { r: 15.8 },
  },
  // [R] what the 36's own fronts show otherwise: the green, the turquoise and the candy pink kept their references when Rolex changed the
  // others in 2025, and are the older gloss lacquers
  faces: {
    'green-matt': { ground: '#00663b', fall: 0.4, mirror: true },
    black: { ground: '#1f2021', fall: 1.0 },
    'candy-pink': { ground: '#ebd1de', fall: 0.04, mirror: true },
    silver: { dark: '#b6b1ac', pale: '#f2eee9' },
    slate: { dark: '#373838', pale: '#a8a8a8', fan: 0.8 },
  },
  hands: {
    SHINE: { lean: 15, fan: 1.5, split: true },     // [R] one facet near white, the other dark
    HOUR: { half: 0.62, taper: 0.023, hub: 1.15, lume: [3.98, 7.02, 0.26] },
    MINUTE: { half: 0.54, taper: 0.0133, hub: 1.0, lume: [4.03, 11.3, 0.225] },
    SECONDS: { half: 0.245, taper: 0.0125, hub: 0.8 },
    CAP: { r: 0.75, bevel: 0.08, holeR: 0.18, pinR: 0.12 },
  },
};
