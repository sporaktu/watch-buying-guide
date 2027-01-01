// The versions Hamilton sells of the 30 mm; the first is the one the watch opens on. Where each was found: research/watch3d/hamilton-cushion.md.
// A choice that the two sizes share has the same id, name and phrase in both. Hamilton fits one strap to each, so the strap is no choice.
export const axes = [
  { id: 'case', name: 'Case', choices: [
    { id: 'steel', name: 'Steel', phrase: 'steel' },
    { id: 'pvd', name: 'Yellow PVD', phrase: 'steel with a yellow PVD coating' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'beige', name: 'Beige', swatch: '#e6e1d3', phrase: 'beige dial' },
    { id: 'roman', name: 'White, Roman numerals', swatch: '#f4f3f1', phrase: 'white dial with Roman numerals' },
  ] },
];

export const models = [
  { ref: 'H36109720', case: 'steel', dial: 'beige', strap: 'black', number: 'H361090' },
  { ref: 'H36109710', case: 'steel', dial: 'roman', strap: 'black', number: 'H361090' },
  { ref: 'H36119520', case: 'pvd', dial: 'beige', strap: 'brown', number: 'H361190' },
];
