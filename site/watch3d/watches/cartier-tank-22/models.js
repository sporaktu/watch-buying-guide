// The versions Cartier sells of the Tank 22 mm wide, the first is the default. Where each was found: research/watch3d/cartier-tank.md.
// line: which measures (dims.js); back: which engraving (families/tank/back.js); loops: 'flat' where the strap's two are plain;
// release: quick-release bars; stone: the cabochon, a spinel where nothing is said;
// no: the case number on the back, only where a picture shows it.
// A choice two widths share has the same id and name in both. A watch sold with two straps is listed once with each.
export const axes = [
  { id: 'model', name: 'Model', choices: [
    { id: 'must', name: 'Tank Must', phrase: 'Tank Must' },
    { id: 'louis', name: 'Tank Louis Cartier', phrase: 'Tank Louis Cartier' },
  ] },
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', swatch: '#cbccce', phrase: 'steel' },
    { id: 'yellow', name: 'Yellow gold', swatch: '#e3bf7c', phrase: '18K yellow gold' },
    { id: 'rose', name: 'Rose gold', swatch: '#e8b592', phrase: '18K rose gold' },
  ] },
  { id: 'movement', name: 'Movement', choices: [
    { id: 'quartz', name: 'Quartz', phrase: 'quartz' },
    { id: 'solar', name: 'SolarBeat', phrase: 'SolarBeat solar movement' },
    { id: 'wound', name: 'Hand-wound', phrase: 'hand-wound' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'silver', name: 'Silvered', swatch: '#ece8e2', phrase: 'silvered dial' },
    { id: 'solar', name: 'White, solar', swatch: '#eeeeee', phrase: 'solar dial' },
    { id: 'grained', name: 'Silvered, grained', swatch: '#ede4d9', phrase: 'grained silvered dial' },
    { id: 'flinque', name: 'Silvered, guilloché', swatch: '#dcd8d4', phrase: 'silvered guilloché dial' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'bracelet', name: 'Steel bracelet', swatch: '#cbccce', phrase: 'steel bracelet' },
    { id: 'calf-black', name: 'Black calfskin', swatch: '#1b1b1d', phrase: 'black calfskin strap' },
    { id: 'alligator-tan', name: 'Brown alligator, shiny', swatch: '#a5541f', phrase: 'shiny brown alligator strap' },
    { id: 'brushed-burgundy', name: 'Burgundy brushed calfskin', swatch: '#8c1b32', phrase: 'burgundy brushed calfskin strap' },
    { id: 'brushed-brown', name: 'Brown brushed calfskin', swatch: '#5f3a1f', phrase: 'brown brushed calfskin strap' },
  ] },
];

const must = { line: 'must', model: 'must', metal: 'steel' }, louis = { line: 'louis', model: 'louis', movement: 'quartz', back: 'louis-quartz', stone: 'sapphire' }, wound = { line: 'wound', model: 'louis', movement: 'wound', back: 'louis-wound', stone: 'sapphire' };
export const models = [
  { ref: 'WSTA0107', ...must, movement: 'quartz', dial: 'silver', band: 'bracelet', back: 'must-quartz' },
  { ref: 'WSTA0135', ...must, movement: 'quartz', dial: 'silver', band: 'calf-black', release: true, back: 'must-quartz' },
  { ref: 'WSTA0121', ...must, movement: 'solar', dial: 'solar', band: 'bracelet', back: 'must-solar' },
  { ref: 'WSTA0137', ...must, movement: 'solar', dial: 'solar', band: 'calf-black', release: true, loops: 'flat', back: 'must-solar' },
  { ref: 'WGTA0342', ...louis, metal: 'yellow', dial: 'grained', band: 'alligator-tan' },
  { ref: 'WGTA0358', ...louis, metal: 'yellow', dial: 'grained', band: 'brushed-burgundy' },
  { ref: 'WGTA0358-brown', ...louis, metal: 'yellow', dial: 'grained', band: 'brushed-brown' },
  { ref: 'WGTA0010', ...wound, no: '3982', metal: 'rose', dial: 'flinque', band: 'alligator-tan' },
  { ref: 'WGTA0061', ...wound, metal: 'rose', dial: 'flinque', band: 'brushed-brown' },
  { ref: 'WGTA0061-burgundy', ...wound, metal: 'rose', dial: 'flinque', band: 'brushed-burgundy' },
];
