// The 007 First Light's own finishes, beside the kit's (M): the polished black ceramic of the dial, the bezel ring and the
// pushers' caps, the white enamel of the diving scale, the PVD bronze gold of the 3 o'clock counter and the chronograph
// seconds hand, the red of "Seamaster", the white print and the white Super-LumiNova. index.js makes them once and hands
// them to every part as F. Steel is the kit's own, unchanged.
import * as THREE from '../../vendor/three.module.js';

/** Colours, sRGB, medians of evenly lit patches of Omega's front picture (24.35 px/mm): bronze ring (191,154,125), its
 *  brightest tenth (238,200,181); dial (6..18, 6..19, 7..19); red at its strongest (202,33,83); lume and print at 255. The
 *  room's lamps are warm, so the bronze is written a little paler and pinker than it is read. */
export const COL = {
  dial: 0x0b0c0d,       // black ceramic, polished
  ceramic: 0x0c0d0f,    // the bezel ring and the pushers' caps
  enamel: 0xf2f2ee,     // the diving scale
  print: 0xf4f4f0,      // the dial's white print
  grey: 0x6c6e70,       // [ZrO2] and the small seconds' inner print: grey on the black
  bronze: 0xc89c80,     // PVD bronze gold
  red: 0xc8203a,        // Seamaster
  lume: 0xf3f3ee,       // white Super-LumiNova
};

/** Super-LumiNova in the dark. Omega names only "white Super-LumiNova"; no picture of this watch in the dark was found, so the
 *  colour is inferred: the Diver 300M's white lume glows blue, its bezel pip green [P] (NOTES.md, Lume). */
export const GLOW = { blue: '#5fc4ff', green: '#6dffa4' };

export function makeFinish(M) {
  const F = {};
  // Polished ceramic: a black mirror with a clear coat, so it shows the studio's lights as sharp streaks.
  const ceramic = (color) => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, specularIntensity: 0.8 });
  F.ceramic = ceramic(COL.ceramic); F.ceramic.name = 'black ceramic';
  F.dial = ceramic(COL.dial); F.dial.roughness = 0.16;
  F.enamel = new THREE.MeshPhysicalMaterial({ color: COL.enamel, metalness: 0, roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.5 });
  F.grey = new THREE.MeshStandardMaterial({ color: COL.grey, metalness: 0, roughness: 0.6 });
  F.red = new THREE.MeshPhysicalMaterial({ color: COL.red, metalness: 0, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  F.bronze = new THREE.MeshPhysicalMaterial({ color: COL.bronze, metalness: 1, roughness: 0.3 });   // the counter's ring: satin
  F.bronzeHand = F.bronze.clone(); F.bronzeHand.roughness = 0.2;
  F.ink = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0, roughness: 0.55 });          // print on the bronze
  F.hand = M.rhodium;                                                                                  // rhodium-plated hands and frames [M]
  const lume = (glow, strength) => { const m = M.lume.clone(); m.color.set(COL.lume); m.userData.lume = { color: glow, strength }; return m; };
  F.lume = lume(GLOW.blue, 1);        // markers and every hand's lume [M] "All other hands and indexes ... filled with white Super-LumiNova"
  F.lumeGreen = lume(GLOW.green, 1);  // the minute hand, as on the other Diver 300M [P] (inferred for this watch)
  F.lumePip = lume(GLOW.green, 1);    // the bezel's pip
  return F;
}
