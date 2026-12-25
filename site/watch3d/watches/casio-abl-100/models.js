// The ABL-100s sold on a metal bracelet. The first is the one the watch opens with. What differs inside each part is in looks.js.
// No three.js: node reads this.
export const axes = [
  { id: 'version', name: 'Version', choices: [
    { id: 'gold', name: 'Gold', swatch: '#d3ae6b', phrase: 'gold case, front and bracelet' },
    { id: 'black-blue', name: 'Black with a blue ring', swatch: '#12386b', phrase: 'chrome case, black front with a blue ring, steel bracelet' },
    { id: 'black-dark', name: 'Black, dark display', swatch: '#26282b', phrase: 'chrome case, black front, light digits on a dark display, steel bracelet' },
    { id: 'navy', name: 'Navy', swatch: '#0c203b', phrase: 'chrome case, navy front, steel bracelet' },
    { id: 'silver', name: 'Silver-gray', swatch: '#bfc0c3', phrase: 'chrome case, silver-gray front, steel bracelet' },
    { id: 'gunmetal', name: 'Gunmetal, black bracelet', swatch: '#55555b', phrase: 'gunmetal case, black front, light digits on a dark display, black bracelet' },
  ] },
];
export const models = [
  { ref: 'ABL-100WEG-9A', version: 'gold' },
  { ref: 'ABL-100WE-1A', version: 'black-blue' },
  { ref: 'ABL-100WE-1B', version: 'black-dark' },
  { ref: 'ABL-100WE-2A', version: 'navy' },
  { ref: 'ABL-100WE-7A', version: 'silver' },
  { ref: 'ABL-100WEGG-1B', version: 'gunmetal' },
];
