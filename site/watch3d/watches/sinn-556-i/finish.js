// The Sinn 556 I's own finishes, beside the kit's steels (M): its gloss black dial, the white of its print and markers,
// the matt black of its hands. All the case and bracelet steel is the kit's M.brushed, as the watch is satin all over.
// A part that needs a map of its own clones the material here and adds the map.
import * as THREE from '../../vendor/three.module.js';

// Colours as sRGB hex; where each was read is in research/watch3d/sinn-556-i.md.
export const COL = {
  dial: '#050506',      // the gloss black lacquer
  print: '#eef1f1',     // white print: the script, the minute marks, the lines of text
  lume: 0xf0f4f2,       // the hour markers and hands by day: white, a breath of green in it
  glow: '#1fd896',      // their glow: read on the press picture of the lit dial (26, 215, 149 on average)
  black: 0x0c0c0d,      // the hands' middles: matt black
};

export function makeFinish(M) {
  const F = {};
  // Black lacquer under a polished coat. The studio is white all round, so the coat's mirror is turned down: enough to
  // see the lamps in it, not enough to grey the black.
  F.dial = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.55, specularIntensity: 0.25, clearcoat: 0.7, clearcoatRoughness: 0.03, envMapIntensity: 0.5 });
  F.lume = new THREE.MeshStandardMaterial({ color: COL.lume, metalness: 0, roughness: 0.62 });
  F.lume.userData.lume = { color: COL.glow, strength: 1 };
  F.white = new THREE.MeshStandardMaterial({ color: 0xe9ecec, metalness: 0, roughness: 0.55 });
  F.black = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.62, specularIntensity: 0.5 });
  F.pin = new THREE.MeshPhysicalMaterial({ color: 0x3a3b3d, metalness: 1, roughness: 0.3 });
  F.deep = new THREE.MeshStandardMaterial({ color: 0x030303, metalness: 0, roughness: 0.9 });
  return F;
}
