// The versions Cartier sells of the Tank 19.4 mm wide, the first is the default. Where each was found: research/watch3d/cartier-tank.md.
// The fields are the ones of ../cartier-tank-25-5/models.js. A choice two widths share has the same id and name in both.
export const axes = [
  { id: 'model', name: 'Model', choices: [
    { id: 'americaine', name: 'Tank Américaine', phrase: 'Tank Américaine' },
  ] },
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', swatch: '#cbccce', phrase: 'steel' },
    { id: 'yellow', name: 'Yellow gold', swatch: '#e3bf7c', phrase: '18K yellow gold' },
    { id: 'rose', name: 'Rose gold', swatch: '#e8b592', phrase: '18K rose gold' },
  ] },
  { id: 'movement', name: 'Movement', choices: [
    { id: 'quartz', name: 'Quartz', phrase: 'quartz' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'satin', name: 'Silvered, satin-brushed', swatch: '#e2e2e1', phrase: 'satin-brushed silvered dial' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'alligator-navy-shiny', name: 'Navy alligator, shiny', swatch: '#161e33', phrase: 'shiny navy blue alligator strap' },
    { id: 'alligator-rust', name: 'Brown alligator, shiny', swatch: '#7c331d', phrase: 'shiny brown alligator strap' },
  ] },
];

const americaine = { line: 'americaine', model: 'americaine', movement: 'quartz', dial: 'satin', back: 'americaine-quartz', loops: 'flat' };
export const models = [
  { ref: 'WSTA0117', ...americaine, metal: 'steel', band: 'alligator-navy-shiny' },
  { ref: 'WGTA0356', ...americaine, metal: 'yellow', band: 'alligator-navy-shiny', stone: 'sapphire', no: '4607' },
  { ref: 'WGTA0340', ...americaine, metal: 'rose', band: 'alligator-rust', stone: 'sapphire' },
];
