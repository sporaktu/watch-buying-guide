// The print of the Tank's dials as shapes: the Roman numerals, the minute track, CARTIER, SWISS MADE and the hidden signature. Data and
// drawing only, no three.js: node loads this too. Millimetres from the hands' middle, x to 3 o'clock, y to 12.
// [R] Traced, not a font: every edge is a straight line fitted to the maker's macro pictures (82.4 and 93.6 px a mm) and, left of x -6.5,
// to his front pictures (22.8 and 24.9), first flattened on the minute track; the points scatter 0.001 to 0.004 mm about their lines.
//   large WSTA0106   solarLarge WSTA0138   small WSTA0107   solarSmall WSTA0137   louisLarge WGTA0343   louisSmall WGTA0358
//   woundLarge WGTA0062   woundSmall WGTA0061 (60 to 80 px a mm): eight different prints, none a scaled copy of another.
//
// Every numeral stands between two lines, the inner one at its foot: the numerals over 12 and under 6 between two level lines, those at the
// sides between two upright ones. Along a line a place is one number, u (x, or y at the sides).
//   lines    where the two serif lines run: [inner, outer]
//   strokes  thick: [u, u at the inner line, u, u at the outer]; thin: [u inner, u outer, width, from, to] (from and to: parts of the way);
//            V: the last thick stroke and the last thin one make a V, whose point stands on the inner line without a serif
//   serifs   from u to u: [those on the inner line, those on the outer]; neighbours share one where the maker let them run together
//   sign     CARTIER in tiny capitals in place of a thin stroke, in the VII (large) or the X (small): cap height, how wide, how much bolder,
//            where the middle of its first letter stands, the way it runs, how far along each letter's middle lies; stubs: what is left of
//            the thin stroke there, [x, y, x, y, width]
//   track    the two frames' half sizes (outer x, y, inner x, y), the widths of frame, minute and hour marks. The marks point at the
//            middle, one every 6 degrees; tall: the maker's camera stood a little low, so heights came out that much short, and with them the rays
//   foot     how thick a serif is, where not 0.083
//   name, swiss   [left, right, base line, cap height] and for swiss the stroke; slab: with little feet
//   open     the dial's opening the print was made for (openX, openY)
export const SETS = {
  large: {
    lines: { top: [7.03, 9.53], bot: [-7.03, -9.55], left: [-5.75, -8.16], right: [5.76, 8.2] },
    strokes: {
      XII: { on: 'top', thick: [[-0.32, 0.37, -1.59, -0.91], [0.67, 1.28, 0.67, 1.28], [1.66, 2.26, 1.67, 2.27]], thin: [[-1.55, 0.35, 0.09]] },
      I: { on: 'top', thick: [[4.22, 4.78, 5.67, 6.26]], thin: [] },
      II: { on: 'right', thick: [[3.13, 3.81, 4.51, 5.19], [4.26, 4.93, 5.65, 6.33]], thin: [] },
      III: { on: 'right', thick: [[-1.08, -0.48, -1.08, -0.48], [-0.1, 0.51, -0.1, 0.5], [0.91, 1.51, 0.91, 1.51]], thin: [] },
      IIII: { on: 'right', thick: [[-6.37, -5.68, -7.76, -7.06], [-5.28, -4.59, -6.67, -5.97], [-4.19, -3.49, -5.57, -4.88], [-3.11, -2.41, -4.49, -3.79]], thin: [] },
      V: { on: 'bot', thick: [[3.51, 4.22, 5.91, 6.77]], thin: [[4.16, 4.39, 0.1]], V: true },
      VI: { on: 'bot', thick: [[-0.89, -0.28, -0.88, -0.26], [0.42, 0.99, 1.26, 1.92]], thin: [[0.95, 0.04, 0.09]], V: true },
      VII: { on: 'bot', thick: [[-5.08, -4.39, -6.51, -5.83], [-3.94, -3.26, -5.39, -4.69], [-2.69, -2.14, -2.79, -2.17]], thin: [[-2.18, -4.11, 0.1, 0, 0.4]], V: true },
      VIII: { on: 'left', thick: [[-5.19, -4.5, -6.6, -5.91], [-4.09, -3.41, -5.5, -4.81], [-3, -2.32, -4.4, -3.73], [-6.46, -5.84, -8.93, -8.08]], thin: [[-6.44, -6.93, 0.09]], V: true },
      IX: { on: 'left', thick: [[-1.33, -0.73, -1.33, -0.73], [0.84, 1.52, -0.41, 0.25]], thin: [[-0.41, 1.46, 0.1]] },
      X: { on: 'left', thick: [[4.63, 5.23, 4.44, 5.03]], thin: [[3.05, 6.58, 0.1]] },
      XI: { on: 'top', thick: [[-4.56, -3.67, -7.17, -6.29], [-3.31, -2.61, -4.8, -4.09]], thin: [[-5.73, -5.05, 0.09]] },
    },
    serifs: {
      top: [[[-5.99, -5.53], [-4.85, -2.38], [-1.76, -1.3], [-0.55, 2.48], [3.87, 5]], [[-7.42, -5.99], [-5.27, -3.84], [-1.81, -0.69], [0.07, 2.49], [5.32, 6.51]]],
      right: [[[-6.61, -2.18], [-1.28, 1.71], [2.9, 5.19]], [[-7.95, -3.55], [-1.29, 1.72], [4.26, 6.59]]],
      bot: [[[-5.32, -3], [-1.09, -0.07]], [[-6.75, -4.28], [-2.98, -1.95], [-1.09, 0.25], [1.04, 2.15], [4.18, 4.61], [5.6, 7.04]]],
      left: [[[-5.42, -2.07], [-1.55, -0.15], [0.61, 1.76], [2.85, 3.43], [4.41, 5.45]], [[-9.2, -7.78], [-7.15, -3.48], [-1.55, 0.48], [1.24, 1.69], [4.22, 5.24], [6.24, 6.84]]],
    },
    sign: { cap: 0.222, wide: 0.86, bolder: 0.022, from: [-4.053, -9.456], to: [-3.062, -8.276], at: [-0.008, 0.268, 0.567, 0.843, 1.052, 1.272, 1.542] },
    track: [4.936, 6.246, 4.287, 5.596, 0.055, 0.075, 0.42, 1.005], name: [-3.17, 3.02, 3.617, 0.69], swiss: [-1.6, 2.4, -10.34, 0.35, 0.065], open: [9.1, 10.75],
  },
  solarLarge: {
    lines: { top: [7.09, 9.58], bot: [-7.05, -9.54], left: [-5.82, -8.21], right: [5.83, 8.24] },
    strokes: {
      XII: { on: 'top', thick: [[-0.32, 0.37, -1.58, -0.89], [0.68, 1.29, 0.69, 1.3], [1.68, 2.3, 1.68, 2.3]], thin: [[-1.56, 0.32, 0.1]] },
      I: { on: 'top', thick: [[4.14, 4.85, 5.6, 6.31]], thin: [] },
      II: { on: 'right', thick: [[3.15, 3.85, 4.52, 5.22], [4.28, 4.99, 5.66, 6.36]], thin: [] },
      III: { on: 'right', thick: [[-1.28, -0.68, -1.29, -0.68], [-0.3, 0.31, -0.3, 0.31], [0.69, 1.3, 0.69, 1.3]], thin: [] },
      IIII: { on: 'right', thick: [[-6.41, -5.71, -7.79, -7.11], [-5.31, -4.61, -6.7, -6], [-4.22, -3.54, -5.6, -4.9], [-3.13, -2.42, -4.48, -3.8]], thin: [] },
      V: { on: 'bot', thick: [[3.49, 4.23, 5.9, 6.75]], thin: [[4.21, 4.42, 0.11]], V: true },
      VI: { on: 'bot', thick: [[-0.88, -0.27, -0.89, -0.27], [0.4, 0.98, 1.25, 1.91]], thin: [[0.97, 0.02, 0.1]], V: true },
      VII: { on: 'bot', thick: [[-5.14, -4.44, -6.6, -5.9], [-3.99, -3.3, -5.45, -4.75], [-2.74, -2.19, -2.82, -2.2]], thin: [[-2.23, -4.22, 0.11, 0, 0.39]], V: true },
      VIII: { on: 'left', thick: [[-5.19, -4.5, -6.57, -5.87], [-4.1, -3.41, -5.47, -4.78], [-3, -2.31, -4.38, -3.69], [-6.43, -5.78, -8.86, -8]], thin: [[-6.44, -6.92, 0.09]], V: true },
      IX: { on: 'left', thick: [[-1.32, -0.72, -1.31, -0.72], [0.85, 1.54, -0.39, 0.29]], thin: [[-0.38, 1.49, 0.1]] },
      X: { on: 'left', thick: [[4.66, 5.28, 4.47, 5.07]], thin: [[3.12, 6.62, 0.1]] },
      XI: { on: 'top', thick: [[-4.61, -3.72, -7.17, -6.29], [-3.35, -2.64, -4.81, -4.1]], thin: [[-5.81, -5.09, 0.1]] },
    },
    serifs: {
      top: [[[-6.03, -5.58], [-4.88, -2.4], [-1.76, -1.31], [-0.53, 2.5], [3.94, 5.03]], [[-7.46, -6.03], [-5.29, -3.87], [-1.75, -0.7], [0.09, 2.5], [5.39, 6.54]]],
      right: [[[-6.62, -2.15], [-1.48, 1.51], [2.92, 5.21]], [[-8.02, -3.58], [-1.49, 1.5], [4.29, 6.61]]],
      bot: [[[-5.35, -3.09], [-1.09, -0.09]], [[-6.75, -4.4], [-3.02, -2], [-1.13, 0.23], [1.04, 2.14], [4.19, 4.64], [5.63, 7.06]]],
      left: [[[-5.42, -2.1], [-1.52, -0.14], [0.63, 1.72], [2.89, 3.44], [4.45, 5.5]], [[-9.16, -7.75], [-7.12, -3.45], [-1.52, 0.5], [1.27, 1.7], [4.29, 5.26], [6.3, 6.89]]],
    },
    sign: { cap: 0.222, wide: 0.86, bolder: 0, from: [-4.12, -9.47], to: [-3.115, -8.3], at: [-0.015, 0.269, 0.567, 0.843, 1.051, 1.272, 1.556] },
    track: [4.984, 6.272, 4.326, 5.621, 0.04, 0.068, 0.422, 1.011], name: [-3.197, 3.06, 3.638, 0.687], swiss: [-1.65, 2.41, -10.34, 0.34, 0.055], slab: true, open: [9.1, 10.75],
  },
  small: {
    lines: { top: [6.26, 8.28], bot: [-6.25, -8.26], left: [-5.07, -7.01], right: [5.11, 7.09] },
    strokes: {
      XII: { on: 'top', thick: [[-0.56, 0.15, -1.56, -0.89], [0.28, 0.88, 0.29, 0.89], [1.09, 1.72, 1.11, 1.73]], thin: [[-1.52, 0.13, 0.1]] },
      I: { on: 'top', thick: [[3.41, 4.07, 4.55, 5.2]], thin: [] },
      II: { on: 'right', thick: [[2.35, 3.04, 3.52, 4.19], [3.32, 3.98, 4.47, 5.14]], thin: [] },
      III: { on: 'right', thick: [[-0.9, -0.32, -0.9, -0.32], [-0.12, 0.52, -0.11, 0.52], [0.72, 1.33, 0.73, 1.34]], thin: [] },
      IIII: { on: 'right', thick: [[-5.13, -4.49, -6.28, -5.65], [-4.22, -3.56, -5.36, -4.71], [-3.28, -2.67, -4.42, -3.82], [-2.4, -1.76, -3.53, -2.88]], thin: [] },
      V: { on: 'bot', thick: [[2.85, 3.54, 4.8, 5.63]], thin: [[3.51, 3.71, 0.13]], V: true },
      VI: { on: 'bot', thick: [[-0.87, -0.26, -0.86, -0.26], [0.21, 0.75, 0.99, 1.61]], thin: [[0.73, -0.07, 0.1]], V: true },
      VII: { on: 'bot', thick: [[-4.62, -3.93, -5.74, -5.1], [-3.65, -2.98, -4.8, -4.13], [-2.55, -2, -2.54, -2.02]], thin: [[-2.02, -3.75, 0.1]], V: true },
      VIII: { on: 'left', thick: [[-4.37, -3.75, -5.49, -4.85], [-3.51, -2.83, -4.6, -3.93], [-2.59, -1.92, -3.68, -3.04], [-5.39, -4.66, -7.36, -6.57]], thin: [[-5.35, -5.7, 0.1]], V: true },
      IX: { on: 'left', thick: [[-1, -0.41, -1, -0.4], [0.69, 1.43, -0.28, 0.35]], thin: [[-0.2, 1.39, 0.11]] },
      X: { on: 'left', thick: [[3.69, 4.29, 3.55, 4.15]], thin: [] },
      XI: { on: 'top', thick: [[-3.98, -3.14, -6.09, -5.25], [-2.97, -2.29, -4.13, -3.45]], thin: [[-4.93, -4.38, 0.11]] },
    },
    serifs: {
      top: [[[-5.21, -4.7], [-4.26, -2.06], [-1.8, -1.24], [-0.74, 1.89], [3.2, 4.28]], [[-6.32, -5.02], [-4.66, -3.23], [-1.75, -0.68], [-0.21, 1.91], [4.37, 5.43]]],
      right: [[[-5.38, -1.5], [-1.08, 1.52], [2.11, 4.21]], [[-6.53, -2.61], [-1.07, 1.52], [3.25, 5.38]]],
      bot: [[[-4.82, -2.76], [-1.05, -0.09]], [[-5.93, -3.44], [-2.8, -1.82], [-1.06, 0.2], [0.79, 1.83], [3.43, 3.96], [4.51, 5.84]]],
      left: [[[-4.57, -1.7], [-1.2, 0.1], [0.57, 1.62], [2.23, 2.76], [3.5, 4.48]], [[-7.47, -6.31], [-5.93, -2.81], [-1.18, 0.57], [1.09, 1.62], [3.37, 4.3], [5.09, 5.64]]],
    },
    sign: { cap: 0.2, wide: 0.86, bolder: 0.02, from: [-6.79, 5.055], to: [-5.39, 2.965], at: [0, 0.266, 0.559, 0.826, 1.868, 2.151, 2.509], stubs: [[-7.01, 5.42, -6.94, 5.3, 0.075], [-5.07, 2.54, -5.165, 2.665, 0.06]] },
    track: [4.498, 5.747, 3.926, 5.148, 0.045, 0.075, 0.33, 1.009], name: [-2.56, 2.57, 3.141, 0.573], swiss: [-1.86, 1.9, -8.78, 0.33, 0.07], open: [7.6, 9],
  },
  solarSmall: {
    lines: { top: [6.43, 8.49], bot: [-6.39, -8.46], left: [-5.16, -7.15], right: [5.15, 7.16] },
    strokes: {
      XII: { on: 'top', thick: [[-0.59, 0.06, -1.65, -0.99], [0.32, 0.91, 0.32, 0.91], [1.2, 1.79, 1.2, 1.79]], thin: [[-1.54, -0.01, 0.11]] },
      I: { on: 'top', thick: [[3.51, 4.18, 4.64, 5.32]], thin: [] },
      II: { on: 'right', thick: [[2.42, 3.1, 3.6, 4.27], [3.41, 4.09, 4.59, 5.26]], thin: [] },
      III: { on: 'right', thick: [[-0.95, -0.36, -0.95, -0.36], [-0.08, 0.51, -0.08, 0.51], [0.79, 1.37, 0.79, 1.38]], thin: [] },
      IIII: { on: 'right', thick: [[-5.33, -4.66, -6.49, -5.82], [-4.36, -3.68, -5.52, -4.85], [-3.38, -2.71, -4.55, -3.88], [-2.41, -1.74, -3.58, -2.9]], thin: [] },
      V: { on: 'bot', thick: [[2.9, 3.6, 4.9, 5.74]], thin: [[3.59, 3.81, 0.11]], V: true },
      VI: { on: 'bot', thick: [[-0.92, -0.33, -0.92, -0.33], [0.25, 0.8, 1.04, 1.69]], thin: [[0.78, -0.02, 0.11]], V: true },
      VII: { on: 'bot', thick: [[-4.71, -4.03, -5.9, -5.23], [-3.7, -3.02, -4.9, -4.22], [-2.57, -1.99, -2.57, -2]], thin: [[-1.97, -3.78, 0.11]], V: true },
      VIII: { on: 'left', thick: [[-4.46, -3.78, -5.59, -4.93], [-3.48, -2.81, -4.63, -3.96], [-2.51, -1.83, -3.66, -2.99], [-5.61, -4.78, -7.55, -6.75]], thin: [[-5.61, -5.94, 0.1]], V: true },
      IX: { on: 'left', thick: [[-1.1, -0.51, -1.08, -0.51], [0.85, 1.51, -0.25, 0.41]], thin: [[-0.2, 1.44, 0.1]] },
      X: { on: 'left', thick: [[3.78, 4.38, 3.61, 4.2]], thin: [] },
      XI: { on: 'top', thick: [[-4.18, -3.32, -6.4, -5.54], [-3.02, -2.35, -4.22, -3.54]], thin: [[-5.1, -4.62, 0.11]] },
    },
    serifs: {
      top: [[[-5.39, -4.84], [-4.47, -2.13], [-1.82, -1.2], [-0.77, 1.99], [3.27, 4.39]], [[-6.5, -5.25], [-4.83, -3.31], [-1.82, -0.69], [-0.25, 1.99], [4.45, 5.56]]],
      right: [[[-5.57, -1.51], [-1.12, 1.58], [2.13, 4.32]], [[-6.76, -2.69], [-1.13, 1.58], [3.3, 5.5]]],
      bot: [[[-5, -2.77], [-1.12, -0.14]], [[-5.99, -3.44], [-2.78, -1.78], [-1.12, 0.25], [0.81, 1.91], [3.5, 4.06], [4.63, 5.97]]],
      left: [[[-4.71, -1.63], [-1.3, 0.13], [0.56, 1.69], [2.25, 2.82], [3.56, 4.57]], [[-7.73, -6.45], [-6.1, -2.74], [-1.29, 0.64], [1.06, 1.68], [3.49, 4.4], [5.04, 5.68]]],
    },
    sign: { cap: 0.2, wide: 0.86, bolder: 0, from: [-6.885, 5.113], to: [-5.474, 3.017], at: [-0.008, 0.279, 0.576, 0.842, 1.911, 2.164, 2.524], stubs: [[-7.15, 5.51, -7.06, 5.36, 0.09], [-5.15, 2.52, -5.29, 2.75, 0.1]] },
    track: [4.592, 5.887, 4.005, 5.269, 0.039, 0.085, 0.365, 1.008], name: [-2.58, 2.65, 3.191, 0.582], swiss: [-1.88, 1.95, -9, 0.31, 0.05], slab: true, open: [7.6, 9],
  },
  louisLarge: {
    lines: { top: [7.029, 9.56], bot: [-7.024, -9.523], left: [-5.764, -8.214], right: [5.764, 8.197] },
    strokes: {
      XII: { on: 'top', thick: [[-0.35, 0.37, -1.61, -0.91], [0.65, 1.28, 0.65, 1.28], [1.64, 2.27, 1.64, 2.27]], thin: [[-1.58, 0.32, 0.1]] },
      I: { on: 'top', thick: [[4.08, 4.81, 5.53, 6.26]], thin: [] },
      II: { on: 'right', thick: [[3.07, 3.81, 4.46, 5.2], [4.21, 4.94, 5.61, 6.34]], thin: [] },
      III: { on: 'right', thick: [[-1.31, -0.68, -1.31, -0.68], [-0.34, 0.3, -0.33, 0.3], [0.64, 1.28, 0.65, 1.28]], thin: [] },
      IIII: { on: 'right', thick: [[-6.38, -5.64, -7.76, -7.03], [-5.3, -4.56, -6.67, -5.94], [-4.21, -3.48, -5.58, -4.85], [-3.13, -2.4, -4.49, -3.77]], thin: [] },
      V: { on: 'bot', thick: [[3.44, 4.21, 5.87, 6.76]], thin: [[4.18, 4.37, 0.1]], V: true },
      VI: { on: 'bot', thick: [[-0.9, -0.26, -0.89, -0.26], [0.37, 0.98, 1.24, 1.91]], thin: [[0.95, 0.02, 0.1]], V: true },
      VII: { on: 'bot', thick: [[-5.1, -4.37, -6.55, -5.83], [-3.96, -3.24, -5.41, -4.68], [-2.74, -2.16, -2.78, -2.16]], thin: [[-2.18, -4.11, 0.11, 0, 0.4]], V: true },
      VIII: { on: 'left', thick: [[-5.22, -4.48, -6.57, -5.84], [-4.13, -3.4, -5.48, -4.75], [-3.04, -2.31, -4.39, -3.66], [-6.45, -5.71, -8.87, -7.99]], thin: [[-6.44, -6.9, 0.1]], V: true },
      IX: { on: 'left', thick: [[-1.37, -0.74, -1.33, -0.7], [0.78, 1.5, -0.41, 0.29]], thin: [[-0.42, 1.51, 0.1]] },
      X: { on: 'left', thick: [[4.58, 5.22, 4.45, 5.07]], thin: [[3.02, 6.65, 0.1]] },
      XI: { on: 'top', thick: [[-4.62, -3.69, -7.21, -6.3], [-3.35, -2.61, -4.82, -4.09]], thin: [[-5.78, -5.07, 0.09]] },
    },
    serifs: {
      top: [[[-6.02, -5.57], [-4.88, -2.39], [-1.79, -1.31], [-0.57, 2.48], [3.86, 4.99]], [[-7.42, -6], [-5.3, -3.85], [-1.84, -0.7], [0.05, 2.48], [5.29, 6.47]]],
      right: [[[-6.61, -2.17], [-1.51, 1.48], [2.85, 5.18]], [[-7.97, -3.55], [-1.5, 1.47], [4.23, 6.57]]],
      bot: [[[-5.32, -3.01], [-1.1, -0.07]], [[-6.76, -4.28], [-2.99, -1.96], [-1.09, 0.24], [1.03, 2.14], [4.16, 4.59], [5.57, 6.99]]],
      left: [[[-5.43, -2.09], [-1.56, -0.17], [0.59, 1.74], [2.83, 3.4], [4.39, 5.43]], [[-9.14, -7.73], [-7.1, -3.44], [-1.51, 0.51], [1.27, 1.71], [4.27, 5.25], [6.26, 6.86]]],
    },
    sign: { cap: 0.222, wide: 0.86, bolder: 0.03, from: [-4.055, -9.416], to: [-3.076, -8.256], at: [-0.013, 0.263, 0.556, 0.828, 1.04, 1.252, 1.529] },
    track: [4.95, 6.243, 4.303, 5.595, 0.058, 0.089, 0.433, 1.007], name: [-3.178, 3.035, 3.596, 0.695], swiss: [-1.627, 2.397, -10.275, 0.352, 0.071], foot: 0.08, open: [9.1, 10.75],
  },
  louisSmall: {
    lines: { top: [6.273, 8.285], bot: [-6.31, -8.32], left: [-5.161, -7.137], right: [5.104, 7.11] },
    strokes: {
      XII: { on: 'top', thick: [[-0.54, 0.19, -1.58, -0.88], [0.28, 0.93, 0.28, 0.92], [1.11, 1.75, 1.12, 1.75]], thin: [[-1.53, 0.11, 0.09]] },
      I: { on: 'top', thick: [[3.42, 4.15, 4.58, 5.31]], thin: [] },
      II: { on: 'right', thick: [[2.28, 3.01, 3.41, 4.13], [3.22, 3.94, 4.36, 5.08]], thin: [] },
      III: { on: 'right', thick: [[-0.95, -0.3, -0.96, -0.33], [-0.13, 0.52, -0.13, 0.49], [0.69, 1.32, 0.7, 1.32]], thin: [] },
      IIII: { on: 'right', thick: [[-5.24, -4.49, -6.36, -5.64], [-4.32, -3.57, -5.44, -4.72], [-3.39, -2.64, -4.51, -3.79], [-2.46, -1.73, -3.59, -2.87]], thin: [] },
      V: { on: 'bot', thick: [[2.76, 3.53, 4.71, 5.62]], thin: [[3.45, 3.64, 0.1]], V: true },
      VI: { on: 'bot', thick: [[-0.95, -0.33, -0.95, -0.32], [0.11, 0.7, 0.89, 1.58]], thin: [[0.63, -0.12, 0.1]], V: true },
      VII: { on: 'bot', thick: [[-4.76, -4.02, -5.92, -5.2], [-3.8, -3.06, -4.95, -4.22], [-2.65, -2.12, -2.71, -2.09]], thin: [[-2.18, -3.89, 0.1]], V: true },
      VIII: { on: 'left', thick: [[-4.39, -3.68, -5.5, -4.8], [-3.49, -2.77, -4.59, -3.9], [-2.58, -1.88, -3.68, -2.98], [-5.4, -4.71, -7.4, -6.52]], thin: [[-5.34, -5.7, 0.11]], V: true },
      IX: { on: 'left', thick: [[-1.01, -0.38, -1, -0.37], [0.78, 1.48, -0.28, 0.42]], thin: [[-0.21, 1.39, 0.11]] },
      X: { on: 'left', thick: [[3.71, 4.32, 3.55, 4.17]], thin: [] },
      XI: { on: 'top', thick: [[-4.02, -3.08, -6.21, -5.31], [-3, -2.24, -4.19, -3.46]], thin: [[-5, -4.4, 0.09]] },
    },
    serifs: {
      top: [[[-5.28, -4.71], [-4.32, -2.04], [-1.85, -1.2], [-0.76, 1.95], [3.2, 4.36]], [[-6.38, -5.01], [-4.71, -3.22], [-1.78, -0.67], [-0.24, 1.96], [4.35, 5.48]]],
      right: [[[-5.44, -1.51], [-1.15, 1.52], [2.05, 4.17]], [[-6.57, -2.65], [-1.15, 1.51], [3.19, 5.31]]],
      bot: [[[-4.99, -2.84], [-1.16, -0.13]], [[-5.96, -3.54], [-2.92, -1.88], [-1.15, 0.17], [0.69, 1.78], [3.34, 3.92], [4.44, 5.8]]],
      left: [[[-4.63, -1.68], [-1.2, 0.13], [0.56, 1.67], [2.21, 2.81], [3.51, 4.46]], [[-7.56, -6.28], [-6, -2.79], [-1.17, 0.62], [1.06, 1.66], [3.35, 4.37], [5.04, 5.72]]],
    },
    sign: { cap: 0.2, wide: 0.86, bolder: 0.01, from: [-6.84, 5.04], to: [-5.41, 2.945], at: [-0.01, 0.256, 0.542, 0.796, 1.839, 2.126, 2.529], stubs: [[-7.09, 5.46, -7, 5.26, 0.09], [-7.08, 5.4, -7.04, 5.28, 0.08], [-5.16, 2.5, -5.285, 2.7, 0.08]] },
    track: [4.591, 5.769, 3.98, 5.168, 0.054, 0.072, 0.449, 1.016], name: [-2.545, 2.622, 3.156, 0.569], swiss: [-1.902, 1.92, -8.812, 0.328, 0.065], foot: 0.08, open: [7.6, 9],
  },
  woundLarge: {
    lines: { top: [7.038, 9.541], bot: [-7.021, -9.526], left: [-5.725, -8.129], right: [5.75, 8.177] },
    strokes: {
      XII: { on: 'top', thick: [[-0.34, 0.39, -1.6, -0.88], [0.65, 1.3, 0.65, 1.29], [1.62, 2.27, 1.63, 2.27]], thin: [[-1.53, 0.34, 0.11]] },
      I: { on: 'top', thick: [[4.04, 4.79, 5.5, 6.24]], thin: [] },
      II: { on: 'right', thick: [[3.11, 3.87, 4.52, 5.26], [4.24, 4.99, 5.66, 6.39]], thin: [] },
      III: { on: 'right', thick: [[-1.28, -0.62, -1.27, -0.62], [-0.3, 0.36, -0.28, 0.36], [0.69, 1.34, 0.7, 1.35]], thin: [] },
      IIII: { on: 'right', thick: [[-6.37, -5.62, -7.75, -6.99], [-5.29, -4.54, -6.66, -5.9], [-4.2, -3.45, -5.57, -4.81], [-3.11, -2.37, -4.48, -3.72]], thin: [] },
      V: { on: 'bot', thick: [[3.44, 4.24, 5.86, 6.79]], thin: [[4.17, 4.39, 0.12]], V: true },
      VI: { on: 'bot', thick: [[-0.88, -0.21, -0.86, -0.21], [0.37, 1.02, 1.26, 1.96]], thin: [[0.97, 0.05, 0.13]], V: true },
      VII: { on: 'bot', thick: [[-5.07, -4.3, -6.5, -5.74], [-3.95, -3.18, -5.37, -4.61], [-2.71, -2.1, -2.76, -2.1]], thin: [[-2.18, -4.11, 0.11, 0, 0.4]], V: true },
      VIII: { on: 'left', thick: [[-5.22, -4.45, -6.62, -5.87], [-4.14, -3.36, -5.52, -4.77], [-3.05, -2.28, -4.42, -3.67], [-6.49, -5.72, -8.95, -8.01]], thin: [[-6.44, -6.91, 0.13]], V: true },
      IX: { on: 'left', thick: [[-1.37, -0.7, -1.37, -0.71], [0.78, 1.55, -0.46, 0.3]], thin: [[-0.41, 1.46, 0.13]] },
      X: { on: 'left', thick: [[4.57, 5.25, 4.39, 5.05]], thin: [[3.05, 6.59, 0.12]] },
      XI: { on: 'top', thick: [[-4.58, -3.64, -7.14, -6.22], [-3.32, -2.57, -4.77, -4.04]], thin: [[-5.7, -5.01, 0.12]] },
    },
    serifs: {
      top: [[[-5.95, -5.5], [-4.83, -2.37], [-1.76, -1.28], [-0.56, 2.47], [3.82, 4.96]], [[-7.37, -5.93], [-5.24, -3.8], [-1.82, -0.67], [0.06, 2.47], [5.26, 6.44]]],
      right: [[[-6.6, -2.15], [-1.49, 1.53], [2.88, 5.21]], [[-7.99, -3.5], [-1.48, 1.55], [4.26, 6.6]]],
      bot: [[[-5.28, -2.97], [-1.07, -0.04]], [[-6.72, -4.24], [-2.96, -1.91], [-1.07, 0.28], [1.06, 2.16], [4.17, 4.61], [5.58, 7.01]]],
      left: [[[-5.42, -2.05], [-1.54, -0.13], [0.59, 1.76], [2.83, 3.43], [4.39, 5.45]], [[-9.16, -7.71], [-7.13, -3.44], [-1.56, 0.5], [1.22, 1.7], [4.2, 5.24], [6.21, 6.84]]],
    },
    sign: { cap: 0.222, wide: 0.86, bolder: 0, from: [-4.038, -9.436], to: [-3.051, -8.256], at: [-0.011, 0.268, 0.562, 0.841, 1.05, 1.269, 1.544] },
    track: [4.923, 6.242, 4.271, 5.594, 0.049, 0.071, 0.431, 1.002], name: [-3.155, 3.02, 3.617, 0.69], swiss: [-1.605, 2.399, -10.316, 0.362, 0.061], foot: 0.1, open: [9.1, 10.75],
  },
  woundSmall: {
    lines: { top: [6.27, 8.279], bot: [-6.303, -8.31], left: [-5.046, -7.022], right: [5.112, 7.118] },
    strokes: {
      XII: { on: 'top', thick: [[-0.52, 0.24, -1.54, -0.83], [0.29, 0.98, 0.33, 0.96], [1.11, 1.8, 1.15, 1.77]], thin: [[-1.49, 0.15, 0.09]] },
      I: { on: 'top', thick: [[3.4, 4.16, 4.57, 5.28]], thin: [] },
      II: { on: 'right', thick: [[2.31, 3.07, 3.45, 4.17], [3.25, 3.99, 4.41, 5.12]], thin: [] },
      III: { on: 'right', thick: [[-0.92, -0.28, -0.91, -0.3], [-0.11, 0.54, -0.09, 0.53], [0.72, 1.35, 0.72, 1.35]], thin: [] },
      IIII: { on: 'right', thick: [[-5.2, -4.47, -6.33, -5.61], [-4.29, -3.54, -5.42, -4.68], [-3.37, -2.61, -4.47, -3.75], [-2.45, -1.71, -3.54, -2.83]], thin: [] },
      V: { on: 'bot', thick: [[2.86, 3.65, 4.77, 5.67]], thin: [[3.52, 3.69, 0.11]], V: true },
      VI: { on: 'bot', thick: [[-0.88, -0.23, -0.85, -0.21], [0.19, 0.81, 0.98, 1.67]], thin: [[0.7, -0.04, 0.11]], V: true },
      VII: { on: 'bot', thick: [[-4.64, -3.88, -5.78, -5.07], [-3.69, -2.94, -4.81, -4.1], [-2.56, -2, -2.6, -1.98]], thin: [[-2.1, -3.77, 0.09]], V: true },
      VIII: { on: 'left', thick: [[-4.42, -3.69, -5.54, -4.86], [-3.52, -2.8, -4.62, -3.94], [-2.63, -1.9, -3.71, -3.03], [-5.45, -4.71, -7.44, -6.58]], thin: [[-5.36, -5.73, 0.08]], V: true },
      IX: { on: 'left', thick: [[-1.02, -0.39, -1, -0.41], [0.76, 1.48, -0.29, 0.4]], thin: [[-0.22, 1.38, 0.1]] },
      X: { on: 'left', thick: [[3.69, 4.33, 3.55, 4.16]], thin: [] },
      XI: { on: 'top', thick: [[-3.97, -3, -6.15, -5.24], [-2.95, -2.17, -4.14, -3.39]], thin: [[-4.92, -4.34, 0.1]] },
    },
    serifs: {
      top: [[[-5.16, -4.64], [-4.24, -2], [-1.78, -1.17], [-0.71, 1.95], [3.21, 4.35]], [[-6.32, -4.94], [-4.65, -3.17], [-1.74, -0.63], [-0.2, 1.97], [4.35, 5.47]]],
      right: [[[-5.42, -1.49], [-1.1, 1.53], [2.09, 4.19]], [[-6.54, -2.63], [-1.1, 1.54], [3.23, 5.32]]],
      bot: [[[-4.85, -2.74], [-1.06, -0.04]], [[-5.98, -3.43], [-2.8, -1.79], [-1.04, 0.26], [0.79, 1.85], [3.4, 3.96], [4.49, 5.8]]],
      left: [[[-4.62, -1.7], [-1.2, 0.11], [0.56, 1.66], [2.21, 2.8], [3.5, 4.51]], [[-7.54, -6.31], [-6.01, -2.81], [-1.19, 0.6], [1.06, 1.64], [3.34, 4.35], [5.04, 5.69]]],
    },
    sign: { cap: 0.2, wide: 0.86, bolder: 0.01, from: [-6.771, 5.039], to: [-5.349, 2.951], at: [-0.01, 0.259, 0.542, 0.796, 1.838, 2.126, 2.521], stubs: [[-7, 5.46, -6.92, 5.26, 0.1], [-7, 5.4, -6.97, 5.25, 0.08], [-5.06, 2.5, -5.18, 2.69, 0.075]] },
    track: [4.532, 5.749, 3.927, 5.148, 0.044, 0.055, 0.432, 1.006], name: [-2.515, 2.585, 3.148, 0.566], swiss: [-1.885, 1.908, -8.852, 0.365, 0.065], foot: 0.075, open: [7.6, 9],
  },
};
/** The black lacquer dial's two lines, [R] WSTA0108-2 (72 px a mm). */
export const PLAIN = { open: [9.1, 10.75], name: [-3.16, 3.1, 4.28, 0.7], swiss: [-2, 1.97, -10.65, 0.3, 0.05], slab: true };
/** The same two lines on the guilloché rays, [R] WGTA0211-2. */
export const RAYS = { open: [9.1, 10.75], name: [-3.08, 3.17, 4.267, 0.715], swiss: [-1.83, 2.04, -10.41, 0.329, 0.05], slab: true };

