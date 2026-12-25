// The dials: what each one is made of. No three.js here. Lengths and places are the size's own (dims.js).
//   ground, sheen   the color, and how it takes the light: 'opaline' matt, 'sunburst' from the hub, 'satin' brushed from 12 to 6
//   numerals        'all': twelve, less the one the date stands on; 'four': 12 3 6 9; 'none'
//   raised          polished shapes standing on the dial; otherwise brushed metal in a thin line of ink
//   metal, hands    of the numerals and the hands: 'steel' or 'gold'; print: the words
export const FACES = {
  // "opaline silvered dial" [M]: a fine matt silver, nearly white; numerals of brushed gray metal in a thin dark line [R]
  silver: { ground: 0xf1efeb, sheen: 'opaline', numerals: 'all', ink: 0x16181b, fill: 0xa9abad, print: 0x16181b, metal: 'steel', hands: 'steel' },
  'silver-gold': { ground: 0xf1efeb, sheen: 'opaline', numerals: 'all', raised: true, print: 0x16181b, metal: 'gold', hands: 'gold' },
  lined: { ground: 0xcfcfcf, sheen: 'opaline', numerals: 'four', raised: true, print: 0x16181b, metal: 'steel', hands: 'steel', lines: true },
  waffle: { ground: 0xf3f2f0, sheen: 'opaline', numerals: 'all', raised: true, print: 0x16181b, metal: 'steel', hands: 'steel', waffle: true, automatic: true },
  'sun-silver': { ground: 0xc4c4c4, sheen: 'sunburst', numerals: 'four', raised: true, print: 0x202224, metal: 'steel', hands: 'steel' },
  'sun-slate': { ground: 0x605c67, sheen: 'sunburst', numerals: 'none', print: 0xf2f0ec, metal: 'steel', hands: 'steel' },
  'sun-etoupe': { ground: 0x947d6b, sheen: 'sunburst', numerals: 'none', print: 0xf2f0ec, metal: 'steel', hands: 'steel' },
  'sun-red': { ground: 0x5f2c2c, sheen: 'sunburst', numerals: 'none', print: 0xd9b877, metal: 'gold', hands: 'gold' },
  'sun-gold': { ground: 0xdcc393, sheen: 'sunburst', numerals: 'four', raised: true, print: 0x202224, metal: 'gold', hands: 'gold' },
  anthracite: { ground: 0x3a3a3c, sheen: 'satin', numerals: 'all', raised: true, print: 0xd9d9d6, metal: 'steel', hands: 'steel', filled: true, automatic: true },
};
export const faceOf = (name) => FACES[name] || FACES.silver;
