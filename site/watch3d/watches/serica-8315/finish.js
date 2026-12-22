// The Serica 8315-2's own colours and materials, beside the kit's steels (M). One place, so that parts built separately
// match. Sampled on the maker's front picture; see the research file, "Colours". A part that needs a map of its own (the
// dial's print, the insert) clones the material here and adds the map.
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  dial: '#2c180d',        // dark brown enamel, gloss
  white: '#f1efe9',       // print on the dial and on the brown half of the bezel
  goldPrint: '#c79a5c',   // "200m = 660ft" and "CHRONOMETRE"
  gold: 0xcf9f5e,         // the glittering edge of the markers
  brown: '#4a2817',       // bezel, night half
  ivory: '#dad7d3',       // bezel, day half
  lume: 0xe6dac2,         // markers and hands, by day: warm cream
  lacquer: 0xf0efeb,      // the hands' white
  orange: 0x9a5a2a,       // the 24-hour hand's disc: burnt orange
  glow: '#4dee7c',        // night: C3's green
};

/** Call once in build(), before any part: it tags M.lume, and the parts' clones keep the tag. */
export function makeFinish(M) {
  M.lume.color.set(COL.lume);
  M.lume.userData.lume = { color: COL.glow, strength: 0.3 };
  const F = {};
  F.lacquer = new THREE.MeshPhysicalMaterial({ name: 'lacquer', color: COL.lacquer, metalness: 0, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.12 });
  F.orange = new THREE.MeshPhysicalMaterial({ name: 'orange', color: COL.orange, metalness: 0, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.15 });
  F.gold = new THREE.MeshPhysicalMaterial({ name: 'gold', color: COL.gold, metalness: 1, roughness: 0.3 });
  return F;
}
