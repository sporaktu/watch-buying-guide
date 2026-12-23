// The Yacht-Master 37 as Rolex sells it: four versions, each confirmed on Rolex's own page (saved captures of 2026). The sources are in
// research/watch3d/yacht-master-family.md. The bezel follows from the metal, as on the 40 (watches/yacht-master/models.js).

export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'rolesium', name: 'Steel, platinum bezel', phrase: 'steel with a platinum bezel' },
    { id: 'rolesor', name: 'Steel and Everose gold', phrase: 'steel and Everose gold' },
    { id: 'everose', name: 'Everose gold, black bezel', phrase: 'Everose gold with a black ceramic bezel' },
  ] },
  { id: 'bracelet', name: 'Bracelet', choices: [
    { id: 'oyster', name: 'Oyster', phrase: 'Oyster bracelet' },
    { id: 'oysterflex', name: 'Oysterflex', phrase: 'black Oysterflex strap' },
  ] },
  // swatch: the mean colour of the dial on Rolex's picture
  { id: 'dial', name: 'Dial', choices: [
    { id: 'slate', name: 'Slate', swatch: '#656666', phrase: 'slate dial' },
    { id: 'chocolate', name: 'Chocolate', swatch: '#6e4f3e', phrase: 'chocolate dial' },
    { id: 'black', name: 'Black', swatch: '#3f4143', phrase: 'black dial' },
  ] },
];

/** The first is the one the watch opens with. */
export const models = [
  { ref: '268622-0002', metal: 'rolesium', bracelet: 'oyster', dial: 'slate' },
  { ref: '268621-0003', metal: 'rolesor', bracelet: 'oyster', dial: 'chocolate' },
  { ref: '268621-0004', metal: 'rolesor', bracelet: 'oyster', dial: 'black' },
  { ref: '268655-0017', metal: 'everose', bracelet: 'oysterflex', dial: 'black' },
];
