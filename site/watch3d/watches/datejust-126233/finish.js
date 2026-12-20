// This watch's own materials: 18 ct yellow gold, for the fluted bezel, crown, hands, diamond settings,
// the gold rows of the Jubilee bracelet and the clasp's centre band. Steel stays the kit's M.polished / M.brushed.
// Gold colour is an estimate from the maker's renders: a warm yellow gold, not the pale colour of white gold.

export const GOLD = 0xd9b45c; // [E] 18 ct yellow gold

export function makeGold(M) {
  const polished = M.polished.clone();
  polished.color.set(GOLD);
  polished.envMapIntensity = 1.6; // a pure mirror goes black on the bracelet underside; keep the gold readable from below
  const brushed = M.brushed.clone();
  brushed.color.set(GOLD);
  const satin = M.satin.clone();
  satin.color.set(GOLD);
  const polishedAO = M.polishedAO.clone();
  polishedAO.color.set(GOLD);
  return { polished, brushed, satin, polishedAO };
}
