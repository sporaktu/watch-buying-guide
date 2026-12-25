// What each dial of the Tank looks like. print: whose print it wears (numerals.js, printFor): the Tank Must's, its SolarBeat's, the quartz or
// the hand-wound Louis Cartier's, each traced for itself, or only the name and SWISS MADE ('plain' on lacquer, 'rays' on the guilloché).
// mini: the ground of the 16.5 mm width where it is another [R] WGTA0352-1, WGTA0336-1
// finish: how the surface takes the light (dial.js, LOOK). ground, ink: sRGB, read off the maker's pictures (research/watch3d/cartier-tank.md).
// hands: 'blue' (blued steel), 'rhodium' or 'gold'. pattern: what is cut into the ground, with the tones it needs: light and shade.
export const FACES = {
  silver: { print: 'must', finish: 'silver', ground: 0xece8e2, ink: 0x1a1817, hands: 'blue' },          // the quartz Must: a warm silvered white, fine grained
  solar: { print: 'solar', finish: 'solar', ground: 0xeeeeee, ink: 0x1a1817, hands: 'blue' },   // SolarBeat: whiter, the light passes through the numerals
  black: { print: 'plain', finish: 'black', ground: 0x060606, ink: 0xd9d9d8, hands: 'rhodium' },         // black lacquer
  // the quartz Louis Cartier: creamier, a coarser grain with light specks [R] WGTA0343-1, WGTA0342-1
  grained: { print: 'louis', finish: 'grained', ground: 0xe9e1d2, mini: 0xe5e0db, ink: 0x161210, hands: 'blue' },
  // hand-wound: waves inside the minute track (light: their mean), a sunray brushing outside it (ground) [R] WGTA0062-1, WGTA0061-1, WGTA0011-1
  flinque: { print: 'wound', finish: 'flinque', ground: 0xd8d4d1, light: 0xe0dcd9, ink: 0x0f0e0e, hands: 'blue', pattern: 'flinque' },
  // a fan of guilloché rays from the middle; light and shade: the brightest and the darkest sector, ground: the median [R] WGTA0211-2, WGTA0303-2
  gold: { print: 'rays', finish: 'gold', ground: 0xa88965, light: 0xd2c0a0, shade: 0x7a593a, ink: 0x31221d, hands: 'gold', pattern: 'rays' },
  gray: { print: 'rays', finish: 'gray', ground: 0x6f6f6f, light: 0xb2b2b2, shade: 0x383838, ink: 0xe0e0e0, hands: 'rhodium', pattern: 'rays' },
  // first tones, to be matched with their own prints
  // the extra-large Must: rings round the hub in a sunk field, brushed under two lights outside it (ground: brightest, shade: darkest) [R] WSTA0053-3 and -1
  'flinque-date': { print: 'date', finish: 'ripples', ground: 0xeaeaea, shade: 0xa4a4a4, light: 0xdedede, disc: 0xbdbdbd, frame: 0xc8c8c8, ink: 0x0e0e0e, hands: 'blue', pattern: 'ripples' },
  // the large Louis Cartier: rays pressed into the whole dial, a glossy raised print [R] WGTA0346-1, WGTA0346-3
  stamped: { print: 'stamped', finish: 'stamped', ground: 0xe1dcd4, ink: 0x100e0d, hands: 'blue', pattern: 'stamped' },
  // the Française, dial-francaise.js. light, shade: the brightest and the darkest rays, ground: their mean; metal: the raised numerals' flat top; groove: the frames, where they have a
  // colour of their own [R] the flattened macros WSTA0105-3, WSTA0067-6, WSTA0129-4, WGTA0344-4, checked against the front pictures (230, 219, 227 and 228 222 215 beside the hub)
  brushed: { print: 'raised', pattern: 'brushed', ground: 0xe6e6e6, ink: 0x131313, metal: 0xafafaf, hands: 'blue' },
  'brushed-date': { print: 'raised', pattern: 'brushed', ground: 0xdbdbdb, ink: 0x1c1c1c, metal: 0x8a8b8f, hands: 'blue' },
  sunray: { print: 'raised', pattern: 'sunray', ground: 0xdedede, light: 0xf0f0f0, shade: 0xc6c6c6, ink: 0x1b1b1b, metal: 0xbababa, hands: 'blue' },
  'sunray-gold': { print: 'raised', pattern: 'sunray', ground: 0xddd6cd, light: 0xefebe5, shade: 0xbcb1a5, ink: 0x1e1814, metal: 0x5e5954, groove: 0xf0dfc2, hands: 'blue' },      // "golden sunray"
  satin: { print: 'roman', ground: 0xe6e6e5, ink: 0x141210, hands: 'blue' },                                // [R] WSTA0083-1
  'sunray-print': { print: 'roman', ground: 0xdedede, ink: 0x141210, hands: 'blue', pattern: 'sunray' },    // [R] WSTA0116-1
  eggshell: { print: 'roman', ground: 0xded9ce, ink: 0x3a302a, hands: 'rhodium' },                          // [R] WGTA0296-1
  deco: { print: 'deco', ground: 0x500410, ink: 0xe0d8d6, hands: 'rhodium' },                               // [R] WGTA0371-1
  open: { print: 'open', ground: 0xc9c9cb, ink: 0x141314, hands: 'blue' },                                  // the skeleton: skeleton.js is its dial
};
export const faceOf = (id) => { const f = FACES[id]; if (!f) throw new Error(`no face ${id}`); return f; };
