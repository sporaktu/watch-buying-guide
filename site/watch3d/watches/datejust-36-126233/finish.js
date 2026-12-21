// The Datejust's own finishes. Its steel is the kit's, unchanged; its gold is the kit's steel recoloured, so the two
// metals take the light alike and differ only in colour, as they do on the watch. Every part is given these as F.
//
// 18 ct yellow gold: on the maker's picture it runs from a pale cream (255, 239, 204) where it mirrors a lamp, through
// (200, 164, 104), to a near black (30, 8, 0) where it mirrors the dark [R]. The metal's own colour is what turns white
// light into the middle of that range: a yellow with a little red, neither orange nor green.
import * as THREE from '../../vendor/three.module.js';

export const GOLD = 0xffd992;        // the polished metal
const GOLD_SATIN = 0xf5cd88;         // the same gold brushed: a shade deeper, as the grain hides from the lamps
const INK = 0x120d08;                // the dial's printing: black, with the dial's warmth in it

/** Makes the watch's own materials from the kit's. Call once per build. */
export function makeFinish(M) {
  const F = {};
  const from = (base, color, more = {}) => { const m = base.clone(); m.color.set(color); Object.assign(m, more); return m; };
  // Polished gold: crown, hands, settings, coronets, the clasp's strip, the Jubilee's middle rows.
  F.gold = from(M.polished, GOLD, { roughness: 0.06 });
  // A sharper mirror with flat facets only: the bezel's flutes, the settings' bevels.
  F.goldMirror = from(M.polished, GOLD, { roughness: 0.025 });
  // Polished, with vertex colours as shading (a groove's dark). Give every vertex a grey, 1 = none.
  F.goldAO = from(M.polishedAO, GOLD, { roughness: 0.06 });
  // Brushed gold: UVs in mm / BRUSH_TILE with U along the grain, as M.brushed.
  F.goldSatin = from(M.brushed, GOLD_SATIN);
  F.ink = new THREE.MeshStandardMaterial({ color: INK, metalness: 0, roughness: 0.42 });
  return F;
}
