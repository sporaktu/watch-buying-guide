// What the movement's bevels and the bezel's grey ring mirror in the plain studio light: a room written as a brightness for every direction d (the
// watch's axes: +Z out of the dial, +Y to 12, +X to 3). The way of doing it is the Alpine Eagle's (../alpine-eagle-41/room.js); the light is this
// watch's. The case, bezel and bracelet have rooms of their own: ../../families/supersede/rooms.js. The room stands still while the camera goes
// round, so its bands slide over the metal as the watch turns. Every edge is at least 3 degrees soft, or a flat face would show the steps of the map.
import * as THREE from '../../vendor/three.module.js';

// A white photo studio: a big soft light over 12, walls a little dimmer,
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

/** The room as an environment map: { steel, dispose() }. The stage does not own it, so the watch frees it. */
export function makeRoom(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer), geo = new THREE.SphereGeometry(50, 48, 32), scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${STEEL}\nvoid main() { gl_FragColor = vec4( room( normalize( vDir ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const steel = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
  mat.dispose(); geo.dispose(); pmrem.dispose();
  return { steel: steel.texture, dispose() { steel.dispose(); } };
}
