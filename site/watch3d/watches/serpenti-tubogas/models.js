// The Serpenti Tubogas in every version Bulgari sells without diamonds, the first is the default. Where each was found and how
// sure it is: research/watch3d/serpenti-tubogas.md. The others the maker lists have diamonds on the bezel, dial or bracelet.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'steel' },
    { id: 'rose', name: 'Steel and rose gold', phrase: 'steel and rose gold' },
  ] },
  { id: 'coil', name: 'Bracelet', choices: [
    { id: 'single', name: 'Single spiral', phrase: 'single spiral bracelet' },
    { id: 'double', name: 'Double spiral', phrase: 'double spiral bracelet' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'silver', name: 'Silver', swatch: '#cfd0d1', phrase: 'silver opaline dial' },
    { id: 'black', name: 'Black', swatch: '#17181b', phrase: 'black opaline dial' },
    { id: 'white', name: 'White', swatch: '#e9e9e8', phrase: 'white opaline dial' },
  ] },
];

export const models = [
  { ref: '101817', metal: 'steel', coil: 'single', dial: 'silver' },
  { ref: '102824', metal: 'steel', coil: 'single', dial: 'black' },
  { ref: '101911', metal: 'steel', coil: 'double', dial: 'silver' },
  { ref: '102123', metal: 'rose', coil: 'single', dial: 'black' },
  { ref: '103708', metal: 'rose', coil: 'single', dial: 'white' },
];
