// The 22 dials of the Datejust 41, one row for each: everything that tells one from another. The ids are those of models.js.
// Colours are read off Rolex's own bare dials (1500 pixels, 2026-12-21) at three radii and eight directions [R].
//   finish   'lacquer': one flat gloss colour, `ground`.
//            'sunray': a brushed ground whose shine runs in two fans, left and right as Rolex shows it. `dark` is the ground square to
//                      the light, `pale` the middle of a fan, both at r 3 to 9. The fans turn with the light, never painted.
//            'ombre': lacquer going from `ground` in the middle through `half` at r 8.6 to `edge` at the rehaut.
//   layout   'baton'       ten lumed bars, minute figures (dial.js)
//            'roman'       applied numerals without XII and III, railroad track (roman.js)
//            'green-roman' dark numerals with a green rim, a lumed bar at 9, the baton dial's minute figures (roman.js)
//            'diamonds'    set stones, square settings at 6 and 9, small Roman figures on the track (diamonds.js)
//   print    the colour of every printed line; where it follows the metal of the watch, a value for each metal
export const FACES = {
  white: { finish: 'lacquer', ground: '#f8f8f6', layout: 'baton', print: '#141414' },     // the approved dial of the 126300-0005
  'white-roman': { finish: 'lacquer', ground: '#f0f1f1', layout: 'roman', print: '#141414' },
  silver: { finish: 'sunray', dark: '#afada7', pale: '#e8e5df', layout: 'baton', print: '#141414' },
  blue: { finish: 'sunray', dark: '#07273d', pale: '#3f6e9e', layout: 'baton', print: '#ffffff' },
  'blue-roman': { finish: 'sunray', dark: '#08314d', pale: '#2d679b', layout: 'roman', print: '#ffffff' },
  'blue-diamonds': { finish: 'sunray', dark: '#11253b', pale: '#3b70a6', layout: 'diamonds', print: '#ffffff' },
  slate: { finish: 'sunray', dark: '#3a3a3a', pale: '#9b9b9b', layout: 'baton', print: '#ffffff' },
  'slate-roman': { finish: 'sunray', dark: '#343434', pale: '#a5a5a5', layout: 'green-roman', print: '#ffffff' },
  'slate-diamonds': { finish: 'sunray', dark: '#2e2e2e', pale: '#929292', layout: 'diamonds', print: '#ffffff' },
  black: { finish: 'sunray', dark: '#15171b', pale: '#504f51', layout: 'baton', print: '#ffffff' },
  'black-roman': { finish: 'sunray', dark: '#0a0a0b', pale: '#434343', layout: 'roman', print: '#ffffff' },
  'black-diamonds': { finish: 'sunray', dark: '#161616', pale: '#464646', layout: 'diamonds', print: { steel: '#e8e8e8', white: '#e8e8e8', yellow: '#fff5be', everose: '#e8e8e8' } },
  mint: { finish: 'sunray', dark: '#234833', pale: '#79a192', layout: 'baton', print: '#ffffff' },
  'mint-roman': { finish: 'sunray', dark: '#1b4534', pale: '#729b8a', layout: 'roman', print: '#ffffff' },
  ombre: { finish: 'ombre', ground: '#04613c', half: '#03502f', edge: '#050d0d', layout: 'baton', print: '#ffffff' },
  'olive-roman': { finish: 'sunray', dark: '#3f4c28', pale: '#98ac85', layout: 'roman', print: '#ffffff' },
  champagne: { finish: 'sunray', dark: '#af8d58', pale: '#f3d6a4', layout: 'baton', print: '#141414' },
  'champagne-diamonds': { finish: 'sunray', dark: '#b5925a', pale: '#f8ddac', layout: 'diamonds', print: '#141414' },
  chocolate: { finish: 'sunray', dark: '#402a23', pale: '#b98f7a', layout: 'baton', print: '#fee3cb' },
  'chocolate-diamonds': { finish: 'sunray', dark: '#352522', pale: '#a17d6e', layout: 'diamonds', print: '#fed6c0' },
  sundust: { finish: 'sunray', dark: '#a59592', pale: '#f6ebea', layout: 'baton', print: '#141414' },
  'sundust-diamonds': { finish: 'sunray', dark: '#ad9d9a', pale: '#f3e9e7', layout: 'diamonds', print: '#141414' },
};

/** The row of a model's dial, with the print's colour settled for its metal. */
export function faceOf(model) {
  const f = FACES[(model && model.dial) || 'white'], print = f.print;
  return { ...f, print: typeof print === 'string' ? print : print[(model && model.material) || 'steel'] };
}
