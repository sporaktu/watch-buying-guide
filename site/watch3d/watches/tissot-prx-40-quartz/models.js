// The five dials Tissot sells on this case and steel bracelet in the United States (each page read 2026-12-22, $450 each). Only
// the plate, its outer ring, the window's walls and the colour of the print differ: laid over each other, the maker's front
// pictures show the same markers, hands, window and lettering. The blue one is the default, and what the watch list shows.
//
// Colours are what the screen should show in the front view, sampled from the maker's front pictures (sRGB):
//   grain     'rays'  the brushing runs out from the middle, so lit wedges turn with the watch (blue, purple, red)
//             'up'    it runs from 6 to 12, so the whole plate brightens and darkens together (black, light green)
//   dark, mid, bright   the plate in the dark, between, and in a lit wedge; for 'up' its darkest, usual and lightest streak
//   ring, ringLit       the outer ring that carries the minutes; on the purple and the red it has rays of its own, lit where the plate is dark
//   wall      the sloping walls of the date window
//   print     the lettering and the minute ticks: white, but black on the light green
export const MODELS = [
  { ref: 'T137.410.11.041.00', dial: 'blue', grain: 'rays', dark: [0, 6, 11], mid: [8, 35, 52], bright: [30, 65, 92], ring: [1, 12, 19], ringLit: null, wall: [4, 22, 32], print: '#eef0f1' },
  { ref: 'T137.410.11.051.00', dial: 'black', grain: 'up', dark: [24, 24, 24], mid: [34, 34, 34], bright: [46, 45, 44], ring: [8, 8, 8], ringLit: null, wall: [46, 46, 46], print: '#eef0f1' },
  { ref: 'T137.410.11.091.01', dial: 'green', grain: 'up', dark: [138, 206, 180], mid: [148, 213, 189], bright: [176, 218, 200], ring: [135, 198, 172], ringLit: null, wall: [125, 203, 175], print: '#101211' },
  { ref: 'T137.410.11.401.00', dial: 'purple', grain: 'rays', dark: [50, 0, 40], mid: [64, 1, 52], bright: [84, 7, 68], ring: [56, 0, 44], ringLit: [84, 8, 68], wall: [61, 0, 48], print: '#eef0f1' },
  { ref: 'T137.410.11.421.00', dial: 'red', grain: 'rays', dark: [149, 15, 19], mid: [175, 23, 28], bright: [208, 34, 34], ring: [147, 18, 22], ringLit: [198, 35, 35], wall: [124, 28, 24], print: '#eef0f1' },
];

const css = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const NAMES = { blue: 'Blue', black: 'Black', green: 'Light green', purple: 'Purple', red: 'Red' };   // as the maker's pages name them
export const axes = [{ id: 'dial', name: 'Dial', choices: MODELS.map((m) => ({ id: m.dial, name: NAMES[m.dial], swatch: css(m.dial === 'blue' ? m.bright : m.mid), phrase: `${NAMES[m.dial].toLowerCase()} dial` })) }];
export const models = MODELS.map((m) => ({ ref: m.ref, dial: m.dial }));
