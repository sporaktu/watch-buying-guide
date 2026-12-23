// What the Oyster Perpetual 41 is sold as: the ten references of Rolex's own list for 2026, and first the green one the watch was built
// as, which Rolex dropped in 2025. body: which of the 41's two cases a version has (dims.js, dims-134300.js). A swatch is the ground
// of the dial on Rolex's own picture.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'Oystersteel' },
    { id: 'steel-yellow', name: 'Steel, yellow gold', phrase: 'Oystersteel and yellow gold' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'green', name: 'Gloss green, discontinued', swatch: '#00683b', phrase: 'gloss green dial, discontinued' },
    { id: 'green-matt', name: 'Green', swatch: '#005f33' },
    { id: 'black', name: 'Black', swatch: '#1a1b1c' },
    { id: 'blue', name: 'Blue', swatch: '#004b6b' },
    { id: 'silver', name: 'Silver', swatch: '#d2d0c9' },
    { id: 'pistachio', name: 'Pistachio', swatch: '#a3b68d' },
    { id: 'beige', name: 'Beige', swatch: '#dec58f' },
    { id: 'lavender', name: 'Lavender', swatch: '#b0b9de' },
    { id: 'candy-pink', name: 'Candy pink', swatch: '#ecd3e0' },
    { id: 'mosaic', name: 'Multicoloured letters', swatch: '#c98a4b', phrase: 'multicoloured dial of the letters of ROLEX' },
    { id: 'slate', name: 'Slate, 100 years', swatch: '#6f6f6f', phrase: 'slate dial with green lettering' },
  ] },
];

export const models = [
  { ref: '124300-0005', metal: 'steel', dial: 'green', body: '124300', gone: true },
  { ref: '134300-0004', metal: 'steel', dial: 'green-matt', body: '134300' },
  { ref: '134300-0008', metal: 'steel', dial: 'black', body: '134300' },
  { ref: '134300-0009', metal: 'steel', dial: 'blue', body: '134300' },
  { ref: '134300-0001', metal: 'steel', dial: 'silver', body: '134300' },
  { ref: '134300-0006', metal: 'steel', dial: 'pistachio', body: '134300' },
  { ref: '134300-0007', metal: 'steel', dial: 'beige', body: '134300' },
  { ref: '134300-0012', metal: 'steel', dial: 'lavender', body: '134300' },
  { ref: '134300-0013', metal: 'steel', dial: 'candy-pink', body: '134300' },
  { ref: '134300-0010', metal: 'steel', dial: 'mosaic', body: '134300' },
  { ref: '134303-0001', metal: 'steel-yellow', dial: 'slate', body: '134300' },
];