const SETS_OF = { must: [SETS.large, SETS.small], solar: [SETS.solarLarge, SETS.solarSmall], louis: [SETS.louisLarge, SETS.louisSmall], wound: [SETS.woundLarge, SETS.woundSmall], plain: [PLAIN], rays: [RAYS] };
/** The print `kind` for a dial with this opening, and how much it is stretched across and along: not at all on the watch it was traced from. */
export function printFor(D, kind) {
  if (!SETS_OF[kind]) throw new Error(`no print ${kind}`);
  const near = (s) => Math.abs(s.open[0] - D.openX), set = [...SETS_OF[kind]].sort((a, b) => near(a) - near(b))[0];
  return { set, scale: [D.openX, D.openY].map((v, i) => (Math.abs(v / set.open[i] - 1) < 0.02 ? 1 : v / set.open[i])) };
}

// ------------------------------------------------------------------------------------------------ polygons

const FILLET = 0.05, POINT = 0.032;      // the soft corner where it meets a stroke, the blunt point of a V [R]
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const mix = (a, b, t) => a + (b - a) * t;

/** A straight stroke from a to b, w wide; round: which ends are half circles. */
function bar([ax, ay], [bx, by], w, round = [false, false]) {
  const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, r = w / 2, out = [];
  const end = (x, y, s, on) => { for (let i = 0; i <= (on ? 8 : 1); i++) { const a = Math.PI * (on ? i / 8 : i) - Math.PI / 2, f = on ? Math.cos(a) * r : 0, n = Math.sin(a) * r; out.push([x + s * (dx * f - dy * n), y + s * (dy * f + dx * n)]); } };
  end(bx, by, 1, round[1]); end(ax, ay, -1, round[0]);
  return out;
}

