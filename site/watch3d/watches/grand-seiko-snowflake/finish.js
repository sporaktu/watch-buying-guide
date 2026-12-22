// The Snowflake's own finishes, beside the kit's (M): Zaratsu-polished and hairline-brushed high-intensity titanium, the
// rhodium of hands and markers, the blued seconds hand, the dial's prints, and the movement's metals. index.js makes them
// once and hands them to every part as F, so parts built separately match. A part that needs a map of its own clones a
// material here and adds the map; it does not change the colour or the roughness.
//
// NO PART USES M.polished, M.brushed OR M.satin: those are steel. This watch is titanium outside, everywhere.
// The satin materials carry a grain and need surface coordinates: uv = mm / BRUSH_TILE, u along the grain (kit/geo.js), or
// the part comes out flat black. The mirror materials need none, but they need true normals: a flat must be flat.
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';
import { BrushedMaterial } from '../../kit/brushed.js';

export const COL = {
  mirror: 0xc8c5c0,       // Zaratsu flats: bright, a shade darker and warmer than steel (the kit's is c9cbce)
  satin: 0xc6c4c0,        // hairline brushing beside them. Grand Seiko's titanium is a light one: pale grey in the maker's pictures
  rhodium: 0xd6d7d8,      // hands and markers
  blued: 0x0f3080,        // tempered steel seconds hand: about (10,50,135) in even light, near black turned away
  black: 0x17171a,        // Grand Seiko, minute track
  navy: 0x1b2350,         // SPRING DRIVE
  plate: 0xcfcdc9,        // rhodium-plated bridges and rotor
  engraved: 0x1d2a66,     // the filled engraving of the rotor
  gold: 0xd8b265, jewel: 0xb3154a,
};

/**
 * The room the titanium and the rhodium mirror in the ordinary light. A mirror flat shows one small patch of its
 * surroundings, so in the kit's studio, dark between its lamps, a whole lug can go black. This room is a pale overcast
 * sky: a smooth gradient, brightest overhead and to the upper left, never dark over an area as large as a flat sees, with
 * a grey horizon for the flats to pick up and thin dark lines that draw an edge as it turns. The display-case light puts
 * its own room in place of this one. Directions are the watch's: z out of the dial, y to 12.
 */
