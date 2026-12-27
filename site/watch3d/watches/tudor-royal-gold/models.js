// The versions Tudor sells of the Royal 40 mm, the first is the default. Where each was found and how sure it is: research/watch3d/tudor-royal.md.
// A choice that two sizes share has the same id, name, group and phrase in both.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'gold', name: 'Steel and yellow gold', phrase: 'steel and yellow gold' },
    { id: 'steel', name: 'Steel', phrase: 'steel' },
  ] },
  { id: 'bezel', name: 'Bezel', choices: [
    { id: 'notched', name: 'Notched' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'champagne-sticks', name: 'Champagne', group: 'Batons', swatch: '#c1994f', phrase: 'champagne dial with batons' },
    { id: 'black-sticks', name: 'Black', group: 'Batons', swatch: '#1c1b1a', phrase: 'black dial with batons' },
    { id: 'silver-sticks', name: 'Silver', group: 'Batons', swatch: '#cfcdc9', phrase: 'silver dial with batons' },
    { id: 'blue-roman', name: 'Blue', group: 'Roman numerals', swatch: '#1c4166', phrase: 'blue dial with Roman numerals' },
    { id: 'green-roman', name: 'Green', group: 'Roman numerals', swatch: '#2b3b08', phrase: 'green dial with Roman numerals' },
    { id: 'brown-roman', name: 'Chocolate brown', group: 'Roman numerals', swatch: '#573d33', phrase: 'chocolate brown dial with Roman numerals' },
  ] },
];

export const models = [
  { ref: 'M2840D1A3-0002', metal: 'gold', bezel: 'notched', dial: 'champagne-sticks' },
  { ref: 'M2840D1A3-0001', metal: 'gold', bezel: 'notched', dial: 'brown-roman' },
  { ref: 'M2840D1A0-0001', metal: 'steel', bezel: 'notched', dial: 'black-sticks' },
  { ref: 'M2840D1A0-0002', metal: 'steel', bezel: 'notched', dial: 'blue-roman' },
  { ref: 'M2840D1A0-0003', metal: 'steel', bezel: 'notched', dial: 'green-roman' },
  { ref: 'M2840D1A0-0004', metal: 'steel', bezel: 'notched', dial: 'silver-sticks' },
];

// Made up (docs/watch3d-reimagined.md): two of Tudor's as they would look after a plater had covered them in 20 microns of yellow gold, the steel
// watch with the silver dial and the steel and gold one with the champagne dial (no steel one has it). The dial, the hands and the discs
// stay as they are: a plater takes them out first.
const plated = (of, start, karat, ref, metal) => ({ ...models.find((m) => m.ref === of), ref: `reimagined-${ref}`, of, brand: 'Tudor', metal, idea: `${start}, plated in 20 microns of ${karat} yellow gold` });
const SILVER = ['M2840D1A0-0004', 'Steel Royal 40, silver dial'], CHAMPAGNE = ['M2840D1A3-0002', 'Royal 40, champagne dial'];
export const reimagined = [
  plated(...SILVER, '18 kt', 'plated-18k', 'plated-18k'), plated(...SILVER, '24 kt', 'plated-24k', 'plated-24k'),
  plated(...CHAMPAGNE, '18 kt', 'plated-18k-champagne', 'plated-18k'), plated(...CHAMPAGNE, '24 kt', 'plated-24k-champagne', 'plated-24k'),
];
