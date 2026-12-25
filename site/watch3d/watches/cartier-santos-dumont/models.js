// The versions Cartier sells of the Santos-Dumont large, the first is the default. Where each was found: research/watch3d/cartier-santos-dumont.md.
// movement: 'quartz', or 'hand' for the hand-wound 430 MC: it says so on the back. strap: STRAPS below. number: the case number on the back.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'steel' },
    { id: 'two', name: 'Steel and yellow gold', phrase: 'steel with a yellow gold bezel' },
    { id: 'lacquer', name: 'Steel and black lacquer', phrase: 'steel with black lacquer' },
    { id: 'yellow', name: 'Yellow gold', phrase: 'yellow gold' },
    { id: 'rose', name: 'Rose gold', phrase: 'rose gold' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'silver', name: 'Silver sunray', swatch: '#e9e9e8', phrase: 'silver sunray dial' },
    { id: 'gray', name: 'Gray sunray', swatch: '#5f6062', phrase: 'gray sunray dial' },
    { id: 'blue', name: 'Blue sunray', swatch: '#141d3c', phrase: 'blue sunray dial' },
    { id: 'black', name: 'Black squares', swatch: '#1c1c1d', phrase: 'black dial with a pattern of squares' },
  ] },
];

export const models = [
  { ref: 'WSSA0085', metal: 'steel', dial: 'silver', strap: 'blue', movement: 'quartz', number: '4228' },
  { ref: 'W2SA0046', metal: 'two', dial: 'silver', strap: 'gray', movement: 'quartz', number: '4240' },
  { ref: 'W2SA0036', metal: 'two', dial: 'gray', strap: 'gray', movement: 'quartz', number: '4240' },
  { ref: 'WSSA0046', metal: 'lacquer', dial: 'black', strap: 'black', movement: 'hand', number: '4298' },
  { ref: 'WGSA0115', metal: 'yellow', dial: 'blue', strap: 'navy', movement: 'quartz', number: '4227' },
  { ref: 'WGSA0139', metal: 'yellow', dial: 'silver', strap: 'navy', movement: 'hand', number: '4297' },
  { ref: 'WGSA0116', metal: 'rose', dial: 'silver', strap: 'gray', movement: 'quartz', number: '4227' },
];

/** Alligator straps, by the name a model gives: color, edge and thread read off the maker's pictures; all are lined in beige calfskin. */
export const STRAPS = {
  blue: { kind: 'gator', color: '#122a43', edge: '#0d1a27', stitch: '#1b344b' },
  gray: { kind: 'gator', color: '#6a6a6c', edge: '#3c3c3e', stitch: '#77777a' },
  black: { kind: 'gator', color: '#1d1d1e', edge: '#0d0d0e', stitch: '#1f1f20' },
  navy: { kind: 'gator', color: '#17233c', edge: '#0b111d', stitch: '#1f2c48' },
};
