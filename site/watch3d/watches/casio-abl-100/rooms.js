// What this watch's metal mirrors: three light rooms of its own, each a brightness for every direction d in the watch's axes (+Z out of the
// dial, +Y to 12, +X to 3). The case is nearly all flat faces, and a flat mirror shows one small patch of a room; in the kit's studio that patch is
// mostly dark. In Casio's pictures the polish is light with soft gray falls and dark sides, and the links are an even light gray [R].
//
//   CASE   the plated resin's polish: bezel, slopes, guards, buttons, the strip at the end of the lugs
//   HAIR   the finely lined strip beside the bezel, a step grayer than the polish next to it
//   BAND   the brushed links, end pieces and clasp
//
// Two angles serve all three: a, up and down (0 straight out of the dial, 90 to 12, -90 to 6), and s, to the side (90 to 3). A face that leans t
// degrees shows the room at 2t from the front, so the strips look at a = 80 and -80, the bezel at 38 and -38, its sides at s = 39 and -39; in the opening
// view everything looks about 25 degrees lower and to the left.
import * as THREE from '../../vendor/three.module.js';

const HELP = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
void turns( vec3 d, out float a, out float s ) { a = degrees( atan( d.y, d.z ) ); s = degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) ); }`;
export const CASE = `${HELP}
float room( vec3 d ) {
  float a, s; turns( d, a, s );
  float v = 1.28 - 0.4 * bar( a, - 14.0, 22.0, 12.0 );                                  // over the dial a little grayer than round it
  v = mix( v, 1.72, smoothstep( 40.0, 76.0, a ) );                                      // light over 12: the upper strips
  v = mix( v, 0.78, smoothstep( - 10.0, - 34.0, a ) * smoothstep( - 74.0, - 50.0, a ) );  // the lower bezel is grayer
  v = mix( v, 1.66, smoothstep( - 58.0, - 78.0, a ) );                                  // and the lower strips are light again
  v *= mix( 1.0, mix( 1.22, 0.42, smoothstep( - 24.0, 16.0, s ) ), bar( abs( a ), 24.0, 62.0, 8.0 ) );                 // the bezel falls from the left to the right
  v *= 1.0 - 0.92 * bar( s, 20.0, 46.0, 5.0 ) * ( 1.0 - smoothstep( 60.0, 90.0, abs( a ) ) );      // an upright gray card on the right
  v = mix( v, 1.85, bar( s, - 60.0, - 34.0, 6.0 ) * ( 1.0 - smoothstep( 60.0, 90.0, abs( a ) ) ) );                     // a light one on the left
  v = mix( v, 0.34, smoothstep( 50.0, 72.0, abs( s ) ) );                               // the walls of the case: dark gray
  v = mix( v, 0.85, smoothstep( 69.0, 79.0, abs( s ) ) * bar( d.y, - 0.17, 0.42, 0.14 ) );   // with one soft light along them
  float side = smoothstep( 6.0, 13.0, abs( s ) ) * ( 1.0 - smoothstep( 40.0, 54.0, abs( s ) ) );
  return mix( v, mix( 0.8 + 0.4 * d.y, 0.3, side ), smoothstep( 128.0, 150.0, abs( a ) ) );               // behind the watch
}`;
export const HAIR = `${HELP}
float room( vec3 d ) {
  float a, s; turns( d, a, s );
  float v = 0.62 + 0.3 * smoothstep( 24.0, 104.0, abs( a ) );
  return v * ( 1.0 - 0.3 * smoothstep( - 10.0, 46.0, s ) + 0.12 * sin( radians( a * 4.0 + s * 3.0 ) ) );
}`;
export const BAND = `${HELP}
float room( vec3 d ) {
  float a, s; turns( d, a, s );
  float up = abs( a ), at = fract( ( up - 20.0 ) / 52.0 );
  float v = mix( mix( 1.74, 1.04, smoothstep( 0.0, 0.82, at ) ), 1.74, smoothstep( 0.84, 1.0, at ) );   // every link falls softly from light to gray
  v *= 1.0 - 0.34 * smoothstep( 26.0, 74.0, abs( s ) );
  return v * mix( 1.0, 0.82, smoothstep( 120.0, 170.0, up ) );
}`;

// Gold falls less far into the dark than chrome does: Casio's three-quarter pictures of the ABL-100WEG-9A and the ABL-100WE-1A are one picture but
// for the metal, and there chrome of 60 is gold of 136, 88, 14, chrome of 108 is 163, 116, 43, chrome of 180 is 209, 167, 103 and from 228 up it is
// 255, 222, 155 [R]. So the gold versions mirror the same rooms with the dark lifted: lift( v ) is that relation, for what the metal gives back
// (METAL of the room's light).
const METAL = 0.58;
const LIFT = {
  case: 'float l = v * 0.58; return ( 0.11 + 0.95 * min( l, 0.33 ) + 0.4 * max( 0.0, l - 0.33 ) + 0.9 * max( 0.0, l - 0.6 ) ) / 0.58;',
  band: 'float l = v * 0.58; return ( 0.1 + 0.8 * l ) / 0.58;',
};
export const lifted = (room, kind) => `${room.replace('float room(', 'float plain(').replace('0.92 * bar(', '0.5 * bar(')}
float lift( float v ) { ${LIFT[kind]} }
float room( vec3 d ) { return lift( plain( d ) ); }`;
/** The room as the display case keeps a dim copy of it (families/datejust/caselight.js): k as bright, never under `least`. */
export const inCase = (room, k, least) => `${room.replace('float room(', 'float mirrored(')}
float room( vec3 d ) { return ${k.toFixed(2)} * max( ${least.toFixed(2)}, mirrored( d ) ); }`;

function baked(renderer, room, size) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${room}\nvoid main() { gl_FragColor = vec4( vec3( room( normalize( vDir ) ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size });
  geo.dispose(); mat.dispose(); pmrem.dispose();
  return target;
}
/** Rooms baked when first asked for: at(name of the room, its text) -> texture. The watch frees them: the stage does not own them. */
export function makeRooms(renderer) {
  const made = new Map();
  return {
    at(name, text, size = 256) { if (!renderer) return null; if (!made.has(name)) made.set(name, baked(renderer, text, size)); return made.get(name).texture; },
    dispose() { for (const t of made.values()) t.dispose(); made.clear(); },
  };
}
