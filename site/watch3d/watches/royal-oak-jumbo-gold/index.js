// The yellow gold Royal Oak "Jumbo" Extra-Thin, ref. 16202BA.OO.1240BA.02. The same watch as the steel one in another
// metal, so every part is ../royal-oak-jumbo's; this file says what differs. Nothing here is pressed or turned.
import { makeRoyalOak } from '../royal-oak-jumbo/make.js';

export const about = {
  id: 'royal-oak-jumbo-gold',
  label: '3D model of a yellow gold Audemars Piguet Royal Oak "Jumbo" with an eight-sided bezel, eight hexagonal white gold screws, brushed surfaces with polished bevels, a gold dial of small raised squares that darkens to black at the edge, a date at 3, a tapering gold bracelet and a display caseback over the automatic movement with its yellow gold rotor. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Audemars Piguet Royal Oak "Jumbo" Extra-Thin, ref. 16202BA.OO.1240BA.02.',
  views: { side: { dir: [1, 0.06, 0.1], dist: 182, target: [0, 0, -17] } },
};

// The marks beside the glass, seen from behind with 12 up, each with its top towards the glass: the maker's AP in a square
// and the gold's fineness at 3 o'clock, two small stamps at 9. Drawn over ref/press/gold-back-escapement-1.jpg,
// straightened on its eight screws [R]. Of the two stamps only the outlines can be read there, so they are left empty.
const AP_SQUARE = { w: 0.09, paths: [
  [[-0.57, -0.57], [0.57, -0.57], [0.57, 0.57], [-0.57, 0.57], [-0.57, -0.57]],
  [[-0.42, -0.34], [-0.05, 0.36], [-0.05, -0.34]], [[-0.27, -0.08], [-0.05, -0.08]],
  [[0.12, -0.34], [0.12, 0.36], [0.3, 0.36], [0.4, 0.26], [0.4, 0.08], [0.3, -0.02], [0.12, -0.02]],
] };
const AU_750 = { w: 0.11, paths: [
  [[-1.4, -0.4], [-1.13, 0.4], [-0.9, -0.4]], [[-1.31, -0.12], [-0.98, -0.12]],
  [[-0.7, 0.14], [-0.7, -0.26], [-0.6, -0.4], [-0.42, -0.4], [-0.32, -0.28]], [[-0.3, 0.14], [-0.3, -0.4]],
  [[0.1, 0.4], [0.5, 0.4], [0.24, -0.4]],
  [[0.98, 0.4], [0.64, 0.4], [0.62, 0.04], [0.82, 0.08], [0.96, -0.02], [0.98, -0.2], [0.88, -0.36], [0.72, -0.4], [0.6, -0.32]],
  [[1.26, 0.4], [1.14, 0.28], [1.12, -0.24], [1.22, -0.4], [1.36, -0.4], [1.46, -0.26], [1.46, 0.26], [1.38, 0.4], [1.26, 0.4]],
] };
const STAMP_9 = { w: 0.08, paths: [[[-0.5, -0.2], [-0.52, 0.12], [-0.3, 0.4], [0.12, 0.42], [0.5, 0.05], [0.42, -0.3], [0.1, -0.42], [-0.3, -0.36], [-0.5, -0.2]]] };
const STAMP_8 = { w: 0.08, paths: [[[-0.47, -0.22], [-0.47, 0.14], [-0.28, 0.4], [0.16, 0.44], [0.43, 0.22], [0.43, -0.14], [0.24, -0.42], [-0.18, -0.44], [-0.47, -0.22]]] };
const mark = (strokes, x, y) => ({ strokes, x, y, turn: Math.atan2(x, -y) });

export const build = makeRoyalOak({
  id: about.id,
  metal: 'gold',
  // The dial's colours by radius: read off ref/ap/gold-threequarter-front-ap-1.jpg, straightened [R].
  dial: {
    base: '#8a7350', light: '#e2c07c', groove: '#d9a864', frame: '#7d6130', dark: '#130c03', print: '#0d0a05', marks: '#f0ece0', ring: '#c9a45a', ringFoot: 0.05, date: '#a5844a', dateInk: '#14100a',
    gain: [1.9, 2.8],
    smoke: [[5, 1], [7, 0.88], [8, 0.8], [9, 0.66], [10, 0.52], [11, 0.22], [12, 0.03], [13, 0.005]],
  },
  back: { serial: null, marks: [mark(AP_SQUARE, 16.91, 2.99), mark(AU_750, 16.85, -1.24), mark(STAMP_9, -16.77, 1), mark(STAMP_8, -16.7, -2.8)] },
  rotor: 'yellow',
});
