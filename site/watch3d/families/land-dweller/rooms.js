// What the Land-Dweller's metal mirrors: three rooms of its own, each a brightness for every direction d in the watch's axes (+Z out of the
// dial, +Y to 12, +X to 3). The kit's studio is a dark room with a few lamps, and this watch is nearly all flat faces, each of which shows one
// small patch of it. A room stands still while the camera goes round, so its lights slide over the metal.
//
//   POLISH  flanks and chamfers: pale to the sides, dark overhead. From the front the chamfers are a white line round case and band; from the
//           side the flank is pale and the chamfer over it black [R, Rolex's front and side view]
//   SATIN   the brushed top of the case and of the outer links: an even light gray that falls off down the band [R, front]
//   ROWS    the three polished rows: white, with soft dark bars that cross them as the watch turns
//
// Two angles serve all three: a, up and down (0 straight out of the dial, 90 to 12, -90 to 6), and s, to the side (90 to 3). A face of the band
// that leans by h mirrors, seen from the front, the direction a = 2h.
import * as THREE from '../../vendor/three.module.js';

const HELP = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }`;
export const POLISH = `${HELP}
float room( vec3 d ) {
  float side = degrees( asin( clamp( abs( d.x ), 0.0, 1.0 ) ) ), low = degrees( acos( clamp( d.z, - 1.0, 1.0 ) ) );
  float v = mix( 0.9, 1.55, smoothstep( 30.0, 78.0, side ) );
  // dark over the dial, where a chamfer looks when the watch is seen from its side
  v *= 1.0 - 0.96 * ( 1.0 - smoothstep( 24.0, 34.0, low ) );
  // the light side is the one toward 12: a flank is never one tone from end to end
  v *= 1.0 + 0.2 * d.y - 0.12 * smoothstep( 0.2, 0.8, - d.y );
  v *= 1.0 - 0.55 * bar( low, 104.0, 122.0, 5.0 ) - 0.35 * smoothstep( 140.0, 170.0, low );
  return v;
}`;
/**
 * The same as the display case keeps it (datejust/caselight.js), its dark lifted: at its own depth a chamfer goes as black there as the page. What stands to
 * the sides is brighter than in the studio, so that the chamfers stay the white line they are on Rolex's front, and near, so that a flank runs from light to dark.
 */
export const POLISH_IN_CASE = `${HELP}
float room( vec3 d ) {
  vec3 at = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, n = normalize( d + at / 60.0 );
  float side = degrees( asin( clamp( abs( n.x ), 0.0, 1.0 ) ) ), low = degrees( acos( clamp( n.z, - 1.0, 1.0 ) ) );
  float w = 0.5 + 0.5 * cos( radians( degrees( asin( clamp( n.y, - 1.0, 1.0 ) ) ) * 8.5 + 1.6 * low - 150.0 ) );
  float v = mix( 0.75, 6.4, smoothstep( 22.0, 42.0, side ) );
  v = mix( v, mix( 0.7, 4.8, w * w * ( 3.0 - 2.0 * w ) ), max( smoothstep( 72.0, 82.0, side ), smoothstep( 98.0, 112.0, low ) ) );   // a flank: light at one place, falling off to both ends
  v = mix( 0.62, v, smoothstep( 26.0, 44.0, low ) );
  v *= ( 1.0 + 0.2 * n.y ) * ( 1.0 - 0.6 * smoothstep( 120.0, 160.0, low ) );
  // The case's own flank. The face that mirrors d lies between d and the camera: one that stands upright is the flank, and not the chamfer above it.
  // It falls from white at the back to gray under the chamfer [R, Rolex's side view], and from a light end to a dark one that change over as the watch turns.
  vec3 to = normalize( cameraPosition - at ), face = normalize( d + to );
  float flank = ( 1.0 - smoothstep( 0.3, 0.45, abs( face.z ) ) ) * smoothstep( - 2.4, - 0.6, at.z );
  float tone = mix( 5.0, 2.1, smoothstep( 0.0, 3.8, at.z ) ) * mix( 0.5, 1.0, smoothstep( - 24.0, 9.0, at.y + 16.0 * to.z - 10.0 * to.y ) );
  // The links' flanks: the same pale gray all round the band [R, the same view], each a little lighter at one end.
  float link = smoothstep( 0.86, 0.96, abs( face.x ) ) * ( 1.0 - smoothstep( - 2.4, - 0.6, at.z ) );
  v = mix( v, mix( 1.9, 4.2, w * w * ( 3.0 - 2.0 * w ) ), link );
  return mix( v, tone, flank );
}`;
export const SATIN = `${HELP}
float room( vec3 d ) {
  float up = abs( degrees( atan( d.y, d.z ) ) ), s = degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) );
  float v = mix( 1.32, 1.2, smoothstep( 20.0, 95.0, up ) );
  v *= 1.0 - 0.34 * smoothstep( 118.0, 172.0, up );
  // a light and a dark side, that change over as the watch turns
  v *= 1.0 + 0.16 * sin( radians( s * 2.2 + up * 1.4 - 40.0 ) );
  return v * ( 1.0 - 0.28 * smoothstep( 40.0, 80.0, abs( s ) ) );
}`;
/** The brushed tops as the display case keeps them: brighter, or the links that lean away from its lamps go a step darker than the case beside them. */
export const SATIN_IN_CASE = `${SATIN.replace('float room(', 'float mirrored(')}
float room( vec3 d ) { return 2.6 * mirrored( d ); }`;
export const ROWS = `${HELP}
float room( vec3 d ) {
  float a = degrees( atan( d.y, d.z ) ), up = abs( a ), side = abs( degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) ) );
  float v = mix( 1.5, 1.95, smoothstep( 40.0, 90.0, up ) );
  v *= 1.0 - 0.9 * bar( up, 14.0, 27.0, 2.5 );
  v *= 1.0 - 0.45 * bar( up, 58.0, 66.0, 3.0 );
  v *= 1.0 - 0.88 * bar( up, 129.0, 138.0, 2.0 ) - 0.5 * bar( up, 150.0, 163.0, 4.0 );
  return v * ( 1.0 - 0.5 * smoothstep( 35.0, 75.0, side ) );
}`;
/**
 * The rows as the display case keeps them. There each tile, flat and four millimetres long, mirrored one patch of a far room and lay as one grey. So this
 * room is near: its lights hang about NEAR mm from the watch, and what a face mirrors depends on where on the watch it is as well as on how it leans.
 * Every tile then runs from light to dark, and its neighbour from another tone to another.
 */
export const ROWS_IN_CASE = `${HELP}
float room( vec3 d ) {
  vec3 at = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz, n = normalize( d + at / 42.0 );
  float a = degrees( atan( n.y, n.z ) ), up = abs( a ), s = degrees( asin( clamp( n.x, - 1.0, 1.0 ) ) );
  float w = 0.5 + 0.5 * sin( radians( ( up + 0.45 * s ) * 10.0 + 150.0 ) );
  float v = mix( 0.4, 6.6, smoothstep( 0.0, 0.26, w ) ) * ( 0.8 + 0.2 * w );
  return v * ( 1.0 - 0.4 * smoothstep( 35.0, 75.0, abs( s ) ) );
}`;

// The kit's steel is a little blue, Rolex's pictures have it neutral: the rooms are as much warmer.
function baked(pmrem, room, size) {
  const scene = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${room}\nvoid main() { gl_FragColor = vec4( room( normalize( vDir ) ) * vec3( 1.018, 1.0, 0.972 ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size });
  geo.dispose(); mat.dispose();
  return target;
}

/** The rooms as environment maps: { polish, satin, rows, dispose() }. The watch frees them: the stage does not own them. */
export function makeRooms(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer), made = [baked(pmrem, POLISH, 512), baked(pmrem, SATIN, 256), baked(pmrem, ROWS, 512)];
  pmrem.dispose();
  return { polish: made[0].texture, satin: made[1].texture, rows: made[2].texture, dispose() { for (const t of made) t.dispose(); } };
}
