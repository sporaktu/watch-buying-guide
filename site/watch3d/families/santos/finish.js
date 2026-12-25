// The Santos's own metals. metals.of(id) is what the case of a metal of models.js is made of, a set of materials by place:
//   satin      brushed faces: the case's top and flank, the links, the clasp's cover. Needs surface coordinates in mm / BRUSH_TILE
//              with U along the grain (kit/geo.js), or it draws flat. satinAO: the same, shaded by gray vertex colors in the joints
//   polished   the bevels and lower edges of the case, link ends, blades. polishedAO: the same with vertex colors
//   bezel      the bezel's face: polished; brushed on the black version, blasted on the titanium one
//   crown      the crown's facets
//   screw      the bezel's screws; linkScrew: the bracelet's (yellow gold on the steel and gold watch [R]); slot: the floor of a slot
//   engraved   the floor of an engraved mark
// Colors read off the maker's pictures (research/watch3d/cartier-santos.md). A part that wants another shade clones first.
import * as THREE from '../../vendor/three.module.js';

const GOLD = { yellow: { tone: 0xe8c983, floor: 0x553c12, cut: 0x8a6a33 }, rose: { tone: 0xe9b48f, floor: 0x5a2e18, cut: 0x8f5c42 } };   // [R]
const STONE = { blue: 0x1238a0, sapphire: 0x1c3fae, black: 0x101114 };     // [R] the crown's stone: synthetic spinel, sapphire in rose gold, black

/**
 * The least light a metal gives back. A mirror that meets no lamp draws black, in the studio and more so in the display case, which is dark
 * between its lamps. The darkest reflections are lifted to a deep tone of the metal's own color, brighter ones keep their value.
 *   studio, box   the least light of the face in the studio and in the display case (on the wrist the studio's)
 *   blur          the least roughness in the display case: its map of spread lamps is coarse, and a true mirror shows that as clouds
 * The display case turns every reflection down to an eighth, so the shader knows it by that. Night leaves next to none, and the lift goes too.
 */
