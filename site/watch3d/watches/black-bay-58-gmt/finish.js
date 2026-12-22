// The Black Bay 58 GMT's own colours and materials, beside the kit's steels (M). One place, so that parts built
// separately match. Sampled on the maker's front picture and on press close-ups; see the research file, "Colours".
// A part that needs a map of its own (the dial's print, the insert) clones the material here and adds the map.
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  gilt: 0xe2b083,        // hands, applied markers' rings: a pink-leaning gold (maker #f6cda5 lit, close-up #bb835e in shade)
  giltPrint: '#d3a273',  // the same gold printed flat: dial text, minute track
  bezelPrint: '#cf9c6c', // numerals, dots and triangle on the insert
  dial: '#0c0e12',       // charcoal black
  bezelBlack: '#0e0f12', // insert from 18 through 24 to 6
  burgundy: '#700e25',   // insert from 6 through 12 to 18: set beside the maker's front picture
  lume: 0xefedd0,        // cream
  dateDisc: '#f1f0cc',
  dateInk: '#050506',
  dateFrame: 0x08090b,   // the window's sloped frame
  glow: '#2be494',       // night: median of the lit lume in a press picture; strength 0.28 below draws it at that colour
};

/** Call once in build(), before any part: it tags M.lume, and the parts' clones keep the tag. */
export function makeFinish(M) {
  M.lume.color.set(COL.lume);
  M.lume.userData.lume = { color: COL.glow, strength: 0.28 };
  const F = {};
  F.gilt = new THREE.MeshPhysicalMaterial({ name: 'gilt', color: COL.gilt, metalness: 1, roughness: 0.1 });
  // The hands' flat tops: the same gold, a touch softer, so they never go black when they mirror the dark room.
  F.giltSoft = new THREE.MeshPhysicalMaterial({ name: 'giltSoft', color: COL.gilt, metalness: 1, roughness: 0.24, envMapIntensity: 1.15 });
  F.dateFrame = new THREE.MeshStandardMaterial({ name: 'dateFrame', color: COL.dateFrame, metalness: 0, roughness: 0.55 });
  return F;
}
