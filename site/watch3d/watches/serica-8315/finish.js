// The Serica 8315-2's own colours and materials, beside the kit's steels (M). One place, so that parts built separately
// match. Sampled on the maker's front picture; see the research file, "Colours". A part that needs a map of its own (the
// dial's print, the insert) clones the material here and adds the map.
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  dial: '#2c180d',        // dark brown enamel, gloss
  white: '#f1efe9',       // print on the dial and on the brown half of the bezel
  goldPrint: '#c79a5c',   // "200m = 660ft" and "CHRONOMETRE"
  gold: 0xcf9f5e,         // the glittering edge of the markers
  brown: '#4a2817',       // bezel, night half
  ivory: '#dad7d3',       // bezel, day half
  lume: 0xe6dac2,         // markers and hands, by day: warm cream
  lacquer: 0xf0efeb,      // the hands' white
  orange: 0x9a5a2a,       // the 24-hour hand's disc: burnt orange
  glow: '#4dee7c',        // night: C3's green
};

// The broad polished faces (the lugs' facets and ends, the crown's dome, the clasp, the clips) are flat mirrors a few
// millimetres wide, so each shows one small patch of the room, and in both of the site's lights most of that patch is dark:
// the signed plate of the clasp and the lugs' facets came out black, where the maker's pictures show pale steel with a few
// dark folds. So they keep a least light of their own: what a pale room with soft folds would give them, added to the
// site's light as sqrt(a2 + b2), so that the lamps still flash far above it. Nothing of it is under 0.16, which is a
// darkish grey on screen. It follows the room's strength, so it goes out at night, and it is off on the wrist, where the
// room is light all round.
const LEAST = `
float leastRoom( vec3 d ) {
  float a = atan( d.y, d.z );                                       // round the 3-9 axis, as the band runs
  float fold = 0.5 + 0.5 * sin( 3.0 * a + 1.6 * d.x + 0.9 );
  float side = 0.5 + 0.5 * sin( 6.0 * d.y + 4.0 * d.z + 0.8 );      // towards 3 and 9, where that angle closes up
  return 0.16 + 0.48 * mix( fold * fold, side * side, smoothstep( 0.7, 0.95, abs( d.x ) ) );
}`;
const CASE_DAY = 1 / 8;   // what the display case gives a kit steel by day (kit/display.js, GAIN)
const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');

/** The kit's polished steel with that least light under it, times k. */
function paleSteel(kit, name, k) {
  const m = kit.clone(), least = { value: 0 };
  m.name = name;
  m.onBeforeRender = (_, scene) => {
    const day = m.envMap ? m.envMapIntensity / CASE_DAY : scene.environmentIntensity;
    least.value = onWrist(scene) ? 0 : k * Math.min(1, day);
  };
  m.onBeforeCompile = (s) => {
    s.uniforms.leastLight = least;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float leastLight;\n${LEAST}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 leastRay = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 leastSeen = leastLight * leastRoom( leastRay ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + leastSeen * leastSeen );`);
  };
  m.customProgramCacheKey = () => 'serica 8315 pale steel';
  return m;
}

/** Call once in build(), before any part: it tags M.lume, and the parts' clones keep the tag. */
export function makeFinish(M) {
  M.lume.color.set(COL.lume);
  M.lume.userData.lume = { color: COL.glow, strength: 0.3 };
  const F = {};
  F.pale = paleSteel(M.polished, 'polished, pale', 1);          // the broad faces: lugs, crown, clasp
  F.clip = paleSteel(M.polished, 'polished clips', 0.6);        // the clips, which the maker's pictures show darker, with black among the white
  F.lacquer = new THREE.MeshPhysicalMaterial({ name: 'lacquer', color: COL.lacquer, metalness: 0, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.12 });
  F.orange = new THREE.MeshPhysicalMaterial({ name: 'orange', color: COL.orange, metalness: 0, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.15 });
  F.gold = new THREE.MeshPhysicalMaterial({ name: 'gold', color: COL.gold, metalness: 1, roughness: 0.3 });
  return F;
}
