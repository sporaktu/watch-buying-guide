// What can be chosen for the arm of the wrist view: which arm, the tone of its skin, how much hair it has, the wedding band and what it wears.
// Numbers only (wrist.js uses them). To add one, add an entry; the swatches, the address (?arm=, ?skin=, ?hair=, ?ring=, ?shirt=, ?cloth=, ?cuff=)
// and what is remembered follow from it. A cloth also needs its weave in wrist-shirt.js.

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
  gold: { name: 'Yellow gold', swatch: '#e3b04b', color: 0xfac97c, roughness: 0.05 },
  white: { name: 'White gold', swatch: '#c9cbcd', color: 0xe3e2de, roughness: 0.05 },
  rose: { name: 'Rose gold', swatch: '#d99a80', color: 0xf0b49a, roughness: 0.05 },
  black: { name: 'Black', swatch: '#26272a', color: 0x3b3b3f, roughness: 0.12 },
  none: { name: 'None', swatch: null },
};
/** A band as it left the shop, or after years on the hand (wrist-ring.js). */
export const WEARS = { new: { name: 'New', said: 'As it left the shop' }, worn: { name: 'Worn', said: 'After years on the hand' } };
// Small drawings of cloth for the swatches: a ground, and what is on it.
const upright = (ground, line, every, wide) => `repeating-linear-gradient(90deg,${line} 0 ${wide}px,${ground} ${wide}px ${every}px)`, level = (ground, line, every, wide) => `repeating-linear-gradient(0deg,${line} 0 ${wide}px,${ground} ${wide}px ${every}px)`;
const lines = (line, every, wide, from = 0) => [90, 0].map((way) => `repeating-linear-gradient(${way}deg,transparent 0 ${from}px,${line} ${from}px ${from + wide}px,transparent ${from + wide}px ${every}px)`).join();      // both ways, over a ground
const spots = (dot, every, r) => [25, 75].map((at) => `radial-gradient(circle at ${at}% ${at}%,${dot} ${r}px,transparent ${r + 0.6}px) 0 0/${every}px ${every}px`).join();
/** What the arm wears, by the word the address has for each style (?shirt=), and for each of its cloths (?cloth=), the usual one first. word: the
 *  short name, for a button or a narrow line. cuffed: its cuff comes to the watch, so it can be pulled over it or pushed back (?cuff=). short: it ends above the elbow.
 *  How each cloth is cut, woven and printed is in wrist-shirt.js, fetched when one is worn. */
export const STYLES = {
  none: { name: 'None', word: 'None', cloths: {} },
  short: { name: 'Short sleeve', word: 'Short', short: true, cloths: {
    gray: { name: 'Heather gray', swatch: '#a9aaae' }, white: { name: 'White', swatch: '#f4f4f2' }, navy: { name: 'Navy', swatch: '#27314d' },
    breton: { name: 'Navy and white stripe', word: 'Navy stripe', swatch: level('#f1efe8', '#2b3557', 8, 3) }, green: { name: 'Bottle green polo', word: 'Green polo', swatch: '#24513f' }, oxford: { name: 'Blue oxford', swatch: '#a9c0dd' } } },
  long: { name: 'Long sleeve', word: 'Long', cuffed: true, cloths: {
    gray: { name: 'Heather gray', swatch: '#a9aaae' }, black: { name: 'Black', swatch: '#26262a' }, olive: { name: 'Olive', swatch: '#6a6b48' },
    breton: { name: 'Navy and cream stripe', word: 'Navy stripe', swatch: level('#efe8d8', '#2b3557', 8, 3) }, green: { name: 'Bottle green polo', word: 'Green polo', swatch: '#24513f' }, oxford: { name: 'Blue oxford, buttoned', word: 'Blue oxford', swatch: '#a9c0dd' } } },
  dress: { name: 'Dress shirt', word: 'Dress', cuffed: true, cloths: {
    white: { name: 'White', swatch: '#f2f2f1' }, blue: { name: 'Light blue', swatch: '#bcd0ea' }, bengal: { name: 'Blue bengal stripe', word: 'Blue bengal', swatch: upright('#f4f5f7', '#5b82bd', 6, 3) },
    fine: { name: 'Fine gray stripe', word: 'Fine stripe', swatch: upright('#f4f4f2', '#8c909b', 4, 1) }, gingham: { name: 'Navy gingham', swatch: `${lines('rgba(38,56,104,.55)', 8, 4)},#f3f4f6` }, black: { name: 'Black', swatch: '#1f1f22' } } },
  rolled: { name: 'Rolled up', word: 'Rolled', cloths: {
    chambray: { name: 'Blue chambray', swatch: '#7f9cc0' }, white: { name: 'White oxford', swatch: '#eeefef' }, olive: { name: 'Olive', swatch: '#6f7050' },
    bengal: { name: 'Blue bengal stripe', word: 'Blue bengal', swatch: upright('#f4f5f7', '#5b82bd', 6, 3) }, tattersall: { name: 'Tattersall check', word: 'Tattersall', swatch: `${lines('#3f6a4a', 14, 1)},${lines('#9c3a34', 14, 1, 7)},#f2eddd` },
    plaid: { name: 'Red plaid', swatch: `${lines('rgba(24,30,56,.5)', 14, 6)},#a83232` } } },
  blouse: { name: 'Blouse', word: 'Blouse', cuffed: true, cloths: {
    ivory: { name: 'Ivory', swatch: '#f3ead9' }, blush: { name: 'Blush', swatch: '#e9c4bd' }, black: { name: 'Black', swatch: '#242327' },
    dots: { name: 'Navy with white dots', word: 'White dots', swatch: `${spots('#f2f0ea', 10, 1.4)},#28345a` }, flowers: { name: 'Small flowers', swatch: `${spots('#c9576b', 12, 2)},#f4ead8` },
    stripe: { name: 'Sky blue stripe', word: 'Sky stripe', swatch: upright('#f6f5f1', '#8fb4d8', 7, 2) } } },
  suit: { name: 'Suit jacket', word: 'Jacket', cuffed: true, cloths: {
    navy: { name: 'Navy', swatch: '#272f47' }, charcoal: { name: 'Charcoal', swatch: '#3d3e42' }, gray: { name: 'Light gray', swatch: '#9b9ca0' },
    brown: { name: 'Brown', swatch: '#6a4d38' }, pinstripe: { name: 'Navy pinstripe', swatch: upright('#262d44', '#a9aebf', 7, 1) }, glen: { name: 'Gray glen check', word: 'Glen check', swatch: `${lines('rgba(40,40,44,.38)', 12, 5)},#a3a3a2` } } },
  fleece: { name: 'Fleece', word: 'Fleece', cuffed: true, cloths: {
    oatmeal: { name: 'Oatmeal', swatch: '#d8cbb3' }, gray: { name: 'Gray', swatch: '#8b8d91' }, navy: { name: 'Navy', swatch: '#2c3a5c' },
    forest: { name: 'Forest green', swatch: '#33523f' }, rust: { name: 'Rust', swatch: '#a9552f' }, black: { name: 'Black', swatch: '#2b2b2e' } } },
};
/** How far a cuff is pulled, by the word the address has for each. */
export const CUFFS = { over: { name: 'Covering', said: 'Covering the watch' }, half: { name: 'Half', said: 'Half over it' }, back: { name: 'Back', said: 'Pushed back' } };
// What addresses and this device had before there were styles: a garment (?shirt=) and the length of its sleeve (?sleeve=).
const WAS = { tee: { short: ['short', 'gray'], long: ['long', 'gray'], first: 'short' }, polo: { short: ['short', 'green'], long: ['long', 'green'], first: 'short' }, oxford: { short: ['short', 'oxford'], long: ['long', 'oxford'], first: 'long' } };

