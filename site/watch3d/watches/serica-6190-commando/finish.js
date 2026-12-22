// The Serica 6190's own finishes, beside the kit's (M): the black enamel dial, its print and lume, the hands' two lumes,
// the matt grounds of what is pressed or engraved, and polished steel that never turns black. The brushed steel is the kit's.
// index.js makes these once and hands them to every part as F, so parts built separately match. A part that needs a map
// of its own clones a material and adds the map; it does not change the colour or the roughness.
// Every material cloned from M.brushed needs surface coordinates: uv = mm / BRUSH_TILE, u along the grain.
import * as THREE from '../../vendor/three.module.js';

/** Colours read off the maker's front picture (medians of evenly lit areas), sRGB. */
export const COL = {
  dial: 0x040405,        // (3, 3, 3), with a high gloss
  print: 0xcdd3d7,       // ticks and words (205, 211, 215): a cold white
  lume: 0xdeded3,        // numerals, bars and dots: comes out (228, 223, 207), pale cream, under the case's warm lamps
  lumeHand: 0xe1d5c0,    // in the hands, the same way (230, 213, 188): a shade warmer
  blast: 0x9b9c9d,       // the clasp badge's ground
  engraved: 0x3a3a3b,    // bottoms of the back's engraving
};

/** Super-LumiNova C3 in the dark, off the maker's night picture (80, 238, 135). */
export const GLOW = '#50ee87';

/**
 * STATED TRICK: polished steel that no light turns black. The display case, the light readers see, is nearly black between
 * its lamps, so a broad polished face (the ring's ears, the lugs' undersides, the clasp's cheeks) went black between two
 * glints, where every photograph shows it grey; in the classic light the bezel's bevel and the lugs' edges did the same. So
 * this steel also mirrors a dim, soft room: pale overhead, grey round about, darker below. The lamps still flash far over it.
 * It follows the strength of the light it stands in, so it goes out at night. Off on the wrist, which is lit all round (its
 * arm is a child of the scene named 'wrist').
 */
const CASE_DAY = 1 / 8;                 // what kit/display.js sets envMapIntensity to by day: 1 / its GAIN
class SoftSteel extends THREE.MeshPhysicalMaterial {
  constructor() { super(); this.fill = { value: 0 }; }     // each clone gets its own
  onBeforeRender(renderer, scene) {
    const day = this.envMap ? this.envMapIntensity / CASE_DAY : scene.environmentIntensity;   // only the case gives it a map of its own
    this.fill.value = scene.children.some(o => o.name === 'wrist') ? 0 : Math.min(1, day);
  }
  onBeforeCompile(shader) {
    shader.uniforms.softFill = this.fill;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform float softFill;
      float softRoom( vec3 d ) {
        float up = smoothstep( -0.75, 0.95, d.y ), side = smoothstep( 0.35, 0.95, abs( d.x ) );
        return ( 0.2 + 0.22 * up ) * ( 1.0 - 0.18 * side );
      }`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 ray = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 least = softFill * softRoom( ray ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + least * least ); }`);
  }
  customProgramCacheKey() { return 'serica-6190 soft steel'; }
}

export function makeFinish(M) {
  const F = {};
  F.steel = new SoftSteel().copy(M.polished);     // every polished face of the watch
  // enamel: black, with a clear glassy skin that takes the reflections
  F.dial = new THREE.MeshPhysicalMaterial({ color: COL.dial, metalness: 0, roughness: 0.32, specularIntensity: 0.5, clearcoat: 1, clearcoatRoughness: 0.06 });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.55 });
  F.lume = M.lume.clone();
  F.lume.color.set(COL.lume);
  F.lume.userData.lume = { color: GLOW, strength: 1 };
  F.lumeHand = M.lume.clone();
  F.lumeHand.color.set(COL.lumeHand);
  F.lumeHand.userData.lume = { color: GLOW, strength: 0.9 };
  F.blast = new THREE.MeshStandardMaterial({ color: COL.blast, metalness: 1, roughness: 0.52 });
  F.engraved = new THREE.MeshStandardMaterial({ color: COL.engraved, metalness: 0.6, roughness: 0.6 });
  return F;
}
