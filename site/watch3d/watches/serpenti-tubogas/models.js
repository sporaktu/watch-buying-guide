// The Serpenti Tubogas in every version Bulgari sells whose only stones are the crown's and, on most, the diamonds of the bezel. The first
// is the default. Where each was found and how sure it is: research/watch3d/serpenti-tubogas.md. Left out: those with diamonds on the dial
// or the bracelet, and the limited editions. Bulgari gives some of these a second reference for the longer bracelet; it is the same watch.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', swatch: '#c9cbce', phrase: 'steel' },
    { id: 'rose', name: 'Steel and rose gold', swatch: '#e2b195', phrase: 'steel and rose gold' },
    { id: 'yellow', name: 'Steel and yellow gold', swatch: '#e0bb7c', phrase: 'steel and yellow gold' },
    { id: 'rosegold', name: 'Rose gold', swatch: '#e3a583', phrase: 'rose gold' },
    { id: 'yellowgold', name: 'Yellow gold', swatch: '#dfb25f', phrase: 'yellow gold' },
  ] },
  { id: 'bezel', name: 'Bezel', choices: [
    { id: 'plain', name: 'Polished', phrase: 'polished bezel' },
    { id: 'diamonds', name: 'Diamonds', phrase: 'diamond bezel' },
  ] },
  { id: 'coil', name: 'Bracelet', choices: [
    { id: 'single', name: 'Single spiral', phrase: 'single spiral bracelet' },
    { id: 'double', name: 'Double spiral', phrase: 'double spiral bracelet' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'silver', name: 'Silver', swatch: '#cfd0d1', phrase: 'silver opaline dial' },
    { id: 'black', name: 'Black', swatch: '#17181b', phrase: 'black opaline dial' },
    { id: 'white', name: 'White', swatch: '#ebebea', phrase: 'white opaline dial' },
    { id: 'green', name: 'Green', swatch: '#0d5a40', phrase: 'green lacquered dial' },
    { id: 'brown', name: 'Brown', swatch: '#5a2a1c', phrase: 'brown dial' },
  ] },
  { id: 'movement', name: 'Movement', choices: [
    { id: 'quartz', name: 'Quartz', phrase: 'quartz' },
    { id: 'automatic', name: 'Automatic', phrase: 'automatic' },
  ] },
];

const sold = (bezel, rows) => rows.map(([ref, metal, coil, dial, auto]) => ({ ref, metal, bezel, coil, dial, movement: auto ? 'automatic' : 'quartz', ...(auto ? { auto: true } : {}) }));

export const models = [
  ...sold('plain', [
    ['101817', 'steel', 'single', 'silver'],
    ['102824', 'steel', 'single', 'black'],
    ['101911', 'steel', 'double', 'silver'],
    ['102123', 'rose', 'single', 'black'],
    ['103708', 'rose', 'single', 'white'],
  ]),
  ...sold('diamonds', [
    ['101816', 'steel', 'single', 'silver'],
    ['103524', 'steel', 'single', 'black'],
    ['101910', 'steel', 'double', 'silver'],
    ['103433', 'steel', 'double', 'black'],
    ['102237', 'rose', 'single', 'silver'],
    ['102098', 'rose', 'single', 'black'],
    ['102790', 'rose', 'single', 'green'],
    ['103149', 'rose', 'double', 'silver'],
    ['102099', 'rose', 'double', 'black'],
    ['102791', 'rose', 'double', 'green'],
    ['103070', 'rose', 'double', 'brown'],
    ['103648', 'yellow', 'single', 'white'],
    ['103797', 'yellow', 'double', 'silver'],
    ['103003', 'rosegold', 'single', 'silver'],
    ['101815', 'rosegold', 'single', 'black'],
    ['103002', 'rosegold', 'double', 'silver'],
    ['101814', 'rosegold', 'double', 'black'],
    ['101924', 'yellowgold', 'single', 'white'],
    ['101923', 'yellowgold', 'double', 'silver'],
    ['103903', 'rosegold', 'single', 'white', true],
    ['103905', 'rosegold', 'double', 'white', true],
  ]),
];
