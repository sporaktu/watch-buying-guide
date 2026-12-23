// The Yacht-Master 42 as Rolex sells it: three versions, each confirmed on Rolex's own page (saved captures of 2026). The sources are in
// research/watch3d/yacht-master-family.md. All have the black Cerachrom bezel and the black dial; the 42 prints YACHT-MASTER in white.

export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'titanium', name: 'Titanium, black bezel', phrase: 'RLX titanium with a black ceramic bezel' },
    { id: 'yellow', name: 'Yellow gold, black bezel', phrase: 'yellow gold with a black ceramic bezel' },
    { id: 'white', name: 'White gold, black bezel', phrase: 'white gold with a black ceramic bezel' },
  ] },
  { id: 'bracelet', name: 'Bracelet', choices: [
    { id: 'oyster', name: 'Oyster', phrase: 'Oyster bracelet' },
    { id: 'oysterflex', name: 'Oysterflex', phrase: 'black Oysterflex strap' },
  ] },
  // swatch: the mean colour of the dial on Rolex's picture
  { id: 'dial', name: 'Dial', choices: [
    { id: 'black', name: 'Black', swatch: '#3f4143', phrase: 'black dial' },
  ] },
];

const WHITE = '#f1f1ee';

/** The first is the one the watch opens with. name: the colour of the line YACHT-MASTER (families/yacht-master/faces.js). */
export const models = [
  { ref: '226627-0001', metal: 'titanium', bracelet: 'oyster', dial: 'black', name: WHITE },
  { ref: '226658-0001', metal: 'yellow', bracelet: 'oysterflex', dial: 'black', name: WHITE },
  { ref: '226659-0002', metal: 'white', bracelet: 'oysterflex', dial: 'black', name: WHITE },
];
