// The straps' leathers by the names the maker uses. Colours are read off Hermès's own front pictures (research/watch3d/cape-cod.md):
// hex is the middle of the strap in plain light. No three.js here.
//   grain    'swift': fine and soft, small close pores; 'barenia': smooth, waxed, darker in the folds; 'grained': coarse pebbles
//   thread   the stitching: its own white, or the leather's colour
//   edge     the painted edge; lining: the side on the skin
const EDGE = 0x45302c, TAN = 0xb9763a;      // [R] nearly every colour has the same dark brown edge and the same tan lining
export const LEATHERS = {
  orange: { grain: 'swift', hex: 0xf1641e, thread: 0xe85812, edge: EDGE, lining: TAN },
  etoupe: { grain: 'swift', hex: 0x7f7468, thread: 0xece8df, edge: 0x4b4039, lining: TAN },
  barenia: { grain: 'barenia', hex: 0x9c5f3a, thread: 0xf1ebdd, edge: 0x4a2a1c, lining: TAN },
  black: { grain: 'grained', hex: 0x171717, thread: 0x121212, edge: 0x0e0e0e, lining: TAN },
};
