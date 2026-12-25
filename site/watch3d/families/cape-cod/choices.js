// What a Cape Cod can be had with, over all sizes: the picker's rows. A choice two sizes share must read the same in both, so the words
// stand here once and each size's models.js takes the ones it is sold with. Where each version was seen: research/watch3d/cape-cod.md.
const AXES = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'steel' },
    { id: 'two-tone', name: 'Steel and yellow gold', phrase: 'steel and yellow gold' },
    { id: 'gold', name: 'Yellow gold', phrase: 'yellow gold' },
    { id: 'titanium', name: 'Titanium', phrase: 'titanium' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'silver', name: 'Opaline silver', phrase: 'opaline silver dial', swatch: '#f1efeb' },
    { id: 'silver-gold', name: 'Opaline silver, gold numerals', phrase: 'opaline silver dial with gold numerals', swatch: '#eee7d2' },
    { id: 'lined', name: 'Lined silver', phrase: 'silver dial with fine lines', swatch: '#d2d2d2' },
    { id: 'glycine', name: 'Pink lacquer, chain', phrase: 'pink lacquered dial stamped with the anchor chain', swatch: '#c98d97' },
    { id: 'pearl-chain', name: 'White, mother-of-pearl chain', phrase: 'white dial with the anchor chain in mother-of-pearl', swatch: '#eceaea' },
    { id: 'waffle', name: 'Silver, automatic', phrase: 'silver dial with a checkered center, automatic', swatch: '#e6e5e2' },
    { id: 'sun-silver', name: 'Sunburst silver', phrase: 'sunburst silver dial', swatch: '#c4c4c4' },
    { id: 'sun-slate', name: 'Sunburst slate', phrase: 'sunburst slate dial', swatch: '#605c67' },
    { id: 'sun-etoupe', name: 'Sunburst taupe', phrase: 'sunburst taupe dial', swatch: '#947d6b' },
    { id: 'sun-red', name: 'Sunburst burgundy', phrase: 'sunburst burgundy dial', swatch: '#5f2c2c' },
    { id: 'sun-gold', name: 'Sunburst gold', phrase: 'sunburst gold dial', swatch: '#dcc393' },
    { id: 'anthracite', name: 'Black, automatic', phrase: 'black dial, automatic', swatch: '#38383a' },
  ] },
  { id: 'tour', name: 'Band', choices: [
    { id: 'double', name: 'Double tour strap', phrase: 'a strap that goes twice round the wrist' },
    { id: 'single', name: 'Single tour strap', phrase: 'a single tour strap' },
    { id: 'bracelet', name: 'Link bracelet', phrase: 'a link bracelet' },
  ] },
  { id: 'strap', name: 'Strap color', choices: [
    { id: 'orange', name: 'Orange Swift calfskin', swatch: '#ee6727' },
    { id: 'etoupe', name: 'Étoupe Swift calfskin', swatch: '#81776b' },
    { id: 'barenia', name: 'Natural Barenia calfskin', swatch: '#9c5c39' },
    { id: 'gold-epsom', name: 'Gold tan Epsom calfskin', swatch: '#a66a36' },
    { id: 'black', name: 'Black grained calfskin', swatch: '#1b1b1b' },
    { id: 'black-epsom', name: 'Black Epsom calfskin', swatch: '#272b30' },
    { id: 'black-barenia', name: 'Black Barenia calfskin', swatch: '#242926' },
    { id: 'navy', name: 'Navy Swift calfskin', swatch: '#212f4a' },
    { id: 'sakura', name: 'Rose Sakura calfskin', swatch: '#e4abad' },
    { id: 'glycine', name: 'Glycine Athena calfskin', swatch: '#c19a9b' },
    { id: 'gris-perle', name: 'Pearl gray calfskin', swatch: '#dcd8d3' },
    { id: 'slate', name: 'Slate Swift calfskin', swatch: '#615f66' },
    { id: 'rouge-h', name: 'Rouge H Swift calfskin', swatch: '#743f40' },
    { id: 'gold-goat', name: 'Gold goatskin', swatch: '#c9a876' },
    { id: 'green-alligator', name: 'Matte green alligator', swatch: '#1f4a43' },
    { id: 'havana-alligator', name: 'Matte havana alligator', swatch: '#5b3a28' },
    { id: 'navy-alligator', name: 'Matte abyss blue alligator', swatch: '#1b3252' },
    { id: 'black-alligator', name: 'Black alligator', swatch: '#1d1d1d' },
    { id: 'rubber-black', name: 'Black rubber', swatch: '#1d1d1f' },
    { id: 'rubber-blue', name: 'Abyss blue rubber', swatch: '#1f2f45' },
    { id: 'rubber-yellow', name: 'Naples yellow rubber', swatch: '#f0bf4c' },
    { id: 'rubber-orange', name: 'Orange rubber', swatch: '#ee5a2a' },
    { id: 'steel-links', name: 'Steel links', swatch: '#c9c9c9' },
    { id: 'two-tone-links', name: 'Steel and yellow gold links', swatch: '#dcc083' },
  ].map((c) => ({ ...c, phrase: c.name[0].toLowerCase() + c.name.slice(1) })) },
];

/** The picker's rows for one size: each axis with the choices its models are sold with, in the order above. */
export const axesOf = (models) => AXES.map((a) => ({ ...a, choices: a.choices.filter((c) => models.some((m) => m[a.id] === c.id)) }));
