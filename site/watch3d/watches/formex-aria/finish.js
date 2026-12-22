// The Aria's own finishes, beside the kit's (M). index.js makes them once and hands them to every part as F, so parts
// built separately match. A part that needs a map of its own clones a material here and adds the map; it does not change
// the colour or the roughness. The satin ones need surface coordinates: uv = mm / BRUSH_TILE, u along the grain.
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';

/** Colours read off the pictures, sRGB. Dial: medians of evenly lit areas of the maker's square-on picture. */
export const COL = {
  ti: 0xa2a09d,         // grade 5 titanium, satin: a shade paler and more neutral than the kit's grade 2
  tiPolished: 0xbdbab6, // the same, polished: a little darker and warmer than steel
  dial: 0x44494d,       // Ardesia Grey: comes out at (72,77,83) in the page's light, as in the maker's picture
  sub: 0x393d42,        // the ribbed small seconds, a shade darker
  lume: 0xb95c38,       // the lume by day: burnt orange
};
/**
 * The lume by night: green with a touch of blue, one colour everywhere. The maker's night picture reads (105,244,187).
 * The page lays the glow's halo over the glow itself, which fills up the blue: '#38efa9' came out cyan (104,255,255). So
 * the tag holds less blue than the picture shows.
 */
export const GLOW = '#38ef70';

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
  // Faces of hands and markers. The numbers are linear and over 1 on purpose: small level faces mirror only the page's dim
  // middle, and as plain rose gold (236,183,149) they came out brown (180,139,117) where the maker's picture has 165 to 255.
  F.copper = new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.28 });
  F.copper.color.setRGB(1.18, 0.7, 0.48);
  F.copperPol = F.copper.clone(); F.copperPol.roughness = 0.15;        // their cut facets
  F.print = new THREE.MeshStandardMaterial({ color: 0xd9a180, metalness: 0.5, roughness: 0.45 });        // minute ticks, SWISS MADE
  F.lume = M.lume.clone();
  F.lume.color.set(COL.lume);
  F.lume.userData.lume = { color: GLOW, strength: 1 };
  F.gap = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0, roughness: 0.9 });             // what lies dark behind seams
  return F;
}
