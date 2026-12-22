// The Lake Suwa's own colours and materials, beside the kit's steels (M). One place, so that parts built separately
// match. Sampled on Monochrome's square-on picture and Time+Tide's macros; see the research file, "Colours". A part that
// needs a map of its own (the dial, the case back's engraving) clones the material here and adds the map.
import * as THREE from '../../vendor/three.module.js';

export const COL = {
  // [R] The dial on seven photographs averages about #1c2742, shadows #0f1628, lit crests #2f4164. The page's tone curve
  // takes the grey out of dark colours, so the paint is greyer than what it has to look like (worked back through it).
  dial: '#2a3043',
  dialFleck: '#335080',
  dialDeep: '#161821',
  flange: '#1e2536',      // [R] matt blue flange ring, a little darker than the dial
  print: '#d9dade',       // [R] silver-white print
  dateDisc: '#eeeeec',    // [R]
  ink: '#15161a',         // [R] the date's figures
  blued: 0x1d3f9e,        // [R] blued screws and the reserve hand
  engraved: '#1f2f7a',    // [R] the blue in the bridge's engraving
  ruby: 0xb0186e,         // [R] the jewels look magenta, not red
  gilt: 0xc9a14a,         // [R] settings of the two shock jewels, and wheels seen through holes
};

// Zaratsu faces are broad flat mirrors, so each shows one small patch of the room, and in both of the site's lights most
// of that patch is dark: a facet can come out black where every photograph shows pale steel with a dark fold in it. So
// they keep a least light of their own, what a pale room with soft folds would give them, added to the site's light as
// sqrt(a2 + b2), so the lamps still flash far above it. It follows the room's strength, so it goes out at night, and it is
// off on the wrist, where the room is light all round. The idea and the shape of the code are serica-8315/finish.js's.
const ROOM = `
float paleRoom( vec3 d ) {
  float a = atan( d.y, d.z );                                       // round the 3-9 axis, as the band runs
  float fold = 0.5 + 0.5 * sin( 2.0 * a + 2.1 * d.x + 0.4 );
  float side = 0.5 + 0.5 * sin( 5.0 * d.y + 3.0 * d.z + 0.6 );      // towards 3 and 9, where that angle closes up
  return 0.15 + 0.5 * mix( fold * fold, side * side, smoothstep( 0.7, 0.95, abs( d.x ) ) );
}`;
// The links' flanks and the clasp's sides all face 3 or 9, so in the room above they would show one tone. Theirs has broad
// light and shade that changes from link to link and along each link's bulge.
const SIDE_ROOM = `
float paleRoom( vec3 d ) { return 0.36 + 1.05 * smoothstep( 0.2, 0.85, 0.5 + 0.5 * sin( 9.0 * d.y + 6.0 * d.z + 0.3 ) ); }`;
const CASE_DAY = 1 / 8;   // what the display case gives a kit steel by day (kit/display.js, GAIN)
const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');

function withPaleRoom(kit, name, k, room = ROOM) {
  const m = kit.clone(), least = { value: 0 };
  m.name = name;
  m.onBeforeRender = (_, scene) => {
    const day = m.envMap ? m.envMapIntensity / CASE_DAY : scene.environmentIntensity;
    least.value = onWrist(scene) ? 0 : k * Math.min(1, day);
  };
  m.onBeforeCompile = (s) => {
    s.uniforms.leastLight = least;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float leastLight;\n${room}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 leastRay = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 leastSeen = leastLight * paleRoom( leastRay ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + leastSeen * leastSeen );`);
  };
  m.customProgramCacheKey = () => 'lake suwa pale room' + (room === ROOM ? '' : ', sides');
  return m;
}

/** Call once in build(), before any part. No part of this watch glows, so nothing is tagged for the night view. */
export function makeFinish(M) {
  const F = {};
  F.zaratsu = withPaleRoom(M.polished, 'zaratsu', 1);           // the broad mirrors: lug facets, bezel slope, collar, crown rim
  F.edge = withPaleRoom(M.polished, 'polished edges', 0.6);     // narrow polished edges: crown teeth, bridge bevels
  F.flank = withPaleRoom(M.polished, 'polished flanks', 1, SIDE_ROOM);   // links' flanks and clasp sides: light steel on every photograph
  F.silver = withPaleRoom(M.rhodium || M.polished, 'polished rhodium', 0.8);   // markers, hands, applied GS
  F.blued = new THREE.MeshPhysicalMaterial({ name: 'blued steel', color: COL.blued, metalness: 1, roughness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.1 });
  F.gilt = new THREE.MeshPhysicalMaterial({ name: 'gilt', color: COL.gilt, metalness: 1, roughness: 0.28 });
  F.ruby = new THREE.MeshPhysicalMaterial({ name: 'ruby', color: COL.ruby, metalness: 0, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 });
  return F;
}
