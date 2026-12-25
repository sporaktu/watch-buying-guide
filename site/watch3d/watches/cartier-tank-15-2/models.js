// The versions Cartier sells of the Tank 15.2 mm wide, the first is the default. Where each was found: research/watch3d/cartier-tank.md.
// The fields are the ones of ../cartier-tank-25-5/models.js. A choice two widths share has the same id and name in both.
export const axes = [
  { id: 'model', name: 'Model', choices: [
    { id: 'americaine', name: 'Tank Américaine', phrase: 'Tank Américaine' },
  ] },
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', swatch: '#cbccce', phrase: 'steel' },
    { id: 'yellow', name: 'Yellow gold', swatch: '#e3bf7c', phrase: '18K yellow gold' },
  ] },
  { id: 'movement', name: 'Movement', choices: [
    { id: 'quartz', name: 'Quartz', phrase: 'quartz' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'sunray-print', name: 'Silvered, sunray', swatch: '#d8d8d8', phrase: 'silvered sunray dial' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'alligator-navy-shiny', name: 'Navy alligator, shiny', swatch: '#161e33', phrase: 'shiny navy blue alligator strap' },
  ] },
];

const americaine = { line: 'americaine', model: 'americaine', movement: 'quartz', dial: 'sunray-print', band: 'alligator-navy-shiny', back: 'americaine-quartz', loops: 'flat' };
export const models = [
  { ref: 'WSTA0116', ...americaine, metal: 'steel', no: '4494' },
  { ref: 'WGTA0353', ...americaine, metal: 'yellow', stone: 'sapphire', no: '4606' },
];
