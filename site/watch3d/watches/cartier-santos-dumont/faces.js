// What each dial of the Santos-Dumont looks like, by the name it has in models.js. Pure data: dial.js paints from it, hands.js takes the hands.
//   weave      'sun' sunray brushed from the middle, 'rays' the same with a sunk square of 180 rays round the hands and the name on a small
//              plate, 'squares' black with squares cut into it one inside the other
//   pale, dark the ground where the brushing shines and where it does not; fans: [strength, steepness] of the two pairs of fans it shines in,
//              strokes: how much one stroke differs from the next, grain: how strong the fine grain is
//   ridge, valley   the rays of the sunk square, lit and in the shade
//   cut        how strongly the steps and grooves catch the light
//   numerals   'black' flat print, 'gold' or 'steel' raised polished metal;  ink: the print of the track, the name and SWISS MADE
//   secret     whether the tiny CARTIER is in the V of VII
//   hands      'blue' steel, 'gold', 'steel'
const FACES = {
  silver: { weave: 'sun', pale: '#e9e7e8', dark: '#cfcdce', fans: [[1, 2.5], [0.5, 4]], strokes: 0.14, grain: 0.05, cut: 0.22, numerals: 'black', ink: '#0e0e0e', secret: true, hands: 'blue' },   // [R]
  gray: { weave: 'rays', pale: '#747475', dark: '#444446', fans: [[1, 2], [0.45, 3]], strokes: 0.42, grain: 0.08, cut: 0.5, ridge: '#a3a1a0', valley: '#2c2b2c', numerals: 'gold', ink: '#1b2124', secret: false, hands: 'gold' },    // [R]
  blue: { weave: 'rays', pale: '#061030', dark: '#030a24', fans: [[1, 2], [0.4, 3]], strokes: 0.3, grain: 0.1, cut: 0.5, ridge: '#5a6078', valley: '#040a1e', numerals: 'gold', ink: '#e8ebee', secret: false, hands: 'gold' },    // [R]
  black: { weave: 'squares', pale: '#2a2a2a', dark: '#191919', fans: [[1, 1], [0.4, 2]], strokes: 0, grain: 0.05, cut: 0.6, numerals: 'steel', ink: '#d9dada', secret: false, hands: 'steel' },   // [R]
};
export const faceOf = (dial) => FACES[dial];
