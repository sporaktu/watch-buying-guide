// The metals of the Hamilton Cushion: polished steel, and the same steel under a yellow PVD coating. Every one is the kit's own polished
// steel (M.polished) with settings. A version wears one set on case, crown, back plate and buckle.

/** { steel, pvd }, each { polished, slope, flank, lug, plate, round, inner, sunk }, and rooms. sunk: the bottom of an engraved letter. */
export function makeTrims(M, renderer) {
  const like = (rough, gold, { from = M.polished } = {}) => { const m = from.clone(); m.roughness = rough; if (gold) m.color.set('#e3b755'); return m; };
  const set = (gold) => ({
    polished: like(0.055, gold), slope: like(0.05, gold), flank: like(0.055, gold), lug: like(0.055, gold), plate: like(0.05, gold), round: like(0.06, gold),
    inner: like(0.3, gold), sunk: like(0.5, gold),
  });
  const trims = { steel: set(false), pvd: set(true), rooms: { dispose() {} } };
  trims.dispose = () => { for (const s of [trims.steel, trims.pvd]) for (const m of Object.values(s)) m.dispose(); trims.rooms.dispose(); };
  return trims;
}
