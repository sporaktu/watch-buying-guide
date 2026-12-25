// The versions Cartier sells of the Tank 24.4 mm wide, the first is the default. Where each was found: research/watch3d/cartier-tank.md.
// The fields are the ones of ../cartier-tank-25-5/models.js. A choice two widths share has the same id and name in both.
export const axes = [
  { id: 'model', name: 'Model', choices: [
    { id: 'americaine', name: 'Tank Américaine', phrase: 'Tank Américaine' },
    { id: 'skeleton', name: 'Tank Américaine skeleton', phrase: 'Tank Américaine skeleton' },
  ] },
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', swatch: '#cbccce', phrase: 'steel' },
    { id: 'yellow', name: 'Yellow gold', swatch: '#e3bf7c', phrase: '18K yellow gold' },
    { id: 'rose', name: 'Rose gold', swatch: '#e8b592', phrase: '18K rose gold' },
    { id: 'platinum', name: 'Platinum', swatch: '#d6d6d4', phrase: 'platinum' },
  ] },
  { id: 'movement', name: 'Movement', choices: [
    { id: 'auto', name: 'Automatic', phrase: 'automatic' },
    { id: 'wound', name: 'Hand-wound', phrase: 'hand-wound' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'satin', name: 'Silvered, satin-brushed', swatch: '#e2e2e1', phrase: 'satin-brushed silvered dial' },
    { id: 'eggshell', name: 'Eggshell, grained', swatch: '#ded9ce', phrase: 'grained eggshell dial' },
    { id: 'deco', name: 'Burgundy, drawn lines', swatch: '#561019', phrase: 'burgundy dial with drawn lines' },
    { id: 'open', name: 'Open, the movement is the dial', swatch: '#b9babb', phrase: 'open dial' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'alligator-navy', name: 'Navy alligator', swatch: '#232e42', phrase: 'navy blue alligator strap' },
    { id: 'alligator-gray', name: 'Gray alligator', swatch: '#55565a', phrase: 'gray alligator strap' },
    { id: 'alligator-plum', name: 'Dark burgundy alligator', swatch: '#4f1a27', phrase: 'dark burgundy alligator strap' },
    { id: 'alligator-wine', name: 'Burgundy alligator, semi-matte', swatch: '#5c1a25', phrase: 'semi-matte burgundy alligator strap' },
  ] },
];

const americaine = { line: 'americaine', model: 'americaine', movement: 'auto', back: 'americaine-auto', buckle: 'folding', release: true };
/** Each skeleton is sold with two straps: it is listed once with either. */
const skeleton = { line: 'skeleton', model: 'skeleton', movement: 'wound', back: 'skeleton', dial: 'open', buckle: 'folding', release: true, no: '4667' };
export const models = [
  { ref: 'WSTA0083', ...americaine, metal: 'steel', dial: 'satin', band: 'alligator-navy' },
  { ref: 'WGTA0300', ...americaine, metal: 'yellow', dial: 'satin', band: 'alligator-navy', stone: 'sapphire', no: '4605' },
  { ref: 'WGTA0134', ...americaine, metal: 'rose', dial: 'satin', band: 'alligator-gray', stone: 'sapphire' },
  { ref: 'WGTA0296', ...americaine, metal: 'platinum', dial: 'eggshell', band: 'alligator-plum', stone: 'ruby', no: '4604' },
  { ref: 'WGTA0371', ...americaine, metal: 'platinum', dial: 'deco', band: 'alligator-wine', stone: 'ruby', no: '4604' },
  { ref: 'WHTA0040', ...skeleton, metal: 'rose', band: 'alligator-navy', stone: 'sapphire' },
  { ref: 'WHTA0040-gray', ...skeleton, metal: 'rose', band: 'alligator-gray', stone: 'sapphire' },
  { ref: 'WHTA0041', ...skeleton, metal: 'platinum', band: 'alligator-wine', stone: 'ruby' },
  { ref: 'WHTA0041-gray', ...skeleton, metal: 'platinum', band: 'alligator-gray', stone: 'ruby' },
];
