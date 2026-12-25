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
  etoupe: { grain: 'swift', hex: 0x817265, thread: PALE, edge: 0x4b4039, lining: TAN },
  'etoupe-tonal': { grain: 'swift', hex: 0x8f7c6e, thread: 0x7a6759, edge: 0x4b4039, lining: TAN },     // [R] the Mini with the taupe dial
  barenia: { grain: 'barenia', hex: 0x8f5639, thread: 0xf1ebdd, edge: 0x4a2a1c, lining: TAN },
  'gold-epsom': { grain: 'epsom', hex: 0xa67247, thread: PALE, edge: EDGE, lining: TAN },
  black: { grain: 'grained', hex: 0x171717, thread: 0x121212, edge: 0x0e0e0e, lining: TAN },
  'black-epsom': { grain: 'epsom', hex: 0x272b30, thread: 0x15181c, edge: 0x0e0e0e, lining: TAN },      // [M] the words; [R] W056570: a black with a blue cast
  'black-barenia': { grain: 'barenia', hex: 0x242524, thread: 0x181919, edge: 0x0e0e0e, lining: TAN },
  navy: { grain: 'swift', hex: 0x293142, thread: 0x1a2642, edge: 0x141a28, lining: TAN },
  sakura: { grain: 'swift', hex: 0xe4abad, thread: 0xd98e95, edge: 0x7c3f43, lining: TAN },
  glycine: { grain: 'swift', hex: 0xbd9c9d, thread: 0xcf9aa1, edge: 0x5b4344, lining: TAN },              // [R] W059607 and W059608; "Athena calfskin"
  'gris-perle': { grain: 'swift', hex: 0xdcd8d3, thread: 0xc4bfb9, edge: 0x7b5547, lining: TAN },
  slate: { grain: 'swift', hex: 0x615f66, thread: 0x4d4b51, edge: 0x2f2e33, lining: TAN },               // [R] off a press picture of the slate dial on the same leather
  'rouge-h': { grain: 'swift', hex: 0x744748, thread: 0x5e3132, edge: 0x141012, lining: TAN },
  'gold-goat': { grain: 'goat', hex: 0xc9a876, thread: 0xd9c29a, edge: 0x8a5a35, lining: 0xc07a55, metal: true },
  'green-alligator': { grain: 'alligator', hex: 0x26423e, thread: 0x173a34, edge: 0x10241f, lining: TAN },
  'havana-alligator': { grain: 'alligator', hex: 0x5b3a28, thread: 0x4b2f20, edge: 0x2b1a11, lining: TAN },   // [E] no picture: "matte havana alligator"
  'navy-alligator': { grain: 'alligator', hex: 0x1f3350, thread: 0x1a2c52, edge: 0x101a2b, lining: TAN },    // [R] W055461; "matte abyss blue alligator"
  'black-alligator': { grain: 'alligator', hex: 0x1d1d1d, thread: 0x111111, edge: 0x0c0c0c, lining: TAN },    // [R] W055436
  'rubber-black': { grain: 'rubber', hex: 0x3a3b3d },
  'rubber-blue': { grain: 'rubber', hex: 0x1f2f45 },                                                      // [E] no picture: "abyss blue"
  'rubber-yellow': { grain: 'rubber', hex: 0xf0bf4c },
  'rubber-orange': { grain: 'rubber', hex: 0xee5c3c },
};
/** The leather of a version: models.js names another one where the thread differs. */
export const leatherOf = (m) => LEATHERS[m.leather || m.strap];
