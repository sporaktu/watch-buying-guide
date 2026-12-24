// The two references of the Patek Philippe 5172G: one watch in white gold with two dials, two sets of hands and two straps. Case, crystal, back,
// calibre and clasp are the same parts on both. What differs is in faces.js. The first is the one the watch opens with. No three.js: node reads this.
export const axes = [
  { id: 'version', name: 'Version', choices: [
    { id: 'blue', name: 'Blue dial', swatch: '#22355c', phrase: '5172G-001, varnished blue dial on navy calfskin' },
    { id: 'rose', name: 'Rose-gilt dial', swatch: '#dfa983', phrase: '5172G-010, rose-gilt opaline dial on brown alligator' },
  ] },
];
export const models = [
  { ref: '5172G-001', version: 'blue' },
  { ref: '5172G-010', version: 'rose' },
];
