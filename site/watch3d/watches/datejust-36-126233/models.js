// What the Datejust 36 is sold as: read from rolex.com on 2026-12-21, 114 references. Made from that table, not typed.
// A swatch is the mean colour of the dial on Rolex's own picture.
export const axes = [
  { id: 'material', name: 'Metal', choices: [
    {id: 'steel', name: 'Steel', phrase: 'Oystersteel'},
    {id: 'white', name: 'Steel, white gold', phrase: 'Oystersteel and white gold'},
    {id: 'yellow', name: 'Steel, yellow gold', phrase: 'Oystersteel and yellow gold'},
    {id: 'everose', name: 'Steel, Everose gold', phrase: 'Oystersteel and Everose gold'},
  ] },
  { id: 'bezel', name: 'Bezel', choices: [
    {id: 'smooth', name: 'Smooth'},
    {id: 'fluted', name: 'Fluted'},
  ] },
  { id: 'bracelet', name: 'Bracelet', choices: [
    {id: 'oyster', name: 'Oyster', phrase: 'Oyster bracelet'},
    {id: 'jubilee', name: 'Jubilee', phrase: 'Jubilee bracelet'},
  ] },
  { id: 'dial', name: 'Dial', choices: [
    {id: 'silver', name: 'Silver', swatch: '#d2cfc9', group: 'Bars'},
    {id: 'blue', name: 'Bright blue', swatch: '#204a6e', group: 'Bars'},
    {id: 'black', name: 'Bright black', swatch: '#303235', group: 'Bars'},
    {id: 'champagne', name: 'Champagne', swatch: '#d9b983', group: 'Bars'},
    {id: 'chocolate', name: 'Chocolate', swatch: '#805f4e', group: 'Bars'},
    {id: 'white-roman', name: 'White, Roman numerals', swatch: '#f0f1f1', group: 'Roman numerals'},
    {id: 'slate-roman', name: 'Slate, green Roman numerals', swatch: '#777777', group: 'Roman numerals'},
    {id: 'champagne-diamonds', name: 'Champagne, diamonds', swatch: '#d6b67f', group: 'Diamonds'},
  ] },
];
export const models = [
  {ref: '126233-0017', material: 'yellow', bezel: 'fluted', bracelet: 'jubilee', dial: 'champagne-diamonds'},
  {ref: '126233-0015', material: 'yellow', bezel: 'fluted', bracelet: 'jubilee', dial: 'champagne'},
  {ref: '126200-0002', material: 'steel', bezel: 'smooth', bracelet: 'oyster', dial: 'black'},
  {ref: '126200-0001', material: 'steel', bezel: 'smooth', bracelet: 'jubilee', dial: 'silver'},
  {ref: '126234-0015', material: 'white', bezel: 'fluted', bracelet: 'jubilee', dial: 'black'},
  {ref: '126234-0017', material: 'white', bezel: 'fluted', bracelet: 'jubilee', dial: 'blue'},
  {ref: '126231-0021', material: 'everose', bezel: 'fluted', bracelet: 'jubilee', dial: 'chocolate'},
  {ref: '126203-0002', material: 'yellow', bezel: 'smooth', bracelet: 'oyster', dial: 'white-roman'},
  {ref: '126234-0045', material: 'white', bezel: 'fluted', bracelet: 'jubilee', dial: 'slate-roman'},
];
