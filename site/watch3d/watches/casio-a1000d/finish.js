// This watch's own materials beside the kit's steels (M). One place, so that parts built apart match. A part that needs a
// map of its own clones the material here and adds it; it does not change colour, metalness or roughness.
import * as THREE from '../../vendor/three.module.js';

// Sampled on Casio's front picture unless it says otherwise (research/watch3d/casio-a1000d.md).
export const COL = {
  ground: 0xa6a79b,      // [R] the display's reflector: a warm grey
  digit: 0x14181f,       // [R] a lit segment seen straight on: blue-black
  digitSide: 0x0d4a78,   // [R] the same from the side, Helveti's macro 78117: plainly blue
  print: 0x24282c,       // [R] ILLUMINATOR, WATER RESIST
  pearl: 0xc9d2d3,       // [R] the mother-of-pearl's average
  pearlLight: 0xf2f7f7, pearlDark: 0xa9b6b7,   // [R]
  light: '#e4edff',      // [M] "LED: White"; how cool a white is an estimate
};

export function makeFinish(M) {
  const F = {};
  F.polished = M.polished.clone();
  F.edge = M.polished.clone();                   // the thin bright lines between faces
  F.edge.roughness = 0.12;
  F.brushed = M.brushed.clone();
  F.satin = M.satin.clone();
  // The reflector behind the liquid crystal: matt with a slight sheen. The only thing on this watch that gives light, so the
  // only thing tagged: the LED lights it from behind.
  F.ground = new THREE.MeshPhysicalMaterial({ color: COL.ground, metalness: 0, roughness: 0.62, sheen: 0.2, sheenRoughness: 0.5 });
  F.ground.userData.lume = { color: COL.light, strength: 0.62 };
  F.digit = new THREE.MeshStandardMaterial({ color: COL.digit, metalness: 0, roughness: 0.6, envMapIntensity: 0.35, side: THREE.DoubleSide });
  F.digitShadow = new THREE.MeshBasicMaterial({ color: 0x23261f, transparent: true, opacity: 0.17, depthWrite: false });
  F.wash = new THREE.MeshBasicMaterial({ color: 0xf1f5ff, transparent: true, opacity: 0, depthWrite: false });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.55 });
  F.dark = new THREE.MeshStandardMaterial({ color: 0x0a0b0d, metalness: 0.3, roughness: 0.7 });      // gaps that must read as depth
  return F;
}
