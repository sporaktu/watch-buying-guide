// What the Oyster Perpetual 36 is sold as: the eleven references of Rolex's own list for 2026. A swatch is the ground of the dial on
// Rolex's own picture.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'Oystersteel' },
    { id: 'steel-yellow', name: 'Steel, yellow gold', phrase: 'Oystersteel and yellow gold' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'green-matt', name: 'Green', swatch: '#005f33' },
    { id: 'black', name: 'Black', swatch: '#1a1b1c' },
    { id: 'blue', name: 'Blue', swatch: '#004b6b' },
    { id: 'silver', name: 'Silver', swatch: '#d2d0c9' },
    { id: 'pistachio', name: 'Pistachio', swatch: '#a3b68d' },
    { id: 'beige', name: 'Beige', swatch: '#dec58f' },
    { id: 'lavender', name: 'Lavender', swatch: '#b0b9de' },
    { id: 'candy-pink', name: 'Candy pink', swatch: '#ecd3e0' },
    { id: 'turquoise', name: 'Turquoise blue', swatch: '#9cd5dd' },
    { id: 'mosaic', name: 'Multicoloured letters', swatch: '#c98a4b', phrase: 'multicoloured dial of the letters of ROLEX' },
    { id: 'slate', name: 'Slate, 100 years', swatch: '#6f6f6f', phrase: 'slate dial with green lettering' },
  ] },
];

export const models = [
  { ref: '126000-0014', metal: 'steel', dial: 'black' },
  { ref: '126000-0005', metal: 'steel', dial: 'green-matt' },
  { ref: '126000-0015', metal: 'steel', dial: 'blue' },
  { ref: '126000-0001', metal: 'steel', dial: 'silver' },
  { ref: '126000-0011', metal: 'steel', dial: 'pistachio' },
  { ref: '126000-0012', metal: 'steel', dial: 'beige' },
  { ref: '126000-0013', metal: 'steel', dial: 'lavender' },
  { ref: '126000-0008', metal: 'steel', dial: 'candy-pink' },
  { ref: '126000-0006', metal: 'steel', dial: 'turquoise' },
  { ref: '126000-0016', metal: 'steel', dial: 'mosaic' },
  { ref: '126003-0001', metal: 'steel-yellow', dial: 'slate' },
];
