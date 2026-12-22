// What can be chosen for the arm of the wrist view: the tone of its skin and the wedding band. Numbers only (wrist.js uses
// them). To add one, add an entry; the swatches, the address (?skin=, ?ring=) and what is remembered follow from it.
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
  { name: 'Fair', swatch: '#daac91', base: [0.704, 0.415, 0.283], palm: [0.794, 0.472, 0.353], flush: [0.97, 0.75, 0.735], vein: 0.8, freckle: 1, bed: [0.79, 0.565, 0.49], hair: [0.2, 0.11, 0.06], gleam: 0.8 },
  { name: 'Medium', swatch: '#bf8e6f', base: [0.521, 0.271, 0.158], palm: [0.675, 0.363, 0.255], flush: [0.92, 0.74, 0.71], vein: 0.58, freckle: 0.7, bed: [0.69, 0.45, 0.36], hair: [0.11, 0.06, 0.035], gleam: 0.6 },
  { name: 'Tan', swatch: '#a17252', base: [0.358, 0.167, 0.084], palm: [0.555, 0.275, 0.183], flush: [0.86, 0.72, 0.68], vein: 0.4, freckle: 0.45, bed: [0.59, 0.35, 0.265], hair: [0.05, 0.03, 0.02], gleam: 0.4 },
  { name: 'Brown', swatch: '#805740', base: [0.217, 0.096, 0.051], palm: [0.431, 0.207, 0.135], flush: [0.79, 0.70, 0.67], vein: 0.24, freckle: 0.25, bed: [0.49, 0.275, 0.205], hair: [0.022, 0.014, 0.01], gleam: 0.25 },
  { name: 'Deep brown', swatch: '#5d4031', base: [0.109, 0.052, 0.031], palm: [0.317, 0.153, 0.104], flush: [0.75, 0.69, 0.67], vein: 0.12, freckle: 0.12, bed: [0.39, 0.215, 0.16], hair: [0.012, 0.009, 0.007], gleam: 0.18 },
];

/** The wedding bands, by the word the address has for each. swatch: null is no band. */
export const BANDS = {
  gold: { name: 'Yellow gold', swatch: '#e3b04b', color: 0xf8cf8a, roughness: 0.14 },
  white: { name: 'White gold', swatch: '#c9cbcd', color: 0xe3e2de, roughness: 0.14 },
  rose: { name: 'Rose gold', swatch: '#d99a80', color: 0xf0b49a, roughness: 0.14 },
  black: { name: 'Black', swatch: '#26272a', color: 0x3b3b3f, roughness: 0.2 },
  none: { name: 'None', swatch: null },
};
export const FIRST = { skin: 1, ring: 'gold' };

/** The choices in `asked`, or `now`'s where it has none that is offered. A tone goes by its place in the list, from 1. */
export function lookOf(asked, now = FIRST) {
  const a = asked || {}, n = Number(a.skin);
  return { skin: Number.isInteger(n) && n >= 1 && n <= TONES.length ? n : now.skin, ring: Object.prototype.hasOwnProperty.call(BANDS, a.ring) ? a.ring : now.ring };
}
