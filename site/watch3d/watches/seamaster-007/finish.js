// The 007 Edition's own finishes, beside the kit's (M): grade 2 titanium, the brown aluminium of dial and bezel ring, the
// darkened hands and marker frames, the red, and the two colours of lume. index.js makes them once and hands them to every
// part as F, so parts built separately match. A part that needs a map of its own clones a material here and adds the map;
// it does not change the colour or the roughness. Satin titanium needs surface coordinates: uv = mm / BRUSH_TILE, u along
// the grain.
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';

/** Colours sampled off Omega's front picture (medians of evenly lit areas), sRGB, set against the press macros. */
export const COL = {
  dial: 0x352d29,       // "tropical" brown, near black: (62,56,56) lit, (45,42,42) in the lower half
  insert: 0x2e2625,     // the bezel ring, a touch darker and redder: (52,49,51), (39,31,31)
  lume: 0xd9a981,       // vintage: markers (210,156,111), hands (226,165,105) at Omega; paler and pinker in every press photo
  lumeRing: 0xd3a580,   // the bezel's scale (195,148,110)
  print: 0xddb08a,      // dial print and ticks (229,176,139)
  red: 0xc8242b,        // Seamaster and the seconds hand's tip
  frame: 0x6e6a66,      // marker frames: grey, darker than the case, satin
  hand: 0x5b5753,       // the hands' darkened, brushed metal
};

/** Super-LumiNova in the dark: blue everywhere but the minute hand and the bezel's pip, which are green so a diver can
 *  read the one against the other. [P] three reviews; the photograph in the dark shows the two colours. */
export const GLOW = { blue: '#5fc4ff', green: '#6dffa4' };

export function makeFinish(M) {
  const F = {};
  const { satin, satinAO, blasted, tooth } = makeTitanium(M);
  F.ti = satin;                                           // satin titanium: case, lugs, bezel edge, end bars, clasp, back
  F.tiAO = satinAO;                                       // the same with darkened corners in the vertex colours
  F.blast = blasted;                                      // blasted grounds of the case back, grounds of engravings
  F.blastTooth = blasted.clone(); F.blastTooth.normalMap = tooth; F.blastTooth.normalScale.setScalar(0.35);
  F.mesh = satinAO.clone();                               // the wire: darker where the coils sink into one another
  F.dial = new THREE.MeshStandardMaterial({ color: COL.dial, metalness: 0.25, roughness: 0.62 });       // matt, fine grain
  F.insert = new THREE.MeshStandardMaterial({ color: COL.insert, metalness: 0.35, roughness: 0.5 });    // matt aluminium
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.65 });
  F.red = new THREE.MeshPhysicalMaterial({ color: COL.red, metalness: 0, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  F.frame = M.brushed.clone(); F.frame.color.set(COL.frame); F.frame.roughness = 0.34;
  F.hand = M.brushed.clone(); F.hand.color.set(COL.hand); F.hand.roughness = 0.32;
  F.ink = new THREE.MeshStandardMaterial({ color: 0x23211f, metalness: 0.3, roughness: 0.8 });          // the floor of dark engravings
  const lume = (color, glow, strength) => { const m = M.lume.clone(); m.color.set(color); m.userData.lume = { color: glow, strength }; return m; };
  F.lume = lume(COL.lume, GLOW.blue, 1);                  // markers, hour hand, seconds hand
  F.lumeGreen = lume(COL.lume, GLOW.green, 1);            // minute hand
  F.lumeRing = lume(COL.lumeRing, GLOW.blue, 0.8);        // the bezel's scale
  F.lumePip = lume(COL.lume, GLOW.green, 1);              // the bezel's pip
  return F;
}
