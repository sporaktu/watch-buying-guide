// The Tudor Black Bay One 41 as it is sold: 12 versions, read from Tudor's own pages (Internet Archive copies, January to September
// 2026). Ref. 79680 is steel, 79683 steel and yellow gold. No strap is sold on either. The first row is the watch the page opens with.
// A swatch is the dial's mean colour on Tudor's front picture; the blue's is the middle blue of the model, which follows a photograph.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'steel' },
    { id: 'gold', name: 'Steel and yellow gold', phrase: 'steel and yellow gold' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'blue', name: 'Blue', swatch: '#364370' },
    { id: 'anthracite', name: 'Anthracite', swatch: '#2b2a27' },
    { id: 'light-champagne', name: 'Light champagne', swatch: '#b9b49c' },
    { id: 'black', name: 'Black', swatch: '#0d0e0e' },
    { id: 'silver', name: 'Silver', swatch: '#c2c2bf' },
    { id: 'champagne', name: 'Champagne', swatch: '#c19c58' },
  ] },
  { id: 'markers', name: 'Markers', choices: [
    { id: 'plain', name: 'Lume dots', phrase: 'lume dots' },
    { id: 'diamonds', name: 'Eight diamonds', phrase: 'eight diamonds' },
  ] },
];
export const models = [
  { ref: 'M79680-0002', metal: 'steel', dial: 'blue', markers: 'plain' },
  { ref: 'M79680-0001', metal: 'steel', dial: 'anthracite', markers: 'plain' },
  { ref: 'M79680-0003', metal: 'steel', dial: 'light-champagne', markers: 'plain' },
  { ref: 'M79680-0005', metal: 'steel', dial: 'blue', markers: 'diamonds' },
  { ref: 'M79680-0004', metal: 'steel', dial: 'anthracite', markers: 'diamonds' },
  { ref: 'M79680-0006', metal: 'steel', dial: 'light-champagne', markers: 'diamonds' },
  { ref: 'M79683-0001', metal: 'gold', dial: 'black', markers: 'plain' },
  { ref: 'M79683-0002', metal: 'gold', dial: 'silver', markers: 'plain' },
  { ref: 'M79683-0005', metal: 'gold', dial: 'champagne', markers: 'plain' },
  { ref: 'M79683-0006', metal: 'gold', dial: 'black', markers: 'diamonds' },
  { ref: 'M79683-0007', metal: 'gold', dial: 'silver', markers: 'diamonds' },
  { ref: 'M79683-0008', metal: 'gold', dial: 'champagne', markers: 'diamonds' },
];
