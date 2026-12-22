// The Aria's own finishes, beside the kit's (M). index.js makes them once and hands them to every part as F, so parts
// built separately match. A part that needs a map of its own clones a material here and adds the map; it does not change
// the colour or the roughness. The satin ones need surface coordinates: uv = mm / BRUSH_TILE, u along the grain.
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';

/** Colours read off the pictures, sRGB. Dial and copper: medians of evenly lit areas of the maker's square-on picture. */
export const COL = {
  ti: 0xa9a6a1,         // grade 5 titanium, satin: a shade paler than the kit's grade 2
  tiPolished: 0xbdbab6, // the same, polished: a little darker and warmer than steel
  dial: 0x474c52,       // Ardesia Grey: slate with a breath of blue (72,77,83) in even light
  sub: 0x3e4349,        // the ribbed small seconds, a shade darker
  copper: 0xecb795,     // hands, markers, logo and print: pale rose gold
  lume: 0xd0693f,       // the lume by day: burnt orange
};
/** The lume by night: green with a touch of blue, one colour everywhere (night pictures: 56,239,169). */
export const GLOW = '#38efa9';

export function makeFinish(M) {
  const F = {};
  const { satin, satinAO, blasted, tooth } = makeTitanium(M);
  F.ti = satin; F.ti.color.set(COL.ti); F.ti.roughness = 0.42;          // brushed: case top and flank, bezel top, links, back
  F.tiAO = satinAO; F.tiAO.color.set(COL.ti); F.tiAO.roughness = 0.42;  // the same with darkened corners in the vertex colours
  F.blast = blasted;                                                    // matt grounds of engravings, the crown's sunk field
  F.tooth = tooth;                                                      // the kit's map of blasting pits
  F.pol = M.polished.clone(); F.pol.color.set(COL.tiPolished); F.pol.roughness = 0.07;   // polished: chamfers, bezel slope, notch bevels
  F.polAO = F.pol.clone(); F.polAO.vertexColors = true;
  F.dial = new THREE.MeshPhysicalMaterial({ color: COL.dial, metalness: 0.25, roughness: 0.58 });
  F.sub = F.dial.clone(); F.sub.color.set(COL.sub);
  F.copper = new THREE.MeshPhysicalMaterial({ color: COL.copper, metalness: 1, roughness: 0.16 });       // faces of hands and markers
  F.copperPol = F.copper.clone(); F.copperPol.roughness = 0.06;         // their cut facets
  F.print = new THREE.MeshStandardMaterial({ color: 0xd9a180, metalness: 0.5, roughness: 0.45 });        // minute ticks, SWISS MADE
  F.lume = M.lume.clone();
  F.lume.color.set(COL.lume);
  F.lume.userData.lume = { color: GLOW, strength: 1 };
  F.gap = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0, roughness: 0.9 });             // what lies dark behind seams
  return F;
}
