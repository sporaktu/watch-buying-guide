// The Essence's own finishes, beside the kit's (M). index.js makes them once and hands them to every part as F, so parts
// built separately match. A part that needs a map of its own clones a material here and adds the map. Steel is the kit's:
// M.brushed, M.satin, M.polished and their AO twins; use those for all the watch's steel.
import * as THREE from '../../vendor/three.module.js';

/** Colours read off the pictures, sRGB; what each patch measured is in research/watch3d/formex-essence-39-white.md. */
export const COL = {
  dial: 0xe5ebf2,      // Alpine White: (220,220,220) lit on the maker's macro, (215,218,224) on its front picture. A little
                       // cool, because the page's display-case light is warm and turned a neutral white to ivory
  marker: 0x1f58b4,    // the markers' and the logo's blue: royal, (1,106,195) where lit
  hand: 0x0d5fb4,      // the hands' blue: (26,136,178) lit on press macros, as royal as the markers on the maker's front; between the two
  print: 0x0b3966,     // the dial's print and ticks
  date: 0x0d3389,      // the date's figures, a purer blue
  lume: 0xe3e9ee,      // the lume by day: white; cool for the same reason as the dial
};
/** The lume by night, Super-LumiNova BGW9: (5,226,243) in the picture taken in the dusk (Fratello 25). The page lays the
 *  glow's halo over the glow, which fills up the colour, so the tag holds a little less green. */
export const GLOW = '#18c4f0';

/**
 * STATED TRICK: polished steel that never goes black. Between its lamps the display case is nearly black, and the lower half
 * of the bezel's slope mirrored just that: (20, 20, 20) from the front, a black ring. The real one is seen in a room. So this
 * steel mirrors, besides the page's lamps, a dim soft room: lighter overhead than below. It follows the strength of the
 * light it stands in, so it goes out at night, and it is off on the wrist, which has a room of its own.
 */
const CASE_DAY = 1 / 8;     // envMapIntensity of a material dressed for the display case by day (kit/display.js: 1 / GAIN)
class RoomSteel extends THREE.MeshPhysicalMaterial {
  constructor() { super(); this.fill = { value: 0 }; }     // a clone gets its own
  onBeforeRender(renderer, scene) {
    const day = this.envMap ? this.envMapIntensity / CASE_DAY : scene.environmentIntensity;
    this.fill.value = scene.children.some(o => o.name === 'wrist') ? 0 : Math.min(1, day);
  }
  onBeforeCompile(shader) {
    shader.uniforms.roomFill = this.fill;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float roomFill;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 ray = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        float dim = 0.17 + 0.19 * smoothstep( -0.8, 0.9, ray.y ) + 0.05 * ray.x * ray.z;
        vec3 least = roomFill * dim * diffuseColor.rgb, seen = reflectedLight.indirectSpecular;
        reflectedLight.indirectSpecular = sqrt( seen * seen + least * least ); }`);
  }
  customProgramCacheKey() { return 'formex-essence-39 room steel'; }
}

export function makeFinish(M) {
  const F = {};
  // every part's M.polished, M.polishedAO and M.rehaut (the bezel's inner wall), this build's own copies, become that steel
  for (const k of ['polished', 'polishedAO', 'rehaut']) M[k] = new RoomSteel().copy(M[k]);
  // matt white lacquer; the ring round it is the same paint
  F.dial = new THREE.MeshPhysicalMaterial({ color: COL.dial, metalness: 0, roughness: 0.62, clearcoat: 0.12, clearcoatRoughness: 0.5 });
  F.ring = F.dial.clone();
  // Coated blue metal. marker, hand: the flats; *Pol: the cut facets. The markers' facets are a fine satin on the maker's macros,
  // each one even tone that goes from navy to sky blue as it turns; the hands' are polished.
  F.marker = new THREE.MeshPhysicalMaterial({ color: COL.marker, metalness: 1, roughness: 0.34 });
  F.markerPol = new THREE.MeshPhysicalMaterial({ color: COL.marker, metalness: 1, roughness: 0.36 });
  F.hand = new THREE.MeshPhysicalMaterial({ color: COL.hand, metalness: 1, roughness: 0.32 });
  F.handPol = new THREE.MeshPhysicalMaterial({ color: COL.hand, metalness: 1, roughness: 0.12 });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0, roughness: 0.5 });
  F.screwBlue = new THREE.MeshPhysicalMaterial({ color: 0x1d4f86, metalness: 1, roughness: 0.16 });   // the movement's blued screws
  F.lume = M.lume.clone(); F.lume.color.set(COL.lume);
  F.lume.userData.lume = { color: GLOW, strength: 1 };
  F.gap = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0, roughness: 0.9 });            // what lies dark behind seams
  // the flats' grain runs along each marker and hand: coordinates as for the kit's brushed steel
  for (const m of [F.marker, F.hand]) { m.normalMap = M.brushN; m.map = M.brushC; m.normalScale = new THREE.Vector2(0.2, 0.2); }
  F.marker.map = null;
  for (const k of ['marker', 'hand', 'handPol']) F[k].userData.sparkle = { room: 'sharp', strength: 1 };
  return F;
}
