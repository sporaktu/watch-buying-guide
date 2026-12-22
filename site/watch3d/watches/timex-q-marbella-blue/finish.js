// The Marbella's own finishes, beside the kit's (M). index.js makes them once and hands them to every part as F, so parts built
// separately match. Steel is the kit's: M.brushed, M.satin, M.polished and their AO twins; use those for all the watch's steel.
import * as THREE from '../../vendor/three.module.js';

/** Colours read off the maker's pictures, sRGB; every sample is in research/watch3d/timex-q-marbella-blue.md. */
export const COL = {
  dial: 0x374467,      // blue, set so the drawn dial has the pictures' blue to red (2.0 to 2.2) and green to red (1.3 to 1.4): (32,41,69) on the flat front picture, (54,69,115) on the wrist, (58,82,124) in the sun, (48,67,94) in the macro
  ring: 0x35405d,      // the ring round it, a shade greyer
  print: 0xd9d7d0,     // the print: a warm silver white
  lume: 0xdbd9ba,      // the lume by day, pale yellow green: (199,197,166) flat, (218,216,190) on the wrist
};
/** The lume by night. [E] No picture shows it glowing: Timex calls it Luminant, and its watches with it glow green. */
export const GLOW = '#58f07e';

/**
 * STATED TRICK: polished steel that never goes black. The page's rooms are nearly black between the lamps, and a flat facet that
 * mirrors just that reads as a hole. A real one is seen in a room: so this steel mirrors, besides the page's lamps, a dim soft one,
 * lighter overhead than below. It follows the strength of the light it stands in (gone at night) and is off on the wrist,
 * which has a room of its own.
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
        float dim = 0.18 + 0.2 * smoothstep( -0.8, 0.9, ray.y ) + 0.06 * ray.x * ray.z;
        vec3 least = roomFill * dim * diffuseColor.rgb, seen = reflectedLight.indirectSpecular;
        reflectedLight.indirectSpecular = sqrt( seen * seen + least * least ); }`);
  }
  customProgramCacheKey() { return 'q-timex-marbella room steel'; }
}

export function makeFinish(M) {
  const F = {};
  // every part's M.polished, M.polishedAO and M.rehaut (the bezel's inner step), this build's own copies, become that steel
  for (const k of ['polished', 'polishedAO', 'rehaut']) M[k] = new RoomSteel().copy(M[k]);
  // the blue: lacquer over metal, a soft satin that turns from navy to a clear blue as it catches light
  F.dial = new THREE.MeshPhysicalMaterial({ color: COL.dial, metalness: 0.4, roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.35, vertexColors: true });
  F.ring = new THREE.MeshPhysicalMaterial({ color: COL.ring, metalness: 0.35, roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.35 });
  F.print = new THREE.MeshStandardMaterial({ color: COL.print, metalness: 0.15, roughness: 0.5 });
  // The dial's furniture: flats of a fine light satin, their bevels bright
  F.flat = M.satin.clone(); F.flat.color.set(0xe2e3e4); F.flat.roughness = 0.3; F.flat.vertexColors = true;
  F.bevel = M.polished.clone(); F.bevel.color.set(0xdcdddf); F.bevel.roughness = 0.12;
  F.pin = F.flat.clone(); F.pin.vertexColors = false;   // the cap of the hands: the same satin, no shading of its own
  F.lume = M.lume.clone(); F.lume.vertexColors = true; F.lume.color.set(COL.lume);
  F.lume.userData.lume = { color: GLOW, strength: 0.7 };
  F.gap = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0, roughness: 0.9 });   // what lies dark behind seams
  return F;
}
