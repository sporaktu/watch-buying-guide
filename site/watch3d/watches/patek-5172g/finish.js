// The 5172G's own metal, beside the kit's (M): 18 carat white gold, polished all over. It is the kit's polished steel with gold's faint warmth,
// (227, 223, 218) on the maker's front picture. The calibre's finishes are in movement-finish.js; the two dials', hands' and straps' colours in
// faces.js, and each of those parts makes its own materials from them (they are thrown away when the watch changes version).
import * as THREE from '../../vendor/three.module.js';

/**
 * STATED TRICK: polished gold that never goes black. The page's two rooms are nearly black between their lamps, and a flat face that mirrors only that
 * reads as a hole; a real watch is always seen in a room. So this gold mirrors, under the page's lamps, a dim soft room, lighter overhead than below
 * and towards the viewer's left. It follows the strength of the light it stands in (gone at night) and is off on the wrist, which has a room of its own.
 */
const CASE_DAY = 1 / 8;            // envMapIntensity of a material dressed for the display case by day (kit/display.js: 1 / GAIN)
class RoomGold extends THREE.MeshPhysicalMaterial {
  constructor() { super(); this.room = { value: 0 }; }          // a clone gets its own
  onBeforeRender(renderer, scene) {
    const day = this.envMap ? this.envMapIntensity / CASE_DAY : scene.environmentIntensity;
    this.room.value = scene.children.some((o) => o.name === 'wrist') ? 0 : Math.min(1, day);
  }
  onBeforeCompile(shader) {
    shader.uniforms.goldRoom = this.room;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float goldRoom;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 ray = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        float dim = 0.13 + 0.14 * smoothstep( -0.7, 0.9, ray.y ) + 0.05 * smoothstep( 0.3, -0.9, ray.x );
        vec3 least = goldRoom * dim * diffuseColor.rgb, seen = reflectedLight.indirectSpecular;
        reflectedLight.indirectSpecular = sqrt( seen * seen + least * least ); }`);
  }
  customProgramCacheKey() { return 'patek 5172g room gold'; }
}

export function makeFinish(M) {
  const F = {};
  F.gold = new RoomGold().copy(M.polished); F.gold.name = 'white gold'; F.gold.color.set(0xd6d0c8);
  F.goldTwo = F.gold.clone(); F.goldTwo.side = 2;                 // for thin parts seen from both sides
  F.goldSatin = M.satin.clone(); F.goldSatin.name = 'white gold, satin'; F.goldSatin.color.set(0xcfc9c1);
  F.dark = M.dark.clone();                                        // the inside of the case, seen through gaps
  F.dispose = () => { for (const v of Object.values(F)) if (v && v.isMaterial) v.dispose(); };
  return F;
}
/** How wide a painted canvas may be: 4096, or less where the page has lowered the renderer's limit for a phone or tablet. */
export const widest = (renderer) => Math.min(4096, (renderer && renderer.capabilities && renderer.capabilities.maxTextureSize) || 4096);
