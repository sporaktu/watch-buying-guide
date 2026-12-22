// What this watch's steel mirrors: two rooms written as a brightness for every direction d (the watch's axes: +Z out of the
// dial, +Y to 12, +X to 3). The way of doing it is the Alpine Eagle's (../alpine-eagle-41/room.js); the light is this watch's.
// The rooms stand still while the camera goes round, so their bands slide over the metal as the watch turns. Every edge is
// at least 3 degrees soft, or a flat polished face would show the steps of the map.
import * as THREE from '../../vendor/three.module.js';

// A white photo studio for the brushed steel and the turned polished edges: a big soft light over 12, walls a little dimmer,
// a dark floor low towards 6, and thin black cards that draw the dark lines a bright edge needs.
const STEEL = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
vec3 room( vec3 d ) {
  float away = acos( clamp( d.z, - 1.0, 1.0 ) );
  float v = ( 1.0 + 0.6 * bar( away, 0.9, 1.8, 0.3 ) - 0.38 * smoothstep( 1.95, 2.7, away ) ) * ( 0.98 + 0.16 * d.y + 0.05 * d.x );
  v *= 1.0 + 0.45 * smoothstep( 0.16, 0.4, abs( d.x * d.y ) ) * bar( away, 0.95, 1.4, 0.1 );
  v = mix( v, 0.07, bar( d.x + 0.5 * d.y, 0.36, 0.55, 0.035 ) * smoothstep( 0.45, 0.58, d.z ) );
  v = mix( v, 0.1, bar( d.x - 0.42 * d.y, - 0.64, - 0.5, 0.03 ) * smoothstep( 0.5, 0.62, d.z ) );
  v = mix( v, 0.14, bar( d.y - 0.15 * d.x, 0.62, 0.72, 0.03 ) * bar( away, 0.3, 1.05, 0.03 ) );
  v = mix( v, 0.12, bar( d.y + 0.2 * d.x, - 0.86, - 0.7, 0.03 ) * bar( away, 0.7, 1.3, 0.05 ) );
  v = mix( v, 0.1, bar( d.z + 0.12 * d.y, - 0.32, - 0.18, 0.03 ) );
  float aside = smoothstep( 0.6, 0.8, abs( d.x ) ) * ( 1.0 - smoothstep( 0.22, 0.4, d.z ) ), fold = 4.6 * d.y + 3.8 * d.z + 0.9 * sign( d.x );
  v = mix( v, 0.9 + 0.62 * sin( fold ) + 0.12 * sin( 2.0 * fold + 0.6 ), aside );
  v += 2.4 * bar( d.x, - 0.72, - 0.5, 0.03 ) * bar( d.y, 0.28, 0.6, 0.03 ) * smoothstep( - 0.03, 0.03, d.z );
  v += 2.1 * bar( d.x, 0.58, 0.7, 0.028 ) * bar( d.y, - 0.38, 0.48, 0.03 ) * smoothstep( - 0.03, 0.03, d.z );
  return max( v, 0.0 ) * vec3( 0.992, 0.997, 1.0 );
}`;

// For the broad polished flats: the centre links, the end links, the clasp's edges. Each shows only a few degrees of the room, so one dark
// card would turn a whole link black. This one is light all round the 3-9 axis, with soft greys between: a link goes from white
// through grey to white as the watch turns, and never under 0.34. (The text also runs as JavaScript, for sums in NOTES.md.)
export const PALE = `
float dip( float a, float at, float wide ) { float t = abs( mod( a - at + 3.14159, 6.28318 ) - 3.14159 ) / wide; return exp( - t * t ); }
float pale( float x, float y, float z ) {
  float a = atan( y, z ) + 0.42 * x;
  float grey = dip( a, 0.42, 0.1 ) + dip( a, 1.18, 0.13 ) + dip( a, 1.95, 0.1 ) + dip( a, 2.8, 0.13 ) + dip( a, 3.65, 0.1 ) + dip( a, 4.5, 0.13 ) + dip( a, 5.45, 0.11 );
  float band = 1.2 + 0.16 * sin( 2.0 * a + 0.9 ) - 0.72 * min( grey, 1.0 );
  float wall = 0.8 + 0.3 * sin( 6.0 * y + 5.0 * z + 0.4 );
  return mix( band, wall, smoothstep( 0.78, 0.95, abs( x ) ) );
}`;

/** The two rooms as environment maps: { steel, pale, dispose() }. The stage does not own them, so the watch frees them. */
export function makeRoom(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer), geo = new THREE.SphereGeometry(50, 48, 32);
  const bake = (code, call) => {
    const scene = new THREE.Scene(), mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, toneMapped: false, depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `varying vec3 vDir; ${code}\nvoid main() { vec3 d = normalize( vDir ); gl_FragColor = vec4( ${call}, 1.0 ); }`,
    });
    scene.add(new THREE.Mesh(geo, mat));
    const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
    mat.dispose();
    return target;
  };
  const steel = bake(STEEL, 'room( d )'), pale = bake(PALE, 'pale( d.x, d.y, d.z ) * vec3( 0.992, 0.997, 1.0 )');
  geo.dispose(); pmrem.dispose();
  return { steel: steel.texture, pale: pale.texture, dispose() { steel.dispose(); pale.dispose(); } };
}
