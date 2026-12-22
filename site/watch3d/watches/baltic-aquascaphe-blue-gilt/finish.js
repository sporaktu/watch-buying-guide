// This watch's own finishes, beside the kit's (M). index.js makes them once and hands them to every part as F, so parts match.
// Parts in a brushed finish need surface coordinates: uv = mm / BRUSH_TILE, u along the grain (kit/geo.js).
import * as THREE from '../../vendor/three.module.js';
import { broad, drawnRoom, tent, window1 } from './room.js';

/** Colours, sRGB. Sampled on Baltic's front picture; the research file says where. */
export const COL = {
  dialLight: '#12344d',    // the dial where the light falls, at 2
  dialMid: '#00294a',      // at 3
  dialDark: '#00090f',     // toward 12, and at 5 and 7
  insert: '#04203d',       // the bezel insert: (12,56,85) at the top, (0,8,37) at the bottom
  gilt: '#d2a466',         // the printed gilt: BALTIC peaks at (215,180,120)
  giltDeep: '#8d6433',
  lume: '#d6bd93',         // aged cream: dots (207,183,138), 12 (216,191,148), triangle at 6 in the cut (200,171,137)
  lumeBezel: '#e9d8bb',
};
/** Super-LumiNova C1 as Baltic's night picture shows it: green, (128,224,114) on the dial, (125,223,111) on the bezel, (117,199,101)
 *  on its figures. */
export const GLOW = '#7fca79';       // as given to the kit's glow, which adds yellow and light: it comes out near (129,224,115), as
// on Baltic's picture

/** A room for a material: `studio` is its strength in the ordinary light, `shop` in the display case, `kind` the case's room
 *  for it, 'sharp' or 'soft'. */
export function lit(m, room, studio, shop, kind) {
  if (room) m.envMap = room;
  m.envMapIntensity = studio;
  if (shop) m.userData.sparkle = { ...(kind ? { room: kind } : {}), strength: shop / studio };
  return m;
}
export const glow = (m, strength, color = GLOW) => { m.userData.lume = { color, strength }; return m; };

export function makeFinish(M, renderer) {
  const F = {}, room = (level) => (renderer ? drawnRoom(renderer, level) : null);     // none in the checks that run in node
  F.tent = room(tent); F.broad = room(broad); F.window = room(window1);
  // steel
  F.satin = M.brushed; F.satinAO = M.brushedAO;                       // the case, the bezel's rings, the edge links, the clasp
  F.polished = lit(M.polished.clone(), F.tent, 1, 1);
  F.bead = lit(M.polishedAO.clone(), F.tent, 1, 1.4, 'sharp'); F.bead.roughness = 0.085;
  F.bevel = lit(M.polished.clone(), F.broad, 0.95, 0.95, 'soft'); F.bevel.roughness = 0.12;          // broad flat polished faces
  F.side = lit(M.polishedAO.clone(), F.broad, 0.9, 0.85, 'soft'); F.side.roughness = 0.2;            // the links' flat sides
  F.hand = lit(M.rhodium.clone(), F.broad, 1, 1, 'soft'); F.hand.roughness = 0.1; F.hand.color.set('#eceef0');  // white polished steel
  F.core = M.polishedAO.clone(); F.core.color.set('#3a3c3f'); F.core.roughness = 0.45;               // steel deep between the beads
  F.gap = new THREE.MeshStandardMaterial({ color: 0x0b0c0d, metalness: 0.2, roughness: 0.7 });       // holes and shadow
  // gilt: raised or flat metal parts; print on a canvas uses COL.gilt with metalness about 0.6 in the canvas's surface map
  F.gilt = lit(new THREE.MeshPhysicalMaterial({ color: COL.gilt, metalness: 1, roughness: 0.3 }), F.broad, 1, 1, 'soft');
  // lume: grained cream paste
  F.lume = glow(M.lume.clone(), 0.36); F.lume.color.set(COL.lume);
  F.lumeBezel = glow(M.lume.clone(), 0.36); F.lumeBezel.color.set(COL.lumeBezel);
  return F;
}
