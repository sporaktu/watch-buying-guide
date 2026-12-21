// This watch's own materials: yellow gold for the bezel, crown, hands, sticks, the two slim bracelet rows and the shield
// on the clasp; the champagne of the dial; the cream lume. Steel stays the kit's. Colours read off the maker's own
// picture (research file): the gold's lit faces run from (255,240,194) through (220,185,116) to (185,152,85), a light
// yellow whose blue is well under its green: not orange, not brass.
export const GOLD = 0xe0bb72;      // [R] yellow gold
export const CHAMPAGNE = '#cda55c'; // [R] the dial's middle tone; its sunray runs from about (173,131,52) to (243,205,131)
export const PRINT = '#17130c';    // [R] all print on the dial is black
export const LUME_DAY = '#f3ead2'; // [R] the lume by day, a pale cream
export const LUME_NIGHT = '#9dff5a'; // [E] Grade A Swiss Super-LumiNova [M]; no picture of it glowing was found, green assumed
export const LUME_STRENGTH = 0.8;  // [E] as the kit's other Super-LumiNova watches

/** One set per part is enough: call once and share. polished reflects a little extra so it stays gold from below. */
export function makeGold(M) {
  const tint = (m, k) => { const c = m.clone(); c.color.set(GOLD); if (k) c.envMapIntensity = k; return c; };
  return { polished: tint(M.polished, 1.5), brushed: tint(M.brushed, 1.2), satin: tint(M.satin, 1.2), polishedAO: tint(M.polishedAO, 1.5) };
}

/** Tag a cream lume material for the night view (kit/stage.js). */
export function makeLume(M) {
  const m = M.lume.clone();
  m.color.set(LUME_DAY);
  m.userData.lume = { color: LUME_NIGHT, strength: LUME_STRENGTH };
  return m;
}
