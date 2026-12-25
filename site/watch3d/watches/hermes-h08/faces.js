// What each dial wears. Colors [R]: medians of patches of the maker's own front picture of that version (tools/colors.py in the pictures
// folder), except where a comment says otherwise. The dial's and the hands' builders read this; nothing about a color stands in their files.
//   field, center   the outer field and the middle, both flat and grained       grain  'fine' or 'coarse' (the glass-fiber ones: like leather)
//   ring            the ring between them     ringKind  'smooth', 'brushed' (round the center), 'grooved' (fine turned circles) or 'none'
//                   (no ring of its own color: only the two dark grooves that bound it)
//   bar, minute, five   hour bars; minute marks; every fifth of them           text   HERMÈS, PARIS, SWISS MADE
//   frame, fill     the numerals' bright frame and the lume in it              frameKind  'metal' or 'paint'
//   hand, handLume  hour and minute hands, their lume                          second, tip   the seconds hand, the triangle in it
//   hubTop          the seconds hand's hub, when it is not the hand's color
//   date: [ground, figure]      dateKind  'flush' or 'sloped' (a window with a sloped frame, seen on the 2023 and later dials)
//   glows           false where the maker's lume is dark: kept in case; all do as far as is known
const steel = 0xd6d6d4, white = 0xf0f0ea, orange = 0xf2632a;
const nickel = { field: 0x3b3b3b, center: 0x414141, grain: 'fine', ring: 0x1c1c1c, ringKind: 'smooth', bar: 0xe9e9e6, minute: 0xe4e4e2, five: 0xe4e4e2, text: 0xe6e6e4,
  frame: steel, frameKind: 'metal', fill: white, hand: steel, handLume: white, second: 0xc9c9c7, tip: orange, date: [0x0c0c0c, 0xeeeeec], dateKind: 'flush' };
const silver = { ...nickel, field: 0xc2c2c2, center: 0xbebebe, ring: 0x8a8a8a, ringKind: 'brushed', bar: 0xf4f4f2, minute: 0x2a2a2a, five: 0x161616, text: 0x2e2e2e,
  date: [0xdedede, 0x1a1a1a], dateKind: 'sloped' };
const fiber = (c) => ({ ...nickel, field: 0x47484a, center: 0x414244, grain: 'coarse', ring: 0x47484a, ringKind: 'none', bar: c, minute: 0xd9d9d8, five: 0xd9d9d8, text: 0xc9c9c8, frame: 0x5a5a58,
  hand: 0x4a4744, handLume: 0xf0f0f4, second: c, tip: 0xf0f0ee, hubTop: 0x3a3836, date: [0x2a2a2b, 0xd8d8d6], dateKind: 'sloped' });

export const FACES = {
  black: nickel,
  gray: silver,
  'gray-blue': { ...silver, ring: 0x6a6a6a, bar: 0x9fd4ea, fill: 0x45bde0, handLume: 0x9ed6ec, tip: 0xbfe2ef, date: [0x6f6f6f, 0x8fd0e6] },
  blue: { ...nickel, field: 0x2a3e56, center: 0x253a51, ring: 0x6c6c6c, ringKind: 'brushed', bar: 0xea6a32, date: [0x101010, 0xeeeeec] },
  'black-gold': { ...nickel, field: 0x2a2a2a, center: 0x303030, ring: 0x4c4640, ringKind: 'brushed', bar: 0x8f8d8b, minute: 0x9a9896, five: 0x9a9896, text: 0x8d8b89,
    frame: 0x8a8886, fill: 0x6a6a69, hand: 0x9c9a98, handLume: 0x77777a, second: 0xa9a7a5 },
  anthracite: { ...nickel, field: 0x4c4c4c, center: 0x575757, ring: 0x6d6d6d, ringKind: 'brushed', bar: 0xf4f4f2, frame: 0xe0a878, fill: 0xf6e6d4, hand: 0xe6ae7e, handLume: 0xf6e8d8,
    second: 0xa8a6a4, tip: 0xc9c9c8, hubTop: 0xa8a6a4 },
  'black-blue': fiber(0x1c80dc),
  'black-green': fiber(0x0a9450),
  'black-orange': fiber(0xf47c2c),
  'black-yellow': fiber(0xf2ba18),
  white: { ...silver, field: 0xf0f0f0, center: 0xf0f0f0, ring: 0xd8d8d8, ringKind: 'grooved', bar: 0x8a8a8a, minute: 0x8a8a8a, five: 0x747474, text: 0x8a8a8a,
    frame: 0xd6d6d4, fill: 0x707070, handLume: 0x8c8c8c, date: [0xf2f2f2, 0x1c1c1c] },
  silver: { ...silver, field: 0xd8d8d5, center: 0xd6d6d2, ring: 0x1d4c84, bar: 0xeeeeea, minute: 0x1f3a66, five: 0xf07a4a, text: 0x1c3e70, fill: 0x24528c,
    hand: 0x24528c, handLume: 0xf0f2f6, second: 0x2f66a6, date: [0xe6e6e4, 0x1c3e70] },
};