/** The hair on the arm, 0 (none) to 100 (heavy). At HAIR it is as it always was. How many there are and how long, beside that: */
export const HAIR = 30;
export const hairOf = (n) => (n <= HAIR ? { many: n / HAIR, long: 0.6 + 0.4 * n / HAIR, wide: 1 } : { many: 15 ** (((n - HAIR) / (100 - HAIR)) ** 0.75), long: 1 + 1.15 * (n - HAIR) / (100 - HAIR), wide: 1 + 1.7 * (n - HAIR) / (100 - HAIR) });
export const hairSaid = (n) => (n < 1 ? 'None' : n < 20 ? 'Very light' : n < 45 ? 'Light' : n < 65 ? 'Medium' : n < 85 ? 'Thick' : 'Heavy');

export const FIRST = { arm: 'm', skin: 1, ring: 'gold', wear: 'new', shirt: 'short', cloth: 'gray', cuff: 'half', cuffed: false, hair: HAIR, plainHair: true };

/** The choices in `asked`, or `now`'s where it has none that is offered. A tone goes by its place in the list, from 1. */
export function lookOf(asked, now = FIRST) {
  const a = asked || {}, n = Number(a.skin), has = (list, k) => Object.prototype.hasOwnProperty.call(list, k), old = has(WAS, a.shirt) ? WAS[a.shirt] : null, was = old && (old[a.sleeve] || old[old.first]);
  const shirt = was ? was[0] : has(STYLES, a.shirt) ? a.shirt : now.shirt, C = STYLES[shirt].cloths;
  const cloth = has(C, a.cloth) ? a.cloth : was ? was[1] : !a.usual && has(C, now.cloth) ? now.cloth : Object.keys(C)[0] || now.cloth;      // another style comes in the same cloth where it is made in it. usual: an address, which has only its own words
  const h = a.hair === null || a.hair === undefined || a.hair === '' ? NaN : Number(a.hair);
  // was, or a sleeve: words from before a cuff could be moved, when every one was pushed back
  const hair = h >= 0 && h <= 100 ? Math.round(h) : a.hair === 'usual' ? HAIR : now.hair;
  return { shirt, cloth, cuff: has(CUFFS, a.cuff) ? a.cuff : was || a.sleeve ? 'back' : now.cuff, cuffed: !!STYLES[shirt].cuffed, hair, plainHair: hair === HAIR, arm: has(ARMS, a.arm) ? a.arm : now.arm, skin: Number.isInteger(n) && n >= 1 && n <= TONES.length ? n : now.skin, ring: has(BANDS, a.ring) ? a.ring : now.ring, wear: has(WEARS, a.wear) ? a.wear : now.wear };
}
