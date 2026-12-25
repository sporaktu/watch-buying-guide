// What each dial of the Santos looks like, by the name it has in models.js. Pure data: dial.js paints from it, hands.js takes the hands.
//
//   ground         the painted color; from, to: the ground in the middle and at the rim of a graduated dial, whose middle is sunray brushed
//   weave          'opaline' a fine grain, 'sun' sunray fading into a grained rim, 'lines' black with an upright brushed square inside the
//                  minute track and circular brushing outside it, 'plain' matt, 'patent' a gray lacquer with a fine pebble grain
//   numerals       'black' or 'white' flat print, 'steel' raised polished metal, null none
//   ink            the color of the print
//   track, auto    whether it has the minute track and AUTOMATIC
//   secret         whether the tiny CARTIER is in the V of VII
//   hands          'blue' steel, 'steel', 'steel lume' steel filled with lume, 'black lume' black filled with lume with a steel seconds hand
//   disc, digits   the date's ground and its figures; figures: 'thin' or 'bold'
const SILVER = { weave: 'opaline', ground: '#f0f0ef', numerals: 'black', ink: '#111010', track: true, auto: true, secret: true, hands: 'blue', disc: '#cfcfce', digits: '#151515', figures: 'thin' };   // [R]
const DARK = { track: true, auto: true, disc: '#101010', digits: '#f4f4f2', figures: 'bold', ink: '#eef0ee' };
const FACES = {
  silver: SILVER,
  green: { ...DARK, weave: 'sun', from: '#1c5130', to: '#0f1a11', numerals: 'steel', secret: false, hands: 'steel lume' },     // [R]
  blue: { ...DARK, weave: 'sun', from: '#28497c', to: '#0c0f18', numerals: 'steel', secret: false, hands: 'steel lume' },      // [R]
  gray: { ...DARK, weave: 'sun', from: '#8b8b8b', to: '#141414', numerals: 'steel', secret: false, hands: 'steel', ink: '#c9c9c8', disc: '#4a4a4a', digits: '#c9c9c8', figures: 'thin' },   // [R] its print is raised in the dial's own metal
  black: { ...DARK, weave: 'lines', ground: '#161616', numerals: 'white', secret: true, hands: 'black lume' },                 // [R]
  matte: { ...DARK, weave: 'plain', ground: '#0c0c0c', numerals: 'white', secret: true, hands: 'black lume' },                 // [R]
  patent: { weave: 'patent', ground: '#565a5d', numerals: null, ink: '#c4c7c9', track: false, auto: false, secret: false, hands: 'steel' },   // [R]
};
export const faceOf = (dial) => FACES[dial];
