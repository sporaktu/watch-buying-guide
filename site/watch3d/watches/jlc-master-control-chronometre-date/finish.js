// The Master Control Chronometre Date's own finishes, beside the kit's steels (M): the blue-grey of its sunray dial,
// the silver of its print, the dark date disc, the frosted band of its case back and the pink gold of its rotor.
// One place, so that parts built separately match.
// A part that needs a map of its own (the dial's print and sunray, the rotor's stripes) clones the material here and
// adds the map; it does not change the colour, metalness or roughness. If a finish reads wrong in a part, say so; do
// not retune it in the part.
//
// Lume: this watch has none (hands, indices and numerals are polished metal only), so no material here carries
// userData.lume and the night view simply goes dark. Do not add any.
import * as THREE from '../../vendor/three.module.js';

// Colours as sRGB hex. Where each was sampled is in the research file (research/watch3d/jlc-master-control-chronometre-date.md).
export const COL = {
  // The dial: "blue-grey gradient sunray-brushed", lighter in the middle and darker at the edge. JLC's render reads
  // #7d909e in the lit wedges and #4e616b in the others at mid radius, and holds that out to about 13 mm before it
  // falls away to the track. These are the painted tones at the centre, at 7.5 mm and at 14.7 mm: greyer and greener
  // than the picture, because this stage's light adds blue. dial.js samples its own front view against the picture.
  dialCentre: 0x607177,
  dialMid: 0x5c6d73,
  dialEdge: 0x2e383f,
  print: 0xe9ecef,        // the dial's print: silver-white
  dateDisc: 0x191e27,     // the date disc: dark navy, matched to the dial's edge
  dateInk: 0xf2f3f4,      // its numerals: white
  ringDark: 0x10161e,     // the dark printed ring round each hour pearl
  frost: 0xa9acb0,        // the bead-blasted band of the case back
  pinkGold: 0xecc6ac,     // the 22K pink gold rotor (JLC's render reads #e8d0b9 lit and #ceab92 in shade)
  bridge: 0xdcdcdd,       // rhodium-plated bridges (#d7d7d7 to #e8e8e8 in the render)
  gilt: 0xd9a585,         // the gold filling of the bridges' engraving: pink gold, as the rotor
};

export function makeFinish(M) {
  const F = {};
  // The dial's base: a lacquered metal dial with a sunray brushing under the lacquer. dial.js clones it, paints the
  // colour (the gradient and the print) and adds the sunray's anisotropy.
  F.dial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0.62, roughness: 0.46, clearcoat: 0.2, clearcoatRoughness: 0.25, envMapIntensity: 1.0,
  });
  // Print standing on the dial where it is built rather than painted.
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0.2, roughness: 0.5 });
  // The date disc: matt dark lacquer; dial.js clones it and adds the numerals' map.
  F.dateDisc = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.6 });
  // Applied metal on the dial and the hands: polished rhodium is the kit's M.rhodium. This is its matt partner, for
  // a facet that must read grey beside a mirror one (the kit's M.satin is steel).
  F.rhodiumSatin = new THREE.MeshPhysicalMaterial({ color: 0xd4d6d9, metalness: 1, roughness: 0.3 });
  // The case back's frosted band: bead-blasted steel, no direction to it.
  F.frost = new THREE.MeshPhysicalMaterial({ color: COL.frost, metalness: 1, roughness: 0.62 });
  // Pink gold: the rotor's polished edges and emblem; movement.js gives its striped faces a finish of this colour.
  F.pinkGold = new THREE.MeshPhysicalMaterial({ color: COL.pinkGold, metalness: 1, roughness: 0.14 });
  F.pinkGoldSatin = new THREE.MeshPhysicalMaterial({ color: COL.pinkGold, metalness: 1, roughness: 0.34 });
  // Black for the gaps that must read as depth: the slots of screws, the bottom of the notch, the gap under a link.
  F.shadow = new THREE.MeshStandardMaterial({ color: 0x08090b, metalness: 0.3, roughness: 0.7 });
  return F;
}
