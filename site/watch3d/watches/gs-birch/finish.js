// The Birch watches' own colours and metals, beside the kit's steels (M). One place, so that parts built separately match.
// A part takes its case metals from F.metal(look.metal), never from M directly: the Night Birch is titanium.
// A part that needs a map of its own (the dial, the engraving) clones the material here and adds the map.
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  dials: {                   // [R] sampled on the maker's front pictures; ground, the pressed-in dark, the lit crest
    white: { ground: '#dcdee0', deep: '#8b9197', crest: '#f7f8f8', ring: '#d3d6d8', print: '#17181b' },
    green: { ground: '#12352f', deep: '#061613', crest: '#2b6a5c', ring: '#0f2d28', print: '#d9dcdb' },
    night: { ground: '#1b1a1c', deep: '#080809', crest: '#4a494d', ring: '#161518', print: '#d9dadc' },
  },
  dateDisc: '#eeeeec',       // [R]
  ink: '#15161a',            // [R] the date's figures
  blued: 0x17479e,           // [R] the seconds hand and the reserve hand
  engraved: '#1f2f7a',       // [R] the blue in the 9RB2 bridge's engraving
  gold: '#c79a2e',           // [R] the gold in the 9SA5 bridge's engraving
  ruby: 0xc0207a,            // [R] the jewels look magenta, not red
  gilt: 0xd0a446,            // [R] balance, wheels, jewel settings
  titanium: 0xd6d1cb,        // [E] over the kit's steel: a little darker and warmer; judged beside the steel ones
};

// Zaratsu faces are broad flat mirrors, so each shows one small patch of the room, and in both of the site's lights most of
// that patch is dark: a facet can come out black where every photograph shows pale steel with a dark fold in it. So they keep
// a least light of their own, what a pale room with soft folds would give them, added to the site's light as sqrt(a2 + b2), so
// the lamps still flash far above it. It follows the room's strength, so it goes out at night, and it is off on the wrist,
// where the room is light all round. The code follows gs-lake-suwa/finish.js and serica-8315/finish.js.
const ROOM = `
float birchRoom( vec3 d ) {
  float a = atan( d.y, d.z );
  float fold = 0.5 + 0.5 * sin( 2.0 * a + 2.1 * d.x + 0.4 );
  float side = 0.5 + 0.5 * sin( 5.0 * d.y + 3.0 * d.z + 0.6 );
  return 0.15 + 0.5 * mix( fold * fold, side * side, smoothstep( 0.7, 0.95, abs( d.x ) ) );
}`;
const CASE_DAY = 1 / 8;   // what the display case gives a kit steel by day (kit/display.js, GAIN)
const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');

function withRoom(kit, name, k, color = null) {
  const m = kit.clone(), least = { value: 0 };
  m.name = name;
  if (color != null) m.color.multiply(new THREE.Color(color));
  m.onBeforeRender = (_, scene) => {
    const day = m.envMap ? m.envMapIntensity / CASE_DAY : scene.environmentIntensity;
    least.value = onWrist(scene) ? 0 : k * Math.min(1, day);
  };
  m.onBeforeCompile = (s) => {
    s.uniforms.leastLight = least;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float leastLight;\n${ROOM}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 leastRay = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 leastSeen = leastLight * birchRoom( leastRay ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + leastSeen * leastSeen );`);
  };
  m.customProgramCacheKey = () => 'birch pale room';
  return m;
}

/** Call once in build(), before any part. No part of these watches glows, so nothing is tagged for the night view. */
export function makeFinish(M) {
  const F = {}, sets = {};
  const tint = (kit, name, color) => { const m = kit.clone(); m.name = name; m.color.multiply(new THREE.Color(color)); if (kit.userData.sparkle) m.userData.sparkle = { ...kit.userData.sparkle }; return m; };
  /** The metals of a case and its bracelet: { zaratsu, edge, polished, brushed, satin }. zaratsu: broad mirrors (lug facets,
   *  bezel slope, lug ends, crown cap). edge: narrow polished edges and bevels. brushed: hairline. satin: fine blasted. */
  F.metal = (name) => {
    if (!sets[name]) {
      const c = name === 'titanium' ? COL.titanium : null;
      sets[name] = {
        zaratsu: withRoom(M.polished, `zaratsu ${name}`, 1, c),
        edge: withRoom(M.polished, `polished edges ${name}`, 0.6, c),
        polished: c == null ? M.polished : tint(M.polished, 'polished titanium', c),
        brushed: withRoom(M.brushed, `brushed ${name}`, 0.55, c),   // hairline: pale from every side, as in the maker's pictures
        satin: c == null ? M.satin : tint(M.satin, 'satin titanium', c),
      };
    }
    return sets[name];
  };
  F.sets = sets;
  F.silver = withRoom(M.rhodium || M.polished, 'polished markers', 0.8);   // markers, hands, applied GS: the same on all four
  F.hand = withRoom(M.brushed, 'brushed hands', 0.9);                      // flat to the front, where the display case is dark
  F.edge = withRoom(M.polished, 'polished bridge edges', 0.6);             // the movements' cut bevels
  F.blued = new THREE.MeshPhysicalMaterial({ name: 'blued steel', color: COL.blued, metalness: 1, roughness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.1 });
  F.gilt = new THREE.MeshPhysicalMaterial({ name: 'gilt', color: COL.gilt, metalness: 1, roughness: 0.28 });
  F.ruby = new THREE.MeshPhysicalMaterial({ name: 'ruby', color: COL.ruby, metalness: 0, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 });
  return F;
}
