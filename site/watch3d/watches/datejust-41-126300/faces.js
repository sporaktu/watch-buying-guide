// The 22 dials of the Datejust 41, one row for each: everything that tells one from another. The ids are those of models.js.
// Colours are read off Rolex's own bare dials (1500 pixels, 2026-12-21) [R]: a sunray dial's three figures are the best fit of dial.js's own
// fan to some 2,000 to 3,000 spots of its ground, between r 2.4 and 14; it comes within 2 to 8 of 255 of them on average.
//   finish   'lacquer': one flat gloss colour, `ground`.
//            'sunray': a brushed ground whose shine runs in two fans, left and right as Rolex shows it. `dark` is the ground square to
//                      the light, `pale` the middle of a fan. The fans turn with the light, never painted.
//                      `fan` says how fast a fan fades to its sides (1 a broad one, 3 a narrow one).
//            'ombre': lacquer going from `ground` in the middle through `half` at r 8.6 to `edge` at the rehaut.
//   layout   'baton'       ten lumed bars, minute figures (dial.js)
//            'roman'       applied numerals without XII and III, railroad track (roman.js)
//            'green-roman' dark numerals with a green rim, a lumed bar at 9, the baton dial's minute figures (roman.js)
//            'diamonds'    set stones, square settings at 6 and 9, small Roman figures on the track (diamonds.js)
//   frame    the sides of the date window: 'bevel', four flat faces in the dial's own colour (every sunray dial), or 'soft', rolled
//            over (the lacquered ones). `within`: their colour where it is not the ground's
//   print    the colour of every printed line; where it follows the metal of the watch, a value for each metal
export const FACES = {
  white: { finish: 'lacquer', ground: '#f8f8f6', layout: 'baton', print: '#141414' },     // the approved dial of the 126300-0005
  'white-roman': { finish: 'lacquer', ground: '#f0f1f1', layout: 'roman', print: '#141414' },
  silver: { finish: 'sunray', dark: '#b6b4ad', pale: '#e5e2dc', fan: 1.0, layout: 'baton', print: '#141414' },
  blue: { finish: 'sunray', dark: '#052c46', pale: '#39699a', fan: 2.8, layout: 'baton', print: '#ffffff' },
  'blue-roman': { finish: 'sunray', dark: '#103451', pale: '#1c5c92', fan: 2.0, layout: 'roman', print: '#ffffff' },
  'blue-diamonds': { finish: 'sunray', dark: '#0d2d47', pale: '#3970a8', fan: 2.6, layout: 'diamonds', print: '#ffffff' },
  slate: { finish: 'sunray', dark: '#424242', pale: '#9b9b9b', fan: 2.0, layout: 'baton', print: '#ffffff' },
  'slate-roman': { finish: 'sunray', dark: '#393939', pale: '#a4a4a4', fan: 1.8, layout: 'green-roman', print: '#ffffff' },
  'slate-diamonds': { finish: 'sunray', dark: '#3b3b3b', pale: '#8e8e8e', fan: 2.2, layout: 'diamonds', print: '#ffffff' },
  black: { finish: 'sunray', dark: '#191b20', pale: '#4b4d4f', fan: 2.8, layout: 'baton', print: '#ffffff' },
  'black-roman': { finish: 'sunray', dark: '#0a0b0c', pale: '#3a3b3b', fan: 2.4, layout: 'roman', print: '#ffffff' },
  'black-diamonds': { finish: 'sunray', dark: '#161616', pale: '#414141', fan: 3.4, layout: 'diamonds', print: { steel: '#e8e8e8', white: '#e8e8e8', yellow: '#fff5be', everose: '#e8e8e8' } },
  mint: { finish: 'sunray', dark: '#294d39', pale: '#729e8e', fan: 2.8, layout: 'baton', print: '#ffffff' },
  'mint-roman': { finish: 'sunray', dark: '#1f4a39', pale: '#638e7d', fan: 2.2, layout: 'roman', print: '#ffffff' },
  ombre: { finish: 'ombre', ground: '#05603c', half: '#03462f', edge: '#001113', within: '#0b7a58', layout: 'baton', print: '#ffffff' },
  'olive-roman': { finish: 'sunray', dark: '#44512d', pale: '#8aa27a', fan: 2.2, layout: 'roman', print: '#ffffff' },
  champagne: { finish: 'sunray', dark: '#bd9a5e', pale: '#f4d7a3', fan: 1.6, layout: 'baton', print: '#141414' },
  'champagne-diamonds': { finish: 'sunray', dark: '#be9a61', pale: '#f8dca8', fan: 1.6, layout: 'diamonds', print: '#141414' },
  chocolate: { finish: 'sunray', dark: '#50362a', pale: '#b78d75', fan: 2.6, layout: 'baton', print: '#fee3cb' },
  'chocolate-diamonds': { finish: 'sunray', dark: '#3a2823', pale: '#977364', fan: 2.2, layout: 'diamonds', print: '#fed6c0' },
  sundust: { finish: 'sunray', dark: '#b29f9c', pale: '#f9edec', fan: 1.4, layout: 'baton', print: '#141414' },
  'sundust-diamonds': { finish: 'sunray', dark: '#b7a5a1', pale: '#f4e9e7', fan: 1.6, layout: 'diamonds', print: '#141414' },
};

// The hands of the baton dials and of the slate dial with green numerals carry a strip of lume; those of the Roman and the diamond dials
// are plain metal roofs with none, so nothing on these glows [R: the 3840 pixel fronts of 126303-0023 and 126333-0011].
const LUMED = ['baton', 'green-roman'];

/** The row of a model's dial, with the print's colour settled for its metal. `lume`: whether its hands glow; `frame`: see above. */
export function faceOf(model) {
  const f = FACES[(model && model.dial) || 'white'], print = f.print;
  return { ...f, frame: f.finish === 'sunray' ? 'bevel' : 'soft', lume: LUMED.includes(f.layout), print: typeof print === 'string' ? print : print[(model && model.material) || 'steel'] };
}
