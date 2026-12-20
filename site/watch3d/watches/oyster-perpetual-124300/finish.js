// OP 41 (124300-0005) colours, surface values, and lume tag.
// Leaves kit steel (M.polished, M.brushed, M.satin, M.rhodium) untouched so steel shows only what it reflects.
// Lume colour sampled from mono_124300_silver_4.jpg (#00bfb4) and timeandtide_124300_lume_macro.jpg (#7abfca);
// midpoint cyan-blue Chromalight #35c4e0, strength 1.

export const OP_COLORS = {
  dialGreen: '#054c2b',       // [R] darkened from #0c633a (rendered #067a48) to match gassan #006337 / bucherer #0f6a3e under studio light
  dialInk: '#f4f3ee',         // [R] crisp white pad-printed dial text, minute track & square hour plots
  lumeDay: '#f3f2eb',         // [R] crisp daylight white Chromalight fill
  lumeNight: '#35c4e0',       // [R] Chromalight blue-cyan emission at night
};

// Roughness canvas RGB values (green channel = roughness * 255) for dial.js two-pass painter.
// Green glossy lacquer (~0.105 roughness) vs matte white pad print (~0.58 roughness).
export const OP_DIAL_SURFACE = {
  bg: 'rgb(0,27,0)',
  ink: 'rgb(0,148,0)',
};

/** Tag M.lume for Rolex Chromalight (hour/minute hands + 11 baton marker fills ONLY; seconds hand is unlumed). */
export function applyLumeTag(M) {
  M.lume.color.set(OP_COLORS.lumeDay);
  M.lume.userData.lume = { color: OP_COLORS.lumeNight, strength: 1 };
}
