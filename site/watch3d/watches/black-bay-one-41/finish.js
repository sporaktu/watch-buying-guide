// The Black Bay One's own colours and what glows at night. The steel is the kit's, unchanged: M.polished for the bezel's
// slope, the flanks, the lug bevels, the crown and rows 2 to 4; M.brushed for the lug tops and rows 1 and 5. What is yellow gold
// on a version is the same steel turned gold by the Datejust's own function (families/datejust/finish.js), with Tudor's curve. Sources in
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

// The dials, a row each. shade and bright: the sunray's two ends; hot: the flare no ray goes past; ink: the print; wall and wallInk: the
// rehaut and the marks mirrored in it; grain: how much the strokes of the brushing show; gilt: hands and marker frames are yellow gold;
// cream: so is the lume's tint. All as the screen shows them. The blue is from photograph 7 (above). The others are [R] from Tudor's front
// pictures (18.9 px a mm, 5th to 95th percentile of the plate between the markers), hot [E]. The two dark ones are a trace warmer than
// measured, because the crystal lays a cool veil of about 4 to 8 over them. A dark dial's wall is set as far under
// the picture's as the blue's is; a pale dial's is the picture's own.
const GILT = [230, 196, 126], BLACK = [22, 22, 22];
export const DIALS = {
  blue: { shade: COL.dialShade, bright: COL.dialBright, hot: [150, 180, 208], ink: [234, 236, 242], wall: [27, 29, 35], wallInk: [84, 88, 98], grain: 1 },
  anthracite: { shade: [22, 19, 14], bright: [79, 75, 68], hot: [122, 120, 114], ink: GILT, wall: [38, 35, 31], wallInk: [98, 86, 62], grain: 1, gilt: true, cream: true },
  'light-champagne': { shade: [141, 136, 110], bright: [219, 215, 193], hot: [246, 243, 228], ink: BLACK, wall: [100, 97, 88], wallInk: [46, 45, 42], grain: 0.5 },
  black: { shade: [5, 3, 1], bright: [32, 29, 26], hot: [94, 95, 97], ink: GILT, wall: [38, 33, 27], wallInk: [98, 86, 62], grain: 1, gilt: true, cream: true },
  silver: { shade: [153, 153, 153], bright: [220, 220, 220], hot: [245, 245, 245], ink: BLACK, wall: [120, 119, 120], wallInk: [54, 54, 54], grain: 0.5, gilt: true, cream: true },
  champagne: { shade: [159, 121, 57], bright: [233, 195, 125], hot: [250, 227, 174], ink: BLACK, wall: [118, 102, 71], wallInk: [54, 46, 30], grain: 0.5, gilt: true, cream: true },
};

// Tudor's yellow gold. The fronts of 79683 are the steel ones with the metal changed, so a steel pixel becomes a gold one along one curve:
// 225,000 pixels of bezel and links, correlation 0.98 on the bezel. It is a stronger yellow than Rolex's. The dark half is [E], a
// little redder and with more blue than the picture's, whose darkest places have no blue at all: that read as olive on a tipped bezel.
const YELLOW = { dark: [1.35, 0.94, 0.56], low: [1.97, 1.31, 0.48], high: [1.12, 1.02, 0.82], from: [0.62, 0.8, 0.34] };
const CREAM = '#f7f4da';           // [R] 244 242 215 beside the white lume's 232 232 232 on the fronts

/** What some versions have and the others do not, made when a version first asks and then shared by its parts: gold(), cream(). */
export function makeExtras(M, keep) {
  let gold = null, cream = null;
  const made = [], own = (m) => { made.push(m); keep(m); return m; };
  return {
    /** M.polished and M.polishedAO in yellow gold. */
    gold: () => (gold ||= import('../../families/datejust/finish.js').then(({ twin, golden }) => ({
      polished: own(golden(twin(M.polished), 'yellow', null, YELLOW)), polishedAO: own(golden(twin(M.polishedAO), 'yellow', null, YELLOW)),
    }))),
    /** The cream lume: glows as the white does. */
    cream: () => { if (!cream) { cream = own(M.lume.clone()); cream.color.set(CREAM); } return cream; },
    dispose() { for (const m of made) m.dispose(); },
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
