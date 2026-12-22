// The Marbella's own materials: gold-tone steel, the gold dial and the lume. Colours are medians read off the maker's
// pictures (research file): brushed gold is (231,204,152) lit, (212,187,138) in the middle and (183,160,117) shaded, a
// light champagne gold, a good deal paler and less yellow than solid 18 ct.
import { DEG } from '../../kit/geo.js';

export const GOLD = 0xe3cc9d;        // [R] the metal itself, as it must be here for the lit and shaded bezel to match those medians
export const GOLD_PALE = 0xf1e2bd;   // [R] small cut faces that catch the light: hands and markers
export const GOLD_FLOOR = 0x4a3712;  // [R] the light its darkest faces keep, a warm brown
export const PRINT = '#1c1a16';      // [R] all the print on the dial
export const LUME_DAY = '#e9d890';   // [R] the lume by day: pale yellow in the render, a pale grey-green in the photographs
export const LUME_NIGHT = '#7dffa0'; // [E] green; no picture of it glowing was found
export const LUME_STRENGTH = 0.55;   // [E] "luminant" [M] with no grade named, so well under a Super-LumiNova watch

export { DEG };

/**
 * The gold, one set per watch (index.js makes it once and hands it to every part as `gold`):
 *   brushed   satin gold: case, bezel top, links, clasp. Its UVs are mm / BRUSH_TILE with U along the grain, as M.brushed.
 *             It needs a grey vertex colour on every vertex (1 where nothing shades it), or it draws black.
 *   polished  mirror gold: bevel, skirt, facets, cut corners, crown, bolts, buttons. No vertex colours. It mirrors the
 *             watch's own light room (rooms.js), so that no polished face shows the black of the studio.
 *   facet     small cut faces: hands, marker frames. No vertex colours.
 * steel       the back's polished ring, in the same room (no vertex colours).
 */
export function makeGold(M, rooms) {
  const polished = M.polished.clone();
  polished.color.set(GOLD); polished.roughness = 0.12;
  polished.emissive.set(GOLD_FLOOR); polished.emissiveIntensity = 0.35;
  if (rooms) polished.envMap = rooms.gold;
  polished.userData = { ...polished.userData, sparkle: { room: 'soft', strength: 0.5 } };
  const facet = M.polished.clone();
  facet.color.set(GOLD_PALE); facet.roughness = 0.3;
  facet.emissive.set(GOLD_FLOOR); facet.emissiveIntensity = 0.9;
  if (rooms) facet.envMap = rooms.gold;
  const steel = M.polished.clone();
  steel.roughness = 0.12;
  if (rooms) steel.envMap = rooms.gold;
  steel.userData = { ...steel.userData, sparkle: { room: 'soft', strength: 0.5 } };
  return { brushed: litGold(M.brushed), polished, facet, steel };
}

export const GRAIN_DEPTH = 0.45;      // [R] Timex's brushing is coarser than the kit's steel (0.28)
export const GRAIN_TONE = 1.9;         // [R] and its light and dark streaks are stronger
export const EDGE_WHITE = 0.2;       // [R] how white brushed gold goes at a grazing angle (1: a bare metal)
export const BRUSHED_FLOOR = 0.24;   // [R] light the brushed gold keeps on the side away from the lamps

/**
 * Satin gold with a floor under its dark side. The kit's studio is dark below, so whatever slopes towards 6 came out at
 * half the brightness of the same metal at 12, where the maker's picture has both ends alike. The floor is a faint even
 * light of its own that carries the grain and the painted shade; the stage puts it out at night.
 */
export function litGold(from, floor = BRUSHED_FLOOR) {
  if (!from) return from;            // tools/watch3d-loopcheck.mjs builds the bracelet without materials
  const m = from.clone();
  m.color.set(GOLD); m.vertexColors = true;
  m.normalScale.set(GRAIN_DEPTH, GRAIN_DEPTH);
  m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: 0.58 } };   // the display case's lamps washed the gold out at the kit's 0.8
  m.emissive.set(GOLD); m.emissiveIntensity = floor; m.emissiveMap = m.map;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#if defined( USE_COLOR )
  totalEmissiveRadiance *= vColor.rgb;
#endif`);
    // The painted streaks of the brushing, GRAIN_TONE times as strong as on the kit's steel.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `vec3 bare = diffuseColor.rgb;
#include <map_fragment>
diffuseColor.rgb = bare * pow( max( diffuseColor.rgb / max( bare, vec3( 1e-3 ) ), vec3( 0.0 ) ), vec3( ${GRAIN_TONE.toFixed(2)} ) );`);
    // Seen at a low angle every metal turns to a white mirror. Timex's side picture keeps its gold there, so most of that goes.
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
material.specularF90 = ${EDGE_WHITE.toFixed(2)};`);
  };
  return m;
}

/** The lume, tagged for the night view (kit/stage.js). */
export function makeLume(M) {
  const m = M.lume.clone();
  m.color.set(LUME_DAY);
  m.userData.lume = { color: LUME_NIGHT, strength: LUME_STRENGTH };
  return m;
}
