// The 903 Jubilaeum's own finishes, beside the kit's (M): polished and satin grade 5 titanium, the electroplated blue
// dial, the rhodium-plated sub-dials, the solid lume ceramic, the prints, and the movement's metals. index.js makes them
// once and hands them to every part as F, so parts built separately match. A part that needs a map of its own clones a
// material here and adds the map; it does not change the colour or the roughness.
//
// NO PART USES M.polished, M.brushed OR M.satin: those are steel. This watch is titanium outside, everywhere.
// Every material that carries a grain (tiSatin, tiSatinAO, plate) needs surface coordinates: uv = mm / BRUSH_TILE, u along
// the grain (kit/geo.js), or the part comes out flat black.
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';

/** Colours sampled off Sinn's own pictures (medians of lit areas), sRGB; research/watch3d/sinn-903-jubilaeum.md. */
export const COL = {
  tiPolished: 0xbdb7ad,   // links (218,216,211) lit: a mirror, a little darker and warmer than steel's
  tiSatin: 0xb0aba4,      // links (207,201,191), flank (243,240,234) in full light
  ring: 0xb2aea6,         // slide-rule ring (165,164,160) in even light
  dial: 0x1d3a66,         // sunburst from (51,72,103) through (68,102,150)
  dialPrint: 0xeef0f2,
  sub: 0xd6d3cc,          // (150,147,140) to (225,221,212)
  red: 0xc3162a,          // the scales' red and the arrow
  black: 0x0c0d0f,        // the ring's print, the sub-dial hands
  lume: 0xe6ecec,         // the ceramic by day: (232,241,242) in full light, (202,204,199) in even light
  blued: 0x113768,        // blued screws and the column wheel: (12,54,92) in even light
  gold: 0xd9b56a,         // balance and wheels
  jewel: 0xb0174a,
};

/** The hybrid ceramic at night, sampled off Sinn's lume pictures: (156,227,237) at the core of a glowing bar, one colour. */
export const GLOW = '#5fdcec';

export function makeFinish(M) {
  const F = {};
  // --- titanium. The brushed and the blasted parts are the kit's (makeTitanium). Its colour and sheen are set for matt
  // grade 2; this case is grade 5, whose satin is paler and catches more light, so those two are set to Sinn's pictures.
  // The kit has no polished titanium: that one is this watch's own.
  const T = makeTitanium(M);
  F.tiPolished = new THREE.MeshPhysicalMaterial({ color: COL.tiPolished, metalness: 1, roughness: 0.075 });
  F.tiPolishedAO = F.tiPolished.clone(); F.tiPolishedAO.vertexColors = true;
  F.tiSatin = T.satin; F.tiSatinAO = T.satinAO;
  for (const m of [F.tiSatin, F.tiSatinAO]) { m.color.set(COL.tiSatin); m.metalness = 1; m.roughness = 0.36; }
  F.tiBlast = T.blasted;                                                                                // grounds of engravings
  F.dark = new THREE.MeshStandardMaterial({ color: 0x12110f, metalness: 0.4, roughness: 0.7 });         // behind seams and in holes
  // --- dial side
  F.dial = new THREE.MeshPhysicalMaterial({ color: COL.dial, metalness: 0.85, roughness: 0.34 });       // dial.js adds its maps
  F.sub = new THREE.MeshPhysicalMaterial({ color: COL.sub, metalness: 1, roughness: 0.3 });             // dial.js adds its grooves
  F.ring = new THREE.MeshPhysicalMaterial({ color: COL.ring, metalness: 1, roughness: 0.42 });          // bezel.js adds the print
  F.white = new THREE.MeshStandardMaterial({ color: COL.dialPrint, metalness: 0, roughness: 0.55 });
  F.red = new THREE.MeshPhysicalMaterial({ color: COL.red, metalness: 0, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.25 });
  F.black = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.42, specularIntensity: 0.5 });
  F.rhodium = M.rhodium.clone();                                                                        // logo, hand frames, hubs
  F.lume = new THREE.MeshPhysicalMaterial({ color: COL.lume, metalness: 0, roughness: 0.38, clearcoat: 0.25, clearcoatRoughness: 0.35 });
  F.lume.userData.lume = { color: GLOW, strength: 1 };
  // --- movement
  F.blued = new THREE.MeshPhysicalMaterial({ color: COL.blued, metalness: 1, roughness: 0.16 });
  F.gold = new THREE.MeshPhysicalMaterial({ color: COL.gold, metalness: 1, roughness: 0.22 });
  F.jewel = new THREE.MeshPhysicalMaterial({ color: COL.jewel, metalness: 0, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 });
  return F;
}
