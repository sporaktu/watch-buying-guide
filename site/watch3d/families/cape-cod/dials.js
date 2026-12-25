// What stands where on each dial, by size and by dial: the tables dial.js and hands.js ask for. The Small's own are in those two files;
// here is only what differs from them. The colours are in faces.js. No three.js here: node loads this for checks.
//
// Places are mm from the hub, +X to 3, +Y to 12, read off Hermès's own front pictures [R] unless marked; the black dial off the pictures
// of two magazines, straight on. A size is known by its width across (size.over.across): 21 Mini, 23 Small, 29 Large, 33 the 41 mm.
//
//   dial   NUMERALS { h, gap, line, thin, at }   height over all, space between two figures, the ink line's width, how much is taken
//                                                off each side of the traced strokes, the middles by hour; an hour left out has none
//          FILLS    { top, foot }   how light the grey fields are at the head and at the foot of the dial, against the Small's
//          RAISED   { high, ease, wall, sink, tone }   numerals that stand on the dial; wall and sink: a rim round a white filling;
//                                                tone: how light their metal is, where it would be lost on a pale dial
//          WORDS    a list, see numerals.js
//          TRACK    { r } or { x, y }, long, wide, heavy [long, wide], bare [minutes], pearls [minutes], pearl their radius
//          DATE     { at, half, corner, frame { half, corner, line } inked or bevel (its width), figures { h, s, gap, house } }
//          CENTRE   { half, corner, y } a square field in the middle: band (the pale one the track lies on), cells or grain
//          SUNRAY   { dark, pale } the brushed rays' colours as they are seen: in the shade and in the two light fans
//          RIDGE    { half, wide, high } a fine raised line round the dial;  LINES { pitch, wide } cut from side to side
//   hands  BATON, HUB, FILL, SECONDS, LENGTH, LOOK as in hands.js
import { placed, spaced } from './numerals.js';

const each = (t) => Object.fromEntries(Object.entries(t).map(([h, [x, y]]) => [h, [x, y]]));
const MINI_WORDS = (up) => [placed('HERMES', [-2.22, 2.22], [3.1 + up, 3.7 + up], 0.115), placed('PARIS', [-1.5, 1.5], [2.42 + up, 2.88 + up], 0.09), placed('sWIss MADE', [-2, 2], [-6.67, -6.38], 0.06)];
// the 41's hands are longer on both of Hermès's pictures than dims.js has them [R]
const LONG = { hour: 7.75, minute: 11.2 };

