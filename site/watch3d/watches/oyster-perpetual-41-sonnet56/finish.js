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

/**
 * M.polished with its reflection of the studio turned up. envMapIntensity does nothing while the reflection comes
 * from scene.environment, so the radiance is scaled in the shader: darks stay dark, pale steel turns bright.
 */
export function brightSteel(M, name, gain, base = M.polished) {
  if (!base?.clone) return base;   // tools/watch3d-loopcheck.mjs builds the bracelet in node with no materials
  const mat = base.clone();
  mat.name = name;
  mat.color.setHex(0xe6e8ea);
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>',
      `#include <lights_fragment_maps>\n  radiance *= ${gain.toFixed(2)};`);
  };
  mat.customProgramCacheKey = () => `brightSteel${gain.toFixed(2)}`;
  return mat;
}
