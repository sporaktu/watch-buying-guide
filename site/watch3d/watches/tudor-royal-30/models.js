// The versions Tudor sells of the Royal 30 mm, the first is the default. Where each was found and how sure it is: research/watch3d/tudor-royal.md.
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
    { id: 'silver-sticks', name: 'Silver', group: 'Batons', swatch: '#cfcdc9', phrase: 'silver dial with batons' },
    { id: 'salmon-sticks', name: 'Salmon', group: 'Batons', swatch: '#c9a797', phrase: 'salmon dial with batons' },
    { id: 'ivory-sticks', name: 'Ivory', group: 'Batons', swatch: '#d3c3ae', phrase: 'ivory dial with batons' },
    { id: 'light-blue-roman', name: 'Light blue', group: 'Roman numerals', swatch: '#a3bcd3', phrase: 'light blue dial with Roman numerals' },
    { id: 'blue-roman-diamonds', name: 'Blue', group: 'Roman numerals and diamonds', swatch: '#1c4166', phrase: 'blue dial with Roman numerals and diamonds' },
    { id: 'brown-roman-diamonds', name: 'Chocolate brown', group: 'Roman numerals and diamonds', swatch: '#573d33', phrase: 'chocolate brown dial with Roman numerals and diamonds' },
    { id: 'pearl-roman-diamonds', name: 'Mother-of-pearl', group: 'Roman numerals and diamonds', swatch: '#d3d6d6', phrase: 'mother-of-pearl dial with Roman numerals and diamonds' },
    { id: 'burgundy-roman-diamonds', name: 'Burgundy', group: 'Roman numerals and diamonds', swatch: '#780d11', phrase: 'burgundy dial with Roman numerals and diamonds' },
  ] },
];

export const models = [
  { ref: 'M2830A1A0-0002', metal: 'steel', bezel: 'notched', dial: 'silver-sticks' },
  { ref: 'M2830A1A0-0001', metal: 'steel', bezel: 'notched', dial: 'blue-roman-diamonds' },
  { ref: 'M2830A1A0-0003', metal: 'steel', bezel: 'notched', dial: 'salmon-sticks' },
  { ref: 'M2830A1A0-0004', metal: 'steel', bezel: 'notched', dial: 'light-blue-roman' },
  { ref: 'M2830A1S0-0001', metal: 'steel', bezel: 'diamonds', dial: 'pearl-roman-diamonds' },
  { ref: 'M2830A1S0-0002', metal: 'steel', bezel: 'diamonds', dial: 'burgundy-roman-diamonds' },
  { ref: 'M2830A1A3-0001', metal: 'gold', bezel: 'notched', dial: 'brown-roman-diamonds' },
  { ref: 'M2830A1A3-0003', metal: 'gold', bezel: 'notched', dial: 'ivory-sticks' },
];
