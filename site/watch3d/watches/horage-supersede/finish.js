// This watch's finishes, beside the kit's (M). One place, so parts built apart match. A part that needs a map of its own clones a
// material here and adds the map; it does not change the colour, metalness or roughness. If a finish reads wrong, say so. Two
// exceptions: dial.js owns the dial's blue, movement.js the plating and gilding.
import * as THREE from '../../vendor/three.module.js';
import { facetMetal, ROOMS, TWELVE } from '../../kit/facet.js';
import { makeMetal, STEEL } from '../../families/supersede/metal.js';
import { TEETH } from '../../families/supersede/rooms.js';
import { makeRoom } from './room.js';

// sRGB hex. Where each was sampled: research/watch3d/horage-supersede.md.
export const COL = {
  steel: STEEL,                          // 904L, a shade whiter than the kit's 316L (#c9cbce)
  dialSeen: 0x2c538b, dialSeenLight: 0x4174b5, dialSeenDark: 0x0f2c4c,   // the dial as daylight photos show it
  dialMakerLight: 0x0189c9, dialMakerDark: 0x06182c,                     // and in the maker's studio picture
  print: 0xeef1f4,
  lumeDay: 0xdfe8e4,                     // white with a breath of green
  lumeNight: '#35d5ee', pipNight: '#6dff8e',                             // [M] says blue; turquoise on three pictures of it glowing [R]. The bezel's pip is green [M]
  orange: 0xf0641e, dateDisc: 0xe4e6e8, dateInk: 0x15181c,
  grey: 0xb2b4b6,                        // the bezel's blasted ring
  jewel: 0x8d2f78,
};

// The bezel's polished quarter is one shallow cone, and in the steel's own light room it would be one flat gray that reads as matte. Photographs show
// it running from black to white along its arc, the frosted marks light on the dark part and dark on the light. So it mirrors soft strips about
// 25 degrees apart: some of the arc is always on one and some always between. The body of a function of d, as kit/facet.js takes it.
const STRIPS = `return mix( 0.05, 1.7, smoothstep( 0.2, 0.85, 0.5 + 0.5 * cos( 13.0 * ( 0.72 * d.x - 0.69 * d.y ) + 1.3 ) ) );`;

/** The steel is the Supersede's own (families/supersede), the same as on the Dual Time. renderer: none in a check that runs in node. */
export function makeFinish(M, renderer) {
  const S = makeMetal(M, renderer), room = renderer ? makeRoom(renderer) : null, F = {}, lit = (m) => { if (room) { m.envMap = room.steel; m.envMapIntensity = 1; } return m; };
  F.polished = S.polish(); F.bright = S.polish();          // edges and broad flat polished faces
  F.polishedAO = S.polish(M.polished, { shaded: true });   // the same with vertex shade: centre links and end links
  F.insert = S.polish(M.polished, { light: STRIPS });      // the bezel's polished quarter
  F.spark = S.polish(M.polished, { light: TEETH });        // small facets: the bezel's teeth, the crown
  F.brushed = S.brushed('satin'); F.brushedAO = S.brushed('band', { shaded: true }); F.satin = S.brushed('band'); F.ring = S.brushed('ring');
  F.rehaut = S.brushed('ring', { shaded: true });          // glass.js colours it: the dial it mirrors
  F.mirror = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.35, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.1 });   // the polished rehaut; glass.js paints what it shows
  F.frost = new THREE.MeshPhysicalMaterial({ color: COL.steel, metalness: 1, roughness: 0.5 });        // the teeth's end facets
  F.blasted = lit(new THREE.MeshPhysicalMaterial({ color: COL.grey, metalness: 1, roughness: 0.62 })); // the bezel's sunk grey ring
  F.bridge = S.bridge();                     // the movement's bevels
  F.rhodium = M.rhodium.clone();             // markers, date frame
  F.hands = facetMetal(M.rhodium, { light: ROOMS.hand(TWELVE, 13) });      // the hour and minute hands, as on the Dual Time
  F.dial = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.75, roughness: 0.4, clearcoat: 0, envMapIntensity: 1 });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0.05, roughness: 0.55 });
  F.dateDisc = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.55 });
  F.orange = new THREE.MeshPhysicalMaterial({ color: 0xe25708, metalness: 0, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  F.lume = new THREE.MeshStandardMaterial({ color: COL.lumeDay, metalness: 0, roughness: 0.65 });
  F.lume.userData.lume = { color: COL.lumeNight, strength: 1 };
  F.pip = F.lume.clone(); F.pip.userData.lume = { color: COL.pipNight, strength: 0.9 };
  F.engrave = new THREE.MeshStandardMaterial({ color: 0x55575a, metalness: 0.5, roughness: 0.7 });       // floor of a cut letter
  F.shadow = new THREE.MeshStandardMaterial({ color: 0x08090b, metalness: 0.3, roughness: 0.7 });        // joints, screw slots
  return { F, dispose() { if (F.mirror.map) F.mirror.map.dispose(); for (const m of Object.values(F)) m.dispose(); S.dispose(); if (room) room.dispose(); } };
}
