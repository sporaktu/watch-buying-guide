// What this watch's polished metal mirrors. The kit's studio is a dark room with a few lamps, and a wide flat mirror (the links and the
// case's top on the polished versions, the claws, the flanks, the clasp) shows one patch of it at a time: mostly the dark. In the maker's
// pictures the same faces are nearly white with one soft grey fall-off, and only their edges and undercuts are black [R]. So the polished
// parts get a light room of their own, written as a brightness for every direction d in the watch's axes (+Z out of the dial, +Y to 12,
// +X to 3). The room stands still while the camera goes round, so its bands slide over the metal. Satin parts keep the kit's studio.
// Night dims this room with everything else.
import * as THREE from '../../vendor/three.module.js';

const ROOM = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
vec3 room( vec3 d ) {
  float up = d.y + 0.25 * d.z, side = smoothstep( 0.45, 0.75, abs( d.x ) );
  // over the dial: light, whiter towards 12, greyer where it faces 6
  float v = mix( 0.6, 1.2, smoothstep( - 0.7, 0.75, up ) );
  // a wide soft grey panel overhead, so that a flat top is never one even white
  v *= mix( 1.0, 0.74, bar( d.x + 0.35 * d.y, - 0.12, 0.3, 0.16 ) * smoothstep( 0.35, 0.8, d.z ) );
  // the horizon: a dark band just under it, which draws the black line along every rounded edge
  v = mix( v, 0.1, bar( d.z, - 0.32, - 0.02, 0.07 ) * ( 1.0 - 0.55 * side ) );
  // the side walls, for the flanks and the claws' outer faces: white above, one soft dark reflection low down
  float wall = 0.75 + 0.6 * smoothstep( - 0.5, 0.7, up );
  wall = mix( wall, 0.3, bar( d.z + 0.15 * d.y, - 0.6, - 0.36, 0.09 ) );
  wall *= 1.0 + 0.16 * sin( 9.0 * d.y + 4.0 * d.z );
  v = mix( v, wall, side * ( 1.0 - smoothstep( 0.35, 0.7, d.z ) ) );
  // under the watch, for the back and the clasp: light, with a grey fall towards 6
  float under = mix( 0.62, 1.12, smoothstep( - 0.7, 0.6, d.y ) );
  v = mix( v, under, smoothstep( 0.4, 0.62, - d.z ) );
  // two lamps for crisp lights on the round edges
  v += 2.4 * bar( d.x, - 0.66, - 0.4, 0.03 ) * bar( d.y, 0.32, 0.66, 0.03 ) * step( 0.0, d.z );
  v += 2.0 * bar( d.x, 0.22, 0.5, 0.03 ) * bar( d.y, 0.62, 0.85, 0.03 ) * step( d.z, 0.0 );
  return v * vec3( 1.0, 0.995, 0.985 );
}`;

/** The room as an environment map: { map, dispose() }. The watch frees it: the stage does not own it. */
export function makeRooms(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${ROOM}\nvoid main() { gl_FragColor = vec4( room( normalize( vDir ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
  geo.dispose(); mat.dispose(); pmrem.dispose();
  return { map: target.texture, dispose() { target.dispose(); } };
}
