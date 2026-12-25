// What this watch's metal mirrors: three rooms of its own, each written as a brightness for every direction d in the watch's axes (+Z out of
// the dial, +Y to 12, +X to 3). The kit's studio is a dark room with a few lamps, and the wide flat faces here (links, case top, half-moons)
// show one small patch of it at a time, mostly the dark. In Omega's pictures the polish is light with crisp dark lines, and brushed steel is a
// mid grey that falls from light to dark over every link [R]. A room stands still while the camera goes round, so its lights slide over the metal.
//
//   POLISH  polished faces: light, with dark bars across it
//   SATIN   the brushed case top and bezel
//   BAND    the brushed links and the clasp
//
// Two angles serve all three: a, up and down (0 straight out of the dial, 90 to 12, -90 to 6), and s, to the side (90 to 3). Seen from the front
// the first link by the case looks from 41 to 75 degrees of a, the next from 87 to 121, the last from 134 to 162; the case's cone at 58 and the
// half-moons at 115, all the same towards 6. In the hero view everything looks about 25 degrees lower. The brightnesses were worked out from the
// front pictures of 131.10.28.60.05.001 and 131.10.28.60.01.001 on the built shapes [R]; steel gives back 0.56 of them. In the display case
// families/datejust/caselight.js draws a dim copy; the wrist puts its own room in their place, and night dims them with everything else.
import * as THREE from '../../vendor/three.module.js';

const HELP = `
float ramp( float v, float a, float b ) { return pow( smoothstep( a, b, v ), 1.5 ) * ( 1.0 - smoothstep( b, b + 1.6, v ) ); }
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }`;
export const POLISH = `${HELP}
float room( vec3 d ) {
  float a = degrees( atan( d.y, d.z ) ), s = degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) ), up = abs( a ), side = abs( s );
  // straight over the dial a gray, where the bezel's inner edge looks; white round it
  float v = mix( 1.95, 0.85, smoothstep( 0.955, 0.988, d.z ) );
  // three dark bars across, between the links from the front and over them as the watch turns: each comes up slowly and ends in a crisp edge
  v *= 1.0 - ( 1.0 - mix( 0.3, 0.08, smoothstep( 8.0, 22.0, side ) ) ) * ramp( up, 13.0, 29.5 ) * ( 1.0 - smoothstep( 40.0, 55.0, side ) );
  v = mix( v, 1.05, smoothstep( 30.0, 32.0, up ) );
  v = mix( v, 2.6, smoothstep( 38.0, 72.0, up ) );
  v *= 1.0 - 0.94 * ramp( up, 66.0, 80.0 );
  v *= 1.0 - 0.95 * ramp( up, 78.0, 139.0 ) * ( 1.0 - 0.4 * bar( up, 112.0, 117.0, 2.0 ) );
  // the case's cone, a step grayer than the links beside it
  v *= 1.0 - 0.45 * bar( side, 17.0, 42.0, 6.0 ) * bar( up, 42.0, 72.0, 6.0 );
  // two uprights, in the claws' rounded ends and the ring beside them: near black at the upper right and the lower left
  v = mix( v, 0.06, bar( s * sign( a ), 54.0 - 12.0 * smoothstep( 10.0, 26.0, up ), 66.0, 2.0 ) * smoothstep( 1.0, 6.0, up ) * ( 1.0 - 0.75 * smoothstep( 40.0, 48.0, up ) ) );
  v = mix( v, 0.45, bar( s * sign( a ), - 66.0, - 56.0, 2.0 ) );
  // under the watch, for the back and the clasp: light, with one soft dark line
  v = mix( v, 0.95 + 0.5 * d.y, smoothstep( 142.0, 158.0, up ) );
  return v;
}`;
/** The polish's room as the display case keeps it (caselight.js), its dark bars lifted: at their own depth whole flanks and links went as black there as the page behind them. */
export const POLISH_IN_CASE = `${POLISH.replace('float room(', 'float mirrored(')}
float room( vec3 d ) { return max( 0.95, mirrored( d ) ); }`;
export const SATIN = `${HELP}
float room( vec3 d ) {
  float a = degrees( atan( d.y, d.z ) ), s = degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) ), up = abs( a ), side = abs( s );
  // dark over the dial, light round it, and always darker to the sides than to 12 and 6: the two light fans on the bezel
  float low = degrees( acos( clamp( d.z, - 1.0, 1.0 ) ) );
  float v = mix( 0.95, 1.52, smoothstep( 8.0, 66.0, low ) );
  v *= 1.0 - 0.34 * smoothstep( 14.0, 60.0, side );
  v *= 1.0 - 0.56 * bar( side, 14.0, 44.0, 8.0 ) * bar( up, 44.0, 72.0, 8.0 );
  // soft boxes, one light and one dark, that the bezel and the cone meet as the watch turns
  v *= 1.0 + 0.36 * sin( radians( up * 5.0 - 200.0 + s * 2.0 ) );
  return v;
}`;
export const BAND = `${HELP}
float room( vec3 d ) {
  float a = degrees( atan( d.y, d.z ) ), s = degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) ), up = abs( a );
  // one soft box after another, 46.5 degrees apart as the links are: each falls from light by the case to dark, and the light goes from link to link
  float at = fract( ( up - 33.0 ) / 46.5 );
  float v = mix( mix( 2.1, 0.02, smoothstep( 0.0, 0.8, at ) ), 2.1, smoothstep( 0.84, 1.0, at ) );
  v *= mix( 0.94, 0.72, smoothstep( 72.0, 104.0, a ) );      // the links further off towards 12 are darker
  return v * ( 1.0 - 0.0035 * s );
}`;

// The kit's steel is a little blue, Omega's pictures have it neutral: the rooms are as much warmer.
function baked(renderer, room, size) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${room}\nvoid main() { gl_FragColor = vec4( room( normalize( vDir ) ) * vec3( 1.018, 1.0, 0.972 ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size });
  geo.dispose(); mat.dispose(); pmrem.dispose();
  return target;
}

/** The rooms as environment maps: { polish, satin, band, dispose() }. The watch frees them: the stage does not own them. */
export function makeRooms(renderer) {
  const made = [baked(renderer, POLISH, 512), baked(renderer, SATIN, 256), baked(renderer, BAND, 256)];
  return { polish: made[0].texture, satin: made[1].texture, band: made[2].texture, dispose() { for (const t of made) t.dispose(); } };
}
