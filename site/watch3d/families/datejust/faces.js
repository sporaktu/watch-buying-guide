import { toneOf } from './finish.js';
// The dials of the Datejust (the 41's 22 and the nine only the 36 has), one row for each: everything that tells one from another. The ids are those of models.js.
// The 28 wears the last eight rows and some of the others; what it has of its own on a shared row stands in its size table (`faces`).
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
//            `window`: on a sunray dial, the colours of those faces as seen on Rolex's front: the one at the top, the left, the right, the bottom
//            `rim`: what the ground keeps of its light in the bezel's shadow, where dial.js's figure for its finish does not fit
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
  // The nine that only the 36 has, read the same way off its own fronts (126203-0057, 126234-0019, 126203-0051, 126201-0047, 126234-0071,
  // 126234-0063, 126234-0065, 126201-0049, 126203-0049); the sunray fits come within 3 to 5 of 255 [R].
  olive: { finish: 'sunray', dark: '#375035', pale: '#93b58b', fan: 3.4, layout: 'baton', print: '#ffffff' },
  'pearl-diamonds': { finish: 'pearl', ground: '#e0e2e2', layout: 'diamonds', print: '#1c1c1c' },
  'silver-roman-set': { finish: 'sunray', dark: '#b5b0ab', pale: '#f5f1ec', fan: 1.6, layout: 'roman', set: true, print: '#060606' },
  'slate-roman-set': { finish: 'sunray', dark: '#373838', pale: '#979797', fan: 1.0, layout: 'roman', set: true, print: '#ffffff' },
  'grey-roman-set': { finish: 'sunray', dark: '#433228', pale: '#b7a5a0', fan: 3.2, layout: 'roman', set: true, print: '#ffffff' },
  'aubergine-roman-set': { finish: 'sunray', dark: '#413059', pale: '#a695be', fan: 2.8, layout: 'roman', set: true, print: '#ffffff' },
  'pink-roman-set': { finish: 'sunray', dark: '#ddb1b5', pale: '#f7d9da', fan: 1.4, layout: 'roman', set: true, print: '#060606' },
  'rose-roman-set': { finish: 'sunray', dark: '#d0a996', pale: '#fee5d8', fan: 2.0, layout: 'roman', set: true, print: '#060606' },
  'olive-roman-set': { finish: 'sunray', dark: '#22411f', pale: '#819972', fan: 1.6, layout: 'roman', set: true, print: '#ffffff' },
  // The eight that only the 28 has, read the same way off its own fronts (279160-0002, 279160-0010, 279174-0007, 279174-0017, 279174-0013, 279173-0009,
  // 279161-0010, 279161-0025) at 146 to 192 spots each; the sunray fits come within 3 to 6 of 255 [R].
  pink: { finish: 'sunray', dark: '#deb3b7', pale: '#fbdadc', fan: 1.5, rim: 0.39, layout: 'baton', print: '#060606', window: ['#5a3337', '#5b3338', '#c1989c', '#ba9195'] },
  grey: { finish: 'sunray', dark: '#463831', pale: '#ae9c96', fan: 3.3, layout: 'baton', print: '#ffffff', window: ['#221812', '#261b14', '#554841', '#554741'] },
  'silver-roman': { finish: 'sunray', dark: '#b8b4ae', pale: '#f4f0ec', fan: 1.7, rim: 0.28, layout: 'roman', print: '#060606', window: ['#3b3a35', '#3d3b37', '#b8b4b0', '#b0aca7'] },
  'pink-roman': { finish: 'sunray', dark: '#deb3b7', pale: '#fbdadc', fan: 1.4, rim: 0.39, layout: 'roman', print: '#060606', window: ['#5a3337', '#5b3338', '#c1989c', '#ba9195'] },
  'grey-roman': { finish: 'sunray', dark: '#463831', pale: '#ae9b96', fan: 3.2, layout: 'roman', print: '#ffffff', window: ['#221812', '#261b14', '#554842', '#554741'] },
  'champagne-roman': { finish: 'sunray', dark: '#d3af71', pale: '#fee4b2', fan: 1.6, rim: 0.32, layout: 'roman', print: '#060606', window: ['#724f0b', '#704d06', '#cdaa6f', '#caa76b'] },
  'chocolate-roman': { finish: 'sunray', dark: '#493027', pale: '#b48671', fan: 2.4, layout: 'roman', print: '#fbd3bf', window: ['#1a0f0b', '#23150f', '#735346', '#795749'] },
  'sundust-roman': { finish: 'sunray', dark: '#d2aa98', pale: '#ffe6d8', fan: 1.9, rim: 0.32, layout: 'roman', print: '#060606', window: ['#70503f', '#785747', '#c19d8c', '#c29d8c'] },
};

// The hands of the baton dials and of the slate dial with green numerals carry a strip of lume; those of the Roman and the diamond dials
// are plain metal roofs with none, so nothing on these glows [R: the 3840 pixel fronts of 126303-0023 and 126333-0011].
const LUMED = ['baton', 'green-roman'];
// mother-of-pearl's date window has a frame of the case's metal: pale white gold, or the yellow or Everose gold of a two-tone watch [E]
const METAL = { steel: '#c4c8cc', white: '#c4c8cc', yellow: '#d2ac62', everose: '#d39c82' };

/**
 * The row of a model's dial, with the print's colour settled for its metal (a solid gold watch counts as its gold). `lume`: whether its hands
 * glow; `frame`: see above. `own`: what one size has of its own on a shared row, by the dial's id.
 */
export function faceOf(model, own = {}) {
  const id = (model && model.dial) || 'white', f = { ...FACES[id], ...own[id] }, print = f.print, metal = toneOf((model && model.material) || 'steel');
  return { ...f, frame: f.finish === 'sunray' || f.finish === 'pearl' ? 'bevel' : 'soft', metal: METAL[metal], lume: LUMED.includes(f.layout), print: typeof print === 'string' ? print : print[metal] };
}
