// What the parts share: the watch's own colours. All steel is the kit's M.polished, M.brushed (and the AO, satin,
// rhodium variants); white-gold marker surrounds and hands use M.rhodium.

export const COLORS = {
  green: '#0e6a3e',   // gloss lacquer, sampled on the straight-on dial picture at about (14, 105, 61)
  print: '#f1f3ef',   // the white printing
  glow: '#3a8cff',    // Chromalight at night
};

/** M.lume is the only luminous material on this watch: hour markers, hour and minute hands. Call once, before any clone. */
export function tagLume(M) {
  M.lume.userData.lume = { color: COLORS.glow, strength: 1 };
}
