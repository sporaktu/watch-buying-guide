// The 22 dials of the Datejust 41, one row for each: everything that tells one from another. The ids are those of models.js.
// Colours are read off Rolex's own pictures [R]: the full fronts. A sunray dial's three figures are the
// best fit of dial.js's own fan to 300 to 580 spots of its ground, clear of hands, print and markers; it comes within 2 to 6 of 255 of them on average.
//   finish   'lacquer': one flat gloss colour, `ground`.
//            'sunray': a brushed ground whose shine runs in two fans, to 1:30 and to 7:30 on Rolex's fronts. `dark` is the ground square to
//                      the light, `pale` the middle of a fan. The fans turn with the light, never painted.
//                      `fan` says how fast a fan fades to its sides (1 a broad one, 4 a narrow one).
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
  'white-roman': { finish: 'lacquer', ground: '#f8f8f8', layout: 'roman', print: '#060606' },
  silver: { finish: 'sunray', dark: '#b5b0ab', pale: '#f0ece7', fan: 1.0, layout: 'baton', print: '#060606' },
  blue: { finish: 'sunray', dark: '#002d50', pale: '#5689b9', fan: 2.2, layout: 'baton', print: '#ffffff' },
  'blue-roman': { finish: 'sunray', dark: '#002b50', pale: '#5e92c3', fan: 2.5, layout: 'roman', print: '#ffffff' },
  'blue-diamonds': { finish: 'sunray', dark: '#002f52', pale: '#5e8ebe', fan: 2.4, layout: 'diamonds', print: '#ffffff' },
  slate: { finish: 'sunray', dark: '#3c3c3c', pale: '#979797', fan: 1.0, layout: 'baton', print: '#ffffff' },
  'slate-roman': { finish: 'sunray', dark: '#3c3c3c', pale: '#989898', fan: 1.1, layout: 'green-roman', print: '#ffffff' },
  'slate-diamonds': { finish: 'sunray', dark: '#3b3c3c', pale: '#979797', fan: 1.0, layout: 'diamonds', print: '#ffffff' },
  black: { finish: 'sunray', dark: '#030405', pale: '#3d3d3c', fan: 3.4, layout: 'baton', print: '#ffffff' },
  'black-roman': { finish: 'sunray', dark: '#000000', pale: '#3b3c3c', fan: 4.0, layout: 'roman', print: '#ffffff' },
  'black-diamonds': { finish: 'sunray', dark: '#020305', pale: '#3c3c3b', fan: 3.1, layout: 'diamonds', print: { steel: '#f1f2f1', white: '#f1f2f1', yellow: '#fff5be', everose: '#f1f2f1' } },
  mint: { finish: 'sunray', dark: '#164532', pale: '#698f7e', fan: 2.0, layout: 'baton', print: '#ffffff' },
  'mint-roman': { finish: 'sunray', dark: '#104430', pale: '#6a9180', fan: 2.3, layout: 'roman', print: '#ffffff' },
  ombre: { finish: 'ombre', ground: '#015f3b', half: '#02432b', edge: '#001113', within: '#0b7a58', layout: 'baton', print: '#ffffff' },
  'olive-roman': { finish: 'sunray', dark: '#23401f', pale: '#7c956e', fan: 1.4, layout: 'roman', print: '#ffffff' },
  champagne: { finish: 'sunray', dark: '#d0ac6e', pale: '#fce0ad', fan: 1.1, layout: 'baton', print: '#060606' },
  'champagne-diamonds': { finish: 'sunray', dark: '#d0ab6e', pale: '#fce0ad', fan: 1.1, layout: 'diamonds', print: '#060606' },
  chocolate: { finish: 'sunray', dark: '#402921', pale: '#a87c69', fan: 1.2, layout: 'baton', print: '#fee3cb' },
  'chocolate-diamonds': { finish: 'sunray', dark: '#412921', pale: '#a97d69', fan: 1.2, layout: 'diamonds', print: '#fed6c0' },
  sundust: { finish: 'sunray', dark: '#bfafaa', pale: '#f2e8e7', fan: 1.2, layout: 'baton', print: '#060606' },
  'sundust-diamonds': { finish: 'sunray', dark: '#bfaeaa', pale: '#f1e7e6', fan: 1.1, layout: 'diamonds', print: '#060606' },
};

// The hands of the baton dials and of the slate dial with green numerals carry a strip of lume; those of the Roman and the diamond dials
// are plain metal roofs with none, so nothing on these glows [R: the 3840 pixel fronts of 126303-0023 and 126333-0011].
const LUMED = ['baton', 'green-roman'];

/** The row of a model's dial, with the print's colour settled for its metal. `lume`: whether its hands glow; `frame`: see above. */
export function faceOf(model) {
  const f = FACES[(model && model.dial) || 'white'], print = f.print;
  return { ...f, frame: f.finish === 'sunray' ? 'bevel' : 'soft', lume: LUMED.includes(f.layout), print: typeof print === 'string' ? print : print[(model && model.material) || 'steel'] };
}
