// The five versions of the watch on this case and bracelet that Seiko's US site lists at one price. Only colours differ, so
// the dial, the hands and the bezel take theirs from here and nothing else changes. The first is the watch the page is about.
// [R] every colour: sampled from the maker's front picture of that reference (tools/sample.py in the pictures folder), the
// blue ones also from three reviewers' photographs. research/watch3d/seiko-5-srpd.md, "Colours".
//   dialLit, dialDark: the sunray's bright fan and its dark wedges    chapter: the sloped ring    wall: the ring above it
//   insert: [from, to, colour], degrees clockwise from 12             scale: the print on it
//   rim, logo: metal of the plots' rims and of SEIKO and the 5        print, minute: dial print, minute marks
//   hand: metal of the hour and minute hands                          seconds: the seconds hand's front half
const STEEL = 0xe6e7e8, WHITE = 0xe9ebec, SILVER = 0xdfe2e4, ROSE = 0xd9a07a, GOLD = 0xc9ab6a, BLACK = 0x1a1a1c;
const blue = { dialLit: 0x24388a, dialDark: 0x10173a, chapter: 0x131c40, wall: 0x1a2658 };
const steel = { scale: SILVER, rim: STEEL, logo: STEEL, print: WHITE, minute: 0xb9bfcb, hand: STEEL, seconds: 0xf2f3f2 };

export const MODELS = [
  { ref: 'SRPD51', dial: 'blue', ...blue, ...steel, insert: [[0, 360, 0x0c2a5c]] },
  { ref: 'SRPD53', dial: 'blue-red', ...blue, ...steel, insert: [[0, 120, 0xa31a33], [120, 360, 0x0c2a5c]] },
  { ref: 'SRPD55', dial: 'black', ...steel, dialLit: 0x17171a, dialDark: 0x060607, chapter: 0x0a0a0c, wall: 0x121214, insert: [[0, 360, 0x0b0b0d]] },
  { ref: 'SRPD59', dial: 'orange', dialLit: 0xf2801a, dialDark: 0xd4500f, chapter: 0xd2470f, wall: 0xc8480f, insert: [[0, 360, 0x0b0b0d]],
    scale: 0xd9b640, rim: 0x4a4a4d, logo: 0x2a2a2c, print: BLACK, minute: BLACK, hand: GOLD, seconds: 0x101013 },
  { ref: 'SRPD63', dial: 'green', dialLit: 0x0a4a34, dialDark: 0x03211a, chapter: 0x04261d, wall: 0x07382a, insert: [[0, 360, 0x07422a]],
    scale: SILVER, rim: ROSE, logo: ROSE, print: 0xe3b795, minute: 0x9aa7a2, hand: ROSE, seconds: 0xcd8c5c },
];
// What the options panel offers (kit/options.js, kit/picker.js): the one choice there is.
export const AXES = [{ id: 'dial', name: 'Dial', choices: [
  { id: 'blue', name: 'Blue', swatch: '#24388a', phrase: 'blue dial and bezel' },
  { id: 'blue-red', name: 'Blue, red and blue bezel', swatch: '#a31a33', phrase: 'blue dial, red and blue bezel' },
  { id: 'black', name: 'Black', swatch: '#141416', phrase: 'black dial and bezel' },
  { id: 'orange', name: 'Orange, black bezel', swatch: '#f2801a', phrase: 'orange dial, black bezel' },
  { id: 'green', name: 'Green', swatch: '#0a4a34', phrase: 'green dial and bezel' },
] }];

export const modelOf = (ref) => MODELS.find(m => m.ref === ref) || MODELS[0];
