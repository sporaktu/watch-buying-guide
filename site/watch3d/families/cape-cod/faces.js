// The dials: what each one is made of. No three.js here. Lengths and places are the size's own (dims.js).
export const FACES = {
  // "opaline silvered dial" [M]: a fine matt silver, nearly white; twelve numerals of brushed grey metal in a thin dark line [R]
  silver: { ground: 0xf1efeb, sheen: 'opaline', numerals: 'all', ink: 0x16181b, fill: 0xa9abad },
};
export const faceOf = (name) => FACES[name] || FACES.silver;