function sky(renderer) {
  const scene = new THREE.Scene(), ball = new THREE.SphereGeometry(60, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir;
      float glow( vec3 d, vec3 at, float from, float to ) { return smoothstep( cos( to ), cos( from ), dot( d, normalize( at ) ) ); }
      float line( float a, float at, float half_ ) { return 1.0 - smoothstep( 0.6 * half_, 0.6 * half_ + 1.2 + 0.8 * half_, abs( a - at ) ); }   // soft edged
      void main() {
        vec3 d = normalize( vDir );
        float el = degrees( asin( clamp( d.z, -1.0, 1.0 ) ) );            // height over the dial's plane
        float az = degrees( atan( d.y, d.x ) );                          // from 3 o'clock, anticlockwise
        float v = 0.56 + 0.26 * smoothstep( -0.2, 0.55, d.z ) + 0.22 * smoothstep( -0.7, 0.8, d.y ) + 0.28 * ( 1.0 - smoothstep( -0.8, -0.1, d.z ) );
        v += 1.15 * glow( d, vec3( -0.5, 0.62, 0.62 ), 0.28, 0.62 );      // window, upper left
        v += 0.75 * glow( d, vec3( 0.8, 0.12, 0.55 ), 0.22, 0.5 );        // second window, right
        v += 0.5 * glow( d, vec3( 0.05, -0.85, 0.5 ), 0.25, 0.6 );        // light table, below
        v += 0.8 * glow( d, vec3( -0.3, 0.5, -0.8 ), 0.3, 0.7 );          // and one behind, for the back
        v += 0.35 * glow( d, vec3( 0.6, -0.4, -0.7 ), 0.3, 0.7 );
        v = mix( v, 0.36, 0.85 * line( el, 15.0, 1.3 ) );                 // the horizon's edge
        float low = ( 1.0 - smoothstep( 2.0, 14.0, el ) ) * smoothstep( -46.0, -30.0, el );   // only low down: the lugs' flats look higher up
        v = mix( v, 0.2, 0.9 * line( az, 27.0, 3.4 ) * low );           // two broad dark bars, as in the maker's front picture:
        v = mix( v, 0.2, 0.9 * line( az, -141.0, 4.6 ) * low );         // one side of the bezel up right, the other down left
        v = mix( v, 0.16, 0.7 * line( az, 122.0, 1.2 ) * low );
        v = mix( v, 0.16, 0.7 * line( az, -58.0, 1.2 ) * low );
        gl_FragColor = vec4( vec3( v ), 1.0 );
      }`,
  });
  scene.add(new THREE.Mesh(ball, mat));
  const pmrem = new THREE.PMREMGenerator(renderer), room = pmrem.fromScene(scene, 0, 0.1, 200, { size: 512 });   // the studio's size: no new shader
  pmrem.dispose(); ball.dispose(); mat.dispose();
  return room;
}

/** Take most of the lamps' own warm tint off a metal and leave `tone`, the metal's. A clone needs it again. */
function toned(m, tone, key, least = 0) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
        outgoingLight = mix( outgoingLight, light * vec3( ${tone.map((v) => v.toFixed(3)).join(', ')} ), 0.75 * metalnessFactor );
        #ifdef USE_ENVMAP
        ${least ? `{ // display case: its room is nearly black between the lamps; a whole flat should go grey there, not black
          float low = ${least.toFixed(3)} * ( 1.0 - step( 0.6, envMapIntensity ) ) * smoothstep( 0.08, 0.2, envMapIntensity ) * smoothstep( 0.001, 0.008, light );
          outgoingLight *= pow( pow( light, 4.0 ) + pow( low, 4.0 ), 0.25 ) / light; }` : ''}
        #endif
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `snowflake ${key} ${least}`;
  return m;
}
const TI = [1.012, 1.0, 0.97], RH = [1.0, 1.0, 1.0];

/** Call once in build(). F.dispose() frees the room. */
export function makeFinish(M, renderer) {
  const F = {}, room = renderer ? sky(renderer) : null;      // none in node
  F.room = room ? room.texture : null;
  F.dispose = () => { if (room) room.dispose(); };
  const own = (m, k = 1) => { if (room) { m.envMap = room.texture; m.envMapIntensity = k; } return m; };
  const sparkle = (m, strength, kind = 'sharp') => { m.userData.sparkle = { room: kind, strength }; return m; };

  // --- titanium
  const T = makeTitanium(M);
  F.tiMirror = sparkle(toned(own(new THREE.MeshPhysicalMaterial({ color: COL.mirror, metalness: 1, roughness: 0.035 })), TI, 'ti', 0.14), 2.0);
  F.tiMirrorAO = sparkle(toned(own(F.tiMirror.clone()), TI, 'ti', 0.14), 2.0); F.tiMirrorAO.vertexColors = true;
  F.tiSatin = new BrushedMaterial().copy(T.satin);           // the kit's brushed class: the room, drawn out across the grain
  F.tiSatin.color.set(COL.satin); F.tiSatin.metalness = 1; F.tiSatin.roughness = 0.3; F.tiSatin.anisotropy = 0.5; F.tiSatin.normalScale.set(0.22, 0.22);
  F.tiSatinAO = F.tiSatin.clone(); F.tiSatinAO.vertexColors = true;
  for (const m of [F.tiSatin, F.tiSatinAO]) sparkle(toned(own(m, 1.1), TI, 'ti satin'), 1.2);
  F.tiBlast = T.blasted;                                     // grounds of engravings
  F.dark = new THREE.MeshStandardMaterial({ color: 0x100f0e, metalness: 0.4, roughness: 0.7 });   // seams, holes
  // --- dial side. dial.js makes the snow itself
  F.rhodium = sparkle(toned(own(new THREE.MeshPhysicalMaterial({ color: COL.rhodium, metalness: 1, roughness: 0.04 }), 0.8), RH, 'rh', 0.1), 2.0);
  F.blued = sparkle(own(new THREE.MeshPhysicalMaterial({ color: COL.blued, metalness: 1, roughness: 0.16 }), 1.25), 1.6);
  F.black = new THREE.MeshPhysicalMaterial({ color: COL.black, metalness: 0, roughness: 0.4, specularIntensity: 0.5 });
  F.navy = new THREE.MeshPhysicalMaterial({ color: COL.navy, metalness: 0, roughness: 0.4, specularIntensity: 0.5 });
  // --- movement
  F.plate = toned(own(new THREE.MeshPhysicalMaterial({ color: COL.plate, metalness: 1, roughness: 0.24 }), 0.8), RH, 'plate');      // bridges, rotor: movement.js adds stripes
  F.steel = toned(own(new THREE.MeshPhysicalMaterial({ color: COL.rhodium, metalness: 1, roughness: 0.07 }), 0.9), RH, 'steel', 0.08);   // chamfers, screws, wheels
  F.engraved = new THREE.MeshPhysicalMaterial({ color: COL.engraved, metalness: 0.1, roughness: 0.35 });
  F.gold = own(new THREE.MeshPhysicalMaterial({ color: COL.gold, metalness: 1, roughness: 0.2 }), 0.9);
  F.jewel = new THREE.MeshPhysicalMaterial({ color: COL.jewel, metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 });
  return F;
}
