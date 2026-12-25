// The straps' leathers by the names models.js uses. Colors are read off Hermès's own front pictures (research/watch3d/cape-cod.md):
// hex is the middle of the strap in plain light. No three.js here.
//   grain    'swift': fine and soft, small close pores; 'barenia': smooth, waxed, darker in the folds; 'grained': coarse pebbles;
//            'epsom': a fine pressed cross-hatch; 'goat': pebbles with a metallic sheen; 'alligator': large square scales; 'rubber'
//   thread   the stitching: its own pale thread, or the leather's color; none on rubber
//   edge     the painted edge; lining: the side on the skin
const EDGE = 0x45302c, TAN = 0xba7a43;      // [R] nearly every color has the same dark brown edge and the same tan lining
const PALE = 0xece8df;                      // [R]
export const LEATHERS = {
  orange: { grain: 'swift', hex: 0xf1641e, thread: 0xe85812, edge: EDGE, lining: TAN },
  etoupe: { grain: 'swift', hex: 0x81776b, thread: PALE, edge: 0x4b4039, lining: TAN },
  'etoupe-tonal': { grain: 'swift', hex: 0x8f7c6e, thread: 0x7a6759, edge: 0x4b4039, lining: TAN },     // [R] the Mini with the taupe dial
  barenia: { grain: 'barenia', hex: 0x8f5639, thread: 0xf1ebdd, edge: 0x4a2a1c, lining: TAN },
  'gold-epsom': { grain: 'epsom', hex: 0xa66a36, thread: PALE, edge: EDGE, lining: TAN },
  black: { grain: 'grained', hex: 0x171717, thread: 0x121212, edge: 0x0e0e0e, lining: TAN },
  'black-epsom': { grain: 'epsom', hex: 0x1a1a1a, thread: 0x141414, edge: 0x0e0e0e, lining: TAN },      // [M] the words; [E] thread and edge as on the other black
  'black-barenia': { grain: 'barenia', hex: 0x222624, thread: 0x171a19, edge: 0x0e0e0e, lining: TAN },
  navy: { grain: 'swift', hex: 0x252a45, thread: 0x1a2642, edge: 0x141a28, lining: TAN },
  sakura: { grain: 'swift', hex: 0xe4abad, thread: 0xd98e95, edge: 0x7c3f43, lining: TAN },
  'gris-perle': { grain: 'swift', hex: 0xdcd8d3, thread: 0xc4bfb9, edge: 0x7b5547, lining: TAN },
  slate: { grain: 'swift', hex: 0x615f66, thread: 0x4d4b51, edge: 0x2f2e33, lining: TAN },               // [R] off a press picture of the slate dial on the same leather
  'rouge-h': { grain: 'swift', hex: 0x743f40, thread: 0x5e3132, edge: 0x141012, lining: TAN },
  'gold-goat': { grain: 'goat', hex: 0xc9a876, thread: 0xd9c29a, edge: 0x8a5a35, lining: 0xc07a55, metal: true },
  'green-alligator': { grain: 'alligator', hex: 0x1f4a43, thread: 0x173a34, edge: 0x10241f, lining: TAN },
  'havana-alligator': { grain: 'alligator', hex: 0x5b3a28, thread: 0x4b2f20, edge: 0x2b1a11, lining: TAN },   // [E] no picture: "matte havana alligator"
  'rubber-black': { grain: 'rubber', hex: 0x3a3b3d },
  'rubber-blue': { grain: 'rubber', hex: 0x1f2f45 },                                                      // [E] no picture: "abyss blue"
  'rubber-yellow': { grain: 'rubber', hex: 0xf0bf4c },
  'rubber-orange': { grain: 'rubber', hex: 0xee5c3c },
};
/** The leather of a version: models.js names another one where the thread differs. */
export const leatherOf = (m) => LEATHERS[m.leather || m.strap];
