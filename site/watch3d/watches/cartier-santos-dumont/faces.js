// What each dial of the Santos-Dumont looks like, by the name it has in models.js. Pure data: dial.js paints from it, hands.js takes the hands.
//   ground     the painted color; middle: the color inside the square round the hands
//   weave      'sun' sunray brushed from the center, 'rays' the same with a sunk square of 180 raised rays round the hands and the name on a small
//              plate, 'squares' black with squares cut into it one inside the other
//   numerals   'black' flat print, 'gold' or 'steel' raised polished metal;  ink: the print of the track, the name and SWISS MADE
//   secret     whether the tiny CARTIER is in the V of VII
//   hands      'blue' steel, 'gold', 'steel'
const FACES = {
  silver: { weave: 'sun', ground: '#e6e6e5', middle: '#ebebea', numerals: 'black', ink: '#0e0e0e', name: '#1a1a1a', secret: true, hands: 'blue' },   // [R]
  gray: { weave: 'rays', ground: '#5c5d5f', middle: '#4b4c4e', numerals: 'gold', ink: '#1b2124', name: '#1b2124', secret: false, hands: 'gold' },    // [R]
  blue: { weave: 'rays', ground: '#0a1433', middle: '#111b36', numerals: 'gold', ink: '#e8ebee', name: '#e8ebee', secret: false, hands: 'gold' },    // [R]
  black: { weave: 'squares', ground: '#1a1a1b', middle: '#1a1a1b', numerals: 'steel', ink: '#d9dada', name: '#d9dada', secret: false, hands: 'steel' },   // [R]
};
export const faceOf = (dial) => FACES[dial];
