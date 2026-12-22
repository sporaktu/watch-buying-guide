// The versions Tudor sells of the Royal 36 mm, the first is the default. Where each was found and how sure it is: research/watch3d/tudor-royal.md.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'steel' },
  ] },
  { id: 'bezel', name: 'Bezel', choices: [
    { id: 'notched', name: 'Notched' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'silver-roman', name: 'Silver', group: 'Roman numerals', swatch: '#cfcdc9', phrase: 'silver dial with Roman numerals' },
  ] },
];

export const models = [
  { ref: 'M2836C1A0-0104', metal: 'steel', bezel: 'notched', dial: 'silver-roman' },
];
