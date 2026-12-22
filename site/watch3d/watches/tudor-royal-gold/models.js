// The versions Tudor sells of the Royal 40 mm, the first is the default. Where each was found and how sure it is: research/watch3d/tudor-royal.md.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'gold', name: 'Steel and yellow gold', phrase: 'steel and yellow gold' },
    { id: 'steel', name: 'Steel', phrase: 'steel' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'champagne-sticks', name: 'Champagne', group: 'Bars', swatch: '#c1994f', phrase: 'champagne dial with bars' },
    { id: 'black-sticks', name: 'Black', group: 'Bars', swatch: '#1c1b1a', phrase: 'black dial with bars' },
    { id: 'silver-sticks', name: 'Silver', group: 'Bars', swatch: '#cfcdc9', phrase: 'silver dial with bars' },
    { id: 'blue-roman', name: 'Blue', group: 'Roman numerals', swatch: '#1c4166', phrase: 'blue dial with Roman numerals' },
    { id: 'green-roman', name: 'Green', group: 'Roman numerals', swatch: '#2b3b08', phrase: 'green dial with Roman numerals' },
    { id: 'brown-roman', name: 'Chocolate brown', group: 'Roman numerals', swatch: '#573d33', phrase: 'chocolate brown dial with Roman numerals' },
  ] },
];

export const models = [
  { ref: 'M2840D1A3-0002', metal: 'gold', dial: 'champagne-sticks' },
  { ref: 'M2840D1A3-0001', metal: 'gold', dial: 'brown-roman' },
  { ref: 'M2840D1A0-0001', metal: 'steel', dial: 'black-sticks' },
  { ref: 'M2840D1A0-0002', metal: 'steel', dial: 'blue-roman' },
  { ref: 'M2840D1A0-0003', metal: 'steel', dial: 'green-roman' },
  { ref: 'M2840D1A0-0004', metal: 'steel', dial: 'silver-sticks' },
];
