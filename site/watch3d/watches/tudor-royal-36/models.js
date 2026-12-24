// The versions Tudor sells of the Royal 36 mm, the first is the default. Where each was found and how sure it is: research/watch3d/tudor-royal.md.
// A choice that two sizes share has the same id, name, group and phrase in both.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'gold', name: 'Steel and yellow gold', phrase: 'steel and yellow gold' },
    { id: 'steel', name: 'Steel', phrase: 'steel' },
  ] },
  { id: 'bezel', name: 'Bezel', choices: [
    { id: 'notched', name: 'Notched' },
    { id: 'diamonds', name: 'Diamonds', phrase: 'diamond-set bezel' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'blue-sticks', name: 'Blue', group: 'Batons', swatch: '#1c4166', phrase: 'blue dial with batons' },
    { id: 'green-sticks', name: 'Green', group: 'Batons', swatch: '#2b3b08', phrase: 'green dial with batons' },
    { id: 'brown-sticks', name: 'Chocolate brown', group: 'Batons', swatch: '#573d33', phrase: 'chocolate brown dial with batons' },
    { id: 'light-blue-sticks', name: 'Light blue', group: 'Batons', swatch: '#a3bcd3', phrase: 'light blue dial with batons' },
    { id: 'champagne-roman', name: 'Champagne', group: 'Roman numerals', swatch: '#c1994f', phrase: 'champagne dial with Roman numerals' },
    { id: 'black-roman', name: 'Black', group: 'Roman numerals', swatch: '#1c1b1a', phrase: 'black dial with Roman numerals' },
    { id: 'silver-roman', name: 'Silver', group: 'Roman numerals', swatch: '#cfcdc9', phrase: 'silver dial with Roman numerals' },
    { id: 'salmon-roman', name: 'Salmon', group: 'Roman numerals', swatch: '#c9a797', phrase: 'salmon dial with Roman numerals' },
    { id: 'ivory-roman-diamonds', name: 'Ivory', group: 'Roman numerals and diamonds', swatch: '#c9b799', phrase: 'ivory dial with Roman numerals and diamonds' },
  ] },
];

export const models = [
  { ref: 'M2836C1A0-0104', metal: 'steel', bezel: 'notched', dial: 'silver-roman' },
  { ref: 'M2836C1A0-0101', metal: 'steel', bezel: 'notched', dial: 'black-roman' },
  { ref: 'M2836C1A0-0102', metal: 'steel', bezel: 'notched', dial: 'blue-sticks' },
  { ref: 'M2836C1A0-0103', metal: 'steel', bezel: 'notched', dial: 'green-sticks' },
  { ref: 'M2836C1A0-0105', metal: 'steel', bezel: 'notched', dial: 'salmon-roman' },
  { ref: 'M2836C1A0-0106', metal: 'steel', bezel: 'notched', dial: 'light-blue-sticks' },
  { ref: 'M2836C1S0-0001', metal: 'steel', bezel: 'diamonds', dial: 'ivory-roman-diamonds' },
  { ref: 'M2836C1A3-0001', metal: 'gold', bezel: 'notched', dial: 'brown-sticks' },
  { ref: 'M2836C1A3-0002', metal: 'gold', bezel: 'notched', dial: 'champagne-roman' },
];
