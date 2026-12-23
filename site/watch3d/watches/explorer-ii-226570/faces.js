// What differs between the two dials of the Explorer II, read off the maker's fronts and bare dials of 226570-0001 (white) and
// 226570-0002 (black). The two fronts are one picture but for this: every size is the same, and print, markers, hands and date stand in
// the same places.
//   ground, ink, orange   what is painted, darker or paler than it looks: the stage's light changes it (dial.js)
//   small      how the plate's smaller copies are kept from fading: dark ink on white, or white ink on black (dial.js)
//   sheen      the most light the lacquer's clear coat may add. Black shows a mirror far sooner than white does
//   metal      'pvd': marker frames and hands are white gold under matte black. 'gold': polished white gold, uncoated
//   ring       the light the rehaut mirrors, times this: over a black dial it is darker [R: 125 to 175 of 255, against 150 to 200]
//   walls      how light the walls of the date window are: they are cut in the dial's own lacquer
export const FACES = {
  white: { ground: '#fbfbfb', ink: '#0f0e0d', orange: '#bb4000', small: 'multiply', sheen: 0.05, metal: 'pvd', ring: 1, walls: 1 },
  black: { ground: '#2c2e2e', ink: '#f6f6f4', orange: '#e8480c', small: 'screen', sheen: 0.012, metal: 'gold', ring: 0.72, walls: 0.1 },
};
