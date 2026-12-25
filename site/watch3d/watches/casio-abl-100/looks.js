// What each version wears. metal: the plated resin of the case (finish.js, F.metals). band: the bracelet's metal. slider: the clasp's own steel.
// plate: the printed plate: its ground and how it takes the light ('gloss' or 'grain'), the colour of each thing on it, ring null for none.
// lcd: 'light' is dark figures on grey, 'dark' the other way round.
// Every colour is what Casio's own pictures show, sampled at the same places in all six [R] (research/watch3d/casio-abl-100.md); the
// WE-2A's and WE-7A's by way of Notebookcheck and the WEGG-1B's of Jebsen. Very thin print is read a little stronger than it is seen there.
const GREY = { rings: '#7d8f9b', mark: '#a9bcc9', dots: '#8596a0' };
export const LOOKS = {
  'ABL-100WEG-9A': { metal: 'gold', band: 'gold', slider: 'steel', lcd: 'light',
    plate: { ground: '#bd9d6a', finish: 'grain', ring: null, line: '#17100a', casio: '#0d0806', step: '#0d0806', illuminator: '#5a2630', dots: '#713e44', words: '#140d0c', water: '#5a2630', rule: '#17100a', bluetooth: '#0d0806' } },
  'ABL-100WE-1A': { metal: 'chrome', band: 'steel', slider: 'steel', lcd: 'light',
    plate: { ground: '#060912', finish: 'gloss', ring: '#02579a', line: '#f2f5f6', casio: '#f7f8f8', step: '#e9c384', illuminator: '#0b6ab0', dots: '#c4545b', words: '#f4f6f6', water: '#d2525a', rule: '#c6ced0', bluetooth: '#e9c384' } },
  'ABL-100WE-1B': { metal: 'chrome', band: 'steel', slider: 'steel', lcd: 'dark',
    plate: { ground: '#030306', finish: 'gloss', ring: GREY.rings, line: '#f0f3f4', casio: '#f4f6f6', step: '#e6c48c', illuminator: GREY.mark, dots: GREY.dots, words: '#f4f6f6', water: GREY.mark, rule: GREY.mark, bluetooth: '#e6c48c' } },
  'ABL-100WE-2A': { metal: 'chrome', band: 'steel', slider: 'steel', lcd: 'light',
    plate: { ground: '#0b2242', finish: 'gloss', ring: '#6f7478', line: '#e4e6ec', casio: '#e8ebef', step: '#e3e7ec', illuminator: '#8b9098', dots: '#888787', words: '#e3e7ec', water: '#8b9098', rule: '#b6b4bb', bluetooth: '#e3e7ec' } },
  'ABL-100WE-7A': { metal: 'chrome', band: 'steel', slider: 'steel', lcd: 'light',
    plate: { ground: '#bfc0c3', finish: 'grain', ring: '#8d8d90', line: '#1a191c', casio: '#111013', step: '#111013', illuminator: '#5a5b5e', dots: '#6f6e71', words: '#1b1a1d', water: '#5a5b5e', rule: '#1a191c', bluetooth: '#111013' } },
  'ABL-100WEGG-1B': { metal: 'gunmetal', band: 'black', slider: 'black', lcd: 'dark',
    plate: { ground: '#030306', finish: 'gloss', ring: '#8897a2', line: '#e4e8ea', casio: '#dfe4e6', step: '#d9dee0', illuminator: '#9eb1bc', dots: '#8f9fa9', words: '#dde1e3', water: '#a9bbc6', rule: '#a1b2bd', bluetooth: '#dce1e3' } },
};
