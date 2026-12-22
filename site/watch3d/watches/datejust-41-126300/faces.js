// The 22 dials of the Datejust 41, one row for each: everything that tells one from another. The ids are those of models.js.
// Colours are read off Rolex's own bare dials (1500 pixels, 2026-12-21) [R]: a sunray dial's three figures are the best fit of dial.js's own
// fan to about 1,000 spots of its ground, between r 2.6 and 14; it comes within 2 to 8 of 255 of them on average.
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
  'white-roman': { finish: 'lacquer', ground: '#f0f1f1', layout: 'roman', print: '#060606' },
  silver: { finish: 'sunray', dark: '#b2b0a9', pale: '#e3e1db', fan: 0.8, layout: 'baton', print: '#060606' },
  blue: { finish: 'sunray', dark: '#022a44', pale: '#3b6b9d', fan: 3.1, layout: 'baton', print: '#ffffff' },
  'blue-roman': { finish: 'sunray', dark: '#103350', pale: '#1d5c93', fan: 2.1, layout: 'roman', print: '#ffffff' },
  'blue-diamonds': { finish: 'sunray', dark: '#0a2841', pale: '#346ea5', fan: 2.4, layout: 'diamonds', print: '#ffffff' },
  slate: { finish: 'sunray', dark: '#3d3d3d', pale: '#9b9b9b', fan: 1.9, layout: 'baton', print: '#ffffff' },
  'slate-roman': { finish: 'sunray', dark: '#353535', pale: '#a6a6a6', fan: 1.9, layout: 'green-roman', print: '#ffffff' },
  'slate-diamonds': { finish: 'sunray', dark: '#353535', pale: '#8d8d8d', fan: 2.1, layout: 'diamonds', print: '#ffffff' },
  black: { finish: 'sunray', dark: '#181a1f', pale: '#4c4d4f', fan: 3.1, layout: 'baton', print: '#ffffff' },
  'black-roman': { finish: 'sunray', dark: '#070809', pale: '#3b3c3c', fan: 2.5, layout: 'roman', print: '#ffffff' },
  'black-diamonds': { finish: 'sunray', dark: '#151515', pale: '#414141', fan: 3.8, layout: 'diamonds', print: { steel: '#f1f2f1', white: '#f1f2f1', yellow: '#fff5be', everose: '#f1f2f1' } },
  mint: { finish: 'sunray', dark: '#254934', pale: '#729f8f', fan: 2.8, layout: 'baton', print: '#ffffff' },
  'mint-roman': { finish: 'sunray', dark: '#204b3a', pale: '#689381', fan: 2.7, layout: 'roman', print: '#ffffff' },
  ombre: { finish: 'ombre', ground: '#05603c', half: '#03462f', edge: '#001113', within: '#0b7a58', layout: 'baton', print: '#ffffff' },
  'olive-roman': { finish: 'sunray', dark: '#424f29', pale: '#8ca57d', fan: 2.3, layout: 'roman', print: '#ffffff' },
  champagne: { finish: 'sunray', dark: '#ba965a', pale: '#f4d7a2', fan: 1.5, layout: 'baton', print: '#060606' },
  'champagne-diamonds': { finish: 'sunray', dark: '#bd995f', pale: '#f8dca7', fan: 1.6, layout: 'diamonds', print: '#060606' },
  chocolate: { finish: 'sunray', dark: '#493026', pale: '#b78d75', fan: 2.5, layout: 'baton', print: '#fee3cb' },
  'chocolate-diamonds': { finish: 'sunray', dark: '#362621', pale: '#987464', fan: 2.3, layout: 'diamonds', print: '#fed6c0' },
  sundust: { finish: 'sunray', dark: '#ad9a97', pale: '#f9edeb', fan: 1.3, layout: 'baton', print: '#060606' },
  'sundust-diamonds': { finish: 'sunray', dark: '#b3a19d', pale: '#f4e8e6', fan: 1.5, layout: 'diamonds', print: '#060606' },
};

// The hands of the baton dials and of the slate dial with green numerals carry a strip of lume; those of the Roman and the diamond dials
// are plain metal roofs with none, so nothing on these glows [R: the 3840 pixel fronts of 126303-0023 and 126333-0011].
const LUMED = ['baton', 'green-roman'];

/** The row of a model's dial, with the print's colour settled for its metal. `lume`: whether its hands glow; `frame`: see above. */
export function faceOf(model) {
  const f = FACES[(model && model.dial) || 'white'], print = f.print;
  return { ...f, frame: f.finish === 'sunray' ? 'bevel' : 'soft', lume: LUMED.includes(f.layout), print: typeof print === 'string' ? print : print[(model && model.material) || 'steel'] };
}
