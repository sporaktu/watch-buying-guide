// What each dial of the Tank looks like. print: 'roman' (numerals, minute track, both signatures) or 'plain' (the name and SWISS MADE
// only). ground, ink: sRGB, read off the maker's pictures (research/watch3d/cartier-tank.md). hands: 'blue' (blued steel) or 'rhodium'.
export const FACES = {
  silver: { print: 'roman', ground: 0xece8e2, ink: 0x1a1817, hands: 'blue' },          // the quartz Must: a warm silvered white, fine grained
  solar: { print: 'roman', ground: 0xeeeeee, ink: 0x1a1817, hands: 'blue', solar: true },   // SolarBeat: whiter, the light passes through the numerals
  black: { print: 'plain', ground: 0x060606, ink: 0xd9d9d8, hands: 'rhodium' },         // black lacquer
};
export const faceOf = (id) => { const f = FACES[id]; if (!f) throw new Error(`no face ${id}`); return f; };
