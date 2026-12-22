// The Datejust 36's own figures for what stands on the dial (dial.js, diamonds.js, roman.js, hands.js, lens.js of
// site/watch3d/families/datejust/): only where they differ from the 41's, which stand in those files.
export const dial = {
  roman: {
    // [R] 126234-0071 at 32.69 px a mm: the numerals, their track and the smaller coronet.
    PLAIN: { r0: 9.65, r1: 12.18, bar: 0.49, slant: 0.5, foot: 0.45, fork: 1.0, spreadV: 0.88, spreadX: 0.86, cut: 0.07, high: 0.34, bevel: 0.05,
      at: { 1: [['I', -0.08, 0]], 2: [['I', -0.54, 0], ['I', 0.47, 0]], 4: [['I', -1.47, 0], ['I', -0.48, 0], ['I', 0.51, 0], ['I', 1.49, 0]], 5: [['V', 0.08, 0]], 6: [['V', -0.52, -2.9], ['I', 1.04, 1.5]], 7: [['V', -1.07, -4.7], ['I', 0.45, 1], ['I', 1.48, 1]], 8: [['V', -1.47, -5], ['I', 0.03, 1.5], ['I', 1.04, 1.5], ['I', 2.03, 1.5]], 9: [['I', -0.84, 0], ['X', 0.76, 0]], 10: [['X', 0.02, 0]], 11: [['X', -0.68, 0], ['I', 0.93, 0]] } },
    AROUND: { crest: [9.15, 12.55], raise: 0.05, track: { inner: 12.84, outer: 13.23, line: 0.075, bar: 0.075, five: 0.12 } },
    // [R] 126200-0017, the Wimbledon.
    RIMMED: { r0: 9.45, r1: 11.68, stem: 0.6, slant: 0.53, serif: 0.15, reach: 0.52, rim: 0.09, topV: 1.07, footV: 0.13, serifV: 0.97, topX: 1.2, serifX: 0.98, reachX: 0.53,
      highRim: 0.1, high: 0.17, edge: 0.05, green: '#0c9f5c', gloss: '#808080',
      at: { 1: [['I', 0.03]], 2: [['I', -0.46], ['I', 0.53]], 4: [['I', -1.45], ['I', -0.47], ['I', 0.51], ['I', 1.48]], 5: [['V', 0.03]], 6: [['V', -0.47], ['I', 1.01]], 7: [['V', -1.01], ['I', 0.37], ['I', 1.37]], 8: [['V', -1.44], ['I', -0.03], ['I', 0.93], ['I', 1.91]], 10: [['X', 0]], 11: [['X', -0.58], ['I', 1.06]] } },
    GREEN: { crest: [8.5, 11.85], bar: { r0: 8.3, r1: 11.93, w: 1.45, lume0: 8.55, lume1: 11.68, lumeW: 1.0 } },
  },
  dial: {
    // [R] the bare dial 126234-0015 at 32.69 px a mm, its middle at (753.4, 751.1): the four lines, each letter's left and right edge.
    LINES: [
      { text: 'OYSTERPERPETUAL', y: [5.19, 5.866], pv: 0.113, ph: 0.087, at: [-5.488, -4.846, -4.846, -4.173, -4.081, -3.469, -3.347, -2.766, -2.643, -2.093, -1.94, -1.297, -0.869, -0.196, -0.135, 0.416, 0.569, 1.211, 1.303, 1.976, 2.037, 2.618, 2.71, 3.291, 3.383, 4.026, 4.117, 4.851, 4.974, 5.463] },
      { text: 'DATeJUST', y: [4.17, 4.91], pv: 0.115, ph: 0.098, at: [-3.561, -2.735, -2.674, -1.725, -1.756, -0.991, -0.869, -0.104, 0.018, 0.752, 0.905, 1.762, 1.854, 2.68, 2.771, 3.536] },
      { text: 'SUPERLATIVECHRONOMETER', y: [-6.05, -5.515], pv: 0.066, ph: 0.068, at: [-4.356, -4.05, -3.989, -3.653, -3.591, -3.255, -3.194, -2.888, -2.796, -2.46, -2.398, -2.123, -2.062, -1.695, -1.664, -1.358, -1.297, -1.205, -1.144, -0.777, -0.716, -0.41, -0.165, 0.171, 0.263, 0.599, 0.661, 1.028, 1.058, 1.395, 1.487, 1.823, 1.915, 2.251, 2.312, 2.71, 2.802, 3.108, 3.169, 3.475, 3.536, 3.842, 3.934, 4.27] },
      { text: 'OFFICIALLYCERTIFIED', y: [-6.795, -6.25], pv: 0.066, ph: 0.068, at: [-3.377, -3.041, -2.98, -2.674, -2.582, -2.276, -2.184, -2.093, -2.031, -1.695, -1.634, -1.542, -1.45, -1.083, -1.022, -0.747, -0.685, -0.41, -0.379, -0.012, 0.202, 0.538, 0.599, 0.936, 1.028, 1.364, 1.395, 1.701, 1.762, 1.884, 1.945, 2.251, 2.343, 2.435, 2.527, 2.832, 2.924, 3.261] },
    ],
    ROLEX_FIT: { sx: 0.944, sy: 1.0, foot: 6.12 },                  // [R] 5.20 wide, 0.81 high
    EDGE: { r: 12.95, foot: 13.125, cap: 0.35, pv: 0.072, ph: 0.062, at: [-2.468, -2.07, -2.075, -1.54, -1.51, -1.407, -1.363, -0.965, -0.941, -0.538, 0.532, 1.048, 1.087, 1.554, 1.603, 2.045, 2.084, 2.462] },
    EDGE_CORONET: { x: 0, y: -12.95, h: 0.69, wide: 1.15 },
    FACET: 0.1,                                                     // [R] the narrower bars' facets: the lume fills all but a thin rim
    MARK_W: 0.12,                                                   // [R] the minute marks
    FIG_R: 12.55,                                                   // [R] 126200-0017: the Wimbledon's minute figures
    FIVE: { w: 0.34, round: 0.07 },                                 // [R] a broad bar at every five, and no figures
    RIM: { r: 16.2, high: 2.77 },                                   // [E] the bezel's shadow, the 41's scaled by the dials' radii (13.78 / 14.93)
    OMBRE: [4.15, 7.95, 12.75], OMBRE_LOW: 0.3,                     // [E] scaled the same way
    CREST_HOLE: [9.28, 0.47, 0.2],
    RING_LETTER: 0.72,                                              // [R] height of the rehaut's letters
  },
  // [R] 126234-0027 and 0019 at 32.69 px a mm: the settings, all one shape, and their track, which has no figures.
  diamonds: {
    SET: { r: 11.15, half: 1.24, cut: 0.27, stone: 0.73 },
    PRONG: { from: 1.1, to: 0.62, wide: 0.37, high: 0.45 },          // [R] broad claws from each corner over the stone's edge
    STEPS: [[1.24, 0.27, -0.02], [1.24, 0.27, 0.14], [0.96, 0.3, 0.36], [0.945, 0.3, 0.36], [0.935, 0.3, 0.06], [0.925, 0.46, 0.3], [0.915, 0.46, 0.33]],
    RING: { inner: 12.84, outer: 13.23, line: 0.075, bar: 0.075, open: true, figures: false },
    CREST: [9.05, 12.55],
  },
  // [R] the front of 126234-0015 at 45.81 px a mm: tips, full widths at the tail's end and the tip, and the lume.
  hands: {
    HOUR: { tip: 7.9, ends: [1.28, 0.8], lume: [3.95, 6.85, 0.52] },
    MINUTE: { tip: 12.3, ends: [1.16, 0.76], lume: [4.0, 11.35, 0.44] },
    NEEDLE: [[-4.2, 0.55], [0, 0.45], [12.9, 0.15]],
  },
};

/** Figures of dims.js's D that are not right for the 36. */
export const D = {
  trackR0: 12.6, trackR1: 13.5,                                     // [R] 126234-0015, the bare dial
  batonR0: 8.73, batonR1: 12.35, batonW: 1.17,                      // [R]
  lumeR0: 8.97, lumeR1: 12.13, lumeW: 0.885,                        // [R]
  crestY0: 8.84, crestY1: 12.27,                                    // [R] the applied coronet, 3.43 high
  dateX: 9.21, dateInX: 1.41, dateInY: 0.915, dateHalfX: 1.75, dateHalfY: 1.26,   // [R]
};
