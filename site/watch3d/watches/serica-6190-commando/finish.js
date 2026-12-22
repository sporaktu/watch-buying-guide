// The Serica 6190's own finishes, beside the kit's (M): the black enamel dial, its print and lume, the hands' two lumes,
// and the matt grounds of what is pressed or engraved. All the steel is the kit's (M.brushed, M.polished, M.satin).
// index.js makes these once and hands them to every part as F, so parts built separately match. A part that needs a map
// of its own clones a material and adds the map; it does not change the colour or the roughness.
// Every material cloned from M.brushed needs surface coordinates: uv = mm / BRUSH_TILE, u along the grain.
import * as THREE from '../../vendor/three.module.js';

/** Colours read off the maker's front picture (medians of evenly lit areas), sRGB. */
export const COL = {
  dial: 0x040405,        // (3, 3, 3), with a high gloss
  print: 0xcdd3d7,       // ticks and words (205, 211, 215): a cold white
  lume: 0xe4dfcf,        // numerals, bars and dots (228, 223, 207): pale cream
  lumeHand: 0xe6d5bc,    // in the hands (230, 213, 188): a shade warmer
  blast: 0x9b9c9d,       // the clasp badge's ground
  engraved: 0x3a3a3b,    // bottoms of the back's engraving
};

/** Super-LumiNova C3 in the dark, off the maker's night picture (80, 238, 135). */
export const GLOW = '#50ee87';

export function makeFinish(M) {
  const F = {};
  // enamel: black, with a clear glassy skin that takes the reflections
  F.dial = new THREE.MeshPhysicalMaterial({ color: COL.dial, metalness: 0, roughness: 0.32, specularIntensity: 0.5, clearcoat: 1, clearcoatRoughness: 0.06 });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.55 });
  F.lume = M.lume.clone();
  F.lume.color.set(COL.lume);
  F.lume.userData.lume = { color: GLOW, strength: 1 };
  F.lumeHand = M.lume.clone();
  F.lumeHand.color.set(COL.lumeHand);
  F.lumeHand.userData.lume = { color: GLOW, strength: 0.9 };
  F.blast = new THREE.MeshStandardMaterial({ color: COL.blast, metalness: 1, roughness: 0.52 });
  F.engraved = new THREE.MeshStandardMaterial({ color: COL.engraved, metalness: 0.6, roughness: 0.6 });
  return F;
}
