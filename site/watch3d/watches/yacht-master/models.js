// The Yacht-Master 40 as Rolex sells it: five versions, each confirmed on Rolex's own page (saved captures of 2026), on its list of
// the range (19 July 2026) and by a picture in its 2026 catalogue. The sources are in research/watch3d/yacht-master-family.md.
//
// The bezel follows from the metal, so it is said there and is no choice of its own: platinum on steel, Everose gold on Rolesor, black
// Cerachrom on gold. A size of the family has the same axes, and a choice two sizes share has the same id, name and phrase in both.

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
    { id: 'blue', name: 'Bright blue', swatch: '#13436d', phrase: 'bright blue dial' },
    { id: 'chocolate', name: 'Chocolate', swatch: '#6e4f3e', phrase: 'chocolate dial' },
    { id: 'black', name: 'Black', swatch: '#3f4143', phrase: 'black dial' },
  ] },
];

/** The first is the one the watch opens with. */
export const models = [
  { ref: '126622-0001', metal: 'rolesium', bracelet: 'oyster', dial: 'slate' },
  { ref: '126622-0002', metal: 'rolesium', bracelet: 'oyster', dial: 'blue' },
  { ref: '126621-0001', metal: 'rolesor', bracelet: 'oyster', dial: 'chocolate' },
  { ref: '126621-0002', metal: 'rolesor', bracelet: 'oyster', dial: 'black' },
  { ref: '126655-0002', metal: 'everose', bracelet: 'oysterflex', dial: 'black' },
];
