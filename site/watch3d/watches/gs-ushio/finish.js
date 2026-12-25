// The Ushio diver's own finishes, beside the kit's (M): high-intensity titanium, polished and hairline-brushed; the hands'
// and markers' rhodium; the ceramic, its white paint, the crystal's neighbors and the lume. index.js makes them once and
// hands them to every part as F, so parts built apart match. A part that needs a map of its own clones a material here and
// adds the map; it does not change the color or the roughness. What has a version's color is made by the part itself.
//
// NO PART USES M.polished, M.brushed OR M.satin: those are steel. This watch is titanium everywhere outside.
// tiSatin and handTop carry a grain and need surface coordinates: uv = mm / BRUSH_TILE, u along the grain (kit/geo.js), or
// the part comes out flat black. The mirrors need none, but they need true normals: a flat must be flat.
//
// How the titanium is told from steel: it is darker, a little warm (red over blue by 5 in 255), and its brushing is softer.
// The approach (a pale room of its own for the mirrors, the lamps' tint taken out) is the grand-seiko-snowflake's.
import * as THREE from '../../vendor/three.module.js';
import { makeTitanium } from '../../kit/materials.js';
import { BrushedMaterial } from '../../kit/brushed.js';

export const COL = {
  mirror: 0xc0bcb5,       // polished titanium
  satin: 0xbcb8b1,        // hairline brushing: (217,216,208) in bright light, (170,168,160) in shade, on Monochrome's side-on picture
  blast: 0x8f8b85,        // matt grounds of engravings
  rhodium: 0xd3d4d4,      // frames of the hands and markers, applied GS
  hand: 0xc3c4c3,         // the hands' brushed tops
  white: 0xe9eae8,        // the paint in the bezel's cuts, the dial's print
  lume: 0xc6cdc9,         // LumiBrite by day: a white, slightly green; the lamps are warm, so the paint is cooler than it looks
};
/** LumiBrite in the dark, sampled off the maker's night picture: (160,237,176), the bezel's pip (172,253,206). */
export const GLOW = '#a0edb0', GLOW_PIP = '#acfdce';

/** small: the same room with deeper darks, for facets a millimeter wide, which on every close picture are either bright or black.
 *  The room the polished titanium mirrors in the ordinary light: a pale overcast sky, never dark over an area as large as a
 *  flat sees, with a grey horizon and thin dark lines that draw an edge as it turns. Directions are the watch's. */
