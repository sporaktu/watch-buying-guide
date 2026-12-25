// The versions Cartier sells of the Tank 27 mm wide, the first is the default. Where each was found: research/watch3d/cartier-tank.md.
// The fields are the ones of ../cartier-tank-25-5/models.js. A choice two widths share has the same id and name in both.
export const axes = [
  { id: 'model', name: 'Model', choices: [
    { id: 'francaise', name: 'Tank Française', phrase: 'Tank Française' },
  ] },
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', swatch: '#cbccce', phrase: 'steel' },
  ] },
  { id: 'movement', name: 'Movement', choices: [
    { id: 'quartz', name: 'Quartz', phrase: 'quartz' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'brushed', name: 'Silvered, brushed', swatch: '#dcdcdb', phrase: 'brushed silvered dial with raised numerals' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'bracelet', name: 'Steel bracelet', swatch: '#cbccce', phrase: 'steel bracelet' },
  ] },
];

const francaise = { line: 'francaise', model: 'francaise', metal: 'steel', movement: 'quartz', dial: 'brushed', band: 'bracelet', back: 'francaise-quartz' };
export const models = [
  { ref: 'WSTA0105', ...francaise },
];
