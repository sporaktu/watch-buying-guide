// The versions Hamilton sells of the 34 mm; the first is the one the watch opens on. Where each was found: research/watch3d/hamilton-cushion.md.
// A choice that the two sizes share has the same id, name and phrase in both. Hamilton fits one strap to each, so the strap is no choice.
export const axes = [
  { id: 'case', name: 'Case', choices: [
    { id: 'engraved', name: 'Engraved steel', phrase: 'engraved steel' },
    { id: 'steel', name: 'Steel', phrase: 'steel' },
    { id: 'pvd', name: 'Yellow PVD', phrase: 'steel with a yellow PVD coating' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'silver', name: 'Silver sunray', swatch: '#cfcac2', phrase: 'silver sunray dial' },
    { id: 'black', name: 'Black', swatch: '#131314', phrase: 'black dial' },
    { id: 'beige', name: 'Beige', swatch: '#e6e1d3', phrase: 'beige dial' },
  ] },
];

export const models = [
  { ref: 'H36149710', case: 'engraved', dial: 'silver', strap: 'black', number: 'H361490' },
  { ref: 'H36129730', case: 'steel', dial: 'black', strap: 'black', number: 'H361290' },
  { ref: 'H36139520', case: 'pvd', dial: 'beige', strap: 'brown', number: 'H361390' },
];
