// What can be chosen for the arm of the wrist view: which arm, the tone of its skin, the wedding band and what it wears. Numbers only (wrist.js
// uses them). To add one, add an entry; the swatches, the address (?arm=, ?skin=, ?ring=, ?shirt=, ?sleeve=) and what is remembered follow from it.

/** The arms, by the word the address has for each: the size of wrist it opens at, and its smallest and largest, millimetres round.
 *  kept: where its size is remembered. file: what it needs beyond wrist-arm.js, fetched when it is first chosen. */
export const ARMS = {
  m: { name: 'Masculine', home: 193, least: 130, most: 230, kept: 'wbm-wrist-mm' },
  f: { name: 'Feminine', home: 150, least: 125, most: 200, kept: 'wbm-wrist-mm-f', file: './wrist-woman.js' },
};

//
// Colours are linear. The first tone is the owner's own and has no numbers: its colours are the ones written in the skin's
// shader, which runs for it untouched. The others are evenly spaced in lightness from it (CIE L* 85, then 74, 63, 52, 41
// and 30), redder in the middle than at either end, as skin is.
//   base    the skin; palm: the palm side of the hand, which keeps far less pigment
//   flush   what the pink places (knuckles, fingertips, blotches) do to it: red on pale skin, darker and browner on deep
//   vein, freckle    how much of each still shows through the pigment
//   bed     under the nails; hair: the hairs, and gleam: how much they shine
export const TONES = [
  { name: 'Very pale', swatch: '#f6ccb6' },
  { name: 'Fair', swatch: '#d5ae99', base: [0.664, 0.424, 0.319], palm: [0.788, 0.494, 0.399], flush: [0.97, 0.75, 0.735], vein: 0.8, freckle: 1, bed: [0.79, 0.565, 0.49], hair: [0.2, 0.11, 0.06], gleam: 0.8 },
  { name: 'Medium', swatch: '#b6917b', base: [0.470, 0.282, 0.198], palm: [0.697, 0.413, 0.324], flush: [0.92, 0.74, 0.71], vein: 0.58, freckle: 0.7, bed: [0.69, 0.45, 0.36], hair: [0.11, 0.06, 0.035], gleam: 0.6 },
  { name: 'Tan', swatch: '#987560', base: [0.315, 0.176, 0.116], palm: [0.606, 0.344, 0.263], flush: [0.86, 0.72, 0.68], vein: 0.4, freckle: 0.45, bed: [0.59, 0.35, 0.265], hair: [0.05, 0.03, 0.02], gleam: 0.4 },
  { name: 'Brown', swatch: '#775b4b', base: [0.186, 0.104, 0.070], palm: [0.508, 0.285, 0.220], flush: [0.79, 0.70, 0.67], vein: 0.24, freckle: 0.25, bed: [0.49, 0.275, 0.205], hair: [0.022, 0.014, 0.01], gleam: 0.25 },
  { name: 'Deep brown', swatch: '#56423a', base: [0.093, 0.055, 0.042], palm: [0.396, 0.227, 0.179], flush: [0.75, 0.69, 0.67], vein: 0.12, freckle: 0.12, bed: [0.39, 0.215, 0.16], hair: [0.012, 0.009, 0.007], gleam: 0.18 },
];

/** The wedding bands, by the word the address has for each. swatch: null is no band. */
export const BANDS = {
  gold: { name: 'Yellow gold', swatch: '#e3b04b', color: 0xf8cf8a, roughness: 0.14 },
  white: { name: 'White gold', swatch: '#c9cbcd', color: 0xe3e2de, roughness: 0.14 },
  rose: { name: 'Rose gold', swatch: '#d99a80', color: 0xf0b49a, roughness: 0.14 },
  black: { name: 'Black', swatch: '#26272a', color: 0x3b3b3f, roughness: 0.2 },
  none: { name: 'None', swatch: null },
};
/** What the arm wears, by the word the address has for each, from casual to formal: the sleeves it comes with, the usual one first.
 *  How each is cut and what it is made of is in wrist-cloth.js and wrist-shirt.js, fetched when one is worn. */
export const SHIRTS = {
  none: { name: 'Bare arm', sleeves: [], swatch: null },
  tee: { name: 'T-shirt', sleeves: ['short', 'long'], swatch: '#a9aaae' },
  polo: { name: 'Polo', sleeves: ['short', 'long'], swatch: '#24513f' },
  oxford: { name: 'Oxford shirt', sleeves: ['long', 'short'], swatch: '#a9c0dd' },
  dress: { name: 'Dress shirt', sleeves: ['long'], swatch: '#f2f2f1' },
  suit: { name: 'Suit jacket', sleeves: ['long'], swatch: '#272f47' },
};
export const FIRST = { arm: 'm', skin: 1, ring: 'gold', shirt: 'tee', sleeve: 'short', usual: true };

/** The choices in `asked`, or `now`'s where it has none that is offered. A tone goes by its place in the list, from 1. */
export function lookOf(asked, now = FIRST) {
  const a = asked || {}, n = Number(a.skin), has = (list, k) => Object.prototype.hasOwnProperty.call(list, k);
  const shirt = has(SHIRTS, a.shirt) ? a.shirt : now.shirt, S = SHIRTS[shirt].sleeves;       // another shirt comes with its usual sleeve, and so does ?sleeve= with any other word
  const sleeve = S.includes(a.sleeve) ? a.sleeve : a.sleeve || shirt !== now.shirt || !S.includes(now.sleeve) ? S[0] || now.sleeve : now.sleeve;
  return { shirt, sleeve, usual: !S.length || sleeve === S[0], arm: has(ARMS, a.arm) ? a.arm : now.arm, skin: Number.isInteger(n) && n >= 1 && n <= TONES.length ? n : now.skin, ring: has(BANDS, a.ring) ? a.ring : now.ring };
}
