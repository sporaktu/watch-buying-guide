// What the thirteen versions differ in, apart from the band: the dials and bezel inserts, a row each, and the yellow gold. Steel is the
// kit's own, unchanged. Everything here is colour: every version has the same shapes and the same places of print.

/**
 * The paint that shows as the colour [r, g, b] on screen under the stage's daylight. The studio and its lamps give a matt face lying
 * as the dial does 1.55 times its paint (the turquoise dial, #61a4ac, shows 117 200 210), and the tone curve bends what is over 0.76.
 */
export function seen(rgb) {
  return '#' + rgb.map((v) => {
    let c = v / 255; c = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    if (c > 0.76) c = 0.0576 / (1 - c) + 0.52;
    c = Math.min(1, c / 1.55); c = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
    return Math.round(255 * c).toString(16).padStart(2, '0');
  }).join('');
}

// Lume and date: white on steel, cream on steel and gold ([R] 242 242 215 beside 232 232 232 on Tudor's fronts).
const WHITE = { lume: 0xf4f5f0, handLume: 0xc6cecb, paper: '#eceeed' }, CREAM = { lume: 0xf4f1d6, handLume: 0xcacab2, paper: '#efecc9' };
const INK = '#101214', PALE = '#eeeeea', GILT = '#dcb676', RED = '#9c1a22';
const DARK = { floor: '#1b1c1e', subPrint: PALE, subHand: 'steel', rim: 0.6 };

// dial: the plate's paint, and with `shade` the bright end of a sunray whose dark end that is; print: track, words; floor, subPrint, subHand
// ('steel', 'gold', 'black'), rim: the sub-dials, their print and hands, and how dark the step's shadow on their floor is; edge: the
// shadow on the date disc; insert: the bezel's; room, bold: see dial.js. All but the first row are [R] from Tudor's fronts (27.5 px a mm, medians).
export const DIALS = {
  turquoise: { dial: '#61a4ac', print: INK, red: RED, ...DARK, ...WHITE, edge: '24,40,48', insert: 'black' },   // set for -0024 by review photographs, which are deeper than Tudor's front
  black: { room: true, dial: seen([22, 22, 23]), print: PALE, red: '#b01c25', floor: seen([190, 190, 189]), subPrint: INK, subHand: 'black', rim: 0.3, ...WHITE, edge: '20,20,22', insert: 'black' },
  white: { room: true, bold: 0.022, dial: seen([238, 236, 232]), print: INK, red: RED, ...DARK, ...WHITE, edge: '40,40,40', insert: 'black' },
  pink: { room: true, bold: 0.022, dial: seen([205, 169, 186]), print: INK, red: RED, ...DARK, ...WHITE, edge: '48,32,40', insert: 'black' },
  blue: { room: true, dial: seen([15, 63, 97]), shade: seen([1, 42, 71]), print: PALE, red: '#b01c25', floor: seen([220, 220, 220]), subPrint: INK, subHand: 'steel', rim: 0.25, ...WHITE, edge: '14,32,48', insert: 'blue' },
  blackGold: { room: true, dial: seen([28, 28, 29]), print: GILT, red: '#b01c25', floor: seen([204, 164, 92]), subPrint: INK, subHand: 'black', rim: 0.3, ...CREAM, edge: '30,28,20', insert: 'black' },
  champagne: { room: true, bold: 0.022, dial: seen([236, 206, 138]), shade: seen([186, 154, 90]), print: INK, red: RED, ...DARK, subPrint: GILT, subHand: 'gold', ...CREAM, edge: '48,38,18', insert: 'black' },
};
export const dialOf = (m) => DIALS[m.metal === 'gold' && m.dial === 'black' ? 'blackGold' : m.dial];

// The insert's anodising and its print, screen colours before the light. Blue [R] 19 58 85 on Tudor's front.
export const INSERTS = { black: [13, 13, 14], blue: [8, 44, 70] };
export const INSERT_INK = { steel: [204, 207, 208], gold: [220, 184, 112] };

/** The yellow gold, made when a version first asks for it and then shared by its parts. */
export function makeExtras(M, keep) {
  let gold = null;
  const made = [];
  return {
    /** What is steel or rhodium on the steel watch, in yellow gold: { polished, polishedAO, satin, brushedAO, rhodium }. */
    gold: () => (gold ||= Promise.all([import('../../families/datejust/finish.js'), import('../../families/tudor/gold.js')]).then(([{ twin, golden }, { YELLOW }]) =>
      Object.fromEntries(['polished', 'polishedAO', 'satin', 'brushedAO', 'rhodium'].map((k) => { const m = golden(twin(M[k]), 'yellow', null, YELLOW); made.push(m); keep(m); return [k, m]; })))),
    dispose() { for (const m of made) m.dispose(); },
  };
}
