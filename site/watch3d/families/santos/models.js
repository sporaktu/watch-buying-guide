// The choices of the Santos de Cartier, shared by its sizes: each watch's models.js picks the ones its size is sold with, so a choice
// two sizes share has the same id, name and phrase in both. What each looks like: METALS in finish.js, FACES in faces.js, STRAPS below.
const METAL = {
  steel: { name: 'Steel', phrase: 'steel' },
  two: { name: 'Steel and yellow gold', phrase: 'steel with a yellow gold bezel' },
  yellow: { name: 'Yellow gold', phrase: 'yellow gold' },
  rose: { name: 'Rose gold', phrase: 'rose gold' },
  black: { name: 'Steel, black coating', phrase: 'steel with a black coating' },
  titanium: { name: 'Titanium', phrase: 'titanium' },
};
const DIAL = {
  silver: { name: 'Silvered opaline', swatch: '#efefee', phrase: 'silvered opaline dial' },
  green: { name: 'Graduated green', swatch: '#1c4f30', phrase: 'graduated green dial' },
  blue: { name: 'Graduated blue', swatch: '#23406e', phrase: 'graduated blue dial' },
  gray: { name: 'Graduated gray', swatch: '#6e6e6e', phrase: 'graduated gray dial' },
  black: { name: 'Black', swatch: '#191919', phrase: 'black dial' },
  matte: { name: 'Plain black', swatch: '#0b0b0b', phrase: 'plain black dial' },
  patent: { name: 'Patent gray, no numerals', swatch: '#565a5d', phrase: 'patent gray dial with no numerals' },
};
const BAND = {
  bracelet: { name: 'Bracelet', phrase: 'bracelet' },
  rubber: { name: 'Black rubber', phrase: 'black rubber strap' },
  strap: { name: 'Second strap', phrase: 'second strap' },
};
const pick = (all, ids) => ids.map((id) => ({ id, ...all[id] }));

/** The axes of a size: the metals, dials and bands its watch lists, in that order. */
export const axesOf = (metals, dials, bands) => [
  { id: 'metal', name: 'Metal', choices: pick(METAL, metals) },
  { id: 'dial', name: 'Dial', choices: pick(DIAL, dials) },
  { id: 'band', name: 'Bracelet or strap', choices: pick(BAND, bands) },
];

/** Every reference comes with two bands (QuickSwitch), so each is two versions: as the maker shows it, and with its other strap on. */
export const twice = (rows) => rows.flatMap(({ ref, band = 'bracelet', leather, ...m }) => [
  { ref, ...m, band, leather }, { ref: `${ref}-strap`, ...m, band: 'strap', leather },
]);

/** The straps in the box, by the name a model gives as leather: color and hide, read off the maker's pictures. kind: 'calf' plain with
 *  a stitched edge, 'gator' alligator with square scales, 'nubuck' the same hide sanded matte. */
export const STRAPS = {
  tan: { kind: 'calf', color: '#c47c40', edge: '#5b3215', stitch: '#d79a62' },
  brown: { kind: 'calf', color: '#85523a', edge: '#3d2317', stitch: '#a97a5c' },
  navy: { kind: 'calf', color: '#22445c', edge: '#0f1f2c', stitch: '#3f6a86' },
  green: { kind: 'gator', color: '#1f6044', edge: '#0d2a1d', stitch: '#2f7a59' },
  blue: { kind: 'gator', color: '#1c2b3d', edge: '#0b121b', stitch: '#33485f' },
  gray: { kind: 'gator', color: '#6d6665', edge: '#2b2727', stitch: '#8b8382' },
  espresso: { kind: 'gator', color: '#3d2221', edge: '#1a0e0d', stitch: '#5a3835' },
  burgundy: { kind: 'gator', color: '#6c3029', edge: '#2d120e', stitch: '#8c4a42' },
  black: { kind: 'gator', color: '#2a2a2b', edge: '#101010', stitch: '#444446' },
  slate: { kind: 'nubuck', color: '#4b4b4b', edge: '#1d1d1d', stitch: '#626262' },
  charcoal: { kind: 'gator', color: '#444444', edge: '#1a1a1a', stitch: '#5e5e5e' },
};