/** The numerals as polygons: { XII: [[[x, y], ...], ...], ... }, all turning the same way, so that they may overlap in one fill. */
export function numerals(set) {
  const all = {}, SERIF = set.foot || 0.083;      // how thick a serif is [R]
  const turn = (p) => (area(p) < 0 ? p.reverse() : p);
  const used = {};
  for (const [name, { on, thick, thin, V }] of Object.entries(set.strokes)) {
    const [q0, q1] = set.lines[on], way = Math.sign(q1 - q0), side = on === 'left' || on === 'right', at = (u, q) => (side ? [q, u] : [u, q]), list = all[name] = [];
    const add = (pts) => list.push(turn(pts.map(([u, q]) => at(u, q))));
    const edges = [];                                // [u at the inner line, u at the outer, which way the ground lies, has a foot at the inner line]
    const slope = (a, b) => (b - a) / (q1 - q0);
    thick.forEach(([a0, a1, b0, b1], i) => {
      if (V && i === thick.length - 1) return;
      add([[a0, q0], [a1, q0], [b1, q1], [b0, q1]]); edges.push([a0, b0, -1, true], [a1, b1, 1, true]);
    });
    thin.forEach(([c0, c1, w, from = 0, to = 1], i) => {
      const last = V && i === thin.length - 1, h = w / 2 * Math.hypot(1, slope(c0, c1)), p = (t) => [mix(c0, c1, t), mix(q0, q1, t)];
      if (last) {
        const [a0, a1, b0, b1] = thick[thick.length - 1], low = c1 < b0, s = low ? -1 : 1, e0 = c0 + s * h, e1 = c1 + s * h;       // e: the thin stroke's outer edge
        const [f0, f1, n0, n1] = low ? [a1, b1, a0, b0] : [a0, b0, a1, b1], meet = (u0, u1) => (u0 - e0) / ((e1 - e0) - (u1 - u0));       // far and near edge of the thick one
        const tp = meet(f0, f1), tq = meet(n0, n1), P = [mix(e0, e1, tp), mix(q0, q1, tp)], Q = [mix(e0, e1, tq), mix(q0, q1, tq)], F = [f1, q1], N = [n1, q1];
        // the point is blunted by an arc that touches both edges
        const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, u = unit(P, Q), v = unit(P, F);
        const half = Math.acos(u[0] * v[0] + u[1] * v[1]) / 2, d = POINT / Math.tan(half), m = unit([0, 0], [u[0] + v[0], u[1] + v[1]]), C = [P[0] + m[0] * POINT / Math.sin(half), P[1] + m[1] * POINT / Math.sin(half)];
        const s0 = [P[0] + u[0] * d - C[0], P[1] + u[1] * d - C[1]], s1 = [P[0] + v[0] * d - C[0], P[1] + v[1] * d - C[1]], round = [];
        for (let k = 0; k <= 8; k++) { const x = mix(s0[0], s1[0], k / 8), y = mix(s0[1], s1[1], k / 8), l = Math.hypot(x, y) / POINT; round.push([C[0] + x / l, C[1] + y / l]); }
        add([...round, F, N, Q]); edges.push([a0, b0, -1, false], [a1, b1, 1, false]);
      }
      add(bar(p(last ? 0.12 : from), p(to), w, [false, to < 1]));
      if (to === 1) edges.push([c0 - h, c1 - h, -1, !last], [c0 + h, c1 + h, 1, !last]);
    });
    // where a stroke meets its serif the ink fills the corner a little
    for (const [e0, e1, out, foot] of edges) for (const k of foot ? [0, 1] : [1]) {
      const q = k ? q1 : q0, d = k ? -way : way, face = q + d * SERIF / 2, on_ = (z) => mix(e0, e1, (z - q0) / (q1 - q0)), u = on_(face), s = set.serifs[on][k].find(([a, b]) => a <= u && u <= b);
      if (!s) continue;
      const r = Math.min(FILLET, 0.6 * (out > 0 ? s[1] - u : u - s[0])), l = Math.hypot(1, slope(e0, e1)), z = face + d * r / l;
      if (r < 0.01) continue;
      const A = [u + out * r, face], B = [on_(z), z], arc = [1, 2, 3, 4].map((i) => { const t = i / 5; return [0, 1].map((j) => (1 - t) ** 2 * A[j] + 2 * t * (1 - t) * [u, face][j] + t * t * B[j]); });
      add([[u + out * r, q], A, ...arc, B, [B[0] - out * 0.02, B[1]], [u - out * 0.02, q]]);
    }
    used[on] = name;
  }
  for (const on of Object.keys(used)) {
    const side = on === 'left' || on === 'right', foot = all[`serifs ${on}`] = [];
    set.serifs[on].forEach((list, k) => { const q = set.lines[on][k]; for (const [a, b] of list) foot.push(turn(bar(side ? [q, a + SERIF / 2] : [a + SERIF / 2, q], side ? [q, b - SERIF / 2] : [b - SERIF / 2, q], SERIF, [true, true]))); });
  }
  if (set.sign.stubs) all.stubs = set.sign.stubs.map(([a, b, c, d, w]) => turn(bar([a, b], [c, d], w, [true, true])));
  return all;
}

