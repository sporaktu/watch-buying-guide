// The Cape Cod's metals, one set shared by the parts: a part that wants another shade clones first (and gives the clone its own
// onBeforeCompile: clone() leaves it out). The colours of leather and thread are in leathers.js, the dials in faces.js.
//   polish    the rails, body, crown, buckle: a true mirror in this watch's own light room (rooms.js)
//   polishAO  the same with grey vertex colours, for the shade in a crease; a part without vertex colours draws black in it
//   satin     the brushed back plate; coordinates in mm / BRUSH_TILE, U along the grain
//   satinAO   the same with vertex colours
//   hand      hands and other small cut faces: softer, or a true mirror shows either a lamp or the dark
//   dark      gaps and floors nobody lights
const CASE_FLOOR = 0.09;    // [E] as the kit's other all-polished watches: at 0.05 the sides read black in the display case

/** Polished steel in the watch's own room. The display case is dark between its lamps, and a flat mirror that meets none drew black:
 *  there it keeps a grey floor. The case turns every reflection down to an eighth, so the shader knows it by that and adds nothing by day. */
export function brightSteel(from, rooms, { rough = 0.07, floor = CASE_FLOOR } = {}) {
  const m = from.clone();
  m.roughness = rough;
  if (rooms) m.envMap = rooms.steel;
  m.emissive.set(0xffffff); m.emissiveIntensity = floor;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef USE_ENVMAP
  totalEmissiveRadiance *= 1.0 - smoothstep( 0.3, 0.7, envMapIntensity );
#else
  totalEmissiveRadiance *= 0.0;
#endif
#if defined( USE_COLOR )
  totalEmissiveRadiance *= vColor.rgb;     // the painted shade in the creases stays
#endif`);
  };
  m.customProgramCacheKey = () => 'cape-cod-steel';
  return m;
}

export function makeMetals(M, rooms) {
  const polish = brightSteel(M.polished, rooms), polishAO = brightSteel(M.polishedAO, rooms);
  const hand = brightSteel(M.polished, rooms, { rough: 0.2, floor: 0.14 });
  const set = { polish, polishAO, hand, satin: M.satin, satinAO: M.brushedAO, brushed: M.brushed, brushedAO: M.brushedAO, dark: M.dark };
  return { ...set, dispose() { for (const m of [polish, polishAO, hand]) m.dispose(); } };
}
