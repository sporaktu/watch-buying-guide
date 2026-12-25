// What the polished metal of this watch mirrors: three rooms, each a brightness for every direction d in the watch's axes (+Z out of the dial, +Y
// to 12, +X to 3). The kit's studio is a dark room with a few lamps, and broad polished faces went black in it. These were read off Chopard's
// picture 278608-3002_01: our own shapes say which way each place looks there, the picture how bright it is. Steel sends back 0.65 of them.
//   0  the head: lugs, case, crown, end links, clasp, back. White 30 degrees up towards 12, falling to gray; a crisp dark edge 40 down towards 6,
//      white under it; and black cards to both sides, which draw the dark line along the outside of every lug
//   1  the bezel: black from 2 to 5 and from 7 to 10 o'clock, darkest at its outer edge; light round 12 and 6
//   2  the links: down the watch every one rises from gray to white and ends in a crisp dark line, once in 51 degrees, in both halves
// A room stands still while the camera goes round, so its bands slide over the metal as the watch turns. The text is GLSL that also runs inside
// a metal's shader in the display case (families/datejust/caselight.js, finish.js).
import * as THREE from '../../vendor/three.module.js';

export const ROOM = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
float room( vec3 d, float whose ) {
  float dome = step( 0.5, whose ) * step( whose, 1.5 ), link = step( 1.5, whose );
  float away = acos( clamp( d.z, -1.0, 1.0 ) ), flat2 = max( length( d.xy ), 1e-4 ), side = abs( d.x ) / flat2, high = d.y / flat2;
  float a = 57.2958 * atan( d.y, d.z ), s = abs( d.x );
  // the head
  float v = mix( 0.72, 2.1, pow( smoothstep( - 48.0, 31.0, a ), 1.7 ) );
  v = mix( v, 0.5, smoothstep( 40.0, 76.0, a ) );
  v = mix( v, 0.24, bar( a, - 47.0, - 36.0, 1.5 ) );
  v = mix( v, 1.25, bar( a, - 90.0, - 48.0, 2.0 ) );
  v = mix( v, 0.1, bar( a, - 112.0, - 93.0, 2.5 ) + bar( a, 92.0, 101.0, 2.5 ) );
  v = mix( v, 1.0, smoothstep( 104.0, 122.0, abs( a ) ) );
  // the links
  float at = 58.0 - a, t = at / 51.43 - floor( at / 51.43 );
  float run = mix( 0.42 + 1.6 * t * t * t, 0.07, bar( t, 0.0, 0.1, 0.018 ) );
  v = mix( v, run, link );
  // the walls, which the flanks see from the side: folds of light and shade, with one dark line at the horizon
  float wall = smoothstep( 1.3, 1.5, away ) * ( 1.0 - smoothstep( 1.9, 2.2, away ) ), fold = 4.6 * d.y + 1.2 * sign( d.x );
  float sides = 0.74 + 0.36 * sin( fold ) + 0.12 * sin( 2.3 * fold + 0.8 );
  v = mix( v, mix( sides, 0.16, 0.8 * bar( away, 1.62, 1.72, 0.03 ) ), wall * smoothstep( 0.62, 0.8, s ) );
  // black cards to the left and to the right
  v = mix( v, 0.07, bar( s, 0.52, 0.92, 0.05 ) * ( 1.0 - smoothstep( 1.42, 1.54, away ) ) * bar( away, 0.45, 9.0, 0.06 ) );
  // behind the watch: pale, with two soft gray folds for the bright rings of the back, and dark patches at 4 and 8 o'clock [R]
  float back = smoothstep( 2.0, 2.4, away ) * ( 1.0 - link * ( 1.0 - smoothstep( 0.5, 0.7, s ) ) );
  v = mix( v, 0.92 + 0.22 * sin( 5.0 * d.x + 3.0 * d.y + 0.6 ), back );
  v = mix( v, 0.13, bar( d.y, - 0.44, - 0.14, 0.06 ) * smoothstep( 0.46, 0.56, s ) * smoothstep( 2.2, 2.35, away ) * 0.9 );
  // the bezel, which leans 60 degrees of reflection at its lip and 94 at its outer edge
  float rim = mix( mix( 0.8, 1.35, smoothstep( 0.72, 1.0, high ) ), mix( 0.95, 2.4, smoothstep( 0.8, 1.0, - high ) ), smoothstep( 0.1, - 0.1, high ) );
  rim *= mix( 1.25, 0.8, smoothstep( 1.0, 1.6, away ) );
  rim = mix( rim, 0.05, smoothstep( 0.68, 0.22, high ) * smoothstep( - 0.88, - 0.52, high ) * smoothstep( 1.0, 1.28, away ) );
  // a second card nearer the middle: from the front no part of the bezel looks there, from above right its near side does
  rim = mix( rim, 0.09, bar( away, 0.62, 0.9, 0.05 ) * smoothstep( 0.72, 0.3, abs( high ) ) );
  v = mix( v, rim, dome * smoothstep( 0.4, 0.55, away ) * ( 1.0 - smoothstep( 1.65, 1.75, away ) ) );
  return v;
}`;
/** One of the rooms as text for a shader, k times as bright: float room( vec3 d ). */
export const roomOf = (whose, k = 1) => `${ROOM}\nfloat room( vec3 d ) { return ${k.toFixed(2)} * room( d, ${whose.toFixed(1)} ); }`;

/** The head's room (0), the bezel's (1) or the links' (2) as an environment map: { texture, dispose() }. The stage does not own it, so the watch frees it. */
export function makeRoom(renderer, whose = 0) {
  const pmrem = new THREE.PMREMGenerator(renderer), geo = new THREE.SphereGeometry(50, 48, 32), scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${ROOM}\nvoid main() { gl_FragColor = vec4( room( normalize( vDir ), ${whose.toFixed(1)} ) * vec3( 0.99, 0.996, 1.0 ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
  mat.dispose(); geo.dispose(); pmrem.dispose();
  return { texture: target.texture, dispose() { target.dispose(); } };
}
