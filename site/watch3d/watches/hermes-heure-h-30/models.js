// The versions Hermès sells of the Heure H Medium, without the ones set with stones; the first is the default. Where each was found and how
// sure it is: research/watch3d/hermes-heure-h.md. A choice that two sizes share has the same id, name and phrase in both.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'steel' },
    { id: 'gold', name: 'Yellow gold plated', phrase: 'steel plated with yellow gold' },
  ] },
  { id: 'strap', name: 'Strap', choices: [
    { id: 'etoupe', name: 'Étoupe', swatch: '#927f70', phrase: 'étoupe leather strap' },
    { id: 'gold', name: 'Gold-brown', swatch: '#c27a42', phrase: 'gold-brown leather strap' },
    { id: 'ink', name: 'Green-black', swatch: '#343a38', phrase: 'green-black leather strap' },
    { id: 'etoupe-double', name: 'Étoupe, double tour', swatch: '#927f70', phrase: 'étoupe leather strap that goes twice round the wrist' },
  ] },
];

export const models = [
  { ref: 'W404223WW00', metal: 'steel', strap: 'etoupe' },
  { ref: 'W404229WW00', metal: 'steel', strap: 'gold' },
  { ref: 'W404230WW00', metal: 'steel', strap: 'ink' },
  { ref: 'W404389WW00', metal: 'gold', strap: 'etoupe' },
  { ref: 'W404391WW00', metal: 'gold', strap: 'gold' },
  { ref: 'W404392WW00', metal: 'gold', strap: 'ink' },
  { ref: 'WKB0083WK18218', metal: 'steel', strap: 'etoupe-double' },   // the maker's own strap for this size, sold apart from the watch
];
