// The versions Hermès sells of the Heure H Mini, without the ones set with stones; the first is the default. Where each was found and how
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
    { id: 'black-double', name: 'Black, double tour', swatch: '#262426', phrase: 'black leather strap that goes twice round the wrist' },
    { id: 'bracelet', name: 'Steel bracelet', swatch: '#c9ccd0', phrase: 'steel bracelet' },
  ] },
];

export const models = [
  { ref: 'W403480WW00', metal: 'steel', strap: 'etoupe' },
  { ref: 'W403477WW00', metal: 'gold', strap: 'etoupe' },
  { ref: 'W404370WW00', metal: 'gold', strap: 'gold' },
  { ref: 'W404371WW00', metal: 'gold', strap: 'black' },
  { ref: 'W407842WW00', metal: 'steel', strap: 'bracelet' },
  { ref: 'WKB0133WK89300', metal: 'steel', strap: 'black-double' },   // the maker's own strap for this size, sold apart from the watch
];