function lifted(m, studio, box, deep = 0, blur = 0) {
  m.onBeforeCompile = (s) => {
    if (blur) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      #ifdef USE_ENVMAP
      roughnessFactor = max( roughnessFactor, ${blur.toFixed(3)} * ( 1.0 - step( 0.6, envMapIntensity ) ) );
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { float room = step( 0.6, envMapIntensity ), lit = smoothstep( 0.05, 0.1, envMapIntensity ), is = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
        float least = max( mix( ${box.toFixed(3)}, ${studio.toFixed(3)}, room ) * lit, 1e-5 ), up = pow( pow( is, 4.0 ) + pow( least, 4.0 ), 0.25 );
        vec3 own = pow( max( diffuseColor.rgb, vec3( 1e-3 ) ), vec3( 1.0 + ${deep.toFixed(2)} * clamp( 1.0 - up * 1.6, 0.0, 1.0 ) ) );
        own /= max( dot( own, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 );
        outgoingLight = mix( own * up, outgoingLight * ( up / is ), clamp( is / least, 0.0, 1.0 ) ); }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `santos lifted ${studio} ${box} ${deep} ${blur}`;
  return m;
}

export function makeMetals(M, rooms) {
  const own = [], keep = (m) => { own.push(m); return m; };
  const mirror = (from, color, rough, lift, deep = 0) => {
    const m = keep(from.clone());
    m.color.set(color); m.roughness = rough; if (rooms) m.envMap = rooms.light;
    m.userData = { ...m.userData, sparkle: { room: 'soft', strength: 0.6 } };
    return lifted(m, ...lift, deep, 0.24);
  };
  const brushed = (from, color, k, lift, deep = 0, rough = null) => {
    const m = keep(from.clone());
    m.color.set(color).multiplyScalar(k); if (rough != null) m.roughness = rough;
    m.userData = { ...m.userData, sparkle: { room: 'soft', strength: 0.5 } };
    return lifted(m, ...lift, deep);
  };
  const cut = (color, rough = 0.5) => { const m = keep(new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough })); return lifted(m, 0.05, 0.05); };

  const steel = {
    satin: brushed(M.satin, 0xdcdddd, 1.05, [0.2, 0.16]), satinAO: brushed(M.satin, 0xdcdddd, 1.05, [0.2, 0.16]),
    polished: mirror(M.polished, 0xf0f1f1, 0.09, [0.16, 0.14]), polishedAO: mirror(M.polished, 0xf0f1f1, 0.12, [0.16, 0.14]),
    slot: cut(0x77797b), engraved: cut(0x4b4d50),
  };
  steel.bezel = steel.crown = steel.screw = steel.linkScrew = steel.polished;
  const gold = (id) => {
    const { tone, floor, cut: line } = GOLD[id], s = {
      satin: brushed(M.satin, tone, 1.12, [0.2, 0.15], 0.5), satinAO: brushed(M.satin, tone, 1.12, [0.2, 0.15], 0.5),
      polished: mirror(M.polished, tone, 0.09, [0.18, 0.14], 0.6), polishedAO: mirror(M.polished, tone, 0.12, [0.18, 0.14], 0.6),
      slot: cut(line), engraved: cut(floor),
    };
    s.bezel = s.crown = s.screw = s.linkScrew = s.polished;
    return s;
  };
  const yellow = gold('yellow'), rose = gold('rose');
  const black = {
    satin: brushed(M.satin, 0x4a4a4b, 1, [0.045, 0.04]), satinAO: brushed(M.satin, 0x4a4a4b, 1, [0.045, 0.04]),      // [R] the coated steel is a dark gray that takes the light
    polished: mirror(M.polished, 0x3b3b3d, 0.14, [0.03, 0.03]), polishedAO: mirror(M.polished, 0x3b3b3d, 0.16, [0.03, 0.03]),
    slot: steel.slot, engraved: cut(0x0b0b0c, 0.7),
  };
  black.bezel = black.satin; black.crown = black.polished; black.screw = black.linkScrew = steel.polished;            // [R] the screws stay bright
  const blast = (from) => { const m = keep(from.clone()); m.color.set(0xa9a9a9); m.roughness = 0.62; for (const t of ['map', 'roughnessMap', 'bumpMap', 'normalMap']) if (m[t]) m[t] = null; if ('anisotropy' in m) m.anisotropy = 0; return lifted(m, 0.17, 0.14); };
  const titanium = { satin: blast(M.satin), satinAO: blast(M.satin), slot: steel.slot, engraved: cut(0x3e3f41, 0.8) };
  Object.assign(titanium, { polished: titanium.satin, polishedAO: titanium.satinAO, bezel: titanium.satin, crown: titanium.satin, screw: steel.polished, linkScrew: steel.polished });   // [R] blasted all over, bright screws
  const two = { ...steel, bezel: yellow.polished, linkScrew: yellow.polished };

  const stone = (color) => { const m = keep(new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.03, ior: 1.75, reflectivity: 1, clearcoat: 1, clearcoatRoughness: 0.02 })); m.userData.sparkle = { gem: true, room: 'sharp', strength: 1 }; return m; };
  const stones = { blue: stone(STONE.blue), sapphire: stone(STONE.sapphire), black: stone(STONE.black) };
  for (const s of [steel, yellow, rose, black, titanium]) { s.satinAO.vertexColors = true; if (s.polishedAO !== s.satinAO) s.polishedAO.vertexColors = true; }
  const sets = { steel, two, yellow, rose, black, titanium }, ofStone = { steel: 'blue', two: 'blue', yellow: 'sapphire', rose: 'sapphire', black: 'black', titanium: 'black' };   // [M]
  return {
    of: (id) => sets[id],
    /** The crown's faceted stone. */
    stone: (id) => stones[ofStone[id]],
    /** Folding buckle of the straps: the case's metal in gold, steel on the rest [M]. */
    buckle: (id) => (id === 'yellow' || id === 'rose' ? sets[id] : steel),
    steel, all: own, dispose() { for (const m of own) m.dispose(); },
  };
}
