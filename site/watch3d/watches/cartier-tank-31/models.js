// The versions Cartier sells of the Tank 31 mm wide, the first is the default. Where each was found: research/watch3d/cartier-tank.md.
// The fields are the ones of ../cartier-tank-25-5/models.js. A choice two widths share has the same id and name in both.
export const axes = [
  { id: 'model', name: 'Model', choices: [
    { id: 'must', name: 'Tank Must', phrase: 'Tank Must' },
  ] },
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', swatch: '#cbccce', phrase: 'steel' },
  ] },
  { id: 'movement', name: 'Movement', choices: [
    { id: 'auto', name: 'Automatic', phrase: 'automatic' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'flinque-date', name: 'Silvered, date at 6', swatch: '#cfcfcf', phrase: 'silvered guilloché dial with a date' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'bracelet', name: 'Steel bracelet', swatch: '#cbccce', phrase: 'steel bracelet' },
    { id: 'calf-black', name: 'Black calfskin', swatch: '#1b1b1d', phrase: 'black calfskin strap' },
  ] },
];

const must = { line: 'must', model: 'must', metal: 'steel', movement: 'auto', dial: 'flinque-date', back: 'must-auto', no: '4324' };
export const models = [
  { ref: 'WSTA0053', ...must, band: 'bracelet' },
  { ref: 'WSTA0141', ...must, band: 'calf-black', buckle: 'folding', release: true },
];
