// The Sub 300 Aquamarine's own finishes, beside the kit's (M). index.js makes them once and hands them to every part as F,
// so parts match. Parts in a brushed finish need surface coordinates: uv = mm / BRUSH_TILE, u along the grain.
import * as THREE from '../../vendor/three.module.js';
import { broad, drawnRoom, glass, level } from './room.js';

/** Colours, sRGB. The dial stands between Doxa's own render (8,214,218) and its photographs, which are paler. */
export const COL = {
  dial: '#16c7cb',
  figure: '#14bfc6',     // the enamel in the bezel's outer figures and the fish
  black: '#0c0d0e',
  white: '#f4f5ef',
  lume: '#eff0e2',
  steel: '#cfd1d4',
};
/** Super-LumiNova as two night photographs show it: green on the dial and hands; the bezel's dot glows in its own colour. */
export const GLOW = '#18da74', GLOW_DOT = '#1fb8b0';

/** A share of the room for a material: `studio` in the ordinary light, `shop` in the display case (`room` there: sharp or soft). */
export function lit(m, room, studio, shop, kind) {
  m.envMap = room; m.envMapIntensity = studio;
  if (shop) m.userData.sparkle = { ...(kind ? { room: kind } : {}), strength: shop / studio };
  return m;
}

export function makeFinish(M, renderer) {
  const F = {}, room = renderer ? drawnRoom(renderer, level) : null;     // none in the checks that run without a browser
  F.room = room; F.broadRoom = renderer ? drawnRoom(renderer, broad) : null; F.glassRoom = renderer ? drawnRoom(renderer, glass) : null;
  F.polished = lit(M.polished.clone(), room, 1);
  F.bead = lit(M.polishedAO.clone(), room, 1, 1.45, 'sharp'); F.bead.roughness = 0.09;
  // the flanks and the bezel's skirt: broad plain walls, each turned to one patch of the room. Between two of the case's
  // lamps the sharp room left them black; the soft one keeps a slow run of tone along them
  F.flank = lit(M.polished.clone(), F.broadRoom, 1, 1, 'soft'); F.flank.roughness = 0.1;
  // the links' flat sides: one plane each, so a sharp room shows them all white or all black
  F.side = lit(M.polishedAO.clone(), F.broadRoom, 0.95, 0.8, 'soft'); F.side.roughness = 0.17;
  // the bezel's flat outer ring is polished, but softly: on every photograph it shows an even tone, never a sharp room
  F.bezel = lit(M.polished.clone(), room, 0.85, 0.8, 'soft'); F.bezel.color.set('#d3d5d8'); F.bezel.roughness = 0.17;
  F.teeth = lit(M.polished.clone(), room, 0.95); F.teeth.roughness = 0.12; F.teeth.vertexColors = true;
  F.sunray = M.brushed.clone();                          // the minutes ring
  F.satin = M.brushed;
  F.satinAO = M.brushedAO;
  F.polishedAO = lit(M.polishedAO.clone(), room, 1);
  F.core = M.polishedAO.clone(); F.core.color.set('#3a3c3f'); F.core.roughness = 0.45;      // steel deep between the beads
  F.dial = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.5, specularIntensity: 0.45 });
  lit(F.dial, room, 0.4, 0.56, 'soft');                  // held down in the studio, which would bleach it
  F.block = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.3, specularIntensity: 0.6 });     // the indexes' black bars
  F.hand = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.46, specularIntensity: 0.5 });
  F.black = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.15 });
  F.enamel = new THREE.MeshPhysicalMaterial({ color: COL.figure, metalness: 0, roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.2 });
  for (const m of [F.enamel, F.block]) lit(m, room, 0.4, 0.5, 'soft');
  F.white = new THREE.MeshStandardMaterial({ color: 0xf3f3ef, metalness: 0, roughness: 0.6 });
  F.gap = new THREE.MeshStandardMaterial({ color: 0x0b0c0d, metalness: 0.2, roughness: 0.7 });
  F.lume = M.lume.clone(); F.lume.color.set(COL.lume);
  F.lume.userData.lume = { color: GLOW, strength: 0.32 };
  F.dot = F.enamel.clone(); F.dot.color.set(COL.figure);
  F.dot.userData.lume = { color: GLOW_DOT, strength: 0.07 };
  return F;
}
