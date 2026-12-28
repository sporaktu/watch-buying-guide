// This watch's finishes, one set for all its parts: the Supersede's steel (families/supersede) under the names the shared parts ask for, and
// what is this watch's own: the blue, the red, the green lume.
import * as THREE from '../../vendor/three.module.js';
import { facetMetal, ROOMS, TWELVE } from '../../kit/facet.js';
import { makeMetal, STEEL } from '../../families/supersede/metal.js';
import { POLISH, TEETH } from '../../families/supersede/rooms.js';

// sRGB. Where each was sampled: research/watch3d/horage-supersede-dual-time.md.
export const COL = {
  print: 0xeef1f4, red: 0xc80d02, redPrint: 0xe0281c, pointer: 0xc41f1c,
  disc: '#e4e4e3', discInk: '#17181a',
  lumeDay: 0xdde6de, lumeNight: '#6dff8e',       // "Swiss Super LumiNova that glows green" [M]
};

export function makeFinish(M, renderer) {
  const S = makeMetal(M, renderer), F = {};
  F.polished = S.polish(); F.bright = S.polish(); F.polishedAO = S.polish(M.polished, { shaded: true });
  F.bridge = S.polish(M.polished, { light: POLISH.replace('return all', 'return 0.6 * all') });      // the movement's bevels, a step quieter behind the glass
  F.brushed = S.brushed('satin'); F.brushedAO = S.brushed('band', { shaded: true }); F.satin = S.brushed('band'); F.ring = S.brushed('ring');
  F.spark = S.polish(M.polished, { light: TEETH });                // small facets: the bezel's teeth, the crown
  F.frost = new THREE.MeshPhysicalMaterial({ color: STEEL, metalness: 1, roughness: 0.5 });      // the V cuts between the teeth, the crown's H
  F.rehaut = S.brushed('ring', { shaded: true });
  F.rhodium = facetMetal(M.rhodium, { light: ROOMS.marker(TWELVE) });   // the markers and the date's frame
  F.hands = facetMetal(M.rhodium, { light: ROOMS.hand(TWELVE, 13) });
  F.rhodium.userData.sparkle = { room: 'sharp', strength: 1 };          // the frosted bevel round the date is a clone of it (markers.js), and must stay in this light
  F.dateDisc = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.55 });
  F.red = new THREE.MeshPhysicalMaterial({ color: COL.red, metalness: 0, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.25 });
  F.lume = new THREE.MeshStandardMaterial({ color: COL.lumeDay, metalness: 0, roughness: 0.65 });
  F.lume.userData.lume = { color: COL.lumeNight, strength: 1 };
  F.engrave = new THREE.MeshStandardMaterial({ color: 0x3c3e41, metalness: 0.5, roughness: 0.7 });
  F.shadow = new THREE.MeshStandardMaterial({ color: 0x08090b, metalness: 0.3, roughness: 0.7 });
  return {
    F,
    /** The set for the bracelet and the end links, with the tops of the centre links in the finish asked for: 'polished' or 'brushed'. The caller frees `centre`. */
    links: (kind) => ({ ...F, centre: kind === 'brushed' ? S.brushed('band', { shaded: true }) : S.polish(M.polished, { shaded: true }) }),
    dispose() { for (const m of Object.values(F)) m.dispose(); S.dispose(); },
  };
}
