// The 22 dials of the Datejust 41, one row for each: everything that tells one from another. The ids are those of models.js.
// Colours are read off Rolex's own pictures [R]: the lacquered dials off the bare ones, a sunray dial's three figures off the full fronts, as the
// best fit of dial.js's own fan to 300 to 580 spots of its ground, clear of hands, print and markers; it comes within 3 to 8 of 255 of them on average.
//   finish   'lacquer': one flat gloss colour, `ground`.
//            'sunray': a brushed ground whose shine runs in two fans, to 1:30 and to 7:30 on Rolex's fronts. `dark` is the ground square to
//                      the light, `pale` the middle of a fan. The fans turn with the light, never painted.
//                      `fan` says how fast a fan fades to its sides (2 a broad one, 5 a narrow one).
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
  silver: { finish: 'sunray', dark: '#b7b2ad', pale: '#efebe6', fan: 2.2, layout: 'baton', print: '#060606' },
  blue: { finish: 'sunray', dark: '#002e50', pale: '#4678a4', fan: 2.5, layout: 'baton', print: '#ffffff' },
  'blue-roman': { finish: 'sunray', dark: '#002e52', pale: '#5789b8', fan: 3.5, layout: 'roman', print: '#ffffff' },
  'blue-diamonds': { finish: 'sunray', dark: '#002f52', pale: '#5381ae', fan: 2.8, layout: 'diamonds', print: '#ffffff' },
  slate: { finish: 'sunray', dark: '#3d3d3d', pale: '#929191', fan: 1.7, layout: 'baton', print: '#ffffff' },
  'slate-roman': { finish: 'sunray', dark: '#3d3d3d', pale: '#929292', fan: 1.8, layout: 'green-roman', print: '#ffffff' },
  'slate-diamonds': { finish: 'sunray', dark: '#3d3d3d', pale: '#929292', fan: 1.8, layout: 'diamonds', print: '#ffffff' },
  black: { finish: 'sunray', dark: '#040506', pale: '#323332', fan: 3.4, layout: 'baton', print: '#ffffff' },
  'black-roman': { finish: 'sunray', dark: '#000101', pale: '#363636', fan: 5.2, layout: 'roman', print: '#ffffff' },
  'black-diamonds': { finish: 'sunray', dark: '#030506', pale: '#333333', fan: 3.5, layout: 'diamonds', print: { steel: '#f1f2f1', white: '#f1f2f1', yellow: '#fff5be', everose: '#f1f2f1' } },
  mint: { finish: 'sunray', dark: '#184633', pale: '#608675', fan: 2.6, layout: 'baton', print: '#ffffff' },
  'mint-roman': { finish: 'sunray', dark: '#124431', pale: '#628978', fan: 3.1, layout: 'roman', print: '#ffffff' },
  ombre: { finish: 'ombre', ground: '#05603c', half: '#03462f', edge: '#001113', within: '#0b7a58', layout: 'baton', print: '#ffffff' },
  'olive-roman': { finish: 'sunray', dark: '#244120', pale: '#768f69', fan: 2.2, layout: 'roman', print: '#ffffff' },
  champagne: { finish: 'sunray', dark: '#d1ac6f', pale: '#faddaa', fan: 2.0, layout: 'baton', print: '#060606' },
  'champagne-diamonds': { finish: 'sunray', dark: '#d0ac6f', pale: '#faddaa', fan: 2.0, layout: 'diamonds', print: '#060606' },
  chocolate: { finish: 'sunray', dark: '#412a21', pale: '#9e7462', fan: 1.8, layout: 'baton', print: '#fee3cb' },
  'chocolate-diamonds': { finish: 'sunray', dark: '#422a22', pale: '#a17764', fan: 1.9, layout: 'diamonds', print: '#fed6c0' },
  sundust: { finish: 'sunray', dark: '#c0b0ac', pale: '#f0e6e5', fan: 2.4, layout: 'baton', print: '#060606' },
  'sundust-diamonds': { finish: 'sunray', dark: '#c0b0ac', pale: '#f0e6e5', fan: 2.4, layout: 'diamonds', print: '#060606' },
};

// The hands of the baton dials and of the slate dial with green numerals carry a strip of lume; those of the Roman and the diamond dials
// are plain metal roofs with none, so nothing on these glows [R: the 3840 pixel fronts of 126303-0023 and 126333-0011].
const LUMED = ['baton', 'green-roman'];

/** The row of a model's dial, with the print's colour settled for its metal. `lume`: whether its hands glow; `frame`: see above. */
export function faceOf(model) {
  const f = FACES[(model && model.dial) || 'white'], print = f.print;
  return { ...f, frame: f.finish === 'sunray' ? 'bevel' : 'soft', lume: LUMED.includes(f.layout), print: typeof print === 'string' ? print : print[(model && model.material) || 'steel'] };
}
