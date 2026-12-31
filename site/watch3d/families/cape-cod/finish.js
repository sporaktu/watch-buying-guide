// The Cape Cod's metals, one set shared by the parts: a part that wants another shade clones first (and gives the clone its own
// onBeforeCompile: clone() leaves it out). The colours of leather and thread are in leathers.js, the dials in faces.js.
//   polish    the rails, body, crown, buckle: a true mirror in this watch's own light room (rooms.js)
//   polishAO  the same with grey vertex colours, for the shade in a crease; a part without vertex colours draws black in it
//   satin     the brushed back plate; coordinates in mm / BRUSH_TILE, U along the grain
//   satinAO   the same with vertex colours
//   hand      hands and other small cut faces: softer, or a true mirror shows either a lamp or the dark
//   dark      gaps and floors nobody lights
import { makeTitanium } from '../../kit/materials.js';

const CASE_FLOOR = 0.03;    // [E] just enough that a side which meets no lamp keeps its edge against the dark page; more laid gray over every dark

/** Polished steel in the watch's own room. The display case is dark between its lamps, and a flat mirror that meets none drew black:
 *  there it keeps a faint floor. The case turns every reflection down to an eighth, so the shader knows it by that and adds nothing by day. */
export function brightSteel(from, rooms, { rough = 0.07, floor = CASE_FLOOR, crease = 0.022 / floor } = {}) {
  const m = from.clone();
  m.roughness = rough;
  if (rooms) m.envMap = rooms.steel;
  m.emissive.set(0xffffff); m.emissiveIntensity = floor;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  vec3 stray = totalEmissiveRadiance;     // goes out at night with the rest
#ifdef USE_ENVMAP
  totalEmissiveRadiance *= 1.0 - smoothstep( 0.3, 0.7, envMapIntensity );
  {   // lighter where the face mirrors what is above and in front, darker below: a flat face would otherwise be one plain gray
    vec3 to = inverseTransformDirection( reflect( - normalize( vViewPosition ), normal ), viewMatrix );
    float shine = mix( 0.7, 1.75, smoothstep( - 0.45, 0.75, to.y + 0.35 * to.z ) );
    // and straight ahead, or straight behind for the back, a soft window, its lower edge slanting: the frame round the dial catches it as in Hermès's pictures [R]
    float ahead = smoothstep( 0.6, 0.95, abs( to.z ) );
    shine += ahead * ( 1.9 * smoothstep( - 0.2, 0.24, to.y + 0.55 * to.x ) + 0.35 );
    totalEmissiveRadiance *= shine;
  }
#else
  totalEmissiveRadiance *= 0.0;
#endif
#if defined( USE_COLOR )
  totalEmissiveRadiance *= vColor.rgb;     // the painted shade in the creases stays
  // and what the steel beside it throws in: Hermès's side pictures read 45 of 255 in the gap under the rail, never black [R]
  totalEmissiveRadiance += ${crease.toFixed(3)} * stray * ( 1.0 - vColor.r );
#endif`);
  };
  m.customProgramCacheKey = () => `cape-cod-steel-6 ${crease.toFixed(3)}`;
  return m;
}

// The yellow gold's color, read off Hermès's own pictures of the Mini in gold and of the steel and gold bracelet: hue 41, saturation 0.33 [R].
const GOLD = 0xe6cd99;

/** The metals of a size, for the versions in models: the names above in steel, and in .sets the same names for each metal that is sold.
 *  of(model): the set of the case; trim(model): of the crown, and of what is gold on the steel and gold watch. */
export function makeMetals(M, rooms, models = []) {
  const has = (name) => models.some((m) => m.metal === name), made = [];
  const keep = (m) => { made.push(m); return m; };
  const bright = (from, given) => keep(brightSteel(from, rooms, given));
  const steel = {
    polish: bright(M.polished), polishAO: bright(M.polishedAO), hand: bright(M.polished, { rough: 0.2, floor: 0.14 }),
    satin: M.satin, satinAO: M.brushedAO, brushed: M.brushed, brushedAO: M.brushedAO, dark: M.dark,
  };
  const sets = { steel };
  if (has('gold') || has('two-tone')) {
    // A clone leaves out how a material changes the shader, so each bright one is made anew from the kit's and then colored.
    const gold = (m) => { m.color.set(GOLD); m.emissive.set(GOLD); return m; };
    const satin = keep(M.satin.clone()), satinAO = keep(M.brushedAO.clone());
    satin.color.set(GOLD); satinAO.color.set(GOLD);
    sets.gold = {
      polish: gold(bright(M.polished)), polishAO: gold(bright(M.polishedAO)), hand: gold(bright(M.polished, { rough: 0.2, floor: 0.14 })),
      satin, satinAO, brushed: satin, brushedAO: satinAO, dark: M.dark,
    };
  }
  if (has('titanium')) {
    const ti = makeTitanium(M);
    // Grade 5 on this watch: grayer and a little lighter than the kit's grade 2 [R]
    for (const m of [ti.satin, ti.satinAO]) m.color.set(0xa9a8a6);
    ti.blasted.color.set(0x8f8e8c);
    made.push(ti.satin, ti.satinAO, ti.blasted, ti.tooth, ti.satin.map, ti.satin.normalMap);
    const edge = bright(M.polished, { rough: 0.16 }); edge.color.set(0xb4b2ae);
    sets.titanium = { polish: edge, polishAO: ti.satinAO, hand: steel.hand, satin: ti.satin, satinAO: ti.satinAO, brushed: ti.satin, brushedAO: ti.satinAO, blasted: ti.blasted, tooth: ti.tooth, dark: M.dark };
  }
  const of = (m) => (m && sets[m.metal]) || steel;
  const trim = (m) => (m && m.metal === 'two-tone' ? sets.gold : of(m));
  return { ...steel, sets, of, trim, dispose() { for (const m of made) m.dispose(); } };
}
