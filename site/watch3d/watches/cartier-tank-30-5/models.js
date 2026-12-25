// The versions Cartier sells of the Tank 30.5 mm wide, the first is the default. Where each was found: research/watch3d/cartier-tank.md.
// The fields are the ones of ../cartier-tank-25-5/models.js. A choice two widths share has the same id and name in both.
export const axes = [
  { id: 'model', name: 'Model', choices: [
    { id: 'francaise', name: 'Tank Française', phrase: 'Tank Française' },
  ] },
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', swatch: '#cbccce', phrase: 'steel' },
  ] },
  { id: 'movement', name: 'Movement', choices: [
    { id: 'auto', name: 'Automatic', phrase: 'automatic' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'brushed-date', name: 'Silvered, date at 3', swatch: '#dcdcdb', phrase: 'brushed silvered dial with raised numerals and a date' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'bracelet', name: 'Steel bracelet', swatch: '#cbccce', phrase: 'steel bracelet' },
  ] },
];

const francaise = { line: 'francaise', model: 'francaise', metal: 'steel', movement: 'auto', dial: 'brushed-date', band: 'bracelet', back: 'francaise-auto', no: '4469' };
export const models = [
  { ref: 'WSTA0067', ...francaise },
];
