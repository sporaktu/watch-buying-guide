// The dial, print, numerals and hands of the Tudor Royal 36 mm, mm, for dims.js. [R] read off the maker's fronts at 28.04 px a mm,
// each about its own dial's centre: M2836C1A0-0104 (numerals; centre 899.6, 1203.1), M2836C1A0-0102 (bars; 895.15, 1207.1) and
// M2836C1S0-0001 (diamonds). [E] estimated. What each table means stands where the 40's own figures are: dial.js, roman.js, hands.js.

/** Goes into D. */
export const face = {
  dialZ: 4.42, rehautZ: 6.17, markerTop: 4.95, discZ: 4.2, hourZ: 5.23, minuteZ: 5.52, secondsZ: 5.78, capZ: 5.99,      // [E] the 40's stack at 9.7 / 11.4
  dialR: 13.9, rehautR: 14.5,           // [R]
  trackR0: 13.13, trackR1: 13.67,       // [R] the minute strokes of the bar dials
  lumeDotR: 13.37, lumeDotD: 0.45,      // [R]
  markerR0: 9.05, markerR1: 12.9, markerW: 1.0,        // [R] no bar at 3: the date has the lume dot alone beside it
  dateX0: 8.87, dateX1: 11.4, dateH: 1.85, dateFrameX0: 8.42, dateFrameX1: 11.87, dateFrameH: 2.8,        // [R]
  hourLen: 7.8, hourTail: 2.65, hourW: 1.38, minuteLen: 13.05, minuteTail: 2.7, minuteW: 0.97, secondsLen: 13.2, secondsTail: 2.9, secondsW: 0.26,   // [R]
};

export const dial = {
  HALF: 14.1, DATE_Y: 0.02, DATE: { cap: 1.43, w: 0.93, gap: 0.24, stroke: 0.15 }, STROKE_W: 0.14, STICK_HOURS: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12], SET_HOURS: [12, 6, 9],
  LINES: [
    ['GENEVE', [[-1.77, -1.16], [-1.08, -0.59], [-0.48, 0.03], [0.14, 0.62], [0.65, 1.23], [1.28, 1.8]], 4.28, 0.68, 0.15],
    ['CHRONOMETER', [[-3.59, -3], [-2.9, -2.35], [-2.25, -1.65], [-1.63, -0.97], [-0.87, -0.31], [-0.24, 0.41], [0.47, 1.13], [1.26, 1.79],
      [1.85, 2.34], [2.44, 2.93], [3.03, 3.62]], -5.34, 0.6, 0.14],
    ['OFFICIALLYCERTIFIED', [[-5.05, -4.39], [-4.32, -3.86], [-3.77, -3.27], [-3.2, -3.07], [-2.98, -2.38], [-2.29, -2.16], [-2.09, -1.5],
      [-1.43, -1.01], [-0.9, -0.48], [-0.51, 0.08], [0.34, 0.93], [1.04, 1.53], [1.62, 2.21], [2.25, 2.77], [2.84, 2.97], [3.1, 3.56],
      [3.65, 3.78], [3.89, 4.42], [4.51, 5.08]], -6.25, 0.61, 0.14],
  ],
  SWISS: { r0: 13.2, r1: 13.67, t: 0.09, set: [
    ['S', 191.28, 189.8], ['W', 189.52, 187.06], ['I', 186.82, 186.5], ['S', 186.06, 184.66], ['S', 184.24, 182.84],
    ['M', 178.2, 176.12], ['A', 175.7, 174.22], ['D', 173.54, 171.78], ['E', 171.28, 169.82]] },
  TUDOR: { y: 5.17, h: 1.0, at: { T: [-2.66, -1.77], U: [-1.63, -0.59], D: [-0.41, 0.51], O: [0.62, 1.62], R: [1.69, 2.69] } },
  SHIELD: { y: 7.21, h: 1.64 }, APART: { up: -0.07, down: -0.08 },      // [R] here the dials with numerals have it a hair further in
};

export const roman = {
  NUMERALS: {
    r0: 10.03, r1: 12.52, serif: 0.19, stem: 0.61, wide: 0.895,
    at: {      // the date takes the place of III
      1: { I: [0], top: [[-0.62, 0.66]], foot: [[-0.66, 0.7]] },
      2: { I: [-0.46, 0.47], top: [[-1.06, 1.08]], foot: [[-1.06, 1.1]] },
      4: { I: [-1.43, -0.5, 0.5, 1.43], top: [[-2.06, 2.03]], foot: [[-2.03, 2.06]] },
      5: { V: -0.05, top: [[-1.55, -0.07], [0.17, 1.21]], foot: [] },
      6: { V: -0.4, I: [0.705], top: [[-1.89, -0.4], [-0.25, 1.43]], foot: [[0.06, 1.48]] },
      7: { V: -0.9, I: [0.22, 1.16], top: [[-2.38, -0.87], [-0.67, 1.91]], foot: [[-0.41, 1.91]] },
      8: { V: -1.41, I: [-0.32, 0.61, 1.55], top: [[-2.86, -1.42], [-1.23, 2.27]], foot: [[-0.95, 2.21]] },
      9: { I: [-1.0], X: 0.39, top: [[-1.69, 0.33], [0.5, 1.4]], foot: [[-1.68, 0.1], [0.37, 1.86]] },
      10: { X: -0.04, top: [[-1.31, -0.08], [0.07, 0.99]], foot: [[-1.25, -0.26], [-0.05, 1.45]] },
      11: { X: -0.5, I: [0.905], top: [[-1.85, -0.59], [-0.38, 1.74]], foot: [[-1.69, -0.72], [-0.55, 1.72]] },
      12: { X: -0.89, I: [0.51, 1.46], top: [[-2.26, -0.93], [-0.78, 2.26]], foot: [[-2.2, -1.11], [-0.9, 2.25]] },
    },
  },
  TRACK: { inner: 12.95, outer: 13.49, line: 0.09, minute: 0.095, five: 0.32 },
  SWISS: { r0: 11.97, r1: 12.45, t: 0.09 },
};

export const hands = {
  HOUR: { slot: [1.75, 7.15, 0.68], thick: 0.22, drop: 0.12, hub: 1.1, tip: 0.5 },      // slot, hub [R]; the rest [E]
  MINUTE: { slot: [4.4, 11.35, 0.44], thick: 0.2, drop: 0.09, hub: 0.9, tip: 0.38 },
  SECONDS: { thick: 0.11, hub: 0.74 }, PIN: 0.22,
};
