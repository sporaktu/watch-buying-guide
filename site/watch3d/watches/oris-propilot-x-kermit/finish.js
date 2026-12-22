// The ProPilot X Kermit Edition's own finishes, beside the kit's (M): titanium, the green dial and rehaut, print, lume.
// index.js makes them once and hands them to every part as F, so parts built separately match. A part that needs a map of
// its own clones a material here and adds the map; it does not change the colour or the roughness.
// F.ti and F.tiAO need surface coordinates: uv = mm / BRUSH_TILE, u along the grain.
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';

/** Colours sampled off the maker's straight-on picture, sRGB. */
export const COL = {
  dial: 0xa8ba4a,       // (168, 186, 74), median round the middle of the dial
  rehaut: 0x6a963f,     // (106, 150, 63)
  rehautFoot: 0x527f29, // (82, 127, 41), in its own shadow
  print: 0xf2f3ee,
  titanium: 0xbebcb8, titaniumMatt: 0xb0aeaa,
  dateDisc: 0x7f9a32,   // [E] the disc behind the window is a shade darker than the dial on the maker's macro
};

/** Super-LumiNova as the maker's night picture shows it: green. */
export const GLOW = '#3df08a';

export function makeFinish(M) {
  const F = {};
  const { satin, satinAO, blasted, tooth } = makeTitanium(M);
  // [R] The maker's pictures show this titanium lighter and more neutral than the kit's: only its colour is lifted.
  satin.color.set(COL.titanium); satinAO.color.set(COL.titanium); blasted.color.set(COL.titaniumMatt);
  F.ti = satin;                    // brushed titanium: case, bezel ring, links, clasp, back
  F.tiAO = satinAO;                // the same with darkened corners in the vertex colours
  F.blast = blasted;               // matt grounds: engravings, slots between the bezel's teeth
  F.tooth = tooth;
  F.dial = new THREE.MeshPhysicalMaterial({ color: COL.dial, metalness: 0.15, roughness: 0.55 });
  F.rehaut = new THREE.MeshStandardMaterial({ color: COL.rehaut, metalness: 0, roughness: 0.6 });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.55 });
  F.lume = M.lume.clone();
  F.lume.color.set(COL.print);
  F.lume.userData.lume = { color: GLOW, strength: 1 };
  F.lumeDim = F.lume.clone();      // the small blocks at the hours are fainter than the hands on the night picture
  F.lumeDim.userData.lume = { color: GLOW, strength: 0.6 };
  return F;
}