/** The minute track as polygons: two thin frames, 48 short lines and 12 thick blocks between them, each along its own ray from the middle. */
export function track(set) {
  const [ox, oy, ix, iy, frame, minute, hour, tall] = set.track, out = [], turn = (p) => (area(p) < 0 ? p.reverse() : p), f = frame / 2;
  for (const [x, y] of [[ox, oy], [ix, iy]]) for (const s of [-1, 1]) out.push(turn(bar([-x - f, s * y], [x + f, s * y], frame)), turn(bar([s * x, -y - f], [s * x, y + f], frame)));
  for (let m = 0; m < 60; m++) {
    const a = Math.atan2(tall * Math.sin(m * Math.PI / 30), Math.cos(m * Math.PI / 30)), s = Math.sin(a), c = Math.cos(a), w = (m % 5 ? minute : hour) / 2, level = oy * Math.abs(s) <= ox * Math.abs(c);       // level: it ends on the lines above and below
    const end = (x, y, k) => { const r = level ? (y * Math.sign(c) + k * s) / c : (x * Math.sign(s) - k * c) / s; return [r * s + k * c, r * c - k * s]; };
    out.push(turn([end(ix, iy, -w), end(ix, iy, w), end(ox, oy, w), end(ox, oy, -w)]));
  }
  return out;
}

