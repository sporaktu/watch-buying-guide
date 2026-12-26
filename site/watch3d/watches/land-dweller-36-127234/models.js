// What the Land-Dweller 36 is sold as without stones: read from Rolex's own pages (research/watch3d/land-dweller.md). Rolex gives each metal one dial.
// A swatch is the mean colour of the dial on Rolex's own picture.
export const axes = [
  { id: 'material', name: 'Metal', choices: [
    { id: 'rolesor', name: 'Steel, white gold', phrase: 'Oystersteel and white gold' },
    { id: 'everose', name: 'Everose gold', phrase: '18 ct Everose gold' },
    { id: 'platinum', name: 'Platinum', phrase: '950 platinum' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'white', name: 'White', swatch: '#f0efee' },
    { id: 'ice', name: 'Ice blue', swatch: '#b9d3df' },
  ] },
];
export const models = [
  { ref: '127234-0001', material: 'rolesor', dial: 'white' },
  { ref: '127235-0001', material: 'everose', dial: 'white' },
  { ref: '127236-0001', material: 'platinum', dial: 'ice' },
];
