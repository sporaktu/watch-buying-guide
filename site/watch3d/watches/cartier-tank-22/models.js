// The versions Cartier sells of the Tank 22 mm wide, the first is the default. Where each was found: research/watch3d/cartier-tank.md.
// line: which measures (dims.js); back: which engraving (families/tank/back.js). A choice two widths share has the same id and name in both.
export const axes = [
  { id: 'movement', name: 'Movement', choices: [
    { id: 'quartz', name: 'Quartz', phrase: 'quartz' },
    { id: 'solar', name: 'SolarBeat', phrase: 'SolarBeat solar movement' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'silver', name: 'Silvered', swatch: '#ece8e2', phrase: 'silvered dial' },
    { id: 'solar', name: 'White, solar', swatch: '#eeeeee', phrase: 'solar dial' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'bracelet', name: 'Steel bracelet', phrase: 'steel bracelet' },
    { id: 'calf-black', name: 'Black calfskin', phrase: 'black calfskin strap' },
  ] },
];

const must = { line: 'must', metal: 'steel' };
export const models = [
  { ref: 'WSTA0107', ...must, movement: 'quartz', dial: 'silver', band: 'bracelet', back: 'must-quartz' },
  { ref: 'WSTA0135', ...must, movement: 'quartz', dial: 'silver', band: 'calf-black', back: 'must-quartz' },
  { ref: 'WSTA0121', ...must, movement: 'solar', dial: 'solar', band: 'bracelet', back: 'must-solar' },
  { ref: 'WSTA0137', ...must, movement: 'solar', dial: 'solar', band: 'calf-black', loops: 'flat', back: 'must-solar' },
];
