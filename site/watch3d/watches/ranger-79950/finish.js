// The Ranger's own colours, and what glows at night. The kit's steel is left as it is: Tudor calls the case, the bezel
// and the bracelet satin and names no polished part, so the steel here is M.brushed and M.satin with M.polished only
// where a picture shows a bright edge (the bezel's rounded rim, the crown's flutes, the hands' centre).
// Sources in research/watch3d/ranger-79950.md: [M] Tudor's words, [R] sampled from Tudor's own pictures.

export const RANGER_COLORS = {
  // The dial is what this watch is about: [M] "a matt Dune white dial". Tudor's front picture reads 246 229 207 near 12
  // and 237 219 197 near 6, its beauty picture 241 224 201. That is the colour the page must show, so the paint itself
  // is set by dial.js against rendered pictures, starting from here.
  dial: '#f1e0c9',
  dialShown: [241, 224, 201], // [R] target on screen, straight on, 10% a channel
  ink: '#110f10',             // [R] numerals, batons, print: 17 15 16
  hand: '#121011',            // [R] the hands' black paint, satin, not glossy
  handLume: '#f7e7d0',        // [R] 247 231 208: a touch lighter than the dial
  dotLume: '#e2d2ba',         // [R] 224 208 185: the twelve dots are a little darker than the dial round them
  red: '#e80008',             // [R] the seconds hand's tip: 232 0 8
  night: '#4cf0b0',           // [R] mint green on Tudor's own lume picture; hands, seconds lozenge and the hour dots
};

// The crystal: how strongly its two shells reflect. The kit's own strength lays a grey veil over a pale dial, so both are
// turned down, as on the Black Bay Chrono. bezel.js uses these; dial.js sets its paint with them in place.
// `glare` is the most the flat top may add to the picture, as a share of full white on screen, and `wall` the same for the
// rounded shoulder and wall. Without it the top mirrors the key lamp at some angles (az 30, el -35) and the beige goes white
// with RANGER wiped out; Tudor's crystal is coated and its dial stays beige as it turns.
export const CRYSTAL = { outer: 0.09, inner: 0.04, glare: 0.045, wall: 0.3 };

/** Tags every material that glows. Numerals and batons are plain black paint: they never get this tag. */
export function lumeTag(material, strength = 1) {
  material.userData.lume = { color: RANGER_COLORS.night, strength };
  return material;
}

/** The kit's shared lume material, set to this watch's hand fill. hands.js uses M.lume; dial.js makes its own for the dots. */
export function applyLume(M) {
  M.lume.color.set(RANGER_COLORS.handLume);
  lumeTag(M.lume);
}
