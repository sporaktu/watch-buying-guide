// The versions Hermès sells of the Heure H Small, without the ones set with stones; the first is the default. Where each was found and how
// sure it is: research/watch3d/hermes-heure-h.md. A choice that two sizes share has the same id, name and phrase in both.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'steel' },
    { id: 'gold', name: 'Yellow gold plated', phrase: 'steel plated with yellow gold' },
  ] },
  { id: 'strap', name: 'Strap', choices: [
    { id: 'etoupe', name: 'Étoupe', swatch: '#928279', phrase: 'étoupe leather strap' },
    { id: 'gold', name: 'Gold-brown', swatch: '#c27a42', phrase: 'gold-brown leather strap' },
    { id: 'black', name: 'Black', swatch: '#262426', phrase: 'black leather strap' },
    { id: 'etoupe-double', name: 'Étoupe, double tour', swatch: '#928279', phrase: 'étoupe leather strap that goes twice round the wrist' },
    { id: 'bracelet', name: 'Steel bracelet', swatch: '#c9ccd0', phrase: 'steel bracelet' },
  ] },
];

export const models = [
  { ref: 'W403486WW00', metal: 'steel', strap: 'etoupe' },
  { ref: 'W404215WW00', metal: 'steel', strap: 'gold' },
  { ref: 'W404216WW00', metal: 'steel', strap: 'black' },
  { ref: 'W403484WW00', metal: 'gold', strap: 'etoupe' },
  { ref: 'W404380WW00', metal: 'gold', strap: 'gold' },
  { ref: 'W404381WW00', metal: 'gold', strap: 'black' },
  { ref: 'WKB0045WK18107', metal: 'steel', strap: 'etoupe-double' },   // the maker's own strap for this size, sold apart from the watch
  { ref: 'W407845WW00', metal: 'steel', strap: 'bracelet' },
];
