// The versions Hermès sells of the Heure H Large, without the ones set with stones; the first is the default. Where each was found and how
// sure it is: research/watch3d/hermes-heure-h.md. A choice that two sizes share has the same id, name and phrase in both.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'steel' },
    { id: 'gold', name: 'Yellow gold plated', phrase: 'steel plated with yellow gold' },
  ] },
  { id: 'strap', name: 'Strap', choices: [
    { id: 'gold', name: 'Gold-brown', swatch: '#c27a42', phrase: 'gold-brown leather strap' },
    { id: 'black', name: 'Black', swatch: '#262426', phrase: 'black leather strap' },
    { id: 'natural', name: 'Natural', swatch: '#b87443', phrase: 'natural leather strap' },
  ] },
];

export const models = [
  { ref: 'W404257WW00', metal: 'steel', strap: 'natural' },
  { ref: 'W404255WW00', metal: 'steel', strap: 'gold' },
  { ref: 'W404256WW00', metal: 'steel', strap: 'black' },
  { ref: 'W404411WW00', metal: 'gold', strap: 'gold' },
  { ref: 'W404412WW00', metal: 'gold', strap: 'black' },
];
