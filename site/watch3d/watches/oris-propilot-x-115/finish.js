// The ProPilot X's own finishes, beside the kit's (M). index.js makes them once and hands them to every part as F, so parts
// built separately match. Satin ones need surface coordinates: uv = mm / BRUSH_TILE, u along the grain. Blasted ones
// need uv = (x, y) in mm / BRUSH_TILE for their pits; kit/finishes.js's plate() gives (x, y) in mm, so run its faces
// through tile() below. A part that needs a map of its own clones a material here; it does not change its colour.
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';
import { makeFinishes } from '../../kit/finishes.js';
import { BRUSH_TILE } from '../../kit/geo.js';

/** Colours read off the pictures, sRGB: medians of evenly lit areas (research/watch3d/oris-propilot-x-115.md). */
export const COL = {
  ti: 0xaeafb0,         // brushed titanium of case and bracelet: (146,143,139) to (208,208,208) on the maker's pictures
  dial: 0x5a5a5d,       // the blasted, dark grey dial plate: (86..123) on every picture, a trace of violet in warm light
  flange: 0x646466,     // the sloped ring round it, the same finish a little lighter
  bridge: 0xb3b2ae,     // blasted bridges of the calibre: (172,170,165) to (197,197,197)
  steel: 0xc2c3c5,      // screws, steel wheels, springs
  gilt: 0xd9b25f,       // wheels of the train
  print: 0xe9ebea,      // all white print, the power reserve's sector and hand among it; lume are the hours, the two hands and the small seconds hand
  lume: 0xeef0ec,
  ink: 0x1b1b1d,        // engravings and the figures on white
};
/** By night: cyan, (0, 226, 244) in the middle of the glowing parts on the maker's night picture. */
export const GLOW = '#12dcf2';

export function makeFinish(M) {
  const F = {};
  const { satin, satinAO, blasted, tooth } = makeTitanium(M);
  F.ti = satin; F.ti.color.set(COL.ti); F.ti.roughness = 0.36; F.ti.metalness = 0.92;          // every brushed face of case, bezel, links, clasp, crown
  F.tiAO = satinAO; F.tiAO.color.set(COL.ti); F.tiAO.roughness = 0.36; F.tiAO.metalness = 0.92;  // the same with darkened corners in the vertex colours
  F.tooth = tooth;
  // the narrow bevels along edges: the same metal cut smooth, so they draw a bright line without being a mirror
  F.edge = new THREE.MeshPhysicalMaterial({ color: 0xb7b8b8, metalness: 1, roughness: 0.24 });
  F.tiBlast = blasted; F.tiBlast.color.set(0x8a8783);                   // grounds of engravings, crown's end face, notches
  // the blasting of dial and bridges is finer than the kit's: about 70 grains to the millimetre on the macro pictures
  F.toothFine = tooth.clone(); F.toothFine.repeat.set(2.5, 2.5); F.toothFine.needsUpdate = true;
  const pits = (color, metalness, roughness, depth) => new THREE.MeshPhysicalMaterial({ color, metalness, roughness, normalMap: F.toothFine, normalScale: new THREE.Vector2(depth, depth) });
  F.dial = pits(COL.dial, 0.55, 0.6, 0.55);
  F.flange = pits(COL.flange, 0.55, 0.6, 0.55);
  F.bridge = pits(COL.bridge, 0.9, 0.46, 0.34);                          // top faces of plates and bridges, front and back
  F.bridgeWall = new THREE.MeshPhysicalMaterial({ color: 0x8f8f8d, metalness: 0.95, roughness: 0.34 });   // their upright walls
  F.steel = new THREE.MeshPhysicalMaterial({ color: COL.steel, metalness: 1, roughness: 0.2 });           // screws, springs, levers
  F.steelDark = new THREE.MeshPhysicalMaterial({ color: 0x77797c, metalness: 1, roughness: 0.3 });        // steel wheels and pinions in shade
  F.gilt = new THREE.MeshPhysicalMaterial({ color: COL.gilt, metalness: 1, roughness: 0.26 });            // wheels' faces
  F.giltEdge = new THREE.MeshPhysicalMaterial({ color: 0xe8c77c, metalness: 1, roughness: 0.14 });        // teeth, balance rim
  F.fin = makeFinishes(M);                                              // the kit's movement finishes: F.fin.ruby, F.fin.grain() ...
  F.laser = new THREE.MeshPhysicalMaterial({ color: 0x7f7d80, metalness: 0.6, roughness: 0.55 });         // LIFT, burnt grey into the clasp's cover
  F.laserEdge = new THREE.MeshPhysicalMaterial({ color: 0x3f3d41, metalness: 0.5, roughness: 0.6 });      // and its darker outline
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.55 });
  F.ink = new THREE.MeshStandardMaterial({ color: COL.ink, metalness: 0.2, roughness: 0.7 });
  F.lume = M.lume.clone();
  F.lume.color.set(COL.lume);
  F.lume.userData.lume = { color: GLOW, strength: 1 };
  F.gap = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0, roughness: 0.9 });              // what lies dark behind seams
  return F;
}

/** Turn a geometry's uv from mm into tiles of the kit's maps, in place. */
export function tile(g) {
  const u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / BRUSH_TILE, u.getY(i) / BRUSH_TILE);
  return g;
}

/** Free what makeFinish made. */
export function dropFinish(F) {
  F.tooth.dispose(); F.toothFine.dispose();
  for (const m of [F.ti, F.tiAO]) { m.map.dispose(); m.normalMap.dispose(); }
  for (const m of Object.values(F)) if (m && m.isMaterial) m.dispose();
  for (const m of Object.values(F.fin)) if (m && m.isMaterial) m.dispose();
}
