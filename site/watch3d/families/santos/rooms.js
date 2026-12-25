// What the Santos's polished metal mirrors. The kit's studio is a dark room with a few lamps: the bezel is one long mirror bent
// towards 12 and 6 and would show mostly the dark. In the maker's pictures it is light, with one soft gray band across it near each
// end and a thin dark line down the flanks [R]. So polished metal gets a light room of its own, written as a brightness for every
// direction d in the watch's axes (+Z out of the dial, +Y to 12, +X to 3). The room stands still while the camera goes round, so its
// bands slide over the metal. Satin metal keeps the kit's studio. Night dims this room with everything else.
import * as THREE from '../../vendor/three.module.js';

const ROOM = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
float room( vec3 d ) {
  float a = degrees( atan( d.y, d.z ) ), s = abs( d.x );
  // over the dial: light, a little brighter towards 12, with a soft gray band where the bezel bends away at each end
  float v = 0.92 + 0.22 * smoothstep( - 40.0, 40.0, a );
  v = mix( v, 0.36, 0.9 * bar( a, 44.0, 62.0, 9.0 ) );
  v = mix( v, 0.4, 0.85 * bar( a, - 60.0, - 44.0, 9.0 ) );
  v = mix( v, 1.35, bar( a, 74.0, 100.0, 8.0 ) + bar( a, - 100.0, - 74.0, 8.0 ) );
  // behind the watch: a light table, with a darker line towards 6
  float back = smoothstep( 0.05, 0.4, - d.z );
  v = mix( v, 0.85 + 0.35 * d.y, back );
  v = mix( v, 0.25, back * bar( d.y, - 0.5, - 0.38, 0.05 ) );
  // to the sides, for the bevels and the flanks: white high up, one crisp dark line, light again low down
  float wall = mix( 0.75, 1.3, smoothstep( - 0.6, 0.7, d.z + 0.5 * d.y ) );
  wall = mix( wall, 0.12, bar( d.z + 0.15 * d.y, 0.02, 0.16, 0.035 ) );
  wall = mix( wall, 0.42, 0.8 * bar( d.y, - 0.62, - 0.4, 0.09 ) );
  v = mix( v, wall, smoothstep( 0.55, 0.85, s ) );
  // two lamps for crisp lights on round edges
  v += 2.4 * bar( d.x, - 0.62, - 0.4, 0.03 ) * bar( d.y, 0.38, 0.66, 0.03 ) * step( 0.0, d.z );
  v += 2.0 * bar( d.x, 0.3, 0.55, 0.03 ) * bar( d.y, 0.5, 0.75, 0.03 ) * step( d.z, 0.0 );
  return v;
}`;

/** The room as an environment map: { light, dispose() }. The watch frees it: the stage does not own it. */
export function makeRooms(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${ROOM}\nvoid main() { gl_FragColor = vec4( room( normalize( vDir ) ) * vec3( 1.0, 0.995, 0.985 ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
  geo.dispose(); mat.dispose(); pmrem.dispose();
  return { light: target.texture, dispose() { target.dispose(); } };
}
