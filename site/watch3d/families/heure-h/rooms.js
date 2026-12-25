// What the Heure H's polished metal mirrors. Its front is one flat plate, and a flat mirror shows a single patch of the room at a time,
// so in the kit's dark studio it went black. On the maker's fronts the plate is light, with a soft grey band across it a little under
// the middle [R]. This is that room: a brightness for every direction d in the watch's axes (+Z out of the dial, +Y to 12, +X to 3).
import * as THREE from '../../vendor/three.module.js';

const ROOM = `
float hill( float v, float at, float wide ) { float q = ( v - at ) / wide; return exp( - q * q ); }
float room( vec3 d ) {
  // Every other face of the case is flat too, and from any one place it mirrors only some 7 degrees of the room. So the room is soft slanting
  // bands, 40 degrees from light to light: whichever way the watch is turned, each face runs from light to gray and the light travels over it.
  float a = degrees( atan( d.y, abs( d.z ) + 0.0001 ) ), b = degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) );
  float band = 0.5 + 0.5 * sin( radians( ( a - 0.75 * b ) * 9.0 + 35.0 ) );
  float v = ( 0.34 + 0.98 * smoothstep( 0.0, 1.0, band ) ) * mix( 0.85, 1.12, smoothstep( - 0.7, 0.8, d.y ) );
  float plate = smoothstep( 0.8, 0.985, d.z );                                            // what the front plate sees, looked at from the front
  v = mix( v, 1.5 + 2.2 * d.y, plate ) * ( 1.0 - 0.88 * hill( d.y, - 0.028, 0.036 ) * plate );      // light, with one soft grey band [R]
  float side = smoothstep( 0.35, 0.6, abs( d.x ) ) * ( 1.0 - smoothstep( 0.25, 0.55, d.z ) );
  v = mix( v, 0.8 - 0.45 * hill( d.y, - 0.3, 0.2 ) + 0.42 * sin( 9.0 * d.y + 7.0 * d.z ), side );      // the flanks: light, one darker stretch
  v += 2.0 * hill( d.x, - 0.55, 0.1 ) * hill( d.y, 0.5, 0.14 ) * step( 0.0, d.z );                      // two lamps for the round edges
  v += 1.6 * hill( d.x, 0.4, 0.1 ) * hill( d.y, 0.72, 0.1 ) * step( d.z, 0.3 );
  return max( v, 0.12 );
}`;

/** The room as an environment map: { steel, dispose() }. The watch frees it: the stage does not own it. */
export function makeRooms(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene(), ball = new THREE.SphereGeometry(50, 48, 32);
  const paint = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 at; void main() { at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 at; ${ROOM}\nvoid main() { gl_FragColor = vec4( vec3( room( normalize( at ) ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(ball, paint));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
  ball.dispose(); paint.dispose(); pmrem.dispose();
  return { steel: target.texture, dispose() { target.dispose(); } };
}
