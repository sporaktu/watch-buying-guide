// The Black Bay One's own colours and what glows at night. The steel is the kit's, unchanged: M.polished for the bezel's
// slope, the flanks, the lug bevels, the crown and rows 2 to 4; M.brushed for the lug tops and rows 1 and 5. Sources in
// research/watch3d/black-bay-one-41.md: [R] sampled from Tudor's launch photographs, [S] from the sibling's.

export const COL = {
  // The dial is a blue sunray: navy in shade, royal blue where the rays catch the light. Tudor's launch photograph 7 reads
  // 37 43 77 in shade, 54 67 112 between and 92 118 169 in the bright wedge. (The dealers' copy of the front picture reads
  // teal, 4 49 70: it has lost its colour profile and its red is cut off at 0, so it is not a colour source.)
  dialShade: [37, 43, 77],   // [R] targets on screen, straight on, 10% a channel
  dialMid: [54, 67, 112],
  dialBright: [92, 118, 169],
  print: '#eef0f4',          // [R] white print with a faint silver sheen
  lume: '#eeefee',           // [R] 222 221 225 in a dim photograph, 225 226 225 on the front picture: neutral white
  night: '#55edb0',          // [S] green, 126 229 195 at the exposed core of the sibling's glow; Tudor's own Ranger lume picture is the same mint
};

// The crystal: how strongly its two shells reflect. The kit's own strength lays a veil over a dark dial at a slant.
// capOuter and capInner are the most each shell may lighten the picture, as a share of full white, when it mirrors a lamp.
export const CRYSTAL = { outer: 0.12, inner: 0.05, capOuter: 0.1, capInner: 0.04 };

/** Tags a material that glows. */
export function lumeTag(material, strength = 1) {
  material.userData.lume = { color: COL.night, strength };
  return material;
}

/** The kit's shared lume material, set to this watch's white. Hands and applied markers all use M.lume. */
export function applyLume(M) {
  M.lume.color.set(COL.lume);
  lumeTag(M.lume);
}