const TABLES = {
  21: {
    dial: {
      '*': {
        NUMERALS: { h: 2.35, gap: 0.24, line: 0, thin: 0.07, at: each({ 12: [0.05, 5.33], 3: [5.17, 0], 6: [0, -4.88], 9: [-5.17, 0] }) },
        RAISED: { high: 0.2, ease: 0.09 },
        WORDS: MINI_WORDS(0),
        RIDGE: { half: [6.9, 7.0], wide: 0.13, high: 0.05 },
        SUNRAY: { dark: 0x9c9c9e, pale: 0xe5e5e7 },
      },
      // with no 12 in their way the words stand higher
      'sun-slate': { WORDS: MINI_WORDS(1.5), SUNRAY: { dark: 0x47444b, pale: 0x98919f } },
      'sun-etoupe': { WORDS: MINI_WORDS(1.5), SUNRAY: { dark: 0x6b5f55, pale: 0xceb9a2 } },
      'sun-red': { WORDS: MINI_WORDS(1.5), SUNRAY: { dark: 0x3d1c19, pale: 0x8d4c4f } },
      'sun-gold': { SUNRAY: { dark: 0xc6a97b, pale: 0xf5ebd7 } },
    },
    hands: { '*': { BATON: { top: 0.09, short: 0.13, start: [1.33, 1.75], round: 0.16, neck: 0.09 }, HUB: { minute: 0.74, hole: 0.3, pin: 0.27 } } },
  },
  23: {
    dial: {
      'silver-gold': { RAISED: { high: 0.16, ease: 0.1 } },
      lined: {
        NUMERALS: { h: 2.25, thin: 0.03, at: each({ 12: [0, 6.2], 3: [6.3, 0], 6: [0, -6.25], 9: [-6.3, 0] }) },
        RAISED: { high: 0.18, ease: 0.1 },
        WORDS: [placed('HERMES', [-2.4, 2.4], [3.2, 3.85], 0.115), placed('PARIS', [-1.6, 1.6], [2.35, 2.82], 0.09), placed('sWIss MADE', [-1.6, 1.6], [-7.8, -7.5], 0.06)],
        CENTRE: { half: [4.3, 4.45], corner: 0.35, y: 0 },
        LINES: { pitch: 0.5, wide: 0.13 },
      },
    },
  },
  29: {
    dial: { '*': {
      NUMERALS: { h: 2.95, gap: 0.42, line: 0.106, thin: 0.072, at: each({ 12: [-0.25, 8.45], 1: [5.09, 8.45], 2: [8.82, 5.26], 4: [8.84, -5.16], 5: [5.24, -8.49], 6: [0, -8.49], 7: [-5.19, -8.49], 8: [-8.79, -5.09], 9: [-8.79, 0.07], 10: [-7.99, 5.26], 11: [-4.81, 8.45] }) },
      WORDS: [placed('HERMES', [-2.52, 2.52], [4.39, 5.14], 0.12), placed('PARIS', [-1.64, 1.64], [3.54, 4.09], 0.1)],
      FILLS: { top: 1.25, foot: 1 },
      TRACK: { r: 6.45, long: 0.28, wide: 0.1, heavy: [0.33, 0.22], bare: [13, 14, 15, 16, 17], pearls: [0, 30, 45], pearl: 0.35 },
      DATE: { at: [7.12, 0], half: [1, 0.76], corner: 0.15, frame: { half: [1.485, 1.28], corner: 0.5, line: 0.07 }, figures: { h: 1.12, s: 0.12, gap: 0.05 } },
    } },
    hands: { '*': { LOOK: { tone: 0.75, card: 0.4, rough: 0.3, floor: 0.2, cap: 0.62 }, FILL: { half: 0.14, from: 2, short: 0.35 }, SECONDS: { len: 8.17, half: 0.14, end: 1, tail: 2.3, tailHalf: 0.14, hub: 0.62 } } },
  },
  33: {
    dial: {
      '*': {
        NUMERALS: { h: 3.5, gap: 0.5, line: 0.075, thin: 0.09, at: each({ 12: [0, 9.9], 1: [5.74, 9.9], 2: [10.25, 6.0], 4: [10.3, -6.0], 5: [5.85, -10], 6: [0, -10], 7: [-5.6, -10], 8: [-10.26, -6.0], 9: [-10.26, 0], 10: [-9.5, 6.0], 11: [-5.96, 9.9] }) },
        WORDS: [placed('HERMES', [-2.88, 2.88], [4.08, 4.86], 0.135), placed('PARIS', [-1.93, 1.93], [3.13, 3.71], 0.11), placed('sWIss MADE', [-2.45, 2.45], [-12.42, -12.0], 0.075)],
        FILLS: { top: 1.5, foot: 1.5 },
        TRACK: { x: 6.33, y: 6.5, long: 0.42, wide: 0.1, heavy: [0.46, 0.28] },
        CENTRE: { half: [6.95, 7.12], corner: 0.5, y: 0, band: 1.1 },
        DATE: { at: [10.45, 0], half: [1.28, 1.0], corner: 0.05, bevel: 0.3, figures: { h: 1.5, s: 0.21, gap: 0.1 } },
      },
      waffle: {
        NUMERALS: { h: 3.36, gap: 0.5, line: 0, thin: 0.03, at: each({ 12: [0, 9.76], 1: [5.74, 9.8], 2: [10.28, 5.92], 3: [10.25, 0], 4: [10.3, -5.92], 5: [5.83, -9.92], 7: [-5.6, -9.92], 8: [-10.24, -5.95], 9: [-10.24, 0], 10: [-9.5, 5.92], 11: [-6, 9.8] }) },
        RAISED: { high: 0.28, ease: 0.1, tone: 0.62 },
        WORDS: [placed('HERMES', [-2.8, 2.8], [4.1, 4.88], 0.16), placed('PARIS', [-1.88, 1.88], [3.13, 3.82], 0.12), spaced('AUTOMATIC', 'sans', [-2.1, 2.1], [-3.47, -3.03], 0.085), placed('sWIss MADE', [-2.44, 2.44], [-12.45, -12.03], 0.08)],
        TRACK: { x: 6.36, y: 6.5, long: 0.56, wide: 0.1, heavy: [0.58, 0.28] },
        CENTRE: { half: [6.93, 7.13], corner: 0.7, y: 0, cells: { count: [12, 13], half: [5.9, 6.05], high: 0.13, bare: [[-3.2, 3.2, 3.95, 5.1], [-2.15, 2.25, 2.95, 3.95], [-2.3, 2.28, -3.87, -2.96]] } },
        DATE: { at: [0, -9.63], half: [0.93, 1.16], corner: 0.05, bevel: 0.26, figures: { h: 1.95, s: 0.2, gap: 0.16, house: true } },
      },
      anthracite: {
        NUMERALS: { h: 3.4, gap: 0.5, line: 0, thin: 0.1, at: each({ 12: [0, 9.8], 1: [5.95, 9.8], 2: [9.8, 5.9], 3: [9.8, 0], 4: [9.7, -6.05], 5: [5.8, -10.05], 7: [-5.85, -10.05], 8: [-9.7, -6.05], 9: [-9.75, 0], 10: [-9.65, 5.9], 11: [-5.85, 9.8] }) },
        RAISED: { high: 0.32, ease: 0.04, wall: 0.11, sink: 0.05, tone: 0.4 },
        WORDS: [placed('HERMES', [-3.2, 3.2], [4.82, 5.67], 0.18), placed('PARIS', [-2.15, 2.15], [3.75, 4.45], 0.1), spaced('Automatic', 'text', [-2.53, 2.53], [-4.87, -3.95], 0.085), placed('sWIss MADE', [-1.65, 1.65], [-12.6, -12.25], 0.055)],
        TRACK: null,
        CENTRE: { half: [7.03, 7.33], corner: 0.8, y: -0.13, grain: true },
        DATE: { at: [0, -10.07], half: [1.1, 1.23], corner: 0.42, bevel: 0.1, figures: { h: 1.62, s: 0.17, gap: 0.18, house: true } },
      },
    },
    hands: {
      '*': { LENGTH: LONG, LOOK: { tone: 0.85, card: 0.75, rough: 0.2, floor: 0.17 }, BATON: { top: 0.13, short: 0.2, start: [2.3, 2.3], round: 0.3, neck: 0.13 }, HUB: { minute: 0.86, hole: 0.24, pin: 0.18 }, SECONDS: { len: 11.6, half: 0.09, end: 0.85, tail: 1.6, tailHalf: 0.1, hub: 0.6 } },
      waffle: { SECONDS: { len: 11.3, half: 0.09, end: 0.85, tail: 1.6, tailHalf: 0.1, hub: 0.6 } },
      // the bright orange hand with a paddle behind the hub, over white-filled batons
      anthracite: { LOOK: { tone: 0.45, card: 0.6, rough: 0.2, floor: 0.14 }, FILL: { half: 0.17, from: 2.35, short: 0.3, lume: true }, SECONDS: { len: 11, half: 0.1, tail: 4.2, tailHalf: 0.1, hub: 0.86, paddle: { from: 2.1, half: 0.42 }, color: 0xf0643c } },
    },
  },
};

/** The tables of a part ('dial' or 'hands') of a size for one dial: (name, the Small's value) gives the one to use. What the size's own
 *  watch gives (size.own) goes before all. */
export function tablesOf(size, part, dial) {
  const t = TABLES[size.over.across]?.[part], given = { ...t?.['*'], ...t?.[dial] };
  return (name, value) => {
    const v = given[name];
    return size.own(part, name, v === undefined ? value : v && value && typeof v === 'object' && !Array.isArray(v) ? { ...value, ...v } : v);
  };
}