/** One fill for any number of polygons. */
export function fillAll(x, polygons) {
  x.beginPath();
  for (const p of polygons) { p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); }
  x.fill();
}

// ------------------------------------------------------------------------------------------------ letters

// Cartier's wide capitals as they stand in the name, thousandths of a millimetre from the name's middle, base line at 0, 687 high. [R]
// traced from the macro of WSTA0138 (contours at half darkness, then straight lines and curves laid through them, within 0.01 mm).
const NAME_LEFT = -3197, NAME_RIGHT = 3060, NAME_CAP = 687;
const R_ = 'M-1325 687L-760 687C-560 687 -452 590 -452 470C-452 360 -530 300 -625 270C-633 266 -634 260 -630 250C-590 170 -500 70 -420 45C-362 34 -360 0 -395 0L-710 0C-742 0 -742 28 -708 36C-668 46 -650 60 -655 95C-665 150 -705 215 -745 266C-750 273 -756 275 -764 275L-1078 275C-1094 275 -1100 268 -1100 254L-1100 90C-1100 62 -1085 50 -1040 45C-1000 40 -1000 0 -1038 0L-1285 0C-1320 0 -1320 34 -1285 42C-1252 50 -1240 64 -1240 100L-1240 570C-1240 612 -1260 622 -1325 637C-1368 648 -1368 687 -1325 687ZM-1074 630L-740 630C-650 630 -598 560 -598 480C-598 385 -650 332 -740 332L-1074 332C-1092 332 -1100 340 -1100 358L-1100 604C-1100 622 -1092 630 -1074 630Z';
const NAME = [
  { mid: -2806, d: 'M-2433 158C-2436 176 -2468 182 -2485 163C-2560 90 -2660 42 -2764 42C-2930 42 -3046 165 -3046 352C-3046 520 -2950 629 -2755 629C-2620 629 -2545 560 -2468 450C-2455 425 -2420 425 -2418 455C-2414 540 -2424 640 -2433 690C-2438 700 -2450 700 -2453 690C-2470 640 -2490 619 -2530 620C-2590 622 -2650 695 -2790 695C-3020 695 -3194 545 -3194 335C-3194 120 -3030 -25 -2785 -25C-2650 -25 -2520 50 -2440 135C-2434 142 -2432 150 -2433 158Z' },
  { mid: -1920, d: 'M-2036 687L-1750 687C-1725 687 -1728 668 -1745 655C-1768 640 -1775 628 -1768 610L-1490 118C-1466 78 -1440 50 -1395 43C-1360 38 -1358 0 -1392 0L-1680 0C-1712 0 -1712 28 -1680 38C-1640 48 -1625 62 -1636 88L-1698 190C-1706 206 -1716 212 -1735 212L-2120 212C-2145 212 -2160 208 -2172 190C-2200 158 -2225 120 -2236 92C-2246 62 -2230 45 -2190 40C-2152 35 -2152 0 -2188 0L-2445 0C-2482 0 -2482 36 -2445 40C-2390 46 -2356 60 -2325 105L-2020 600C-2010 618 -2012 640 -2040 655C-2062 668 -2060 687 -2036 687ZM-1932 606C-1926 612 -1918 606 -1914 598L-1757 318C-1738 286 -1745 262 -1775 262L-2092 262C-2122 262 -2130 280 -2112 312L-1944 594C-1940 600 -1936 604 -1932 606Z' },
  { mid: -862, d: R_ },
  { mid: 85, d: 'M-305 687L484 687C496 640 502 540 490 470C484 456 468 456 462 472C430 560 405 632 300 632L190 632C168 632 160 624 160 600L160 92C160 58 180 48 250 38C292 32 292 0 255 0L-85 0C-125 0 -125 30 -85 38C-5 48 14 58 14 92L14 600C14 624 8 632 -14 632L-100 632C-215 632 -250 570 -293 478C-302 460 -318 460 -320 480C-328 550 -318 640 -305 687Z' },
  { mid: 786, d: 'M622 687L950 687C982 687 982 664 950 652C870 634 856 630 856 590L856 95C856 55 870 50 950 40C985 34 985 0 950 0L622 0C590 0 590 34 622 40C700 50 714 55 714 95L714 590C714 630 700 634 622 652C590 662 590 687 622 687Z' },
  { mid: 1503, d: 'M1095 687L1850 687C1866 687 1868 700 1882 700C1895 640 1910 560 1912 495C1908 482 1896 482 1888 490C1850 560 1800 622 1700 624L1352 624C1336 624 1332 616 1332 602L1332 412C1332 398 1338 392 1352 392L1690 392C1735 392 1745 425 1760 470C1766 484 1780 482 1782 468C1792 400 1792 330 1784 262C1780 246 1766 246 1760 262C1745 305 1735 335 1690 335L1352 335C1338 335 1332 328 1332 314L1332 72C1332 60 1338 54 1352 54L1740 54C1830 60 1870 130 1905 232C1912 248 1928 248 1930 230C1934 160 1920 70 1908 0L1095 0C1080 0 1080 14 1095 22C1175 48 1188 60 1188 100L1188 590C1188 630 1172 640 1100 650C1068 656 1068 687 1095 687Z' },
  { mid: 2562, d: R_, dx: 3424 },
];
// SWISS MADE: the middle of each stroke, hundredths of its height, base line at 0 [R] the same picture; slab: the small feet some prints have
const SWISS = {
  S: 'M95 100L22 100C5 100 0 90 0 77C0 62 9 55 24 54L78 49C97 47 105 40 105 24C105 8 95 0 78 0L2 0', W: 'M0 100L31 0L79 97L120 0L157 100', I: 'M0 0L0 100', M: 'M0 0L0 100L62 32L125 100L125 0',
  A: 'M0 0L56 100L77 100L132 0M17 25L116 25', D: 'M0 0L0 100L55 100C93 100 103 74 103 50C103 26 93 0 55 0Z', E: 'M85 100L0 100L0 0L90 0M0 53L57 53',
};
const SLAB = { W: 'M-12 100L12 100M69 100L89 100M145 100L169 100', I: 'M-13 100L13 100M-13 0L13 0', M: 'M-14 100L0 100M125 100L139 100M-12 0L12 0M113 0L137 0', A: 'M-13 0L11 0M121 0L145 0', S: 'M95 100L95 86M2 0L2 14', E: 'M85 100L85 86M90 0L90 14', D: 'M-12 100L0 100M-12 0L0 0' };
const LINE = [['S', 0], ['W', 145], ['I', 352], ['S', 406], ['S', 559], ['M', 851], ['A', 1022], ['D', 1205], ['E', 1369]], LINE_W = 1459;

