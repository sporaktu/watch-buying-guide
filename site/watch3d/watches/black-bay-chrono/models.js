// The Tudor Black Bay Chrono 41 as it is sold: 13 versions, read from Tudor's own pages (Internet Archive copies, 2026). Ref. 79360 is
// steel, 79363 steel and yellow gold. The first row is the watch the page opens with. The yellow 39 mm (79310N) and the 42 mm Carbon 26
// (79377KN) are other watches. A swatch is the dial's middle colour on Tudor's front picture; the first one's is the model's own.
export const axes = [
  { id: 'metal', name: 'Metal', choices: [
    { id: 'steel', name: 'Steel', phrase: 'steel' },
    { id: 'gold', name: 'Steel and yellow gold', phrase: 'steel and yellow gold' },
  ] },
  { id: 'dial', name: 'Dial', choices: [
    { id: 'turquoise', name: 'Flamingo Blue', phrase: 'Flamingo Blue dial', swatch: '#75c8d2' },
    { id: 'black', name: 'Black', swatch: '#17171a' },
    { id: 'white', name: 'White', swatch: '#eeece6' },
    { id: 'pink', name: 'Pink', swatch: '#cca9b9' },
    { id: 'blue', name: 'Blue, Boutique Edition', phrase: 'blue dial and bezel (sold only in Tudor boutiques)', swatch: '#07395a' },
    { id: 'champagne', name: 'Champagne', swatch: '#cfad67' },
  ] },
  { id: 'band', name: 'Bracelet or strap', choices: [
    { id: 'five', name: 'Five-link steel bracelet', phrase: 'five-link steel bracelet' },
    { id: 'rivet', name: 'Three-link riveted bracelet', phrase: 'three-link riveted bracelet' },
    { id: 'bund', name: 'Brown leather strap on a pad', phrase: 'brown leather strap on a pad' },
    { id: 'fabric', name: 'Black fabric strap', phrase: 'black fabric strap' },
  ] },
];
export const models = [
  { ref: 'M79360N-0024', metal: 'steel', dial: 'turquoise', band: 'five' },
  { ref: 'M79360N-0011', metal: 'steel', dial: 'black', band: 'rivet' },
  { ref: 'M79360N-0012', metal: 'steel', dial: 'white', band: 'rivet' },
  { ref: 'M79360N-0013', metal: 'steel', dial: 'black', band: 'five' },
  { ref: 'M79360N-0014', metal: 'steel', dial: 'white', band: 'five' },
  { ref: 'M79360N-0019', metal: 'steel', dial: 'pink', band: 'five' },
  { ref: 'M79360B-0002', metal: 'steel', dial: 'blue', band: 'five' },
  { ref: 'M79363N-0001', metal: 'gold', dial: 'black', band: 'rivet' },
  { ref: 'M79363N-0002', metal: 'gold', dial: 'black', band: 'bund' },
  { ref: 'M79363N-0003', metal: 'gold', dial: 'black', band: 'fabric' },
  { ref: 'M79363N-0007', metal: 'gold', dial: 'champagne', band: 'rivet' },
  { ref: 'M79363N-0008', metal: 'gold', dial: 'champagne', band: 'bund' },
  { ref: 'M79363N-0006', metal: 'gold', dial: 'champagne', band: 'fabric' },
];
