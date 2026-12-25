// The versions Cartier sells of the Tank 25.5 mm wide, the first is the default. Where each was found: research/watch3d/cartier-tank.md.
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
    { id: 'platinum', name: 'Platinum', swatch: '#d6d6d4', phrase: 'platinum' },
  ] },
  { id: 'movement', name: 'Movement', choices: [
    { id: 'quartz', name: 'Quartz', phrase: 'quartz' },
    { id: 'solar', name: 'SolarBeat', phrase: 'SolarBeat solar movement' },
    { id: 'wound', name: 'Hand-wound', phrase: 'hand-wound' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'silver', name: 'Silvered', swatch: '#ece8e2', phrase: 'silvered dial' },
    { id: 'solar', name: 'White, solar', swatch: '#eeeeee', phrase: 'solar dial' },
    { id: 'black', name: 'Black lacquer', swatch: '#0b0b0b', phrase: 'black lacquer dial' },
    { id: 'grained', name: 'Silvered, grained', swatch: '#ede4d9', phrase: 'grained silvered dial' },
    { id: 'flinque', name: 'Silvered, guilloché', swatch: '#dcd8d4', phrase: 'silvered guilloché dial' },
    { id: 'gold', name: 'Golden, sunray', swatch: '#b8945f', phrase: 'golden sunray dial' },
    { id: 'gray', name: 'Gray, sunray', swatch: '#6c6c6c', phrase: 'gray sunray dial' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'bracelet', name: 'Steel bracelet', swatch: '#cbccce', phrase: 'steel bracelet' },
    { id: 'calf-black', name: 'Black calfskin', swatch: '#1b1b1d', phrase: 'black calfskin strap' },
    { id: 'alligator-black', name: 'Black alligator', swatch: '#202022', phrase: 'black alligator strap' },
    { id: 'alligator-gray', name: 'Gray alligator', swatch: '#55565a', phrase: 'gray alligator strap' },
    { id: 'alligator-brown', name: 'Dark brown alligator', swatch: '#4b3a34', phrase: 'dark brown alligator strap' },
    { id: 'calf-teal', name: 'Teal calfskin', swatch: '#1f4c5c', phrase: 'teal calfskin strap' },
    { id: 'calf-brown', name: 'Brown calfskin', swatch: '#6a4028', phrase: 'brown calfskin strap' },
  ] },
];

const must = { line: 'must', model: 'must', metal: 'steel' }, louis = { line: 'louis', model: 'louis', movement: 'quartz', back: 'louis-quartz', stone: 'sapphire' }, wound = { line: 'wound', model: 'louis', movement: 'wound', back: 'louis-wound', stone: 'sapphire' };
export const models = [
  { ref: 'WSTA0106', ...must, movement: 'quartz', dial: 'silver', band: 'bracelet', back: 'must-quartz' },
  { ref: 'WSTA0136', ...must, movement: 'quartz', dial: 'silver', band: 'calf-black', release: true, back: 'must-quartz' },
  { ref: 'WSTA0108', ...must, movement: 'quartz', dial: 'black', band: 'alligator-black', release: true, back: 'must-quartz' },
  { ref: 'WSTA0122', ...must, movement: 'solar', dial: 'solar', band: 'bracelet', back: 'must-solar' },
  { ref: 'WSTA0138', ...must, movement: 'solar', dial: 'solar', band: 'calf-black', release: true, loops: 'flat', back: 'must-solar' },
  { ref: 'WGTA0343', ...louis, metal: 'yellow', dial: 'grained', band: 'alligator-gray' },
  { ref: 'WGTA0011', ...wound, no: '3983', metal: 'rose', dial: 'flinque', band: 'alligator-brown' },
  { ref: 'WGTA0062', ...wound, metal: 'rose', dial: 'flinque', band: 'calf-teal' },
  { ref: 'WGTA0062-brown', ...wound, metal: 'rose', dial: 'flinque', band: 'calf-brown' },
  { ref: 'WGTA0211', ...wound, no: '4369', metal: 'yellow', dial: 'gold', band: 'alligator-black', loops: 'flat', release: true },
  { ref: 'WGTA0303', ...wound, no: '4460', metal: 'platinum', dial: 'gray', band: 'alligator-gray', loops: 'flat', release: true, stone: 'ruby' },
];