function sky(renderer, small = false) {
  const scene = new THREE.Scene(), ball = new THREE.SphereGeometry(60, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir;
      float glow( vec3 d, vec3 at, float from, float to ) { return smoothstep( cos( to ), cos( from ), dot( d, normalize( at ) ) ); }
      float line( float a, float at, float w ) { return 1.0 - smoothstep( 0.6 * w, 0.6 * w + 1.2 + 0.8 * w, abs( a - at ) ); }
      void main() {
        vec3 d = normalize( vDir );
        float el = degrees( asin( clamp( d.z, -1.0, 1.0 ) ) ), az = degrees( atan( d.y, d.x ) );
        float v = 0.5 + 0.28 * smoothstep( -0.2, 0.55, d.z ) + 0.2 * smoothstep( -0.7, 0.8, d.y ) + 0.26 * ( 1.0 - smoothstep( -0.8, -0.1, d.z ) );
        ${small ? 'v = 0.62 * v - 0.12 + 0.35 * smoothstep( 0.86, 0.97, d.z );' : ''}
        v += 1.1 * glow( d, vec3( -0.5, 0.62, 0.62 ), 0.28, 0.62 );
        v += 0.8 * glow( d, vec3( 0.8, 0.12, 0.55 ), 0.22, 0.5 );
        v += 0.5 * glow( d, vec3( 0.05, -0.85, 0.5 ), 0.25, 0.6 );
        v += 0.8 * glow( d, vec3( -0.3, 0.5, -0.8 ), 0.3, 0.7 );
        v += 0.35 * glow( d, vec3( 0.6, -0.4, -0.7 ), 0.3, 0.7 );
        v = mix( v, 0.32, 0.85 * line( el, 14.0, 1.4 ) );
        float low = ( 1.0 - smoothstep( 2.0, 14.0, el ) ) * smoothstep( -46.0, -30.0, el );
        v = mix( v, 0.18, 0.85 * line( az, 31.0, 3.0 ) * low );
        v = mix( v, 0.18, 0.85 * line( az, -147.0, 4.0 ) * low );
        v = mix( v, 0.15, 0.7 * line( az, 118.0, 1.4 ) * low );
        v = mix( v, 0.15, 0.7 * line( az, -62.0, 1.4 ) * low );
        gl_FragColor = vec4( vec3( v ), 1.0 );
      }`,
  });
  scene.add(new THREE.Mesh(ball, mat));
  const pmrem = new THREE.PMREMGenerator(renderer), room = pmrem.fromScene(scene, 0, 0.1, 200, { size: 512 });
  pmrem.dispose(); ball.dispose(); mat.dispose();
  return room;
}

/** The room the titanium mirrors in the ordinary light, read off the maker's own pictures: this watch laid under their cameras says
 *  which way every polished pixel looks, and the pictures how bright it is there. White to both sides and up towards 12, a low grey
 *  in front, near black down towards 6, with two thin dark cards. So a mirror comes out white or black, and the brushing beside it
 *  grey. soft: the same light for the brushed faces, three quarters filled in. */
function studio(renderer, soft = false) {
  const scene = new THREE.Scene(), ball = new THREE.SphereGeometry(60, 64, 48);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir;
      float card( float at, float w ) { return exp( - at * at / ( w * w ) ); }
      void main() {
        vec3 d = normalize( vDir );
        float up = smoothstep( -0.1, 0.4, d.y ), side = smoothstep( 0.32, 0.62, abs( d.x ) ) * mix( smoothstep( -0.66, -0.24, d.y ), smoothstep( -0.52, -0.12, d.y ), step( 0.0, d.x ) );
        float v = 0.16 + 0.48 * smoothstep( 0.5, 0.95, d.z ) * smoothstep( -0.5, 0.05, d.y ) + 0.5 * smoothstep( 0.5, 0.95, - d.z ) * smoothstep( -0.38, -0.1, d.y ) + 0.4 * smoothstep( 0.86, 0.99, - d.y );
        v += 1.62 * max( up * ( 0.62 + 0.38 * smoothstep( -0.2, 0.5, d.z ) ), side );
        v *= 1.0 - 0.72 * card( d.y - 0.22 - 0.3 * d.x, 0.055 ) * smoothstep( 0.35, 0.7, d.z );
        v *= 1.0 - 0.62 * card( d.z + 0.12 - 0.25 * d.y, 0.07 ) * smoothstep( 0.2, 0.5, d.y );
        v = max( v, 0.15 );
        ${soft ? 'v = ( 0.74 + 0.46 * v ) * ( 1.0 - 0.4 * smoothstep( 0.75, 0.98, - d.y ) );' : ''}
        gl_FragColor = vec4( vec3( v ), 1.0 );
      }`,
  });
  scene.add(new THREE.Mesh(ball, mat));
  const pmrem = new THREE.PMREMGenerator(renderer), room = pmrem.fromScene(scene, 0, 0.1, 200, { size: 512 });
  pmrem.dispose(); ball.dispose(); mat.dispose();
  return room;
}

/** Take most of the lamps' own tint off a metal and leave `tone`, the metal's. least: what a whole flat shows at the least in
 *  the display case, whose room is nearly black between the lamps. A clone needs it again. */
