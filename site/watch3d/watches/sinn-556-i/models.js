// What the Sinn 556 is built as here: two references of one watch. Case, crystal, back, movement, bracelet and clasp are the
// same parts on both: Sinn shows one and the same picture of the side, and of the back, for the two, and their front pictures
// differ only inside the dial. What differs is in faces.js. The first is the one the watch opens with. No three.js: node reads this.
export const axes = [
  { id: 'version', name: 'Version', choices: [
    { id: 'i', name: '556 I', phrase: '556 I, gloss black dial with batons' },
    { id: 'a-rs', name: '556 A RS', phrase: '556 A RS, matte black dial with numerals and a red seconds hand' },
  ] },
];
export const models = [
  { ref: '556.010', version: 'i' },
  { ref: '556.0141', version: 'a-rs' },
];
