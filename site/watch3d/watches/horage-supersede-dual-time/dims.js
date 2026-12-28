// Sizes of the Horage Supersede Dual Time, mm. No three.js here, so checks can run in node.
// [M] the maker, [R] read off the maker's pictures by us, [E] estimate. Sources: research/watch3d/horage-supersede-dual-time.md.
// The case, crown, markers, hour and minute hands and movement are the Supersede Date's own parts (../horage-supersede/dims.js): laid over each
// other, the maker's two front pictures agree on all of them. What is this watch's own stands below.
import { D as DATE, checkDims as checkCase } from '../horage-supersede/dims.js';
import { BAND as DATE_BAND } from '../horage-supersede/band.js';

export const D = {
  ...DATE,
  thickness: 9.85,                                            // [M] shop page, product page (twice) and drawing; the Date's own page says 10.28
  // the glass: a flatter dome, which is where the 0.43 mm goes: case, bezel and back are as deep as the Date's
  glassEdgeZ: 7.42, glassTopZ: 7.8,                           // top [M] through the thickness, edge [E]
  // the fixed bezel's brushed ring, one shallow cone inside the teeth
  ringIn: 15.98, ringOut: 17.62,                              // [R] the brushing; a polished line on either side of it
  // the second time zone: a disc under the dial, seen through a window that runs 30 degrees either way of 9
  zoneR0: 5.2, zoneR1: 7.55, zoneHalf: 29.6,                  // [R] radii of the window, half its angle in degrees
  zoneZ: 3.3,                                                 // [E] height of the disc's face
  zoneNumR: 6.36, zoneCap: 1.32, zonePen: 0.14, zoneWide: 1.67, zoneDotR: 0.15,   // [R] middle of the numerals, the height, pen and width of their lines; the dots at the odd hours
  notch: 0.36, notchHalf: 0.16,                               // [R] the small tooth in the window's edge that the pointer ends in
  pointer: { r0: 7.58, r1: 9.0, half: 0.64 },                 // [R] the red triangle
  // seconds hand: a plain red needle with a broad tail
  seconds: { len: 14.45, w0: 0.34, w1: 0.13, hub: 0.78, tail: 5.05, tailW: 0.68, tailW0: 0.5 },   // [R]
};

// The bracelet: the Date's line and links, with the joints as the photographs of a real one show them (Worn & Wound 7, A Blog to Watch 25):
// 0.85 to 0.95 mm dark between two centre links, 0.3 to 0.4 between two outer ones, the ends of the bars well rounded.
export const BAND = {
  ...DATE_BAND,
  gapO: 0.2, gapC: 0.62,                                      // [R] between the flat tops, with the rounding below
  topO: 0.17, topC: 0.3,                                      // [R] rounding of the outer and the centre bars' upper corners
};

/** Lines of text for anything that does not add up. */
export function checkDims() {
  const f = checkCase(), near = (a, b, e, what) => { if (Math.abs(a - b) > e) f.push(`${what}: ${a.toFixed(2)}, should be ${b.toFixed(2)}`); };
  near(D.glassTopZ - D.backZ, D.thickness, 0.02, 'thickness');
  if (D.glassEdgeZ + 0.18 >= D.glassTopZ) f.push('the glass has no dome');
  if (D.zoneZ > D.dialZ - 0.1 || D.zoneZ < D.dialUnderZ) f.push('the second time zone\'s disc is not between the dial and the movement');
  if (D.zoneR0 < D.hour.hub + 0.5) f.push('the second time zone\'s window runs under the hands\' hub');
  if (D.pointer.r1 > D.markR0 - 0.3) f.push('the pointer touches the marker at 9');
  if (D.seconds.len > D.rehautR0 - 0.1) f.push('the seconds hand touches the rehaut');
  return f;
}