function toned(m, tone, key, least = 0) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      { float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
        outgoingLight = mix( outgoingLight, light * vec3( ${tone.map((v) => v.toFixed(3)).join(', ')} ), 0.75 * metalnessFactor );
        #ifdef USE_ENVMAP
        ${least ? `{ float low = ${least.toFixed(3)} * ( 1.0 - step( 0.6, envMapIntensity ) ) * smoothstep( 0.08, 0.2, envMapIntensity ) * smoothstep( 0.001, 0.008, light );
          outgoingLight *= pow( pow( light, 4.0 ) + pow( low, 4.0 ), 0.25 ) / light; }` : ''}
        #endif
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `gs ushio ${key} ${least}`;
  return m;
}
/** One more thing done to the light a metal sends back (reflectedLight), after whatever its shader does already. */
export function also(m, key, glsl) {
  const before = m.onBeforeCompile, was = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${glsl}`); };
  m.customProgramCacheKey = () => `${was} ${key}`;
  return m;
}
// The wall round the dial and the crystal's seat stand upright in a well: seen from in front they mirror the dark dial at their
// foot, not the sky. On the maker's front picture they are (45,51,56) to (71,71,78); from low down they are bright brushed metal.
const WELL = `{ float over = dot( geometryViewDir, normalize( ( viewMatrix * vec4( 0.0, 0.0, 1.0, 0.0 ) ).xyz ) );
  float sky = mix( 0.66, 0.2, smoothstep( 0.45, 0.97, over ) );
  reflectedLight.indirectSpecular *= sky; reflectedLight.directSpecular *= sky; }`;
// Brushed flats. A photographer's soft boxes stand close to a watch, so along one flat link the light runs from pale to dark; the
// page's room is endlessly far away and gives a flat one tone, which read as matt. So the satin sees soft bands of light that
// shift with the place on the watch as well as with the way the light leaves it, and they sweep over it as it turns. Half as
// strong in the display case, whose lamps draw most of this themselves.
const NEAR = `{ vec3 out_ = reflect( - geometryViewDir, geometryNormal ) * mat3( viewMatrix ), at_ = cameraPosition + geometryPosition * mat3( viewMatrix );
  vec3 q = out_ + at_ / 27.0;
  float band = 0.62 + 0.72 * smoothstep( -0.95, 0.95, sin( 6.0 * q.y + 3.2 * q.z + 1.3 * q.x + 0.6 ) );
  // [R] An upright brushed flank mirrors the table, not the lamps: darker than the white facet above it on the low picture.
  float upright = smoothstep( 0.75, 0.95, abs( dot( geometryNormal, normalize( ( viewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz ) ) ) );
  band *= 1.0 - 0.45 * upright * smoothstep( 0.05, 0.45, - out_.z );
  #ifdef USE_ENVMAP
  band = mix( 1.0, band, mix( 0.5, 1.0, step( 0.6, envMapIntensity ) ) );
  #endif
  reflectedLight.indirectSpecular *= band; reflectedLight.directSpecular *= band; }`;
const TI = [1.025, 1.0, 0.95], RH = [1.0, 1.0, 1.0];

/** Call once in build(). F.dispose() frees the room. */
export function makeFinish(M, renderer) {
  const F = {}, room = renderer ? sky(renderer) : null, near = renderer ? sky(renderer, true) : null, bright = renderer ? studio(renderer) : null, even = renderer ? studio(renderer, true) : null;      // none in node
  F.room = room ? room.texture : null;
  F.dispose = () => { for (const r of [room, near, bright, even]) if (r) r.dispose(); };
  const own = (m, k = 1, from = room) => { if (from) { m.envMap = from.texture; m.envMapIntensity = k; } return m; };
  const sparkle = (m, strength, kind = 'sharp') => { m.userData.sparkle = { room: kind, strength }; return m; };
  /** For a part that must clone a toned material (clone() loses the tone): F.again(clone, 'ti' | 'satin' | 'turned' | 'rh' | 'hand').
   *  turned: satin without the bands, for a face turned on a lathe. */
  F.again = (m, kind) => {
    toned(m, kind === 'rh' || kind === 'hand' ? RH : TI, kind, { ti: 0.13, rh: 0.1 }[kind] || 0);
    return kind === 'satin' ? also(m, 'near room', NEAR) : m;
  };

  // --- titanium: polished (facets, bezel edge, link flanks) and brushed (flank, lug tops, links, clasp, bezel ring)
  const T = makeTitanium(M);
  F.tiMirror = sparkle(F.again(own(new THREE.MeshPhysicalMaterial({ name: 'polished titanium', color: COL.mirror, metalness: 1, roughness: 0.045 }), 1, bright), 'ti'), 1.8);
  F.tiMirrorAO = sparkle(F.again(own(F.tiMirror.clone(), 1, bright), 'ti'), 1.8); F.tiMirrorAO.vertexColors = true;
  F.tiRoll = sparkle(F.again(own(F.tiMirror.clone(), 1, bright), 'ti'), 1.6); F.tiRoll.vertexColors = true; F.tiRoll.roughness = 0.12; F.tiRoll.name = 'polished link end';      // the links' rolled ends, the crown's lands
  F.tiSatin = new BrushedMaterial().copy(T.satin); F.tiSatin.name = 'brushed titanium';
  F.tiSatin.color.set(COL.satin); F.tiSatin.metalness = 1; F.tiSatin.roughness = 0.33; F.tiSatin.anisotropy = 0.5; F.tiSatin.normalScale.set(0.24, 0.24);
  F.tiSatinAO = F.tiSatin.clone(); F.tiSatinAO.vertexColors = true;
  for (const m of [F.tiSatin, F.tiSatinAO]) sparkle(F.again(own(m, 1.05, even), 'satin'), 1.1);
  F.tiWall = also(F.again(F.tiSatin.clone(), 'turned'), 'well', WELL); own(F.tiWall, 1.05); F.tiWall.name = 'wall round the dial';
  F.tiSeat = also(F.again(F.tiMirror.clone(), 'ti'), 'well', WELL); own(F.tiSeat); F.tiSeat.name = 'seat of the crystal';
  F.tiBlast = T.blasted; F.tiBlast.color.set(COL.blast);     // grounds of engravings, the crown's face
  F.dark = new THREE.MeshStandardMaterial({ name: 'dark', color: 0x100f0e, metalness: 0.4, roughness: 0.7 });   // seams, holes, gaskets
  // --- hands, markers, applied letters
  F.rhodium = sparkle(F.again(own(new THREE.MeshPhysicalMaterial({ name: 'polished rhodium', color: COL.rhodium, metalness: 1, roughness: 0.05 }), 1.05), 'rh'), 1.8);
  if (near) F.rhodium.envMap = near.texture;
  F.black = own(new THREE.MeshPhysicalMaterial({ name: 'black polish', color: 0x17181a, metalness: 0.6, roughness: 0.16 }), 0.6);   // the seconds hand's arm and ring [R]
  F.handTop = new BrushedMaterial().copy(T.satin); F.handTop.name = 'brushed rhodium';
  F.handTop.color.set(COL.hand); F.handTop.metalness = 1; F.handTop.roughness = 0.3; F.handTop.normalScale.set(0.18, 0.18);
  sparkle(F.again(own(F.handTop, 1), 'hand'), 1.3);
  // --- paint and lume
  F.white = new THREE.MeshPhysicalMaterial({ name: 'white paint', color: COL.white, metalness: 0, roughness: 0.5, specularIntensity: 0.5 });
  F.lume = M.lume.clone(); F.lume.name = 'lume'; F.lume.color.set(COL.lume); F.lume.userData.lume = { color: GLOW, strength: 1 };
  F.groove = new THREE.MeshStandardMaterial({ name: 'groove round the lume', color: 0x6f7a76, metalness: 0, roughness: 0.8 });   // [R] a thin gray-green line round every bed
  F.lumePip = F.lume.clone(); F.lumePip.name = 'lume of the pip'; F.lumePip.userData.lume = { color: GLOW_PIP, strength: 1 };
  return F;
}

// [R] On the maker's front pictures the glossy insert holds one broad soft gleam, from half past 9 to half past 12. The page's room
// has no such light, so the ceramic brings it: a pale patch up and to the left that slides round the ring as the watch turns. It
// follows the strength of the room, so it is out at night, and off on the wrist, where the room is light all round.
const CASE_DAY = 1 / 8;     // what the display case gives a material by day (kit/display.js), as in the gs-lake-suwa's finish.js
/** The ceramic of a version's bezel: gloss over a deep color. bezel.js makes one a version and frees it. */
export function makeCeramic(color) {
  const m = new THREE.MeshPhysicalMaterial({ name: 'ceramic', color, metalness: 0, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 0.6 });
  const gleam = { value: 0 };
  m.onBeforeRender = (_, scene) => {
    const day = m.envMap ? m.envMapIntensity / CASE_DAY : scene.environmentIntensity;
    gleam.value = scene.children.some((o) => o.name === 'wrist') ? 0 : 0.2 * Math.min(1, day);
  };
  m.onBeforeCompile = (s) => {
    s.uniforms.gleam = gleam;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gleam;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 out_ = reflect( - geometryViewDir, geometryNormal ) * mat3( viewMatrix );
        reflectedLight.indirectSpecular += gleam * vec3( 0.8, 0.93, 1.0 ) * smoothstep( 0.925, 1.0, dot( out_, normalize( vec3( -0.27, 0.27, 0.92 ) ) ) ); }`);
  };
  m.customProgramCacheKey = () => 'gs ushio ceramic';
  return m;
}
