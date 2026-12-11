// The Portugieser's own finishes, beside the kit's steels (M): the blue of its hands, numerals and beads, the
// silver-plated dial, and the brown alligator of its strap. One place, so that parts built separately match.
// A part that needs a map of its own (the dial's print, the leather's scales) clones the material here and adds the
// map; it does not change the colour, metalness or roughness.
import * as THREE from '../../vendor/three.module.js';

// Colours measured on the pictures listed in the research file (medians of lit areas), as sRGB hex.
export const COL = {
  blue: 0x15305c,        // hands, applied numerals, beads: a deep navy
  silver: 0xd2d3d4,      // the dial's matt silver plating
  ink: 0x14161a,         // black print
  leather: 0x4b2f23,     // chocolate-brown alligator, lit
  leatherDeep: 0x2e1d15, // the same in the creases between scales and at the edges
  thread: 0x4a3024,      // tone-on-tone stitching, a little darker than the lit leather
  lining: 0x64493a,      // the strap's lining, a smooth mid-brown
  // The blue strap (IW371605 as sold): a deep navy alligator, tone-on-tone thread, near-black edges and lining.
  navyLeather: 0x1d2438,       // sampled on a lit studio picture of the strap, (44, 48, 60) lit and (20, 23, 32) in shade
  navyLeatherDeep: 0x0d1019,
  navyThread: 0x20263a,
  navyEdge: 0x0d1018,
  navyLining: 0x1a1a1d,
};

/** The leather of one strap, made afresh for each so a strap swap frees its own: brown (the colours above) or blue. */
export function leatherFinish(look) {
  const blue = look === 'blue';
  return {
    leather: new THREE.MeshPhysicalMaterial({
      color: blue ? COL.navyLeather : COL.leather, metalness: 0, roughness: blue ? 0.42 : 0.48,
      clearcoat: blue ? 0.3 : 0.22, clearcoatRoughness: blue ? 0.36 : 0.42,
    }),
    leatherEdge: new THREE.MeshStandardMaterial({ color: blue ? COL.navyEdge : COL.leatherDeep, metalness: 0, roughness: blue ? 0.45 : 0.6 }),
    lining: new THREE.MeshStandardMaterial({ color: blue ? COL.navyLining : COL.lining, metalness: 0, roughness: 0.9 }),
    thread: new THREE.MeshStandardMaterial({ color: blue ? COL.navyThread : COL.thread, metalness: 0, roughness: 0.8 }),
  };
}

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
