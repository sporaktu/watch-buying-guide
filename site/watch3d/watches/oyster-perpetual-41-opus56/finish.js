// This watch's own finishes, made once by index.js and handed to every part as F. The rest of the steel is the kit's
// (M.polished, M.brushed and their AO twins). Colours were judged against the maker's front picture; see the research file.
import * as THREE from '../../vendor/three.module.js';

/** The green lacquer, sampled on the maker's picture at 0,113,66 (upper half) and 0,93,52 (lower half): one even colour. */
export const GREEN = '#00683b';
export const WHITE = '#f4f5f1';   // the print
export const LUME = { color: '#3a8cff', strength: 1 };   // Chromalight's blue at night

export function makeFinish(M) {
  // The bezel's dome: a wide mirror. Brighter than the kit's steel, because a dome shows mostly the dark floor of the room.
  const bezel = M.polished.clone();
  bezel.color.set(0xe6e8ea); bezel.roughness = 0.04; bezel.envMapIntensity = 1.15;
  // The rehaut and the ledge above it: bright polished steel, never tinted by the dial. Not the kit's grey M.rehaut.
  const rehaut = M.polished.clone();
  rehaut.color.set(0xe2e4e6); rehaut.roughness = 0.16; rehaut.envMapIntensity = 1.1;
  // 18 ct white gold: the coronet, the marker frames and the hands.
  const gold = M.rhodium.clone();
  gold.color.set(0xeceded); gold.roughness = 0.05;
  // Gloss lacquer: a coloured body under a thin clear mirror. dial.js puts its painted canvas on it as the map.
  const lacquer = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.55, specularIntensity: 0.5,
    clearcoat: 0.6, clearcoatRoughness: 0.03, envMapIntensity: 0.55,
  });
  // Chromalight: off-white by day, blue at night. The only lume material on the watch.
  const lume = M.lume.clone();
  lume.color.set(0xf3f4ef);
  lume.userData.lume = { ...LUME };
  return { bezel, rehaut, gold, lacquer, lume };
}
