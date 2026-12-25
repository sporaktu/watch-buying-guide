// The versions Cartier sells of the Tank 21.2 mm wide, the first is the default. Where each was found: research/watch3d/cartier-tank.md.
// The fields are the ones of ../cartier-tank-25-5/models.js. A choice two widths share has the same id and name in both.
export const axes = [
  { id: 'model', name: 'Model', choices: [
    { id: 'francaise', name: 'Tank Française', phrase: 'Tank Française' },
  ] },
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', swatch: '#cbccce', phrase: 'steel' },
    { id: 'yellow', name: 'Yellow gold', swatch: '#e3bf7c', phrase: '18K yellow gold' },
  ] },
  { id: 'movement', name: 'Movement', choices: [
    { id: 'quartz', name: 'Quartz', phrase: 'quartz' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'sunray', name: 'Silvered, sunray', swatch: '#e2e1df', phrase: 'silvered sunray dial with raised numerals' },
    { id: 'sunray-gold', name: 'Golden, sunray', swatch: '#e3d8c6', phrase: 'golden sunray dial with raised numerals' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'bracelet', name: 'Steel bracelet', swatch: '#cbccce', phrase: 'steel bracelet' },
    { id: 'bracelet-gold', name: 'Yellow gold bracelet', swatch: '#e3bf7c', phrase: 'yellow gold bracelet' },
  ] },
];

const francaise = { line: 'francaise', model: 'francaise', movement: 'quartz', back: 'francaise-quartz' };
export const models = [
  { ref: 'WSTA0129', ...francaise, metal: 'steel', dial: 'sunray', band: 'bracelet' },
  { ref: 'WGTA0344', ...francaise, metal: 'yellow', dial: 'sunray-gold', band: 'bracelet-gold', stone: 'sapphire' },
];
