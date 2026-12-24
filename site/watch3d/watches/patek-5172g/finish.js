// The 5172G's own metal, beside the kit's (M): 18 carat white gold, polished all over. It is the kit's polished steel with gold's faint warmth,
// (227, 223, 218) on the maker's front picture. The calibre's finishes are in movement-finish.js; the two dials', hands' and straps' colours in
// faces.js, and each of those parts makes its own materials from them (they are thrown away when the watch changes version).
export function makeFinish(M) {
  const F = {};
  F.gold = M.polished.clone(); F.gold.name = 'white gold'; F.gold.color.set(0xd6d0c8);
  F.goldTwo = F.gold.clone(); F.goldTwo.side = 2;                 // for thin parts seen from both sides
  F.goldSatin = M.satin.clone(); F.goldSatin.name = 'white gold, satin'; F.goldSatin.color.set(0xcfc9c1);
  F.dark = M.dark.clone();                                        // the inside of the case, seen through gaps
  F.dispose = () => { for (const v of Object.values(F)) if (v && v.isMaterial) v.dispose(); };
  return F;
}
/** How wide a painted canvas may be: 4096, or less where the page has lowered the renderer's limit for a phone or tablet. */
export const widest = (renderer) => Math.min(4096, (renderer && renderer.capabilities && renderer.capabilities.maxTextureSize) || 4096);