/** A path written as in an SVG (M, L, C, Z, all absolute) added to the canvas path. */
function put(x, d, dx = 0) {
  for (const [, c, rest] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) || []).map((v, i) => +v + (i % 2 ? 0 : dx));
    if (c === 'M') x.moveTo(...n); else if (c === 'L') x.lineTo(...n); else if (c === 'C') x.bezierCurveTo(...n); else x.closePath();
  }
}

/** CARTIER under 12. */
export function drawName(x, set) {
  const [x0, x1, base, cap] = set.name;
  x.save(); x.translate(x0, base); x.scale((x1 - x0) / (NAME_RIGHT - NAME_LEFT), cap / NAME_CAP); x.translate(-NAME_LEFT, 0);
  x.beginPath(); for (const g of NAME) put(x, g.d, g.dx); x.fill('evenodd'); x.restore();
}
/** SWISS MADE at the lower edge. */
export function drawSwiss(x, set) {
  const [x0, x1, base, cap, w] = set.swiss, kx = (x1 - x0 - w) / LINE_W, ky = (cap - w) / 100;
  x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = w; x.beginPath();
  x.save(); x.translate(x0 + w / 2, base + w / 2); x.scale(kx, ky);
  for (const [ch, at] of LINE) { put(x, SWISS[ch], at); if (set.slab && SLAB[ch]) put(x, SLAB[ch], at); }
  x.restore(); x.stroke();        // the pen is round again: only the path was stretched
}
/** The hidden signature. */
export function drawSign(x, set) {
  const { cap, wide, bolder, from, to, at } = set.sign, angle = Math.atan2(to[1] - from[1], to[0] - from[0]), k = cap / NAME_CAP;
  x.save(); x.translate(...from); x.rotate(angle); x.lineJoin = 'round';
  NAME.forEach((g, i) => { x.save(); x.translate(at[i], -cap / 2); x.scale(k * wide, k); x.beginPath(); put(x, g.d, (g.dx || 0) - g.mid); x.fill('evenodd'); if (bolder) { x.lineWidth = bolder / k; x.stroke(); } x.restore(); });
  x.restore();
}
/** The whole print of a dial in the canvas's current colour: fillStyle and strokeStyle the same, millimetres, y up. */
export function drawPrint(x, { set, scale }) {
  x.save(); x.scale(...scale);
  if (set.strokes) { fillAll(x, [...Object.values(numerals(set)).flat(), ...track(set)]); drawSign(x, set); }
  drawName(x, set); drawSwiss(x, set); x.restore();
}
