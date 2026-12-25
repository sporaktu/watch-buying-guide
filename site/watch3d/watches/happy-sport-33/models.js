// The 33 mm Happy Sports Chopard lists with nothing set in the bezel, case, bracelet or dial; the first is the default. Where each
// was found, and which were left out and why: research/watch3d/happy-sport-33.md. The loose stones between the crystals are part of
// every one of them. crown: the stone in the crown.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'steel' },
    { id: 'steel-rose', name: 'Steel and rose gold', phrase: 'steel and rose gold' },
    { id: 'steel-yellow', name: 'Steel and yellow gold', phrase: 'steel and yellow gold' },
    { id: 'rose', name: 'Rose gold', phrase: 'rose gold' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'silver', name: 'Silver', group: 'Guilloché center', swatch: '#e6e6e5', phrase: 'silver dial' },
    { id: 'ivory', name: 'Ivory', group: 'Guilloché center', swatch: '#e3dcb0', phrase: 'ivory dial' },
    { id: 'pearl', name: 'White', group: 'Mother-of-pearl', swatch: '#e9e9f1', phrase: 'white mother-of-pearl dial' },
    { id: 'turquoise', name: 'Turquoise', group: 'Mother-of-pearl', swatch: '#8fbfcb', phrase: 'turquoise mother-of-pearl dial' },
  ] },
  { id: 'stones', name: 'Loose stones', choices: [
    { id: 'diamonds', name: 'Five diamonds', phrase: 'five loose diamonds' },
    { id: 'rubies', name: 'Two diamonds, three rubies', phrase: 'two loose diamonds and three rubies' },
    { id: 'hearts', name: 'Three diamonds, two hearts', phrase: 'three loose diamonds and two mother-of-pearl hearts' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'bracelet', name: 'Bracelet', phrase: 'on a bracelet' },
    { id: 'blue', name: 'Blue', group: 'Alligator', swatch: '#1b2145', phrase: 'on a blue alligator strap' },
    { id: 'light-blue', name: 'Light blue', group: 'Alligator', swatch: '#5d93ab', phrase: 'on a light blue alligator strap' },
    { id: 'green', name: 'Gray-green', group: 'Alligator', swatch: '#2f3f38', phrase: 'on a gray-green alligator strap' },
    { id: 'red', name: 'Red', group: 'Alligator', swatch: '#8d1526', phrase: 'on a red alligator strap' },
    { id: 'denim', name: 'Navy blue denim', group: 'Fabric', swatch: '#1d3a6e', phrase: 'on a navy blue denim strap' },
  ] },
];

export const models = [
  { ref: '278608-3002', metal: 'steel', dial: 'silver', stones: 'diamonds', band: 'bracelet', crown: 'sapphire' },
  { ref: '278608-3001', metal: 'steel', dial: 'silver', stones: 'diamonds', band: 'blue', crown: 'sapphire' },
  { ref: '278608-3010', metal: 'steel', dial: 'ivory', stones: 'diamonds', band: 'green', crown: 'tourmaline' },
  { ref: '278608-3012', metal: 'steel', dial: 'pearl', stones: 'hearts', band: 'denim', crown: 'sapphire' },
  { ref: '278608-6002', metal: 'steel-rose', dial: 'silver', stones: 'diamonds', band: 'bracelet', crown: 'sapphire' },
  { ref: '278608-6001', metal: 'steel-rose', dial: 'silver', stones: 'diamonds', band: 'blue', crown: 'sapphire' },
  { ref: '278608-6013', metal: 'steel-rose', dial: 'turquoise', stones: 'diamonds', band: 'light-blue', crown: 'aquamarine' },
  { ref: '278608-4001', metal: 'steel-yellow', dial: 'silver', stones: 'diamonds', band: 'blue', crown: 'sapphire' },
  { ref: '275378-5001', metal: 'rose', dial: 'silver', stones: 'diamonds', band: 'blue', crown: 'aquamarine' },
  { ref: '275378-5011', metal: 'rose', dial: 'silver', stones: 'rubies', band: 'red', crown: 'ruby' },
];
