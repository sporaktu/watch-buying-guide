// The versions Tudor sells of the Royal 30 mm, the first is the default. Where each was found and how sure it is: research/watch3d/tudor-royal.md.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'steel' },
  ] },
  { id: 'bezel', name: 'Bezel', choices: [
    { id: 'notched', name: 'Notched' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'silver-sticks', name: 'Silver', group: 'Bars', swatch: '#cfcdc9', phrase: 'silver dial with bars' },
  ] },
];

export const models = [
  { ref: 'M2830A1A0-0002', metal: 'steel', bezel: 'notched', dial: 'silver-sticks' },
];
