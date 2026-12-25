// The Heure H's metals: polished steel, and steel plated with yellow gold. A version wears one of them on the case, crown, numerals,
// hands and buckle. Colors are read off the maker's own fronts (research/watch3d/hermes-heure-h.md).
import { brightSteel } from '../tudor-royal/finish.js';

export const GOLD = 0xe6c590;       // [R] the plate's middle tone
const GOLD_FLOOR = 0x5a3d12;        // [R] the darkest gold on the front, a warm brown and never black
const BRASS = 0xcfae6e;             // [R] the pin in the middle of the steel Small's hands

/** One set for each metal: { polished, front, inner, hand, pin, figure }. */
export function makeTrims(M, rooms, { pin = 'metal' } = {}) {
  const like = (rough, tint) => { const m = brightSteel(M.polished, rooms); m.roughness = rough; if (tint) { m.color.set(tint); m.emissive.set(GOLD_FLOOR); m.emissiveIntensity = 1; } return m; };
  // The display case shows a flat plate one dim patch of its room, so the front takes more of that room than the other parts do.
  const plate = (tint) => { const m = like(0.1, tint); m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: tint ? 1.9 : 1.35 } }; return m; };
  const set = (tint) => ({ polished: like(0.1, tint), front: plate(tint), inner: like(0.38, tint), hand: like(0.2, tint), figure: like(0.24, tint), pin: like(0.3, tint || (pin === 'brass' ? BRASS : null)) });
  return { steel: set(null), gold: set(GOLD) };
}
