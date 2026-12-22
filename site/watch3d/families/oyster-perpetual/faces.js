// The dials of the Oyster Perpetual, one entry for each: what dial.js and hands.js paint and gild them with. The name a reader sees
// stands in each watch's models.js. A size whose own dial differs says so in its tables (faces).
//   finish  'gloss':   the first reference's green lacquer, a dark mirror under a clear coat (dial.js).
//           'lacquer': one colour. `ground` is what Rolex's front shows in the middle of the dial, `fall` how much lighter it is at the edge
//                      toward the lamp, both fitted to 500 to 720 spots of each front within 0.5 of 255 [R]. `matt`: a fine grain and a soft edge
//                      to the bezel's shadow, which Rolex's pictures give only pistachio, beige and lavender; `mirror`: it reflects the
//                      markers faintly, the older gloss lacquers.
//           'sunray':  brushed in rays (families/rolex-sunray.js). `dark` is the ground square to the light, `pale` the middle of a fan, `fan`
//                      how fast it fades: fitted the same way, within 3 to 6 of 255 on average.
//           'mosaic':  the letters of ROLEX in ten colours (mosaic.js).
//   print   the text and the minute strokes
//   metal   the gold of markers, coronet and hands: 'white' or 'yellow'
//   pips    the hour squares: a colour is raised lacquer, 'metal' the markers' gold, frosted
//   hundred the dials of the Oyster's hundred years: this colour for a larger ROLEX, and 100 YEARS at 6
const WHITE = '#f4f5f1', BLACK = '#161616', GREEN = '#0c7443';

export const FACES = {
  green: { finish: 'gloss', ground: '#00683b', print: WHITE, metal: 'white', pips: WHITE },
  'green-matt': { finish: 'lacquer', ground: '#00673a', fall: 0.24, print: WHITE, metal: 'white', pips: WHITE },
  black: { finish: 'lacquer', ground: '#1e1f20', fall: 0.82, print: WHITE, metal: 'white', pips: WHITE },
  blue: { finish: 'lacquer', ground: '#004e6d', fall: 0.3, print: WHITE, metal: 'white', pips: WHITE },
  pistachio: { finish: 'lacquer', ground: '#a2b58a', fall: 0.09, matt: true, print: BLACK, metal: 'white', pips: BLACK },
  beige: { finish: 'lacquer', ground: '#dbc38d', fall: 0.045, matt: true, print: BLACK, metal: 'white', pips: BLACK },
  lavender: { finish: 'lacquer', ground: '#aeb7dc', fall: 0.045, matt: true, print: BLACK, metal: 'white', pips: BLACK },
  'candy-pink': { finish: 'lacquer', ground: '#ecd2df', fall: 0.03, print: BLACK, metal: 'white', pips: BLACK },
  turquoise: { finish: 'lacquer', ground: '#95d1d8', fall: 0.12, mirror: true, print: BLACK, metal: 'white', pips: BLACK },
  silver: { finish: 'sunray', dark: '#bab6b1', pale: '#f7f2ed', fan: 1.2, print: BLACK, metal: 'yellow', pips: 'metal' },
  slate: { finish: 'sunray', dark: '#3f4040', pale: '#a7a8a8', fan: 0.9, print: WHITE, metal: 'yellow', pips: GREEN, hundred: GREEN },
  mosaic: { finish: 'mosaic', ground: '#8a6a55', print: WHITE, metal: 'white', pips: WHITE },
};
