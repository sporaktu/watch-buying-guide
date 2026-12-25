// What each dial of the Tank looks like. print: 'roman' (numerals, minute track, both signatures) or 'plain' (the name and SWISS MADE
// only). ground, ink: sRGB, read off the maker's pictures (research/watch3d/cartier-tank.md). hands: 'blue' (blued steel), 'rhodium' or 'gold'.
// pattern: what is cut into the ground.
export const FACES = {
  silver: { print: 'roman', ground: 0xece8e2, ink: 0x1a1817, hands: 'blue' },          // the quartz Must: a warm silvered white, fine grained
  solar: { print: 'roman', ground: 0xeeeeee, ink: 0x1a1817, hands: 'blue', solar: true },   // SolarBeat: whiter, the light passes through the numerals
  black: { print: 'plain', ground: 0x060606, ink: 0xd9d9d8, hands: 'rhodium' },         // black lacquer
  grained: { print: 'roman', ground: 0xede4d9, ink: 0x141210, hands: 'blue' },         // the quartz Louis Cartier: the same print on a creamier ground [R] WGTA0343-1, WGTA0342-1
  flinque: { print: 'roman', ground: 0xe4e0dc, ink: 0x0f0e0e, hands: 'blue', pattern: 'flinque' },   // hand-wound: waves inside the minute track, a sunray brushing outside it [R] WGTA0010-4
  gold: { print: 'plain', ground: 0xb8945f, ink: 0x2d241a, hands: 'gold', pattern: 'rays' },         // a fan of guilloché rays from the middle [R] WGTA0211
  gray: { print: 'plain', ground: 0x6c6c6c, ink: 0xd0d0d0, hands: 'rhodium', pattern: 'rays' },      // [R] WGTA0303
};
export const faceOf = (id) => { const f = FACES[id]; if (!f) throw new Error(`no face ${id}`); return f; };
