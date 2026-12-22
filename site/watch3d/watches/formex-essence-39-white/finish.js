// The Essence's own finishes, beside the kit's (M). index.js makes them once and hands them to every part as F, so parts
// built separately match. A part that needs a map of its own clones a material here and adds the map. Steel is the kit's:
// M.brushed, M.satin, M.polished and their AO twins; use those for all the watch's steel.
import * as THREE from '../../vendor/three.module.js';

/** Colours read off the pictures, sRGB; what each patch measured is in research/watch3d/formex-essence-39-white.md. */
export const COL = {
  dial: 0xe5ebf2,      // Alpine White: (220,220,220) lit on the maker's macro, (215,218,224) on its front picture. A little
                       // cool, because the page's display-case light is warm and turned a neutral white to ivory
  marker: 0x1f58b4,    // the markers' and the logo's blue: royal, (1,106,195) where lit
  hand: 0x0a72b6,      // the hands' blue: greener, (7,139,160) to (26,136,178) where lit
  print: 0x0b3966,     // the dial's print and ticks
  date: 0x123f94,      // the date's figures, a purer blue
  lume: 0xe3e9ee,      // the lume by day: white; cool for the same reason as the dial
};
/** The lume by night, Super-LumiNova BGW9: (5,226,243) in the picture taken in the dusk (Fratello 25). The page lays the
 *  glow's halo over the glow, which fills up the colour, so the tag holds a little less green. */
export const GLOW = '#18c4f0';

export function makeFinish(M) {
  const F = {};
  // matt white lacquer; the ring round it is the same paint
  F.dial = new THREE.MeshPhysicalMaterial({ color: COL.dial, metalness: 0, roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.5 });
  F.ring = F.dial.clone();
  // Coated blue metal. *Top: the brushed flats; *Pol: the cut facets, which go from navy to bright as they turn.
  F.marker = new THREE.MeshPhysicalMaterial({ color: COL.marker, metalness: 1, roughness: 0.34 });
  F.markerPol = new THREE.MeshPhysicalMaterial({ color: COL.marker, metalness: 1, roughness: 0.16 });
  F.hand = new THREE.MeshPhysicalMaterial({ color: COL.hand, metalness: 1, roughness: 0.32 });
  F.handPol = new THREE.MeshPhysicalMaterial({ color: COL.hand, metalness: 1, roughness: 0.12 });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.5 });
  F.screwBlue = new THREE.MeshPhysicalMaterial({ color: 0x1d4f86, metalness: 1, roughness: 0.16 });   // the movement's blued screws
  F.lume = M.lume.clone(); F.lume.color.set(COL.lume);
  F.lume.userData.lume = { color: GLOW, strength: 1 };
  F.gap = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0, roughness: 0.9 });            // what lies dark behind seams
  // the flats' grain runs along each marker and hand: coordinates as for the kit's brushed steel
  for (const m of [F.marker, F.hand]) { m.normalMap = M.brushN; m.map = M.brushC; m.normalScale = new THREE.Vector2(0.35, 0.35); }
  for (const k of ['marker', 'markerPol', 'hand', 'handPol']) F[k].userData.sparkle = { room: 'sharp', strength: 1 };
  return F;
}
