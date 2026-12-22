// The Sub 300 Aquamarine's own finishes, beside the kit's (M). index.js makes them once and hands them to every part as F,
// so parts match. Parts in a brushed finish need surface coordinates: uv = mm / BRUSH_TILE, u along the grain.
import * as THREE from '../../vendor/three.module.js';

/** Colours, sRGB. The dial stands between Doxa's own render (8,214,218) and its photographs, which are paler. */
export const COL = {
  dial: '#12cbd0',
  figure: '#14bfc6',     // the enamel in the bezel's outer figures and the fish
  black: '#0c0d0e',
  white: '#f4f5ef',
  lume: '#eff0e2',
  steel: '#cfd1d4',
};
/** Super-LumiNova as two night photographs show it: green on the dial and hands; the bezel's dot glows in its own colour. */
export const GLOW = '#20e08a', GLOW_DOT = '#2fd6cf';

export function makeFinish(M) {
  const F = {};
  F.polished = M.polished;
  // the bezel's flat outer ring is polished, but softly: on every photograph it shows an even tone, never a sharp room
  F.bezel = M.polished.clone(); F.bezel.color.set('#d3d5d8'); F.bezel.roughness = 0.17;
  F.teeth = M.polished.clone(); F.teeth.roughness = 0.12; F.teeth.vertexColors = true;
  F.sunray = M.brushed.clone();                          // the minutes ring
  F.satin = M.brushed;
  F.satinAO = M.brushedAO;
  F.polishedAO = M.polishedAO;
  F.core = M.polishedAO.clone(); F.core.color.set('#8d9094'); F.core.roughness = 0.35;      // steel deep between the beads
  F.dial = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.5, specularIntensity: 0.45 });
  F.block = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.3, specularIntensity: 0.6 });     // the indexes' black bars
  F.hand = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.46, specularIntensity: 0.5 });
  F.black = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.15 });
  F.enamel = new THREE.MeshPhysicalMaterial({ color: COL.figure, metalness: 0, roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.2 });
  F.white = new THREE.MeshStandardMaterial({ color: 0xf3f3ef, metalness: 0, roughness: 0.6 });
  F.gap = new THREE.MeshStandardMaterial({ color: 0x0b0c0d, metalness: 0.2, roughness: 0.7 });
  F.lume = M.lume.clone(); F.lume.color.set(COL.lume);
  F.lume.userData.lume = { color: GLOW, strength: 0.5 };
  F.dot = F.enamel.clone(); F.dot.color.set(COL.figure);
  F.dot.userData.lume = { color: GLOW_DOT, strength: 0.45 };
  return F;
}
