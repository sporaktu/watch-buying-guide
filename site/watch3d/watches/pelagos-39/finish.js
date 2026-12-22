// The Pelagos 39's own finishes, beside the kit's (M): grade 2 titanium, the satin ceramic insert, the dial, the hands
// and the lume. index.js makes them once and hands them to every part as F, so parts built separately match. A part that
// needs a map of its own clones a material here and adds the map; it does not change the colour or the roughness.
// Every material cloned from M.brushed needs surface coordinates: uv = mm / BRUSH_TILE, u along the grain.
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';

/** Colours sampled off Tudor's square-on press picture (medians of lit areas), sRGB. The titanium is the kit's. */
export const COL = {
  ceramic: 0x1d1d1e,    // insert (37,37,37) in even light
  dial: 0x0b0b0c,       // sunray disc (6,6,6) in even light
  flange: 0x141415,     // bead-blasted cone, matt
  red: 0xae1517,        // glossy cherry red, raised print
  white: 0xe6e6e3,      // dial print and flange ticks
  frame: 0xe4e3dd,      // the hands' off-white frames
  lume: 0xefeee4,       // markers, bezel scale, lume in the hands, by day
  black: 0x0c0c0d,      // hub, hand bases, the seconds hand's counterweight
};

/** X1 Super-LumiNova as the night photographs show it: one pale cyan-blue everywhere. */
export const GLOW = '#6fe9f0';

export function makeFinish(M) {
  const F = {};
  const { satin, satinAO, blasted, tooth } = makeTitanium(M);
  F.ti = F.tiCase = satin;                                // satin titanium: links, clasp, back, flank, lugs, bezel
  F.tiAO = satinAO;                                       // the same with darkened corners in the vertex colours
  F.blast = blasted;                                      // matt grounds of engravings
  F.crown = blasted.clone(); F.crown.normalMap = tooth;   // the crown: blasted all over, with a faint tooth, and
  F.crown.normalScale.setScalar(0.32); F.crown.color.set(0x9e9a94);   // a shade paler than the case, as in the macro photograph
  F.crown.vertexColors = true;                            // darker in the flutes and at the shield's foot
  F.ceramic = M.brushed.clone();                          // sunray satin ceramic: u runs along the radius
  F.ceramic.color.set(COL.ceramic); F.ceramic.metalness = 0.55; F.ceramic.roughness = 0.4;
  F.dial = new THREE.MeshPhysicalMaterial({ color: COL.dial, metalness: 0.6, roughness: 0.42 });
  F.flange = new THREE.MeshStandardMaterial({ color: COL.flange, metalness: 0, roughness: 0.85 });
  F.red = new THREE.MeshPhysicalMaterial({ color: COL.red, metalness: 0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 });
  F.white = new THREE.MeshStandardMaterial({ color: COL.white, metalness: 0, roughness: 0.6 });
  F.frame = new THREE.MeshPhysicalMaterial({ color: COL.frame, metalness: 0.15, roughness: 0.42 });
  F.black = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.5, specularIntensity: 0.4 });   // stays black when tipped
  F.lume = M.lume.clone();
  F.lume.color.set(COL.lume);
  F.lume.userData.lume = { color: GLOW, strength: 1 };
  F.lumeDim = F.lume.clone();                             // the bezel's numerals glow a little weaker
  F.lumeDim.userData.lume = { color: GLOW, strength: 0.75 };
  return F;
}
