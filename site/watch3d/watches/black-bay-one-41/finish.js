// The Black Bay One's own colours and what glows at night. Its steel and its gold are in steel.js. Sources in
// research/watch3d/black-bay-one-41.md: [R] sampled from Tudor's pictures, [S] from the sibling's.

export const COL = {
  print: '#eef0f4',          // [R] white print with a faint silver sheen
  lume: '#eeefee',           // [R] 222 221 225 in a dim photograph, 225 226 225 on the front picture: neutral white
  night: '#55edb0',          // [S] green, 126 229 195 at the exposed core of the sibling's glow; Tudor's own Ranger lume picture is the same mint
};

// The crystal: how strongly its two shells reflect. The kit's own strength lays a veil over a dark dial at a slant.
// capOuter and capInner are the most each shell may lighten the picture, as a share of full white, when it mirrors a lamp.
export const CRYSTAL = { outer: 0.12, inner: 0.05, capOuter: 0.1, capInner: 0.04 };

// The dials, a row each. shade and bright: the sunray's two ends; hot: the flare no ray goes past; ink: the print; wall and wallInk: the
// rehaut and the marks mirrored in it; grain: how much the strokes of the brushing show; gilt: hands and marker frames are yellow gold;
// cream: so is the lume's tint. All as the screen shows them, [R] from Tudor's front
// pictures (18.9 px a mm, 5th to 95th percentile of the plate between the markers), hot [E]. The blue's middle there is 12 33 53, a navy; Tudor's
// beauty shot has 23 43 75. (Launch photograph 7, 37 43 77 to 92 118 169, is the odd one out: this dial followed it at first and was too royal.) The two dark ones are a trace warmer than
// measured, because the crystal lays a cool veil of about 4 to 8 over them. A dark dial's wall is set as far under
// the picture's as the blue's is; a pale dial's is the picture's own.
const GILT = [230, 196, 126], BLACK = [22, 22, 22];
export const DIALS = {
  blue: { shade: [6, 21, 39], bright: [46, 72, 103], hot: [98, 128, 162], ink: [234, 236, 242], wall: [27, 29, 35], wallInk: [84, 88, 98], grain: 1 },
  anthracite: { shade: [22, 19, 14], bright: [79, 75, 68], hot: [122, 120, 114], ink: GILT, wall: [38, 35, 31], wallInk: [98, 86, 62], grain: 1, gilt: true, cream: true },
  'light-champagne': { shade: [141, 136, 110], bright: [219, 215, 193], hot: [246, 243, 228], ink: BLACK, wall: [100, 97, 88], wallInk: [46, 45, 42], grain: 0.5 },
  black: { shade: [5, 3, 1], bright: [32, 29, 26], hot: [94, 95, 97], ink: GILT, wall: [38, 33, 27], wallInk: [98, 86, 62], grain: 1, gilt: true, cream: true },
  silver: { shade: [153, 153, 153], bright: [220, 220, 220], hot: [245, 245, 245], ink: BLACK, wall: [120, 119, 120], wallInk: [54, 54, 54], grain: 0.5, gilt: true, cream: true },
  champagne: { shade: [159, 121, 57], bright: [233, 195, 125], hot: [250, 227, 174], ink: BLACK, wall: [118, 102, 71], wallInk: [54, 46, 30], grain: 0.5, gilt: true, cream: true },
};

const CREAM = '#f7f4da';           // [R] 244 242 215 beside the white lume's 232 232 232 on the fronts

/** The lume's cream tint, made when a version first asks and then shared by its parts: cream(). */
export function makeExtras(M, keep) {
  let cream = null;
  return {
    /** The cream lume: glows as the white does. */
    cream: () => { if (!cream) { cream = M.lume.clone(); keep(cream); cream.color.set(CREAM); } return cream; },
    dispose() { if (cream) cream.dispose(); },
  };
}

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
