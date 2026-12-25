// The versions Cartier sells of the Tank 27.75 mm wide, the first is the default. Where each was found: research/watch3d/cartier-tank.md.
// The fields are the ones of ../cartier-tank-25-5/models.js. A choice two widths share has the same id and name in both.
export const axes = [
  { id: 'model', name: 'Model', choices: [
    { id: 'louis', name: 'Tank Louis Cartier', phrase: 'Tank Louis Cartier' },
  ] },
  { id: 'metal', name: 'Metal', choices: [
    { id: 'yellow', name: 'Yellow gold', swatch: '#e3bf7c', phrase: '18K yellow gold' },
    { id: 'rose', name: 'Rose gold', swatch: '#e8b592', phrase: '18K rose gold' },
    { id: 'platinum', name: 'Platinum', swatch: '#d6d6d4', phrase: 'platinum' },
  ] },
  { id: 'movement', name: 'Movement', choices: [
    { id: 'auto', name: 'Automatic', phrase: 'automatic' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'stamped', name: 'Silvered, stamped rays', swatch: '#e2dcd0', phrase: 'silvered dial with stamped rays' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'alligator-gray', name: 'Gray alligator', swatch: '#55565a', phrase: 'gray alligator strap' },
    { id: 'alligator-brown', name: 'Dark brown alligator', swatch: '#4b3a34', phrase: 'dark brown alligator strap' },
    { id: 'alligator-burgundy', name: 'Burgundy alligator', swatch: '#4d1220', phrase: 'burgundy alligator strap' },
  ] },
];

const louis = { line: 'wound', model: 'louis', movement: 'auto', dial: 'stamped', back: 'louis-auto', loops: 'flat', release: true };
export const models = [
  { ref: 'WGTA0346', ...louis, metal: 'rose', no: '4651', band: 'alligator-brown', stone: 'sapphire' },
  { ref: 'WGTA0357', ...louis, metal: 'yellow', no: '4652', band: 'alligator-gray', stone: 'sapphire' },
  { ref: 'WGTA0373', ...louis, metal: 'platinum', no: '4671', band: 'alligator-burgundy', stone: 'ruby' },
];
