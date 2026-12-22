// The two references of the Portugieser Automatic 42 with the silver dial (IWC calls it Silver Moon), read from IWC's press sheet of
// 9 April 2024 and its two press pictures. The case, dial, movement and clasp are the same; the hands, the appliques and the strap
// change together, so there is one thing to choose. metal and strap name rows of finish.js.
export const axes = [
  { id: 'hands', name: 'Hands and numerals', choices: [
    { id: 'blue', name: 'Blue, blue strap', phrase: 'blue hands and numerals, blue alligator strap', swatch: '#1f4480' },
    { id: 'gold', name: 'Gold, black strap', phrase: 'gold-plated hands and numerals, black alligator strap', swatch: '#e9b989' },
  ] },
];
export const models = [
  { ref: 'IW501702', hands: 'blue' },
  { ref: 'IW501701', hands: 'gold' },
];
