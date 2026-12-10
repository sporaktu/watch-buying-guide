// The Portugieser's own finishes, beside the kit's steels (M): the blue of its hands, numerals and beads, the
// silver-plated dial, and the brown alligator of its strap. One place, so that parts built separately match.
// A part that needs a map of its own (the dial's print, the leather's scales) clones the material here and adds the
// map; it does not change the colour, metalness or roughness.
import * as THREE from '../../vendor/three.module.js';

// Colours measured on the pictures listed in the research file (medians of lit areas), as sRGB hex.
export const COL = {
  blue: 0x15305c,        // hands, applied numerals, beads: a deep navy
  silver: 0xdcdfe3,      // the dial's matt silver plating
  ink: 0x14161a,         // black print
  leather: 0x55372a,     // chocolate-brown alligator, lit
  leatherDeep: 0x2e1d15, // the same in the creases between scales and at the edges
  thread: 0x4a3024,      // tone-on-tone stitching, a little darker than the lit leather
  lining: 0x8a6a4c,      // the strap's lining, a lighter tan nubuck
};

export function makeFinish(M) {
  const F = {};
  // Heat-blued or lacquered steel: a mirror-smooth deep blue that shows the lamps as soft bright streaks.
  F.blue = new THREE.MeshPhysicalMaterial({
    color: COL.blue, metalness: 0.62, roughness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 1.1,
  });
  // The dial: matt silver plating, bright and a little opalescent, never mirror-like.
  F.silver = new THREE.MeshPhysicalMaterial({
    color: COL.silver, metalness: 0.6, roughness: 0.52, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffffff),
  });
  // The sub-dials' floors and the flange: the same plating, a shade more reflective (dial.js adds the grooves' map).
  F.silverFine = F.silver.clone();
  F.silverFine.roughness = 0.4;
  F.ink = new THREE.MeshStandardMaterial({ color: COL.ink, metalness: 0, roughness: 0.55 });
  // Alligator: a soft semi-gloss; strap.js clones it and adds its scale maps.
  F.leather = new THREE.MeshPhysicalMaterial({
    color: COL.leather, metalness: 0, roughness: 0.48, clearcoat: 0.22, clearcoatRoughness: 0.42,
  });
  F.leatherEdge = new THREE.MeshStandardMaterial({ color: COL.leatherDeep, metalness: 0, roughness: 0.6 });
  F.lining = new THREE.MeshStandardMaterial({ color: COL.lining, metalness: 0, roughness: 0.9 });
  F.thread = new THREE.MeshStandardMaterial({ color: COL.thread, metalness: 0, roughness: 0.8 });
  return F;
}
