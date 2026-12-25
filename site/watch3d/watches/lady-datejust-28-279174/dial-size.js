// The Lady-Datejust 28's own figures for what stands on the dial (dial.js, roman.js, faces.js, hands.js of site/watch3d/families/datejust/): only
// where they differ from the 41's, which stand in those files. [R] all of it but where a line says [E].
// N: Rolex's bare dials 279160-0001, 279160-0005, 279163-0001 and 279161-0023 (batons) and 279160-0015 (Roman), 44.7 px a mm, each brought to one
// scale by its own minute marks, the Roman one by its print. F: the fronts of 279160-0002 and 279174-0013, 45.81 px a mm.
export const dial = {
  roman: {
    // The numerals of 279160-0015, each turned upright and enlarged: one piece each, with serifs along two circles and rolled flanks.
    // `wide`, `wall`, `rise`, `end`: the roll's width, the heights of the upright foot and of the roll over it, and where on its arc the top begins [E].
    SERIFED: { r1: 9.42, u1: 9.21, u0: 7.73, r0: 7.52, round: 0.05, wide: 0.095, wall: 0.1, rise: 0.17, end: 72, at: {
      1: [[[-0.41, 'T'], [0.47, 'T'], [0.47, 't'], [0.23, 't'], [0.235, 'b'], [0.465, 'b'], [0.465, 'B'], [-0.455, 'B'], [-0.455, 'b'], [-0.26, 'b'], [-0.25, 't'], [-0.41, 't']]],
      2: [[[-0.8, 'T'], [0.89, 'T'], [0.89, 't'], [0.682, 't'], [0.682, 'b'], [0.865, 'b'], [0.865, 'B'], [-0.825, 'B'], [-0.825, 'b'], [-0.636, 'b'], [-0.636, 't'], [-0.8, 't']],
        [[-0.12, 't'], [0.165, 't'], [0.155, 'b'], [-0.13, 'b']]],
      4: [[[-1.615, 'T'], [1.575, 'T'], [1.575, 't'], [1.382, 't'], [1.382, 'b'], [1.585, 'b'], [1.585, 'B'], [-1.59, 'B'], [-1.59, 'b'], [-1.427, 'b'], [-1.427, 't'], [-1.615, 't']],
        [[-0.955, 't'], [-0.655, 't'], [-0.655, 'b'], [-0.955, 'b']], [[-0.18, 't'], [0.115, 't'], [0.115, 'b'], [-0.18, 'b']], [[0.585, 't'], [0.88, 't'], [0.88, 'b'], [0.585, 'b']]],
      5: [[[-1.155, 'T'], [-0.285, 'T'], [-0.285, 't'], [-0.47, 't'], [-0.068, 8.255], [0.41, 't'], [0.25, 't'], [0.25, 'T'], [1.135, 'T'], [1.135, 't'], [0.975, 't'], [0.22, 'b'], [0.43, 'b'],
        [0.43, 'B'], [-0.515, 'B'], [-0.515, 'b'], [-0.36, 'b'], [-0.99, 't'], [-1.155, 't']]],
      6: [[[-1.64, 'T'], [-0.75, 'T'], [-0.75, 't'], [-0.89, 't'], [-0.5, 8.32], [-0.16, 't'], [-0.34, 't'], [-0.34, 'T'], [1.135, 'T'], [1.135, 't'], [0.895, 't'], [0.905, 'b'], [1.155, 'b'],
        [1.155, 'B'], [0.25, 'B'], [0.25, 'b'], [0.43, 'b'], [0.425, 9.12], [0.36, 9.1], [-0.185, 'b'], [-0.005, 'b'], [-0.005, 'B'], [-0.955, 'B'], [-0.955, 'b'], [-0.755, 'b'], [-1.42, 't'], [-1.64, 't']]],
      7: [[[-1.958, 'T'], [-1.106, 'T'], [-1.106, 't'], [-1.236, 't'], [-0.795, 8.256], [-0.419, 't'], [-0.644, 't'], [-0.644, 'T'], [1.527, 'T'], [1.527, 't'], [1.372, 't'], [1.4, 'b'], [1.562, 'b'],
        [1.562, 'B'], [-0.033, 'B'], [-0.033, 'b'], [0.158, 'b'], [0.135, 9.07], [0.075, 9.06], [-0.454, 'b'], [-0.308, 'b'], [-0.308, 'B'], [-1.256, 'B'], [-1.256, 'b'], [-1.046, 'b'], [-1.758, 't'], [-1.958, 't']],
        [[0.66, 't'], [0.885, 't'], [0.885, 'b'], [0.66, 'b']]],
      8: [[[-2.33, 'T'], [-1.4, 'T'], [-1.4, 't'], [-1.562, 't'], [-1.136, 8.256], [-0.76, 't'], [-1, 't'], [-1, 'T'], [1.983, 'T'], [1.983, 't'], [1.783, 't'], [1.735, 'b'], [1.923, 'b'],
        [1.923, 'B'], [-0.469, 'B'], [-0.469, 'b'], [-0.183, 'b'], [-0.208, 9.04], [-0.25, 9.03], [-0.775, 'b'], [-0.66, 'b'], [-0.66, 'B'], [-1.587, 'B'], [-1.587, 'b'], [-1.42, 'b'], [-2.13, 't'], [-2.33, 't']],
        [[0.308, 't'], [0.544, 't'], [0.494, 'b'], [0.258, 'b']], [[1.046, 't'], [1.296, 't'], [1.22, 'b'], [1.01, 'b']]],
      9: [[[-1.286, 'T'], [0.264, 'T'], [0.264, 't'], [0.136, 't'], [0.44, 8.765], [0.773, 't'], [0.636, 't'], [0.636, 'T'], [1.627, 'T'], [1.627, 't'], [1.42, 't'], [0.795, 8.4], [1.42, 'b'], [1.636, 'b'],
        [1.636, 'B'], [0.5, 'B'], [0.5, 'b'], [0.66, 'b'], [0.418, 7.99], [0.18, 'b'], [0.305, 'b'], [0.305, 'B'], [-1.295, 'B'], [-1.295, 'b'], [-1.09, 'b'], [-1.09, 't'], [-1.286, 't']],
        [[-0.535, 9.16, 0.015], [0.09, 8.38, 0.03], [-0.535, 7.7, 0.015]]],
      10: [[[-1.17, 'T'], [-0.16, 'T'], [-0.16, 't'], [-0.286, 't'], [0.03, 8.8], [0.34, 't'], [0.214, 't'], [0.214, 'T'], [1.215, 'T'], [1.215, 't'], [1.01, 't'], [0.386, 8.48], [1.03, 'b'], [1.215, 'b'],
        [1.215, 'B'], [0.12, 'B'], [0.12, 'b'], [0.27, 'b'], [0.03, 8.03], [-0.21, 'b'], [-0.095, 'b'], [-0.095, 'B'], [-1.17, 'B'], [-1.17, 'b'], [-1.01, 'b'], [-0.286, 8.46], [-0.99, 't'], [-1.17, 't']]],
      11: [[[-1.65, 'T'], [-0.636, 'T'], [-0.636, 't'], [-0.78, 't'], [-0.423, 8.8], [-0.136, 't'], [-0.286, 't'], [-0.286, 'T'], [1.27, 'T'], [1.27, 't'], [1.07, 't'], [1.077, 'b'], [1.27, 'b'],
        [1.27, 'B'], [-0.318, 'B'], [-0.318, 'b'], [-0.18, 'b'], [-0.43, 8.03], [-0.65, 'b'], [-0.523, 'b'], [-0.523, 'B'], [-1.64, 'B'], [-1.64, 'b'], [-1.45, 'b'], [-0.75, 8.43], [-1.45, 't'], [-1.65, 't']],
        [[0.545, 9.2, 0.015], [-0.077, 8.47, 0.03], [0.555, 7.74, 0.015]]],
    } },
    // The coronet stands a little higher than on the baton dials, nothing is printed round the edge, and SWISS MADE with its two coronets stands
    // closer together, at the very edge and a quarter of a millimetre toward 4 o'clock.
    AROUND: { crest: [6.68, 9.4], raise: 0, track: null, edge: { r: 9.6, foot: 9.822, cap: 0.316, at: [-1.146, -0.932, -0.890, -0.548, -0.495, -0.437, -0.381, -0.172, -0.125, 0.086, 0.422, 0.710, 0.770, 1.041, 1.108, 1.358, 1.441, 1.659], coronets: { at: [-0.1658, 0.2195], r: 9.575, h: 0.5, wide: 1.15, bold: 0.02 } } },
  },
  dial: {
    // [R] N: each letter's left and right edge.
    LINES: [
      { text: 'OYSTERPERPETUAL', y: [3.895, 4.359], pv: 0.076, ph: 0.055, at: [-3.767, -3.344, -3.313, -2.887, -2.792, -2.385, -2.294, -1.903, -1.803, -1.423, -1.323, -0.88, -0.581, -0.122, -0.082, 0.311, 0.405, 0.848, 0.922, 1.377, 1.42, 1.802, 1.886, 2.275, 2.353, 2.786, 2.857, 3.343, 3.447, 3.78] },
      { text: 'DATeJUST', y: [3.148, 3.709], pv: 0.09, ph: 0.066, at: [-2.762, -2.129, -2.063, -1.328, -1.349, -0.759, -0.651, -0.055, 0.037, 0.596, 0.74, 1.369, 1.489, 2.091, 2.202, 2.786] },
      { text: 'SUPERLATIVECHRONOMETER', y: [-4.001, -3.596], pv: 0.06, ph: 0.052, at: [-3.416, -3.162, -3.115, -2.85, -2.79, -2.527, -2.47, -2.235, -2.151, -1.902, -1.831, -1.621, -1.582, -1.282, -1.281, -1.03, -0.976, -0.902, -0.853, -0.56, -0.517, -0.281, -0.064, 0.199, 0.259, 0.54, 0.598, 0.853, 0.899, 1.167, 1.245, 1.515, 1.577, 1.84, 1.906, 2.218, 2.283, 2.512, 2.575, 2.816, 2.877, 3.106, 3.194, 3.436] },
      { text: 'OFFICIALLYCERTIFIED', y: [-4.651, -4.244], pv: 0.06, ph: 0.052, at: [-2.626, -2.365, -2.303, -2.077, -1.993, -1.767, -1.686, -1.613, -1.561, -1.304, -1.237, -1.162, -1.109, -0.805, -0.748, -0.532, -0.479, -0.267, -0.226, 0.029, 0.237, 0.491, 0.556, 0.788, 0.87, 1.13, 1.168, 1.411, 1.471, 1.543, 1.617, 1.841, 1.922, 1.995, 2.072, 2.302, 2.387, 2.65] },
    ],
    ROLEX_FIT: { sx: 0.7475, sy: 0.757, foot: 4.539 },     // 4.12 wide, 0.61 high
    TRACK: [],                                                       // no minute figures
    MARKS: Array.from({ length: 60 }, (_, i) => i).filter((i) => i === 0 || i === 15 || (i % 5 && (i < 28 || i > 32))),   // none beside the bars, nor at 28, 29, 31 and 32
    SHORT: { 0: 9.5 },                                               // over the coronet only its outer half
    MARK_W: 0.07,
    EDGE: { r: 9.6, foot: 9.737, cap: 0.32, pv: 0.062, ph: 0.056, at: [-1.961, -1.743, -1.697, -1.346, -1.304, -1.240, -1.193, -0.969, -0.932, -0.713, 0.724, 1.025, 1.079, 1.358, 1.417, 1.674, 1.752, 1.975] },
    EDGE_CORONETS: { at: [-0.2561, 0.2568], r: 9.49, h: 0.5, wide: 1.15, bold: 0.02 },
    FACET: 0.15, FACET_DROP: 0.12, LUME_SUNK: 0.04, LUME_CORNER: 0.06,        // F and N: a facet on all four sides; [E] the depths
    FOUR_FACETS: { 1: [250, 55, 100, 85], 2: [250, 70, 60, 120], 4: [65, 210, 140, 250], 5: [55, 208, 170, 250], 6: [5, 165, 45, 250], 7: [5, 250, 210, 200], 8: [48, 250, 230, 95], 9: [72, 250, 130, 78], 10: [75, 248, 200, 135], 11: [88, 250, 85, 50] },   // F, 279160-0002
    WINDOW: { bow: 0.06, bowIn: 0.02, inner: 0.05, soft: 0.3 },       // N: its upright sides bow outward
    RIM: { r: 12.32, high: 2.5, ink: 0.45 },                         // F: the bezel's shadow, a circle set 3.36 off the middle, fitted to 14 points of 279160-0015 within 0.06
    CREST_HOLE: [6.87, 0.41, 0.19],
    RING_LETTER: 0.47,                                               // F
    DATE_PEN: { pv: 0.156, ph: 0.153, gap: 0.073, wide: 0.93 },      // F through the lens, over 1.5
    DISC: { w: 2.4, h: 1.7, ground: '#d8dbdf' },
    LENS_GAIN: 1.35,                                                 // F: over the window the ground is 1.3 to 1.5 times as bright as beside the lens
    // F, 279160-0002 and 279174-0013, round the clock: the engraved wall is darkest at 10, palest at 4; a white lip, and outside it a band that is dark
    // from 8 to 12 and at 2 and 3 (read through the crystal's edge, which lies over half of it).
    REHAUT: { mirror: [0.58, 0.36], dark: 'vec2( -0.707, 0.707 )', own: 1 },
    LEDGE_STEP: 0.42, STEP_TONES: [0.03, 0.9, 0.12, 0.06, 0.9, 0.9, 0.9, 0.85, 0.6, 0.32, 0.14, 0.08],
    FOOT: { r: 9.95, w: 0.05, dark: 0.4 },
  },
  // [R] F: rows of faces.js read on the 28: its sundust is far redder than the 36's, its chocolate a little; the window's four sides as seen through the lens.
  faces: { FACES: {
    silver: { dark: '#b8b3ae', pale: '#f4f0eb', fan: 1.7, rim: 0.28, window: ['#3e3a35', '#403b36', '#b9b5b0', '#b2aea9'] },
    champagne: { dark: '#d3ae71', pale: '#fde3b2', fan: 1.7, rim: 0.32, window: ['#714e08', '#6e4b04', '#caa66b', '#c7a368'] },
    chocolate: { dark: '#493127', pale: '#b58771', fan: 2.5, print: '#fbd3bf', window: ['#1a0f0b', '#23150f', '#735346', '#795749'] },
    sundust: { dark: '#d1aa97', pale: '#ffe6d8', fan: 2, rim: 0.32, window: ['#70503f', '#785747', '#c19d8c', '#c29d8c'] },
  } },
  // [R] F, 279160-0002: lengths, full widths at the tail's end and the tip, and the lume.
  lens: { CORNER: 0.06, NEAR: { deep: 0.84, from: 0.11, to: 0.5 }, RIMLIGHT: [[0, 0.3], [0.02, 0.85], [0.055, 0.8], [0.1, 0]] },      // F: the date lies 0.2 lower in the lens than on the larger sizes
  hands: {
    HOUR: { tip: 5.74, tail: 2.36, ends: [0.985, 0.735], hub: 1.02, lume: [2.275, 4.75, 0.355] },
    MINUTE: { tip: 8.81, tail: 2.34, ends: [0.89, 0.635], hub: 0.85, lume: [2.3, 7.835, 0.335] },
    SECONDS: { hub: 0.6 },
    NEEDLE: [[-2.75, 0.445], [0, 0.385], [9.41, 0.175]],
    CAP: 0.79, ROOFED: true,
  },
};

/** Figures of dims.js's D that are measured here. */
export const D = {
  trackR0: 9.24, trackR1: 9.737,                                     // N
  batonR0: 6.84, batonR1: 9.5, batonW: 0.99,                         // N, the same on F: they reach out between the minute marks
  lumeR0: 7.03, lumeR1: 9.31, lumeW: 0.58,                           // F
  crestY0: 6.5, crestY1: 9.22,                                       // N, on the baton dials
  dateX: 7.41, dateInX: 1.11, dateInY: 0.75, dateHalfX: 1.41, dateHalfY: 1.1,     // N, at the corners
  hourLen: 5.74, hourTail: 2.36, hourLume0: 2.275, hourLume1: 4.75,  // F
  minuteLen: 8.81, minuteTail: 2.34, minuteLume0: 2.3, minuteLume1: 7.835,
  secondsLen: 9.41, secondsTail: 2.75,
};
