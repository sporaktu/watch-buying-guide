// What this watch's metal mirrors in the studio light. The kit's studio is a dark room with a few lamps, and a wide flat mirror (the links
// and the case's top on the polished versions, the claws, the flanks, the clasp) shows one patch of it at a time: mostly the dark. Its brushed
// faces come out white towards 12 and dull towards 6. In the maker's pictures both are light all round: the polish nearly white, with one
// soft dark reflection at the upper right, a grey one at either left corner and black lines along the edges; the satin one even light grey,
// a step lighter on the half-moons. So each gets a room of its own, written as a brightness for every direction d in the watch's axes (+Z out
// of the dial, +Y to 12, +X to 3). The brightnesses were worked out from 13 places on the front of 131.10.28.60.01.001 and 8 on that of
// 131.20.29.20.02.002 [R]: 0.55 of a room's brightness leaves the steel. A room stands still while the camera goes round, so its bands slide
// over the metal. The display case and the wrist put their own rooms in place of these; night dims them with everything else.
import * as THREE from '../../vendor/three.module.js';

const HELP = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
float spot( vec3 d, vec3 at, float far, float near ) { return smoothstep( far, near, dot( d, normalize( at ) ) ); }`;
const MIRROR = `${HELP}
vec3 room( vec3 d ) {
  float side = smoothstep( 0.45, 0.75, abs( d.x ) );
  float v = 1.5;
  v *= mix( 1.0, 0.36, spot( d, vec3( 0.47, 0.52, 0.71 ), 0.94, 0.985 ) );      // the dark reflection, upper right
  v *= mix( 1.0, 0.68, spot( d, vec3( - 0.5, 0.67, 0.54 ), 0.9, 0.975 ) );
  v *= mix( 1.0, 0.5, spot( d, vec3( - 0.5, - 0.67, 0.54 ), 0.9, 0.98 ) );
  // the half-moons look out low over 12 and 6: the whitest faces of all
  v = mix( v, d.y > 0.0 ? 1.95 : 1.7, smoothstep( 0.1, 0.2, - d.z ) * smoothstep( 0.55, 0.8, abs( d.y ) ) );
  // the horizon: a thin dark band, which draws the black line along every rounded edge
  v = mix( v, 0.13, bar( d.z, - 0.13, 0.05, 0.05 ) * ( 1.0 - 0.7 * side ) );
  // the side walls, for the flanks and the claws' outer faces: white above, one soft dark reflection low down
  float wall = 1.15 + 0.35 * smoothstep( - 0.6, 0.7, d.y );
  wall *= mix( 1.0, 0.42, bar( d.z + 0.15 * d.y, - 0.6, - 0.36, 0.09 ) ) * ( 1.0 + 0.14 * sin( 9.0 * d.y + 4.0 * d.z ) );
  v = mix( v, wall, side * ( 1.0 - smoothstep( 0.2, 0.55, d.z ) ) );
  // under the watch, for the back and the clasp: light, with a grey fall towards 6
  v = mix( v, mix( 0.95, 1.5, smoothstep( - 0.7, 0.6, d.y ) ), smoothstep( 0.4, 0.62, - d.z ) );
  // two lamps for crisp lights on the round edges
  v += 2.2 * bar( d.x, - 0.66, - 0.4, 0.03 ) * bar( d.y, 0.32, 0.66, 0.03 ) * step( 0.0, d.z );
  v += 1.8 * bar( d.x, 0.22, 0.5, 0.03 ) * bar( d.y, 0.62, 0.85, 0.03 ) * step( d.z, 0.0 );
  return v * vec3( 1.0, 0.997, 0.99 );
}`;
const SATIN = `${HELP}
vec3 room( vec3 d ) {
  float v = 0.8 + 0.22 * smoothstep( - 0.2, 0.9, dot( d, vec3( - 0.45, 0.6, 0.66 ) ) );
  v += 0.55 * smoothstep( 0.05, 0.25, - d.z ) * smoothstep( 0.6, 0.85, abs( d.y ) );       // the half-moons, a step lighter
  // soft lamps overhead with a grey gap between: what slides over the links as the watch turns
  v += 0.75 * spot( d, vec3( - 0.55, 0.45, 0.7 ), 0.86, 0.985 ) + 0.5 * spot( d, vec3( 0.75, - 0.2, 0.62 ), 0.88, 0.985 ) + 0.5 * spot( d, vec3( 0.1, - 0.8, 0.6 ), 0.9, 0.985 );
  v *= mix( 1.0, 0.62, spot( d, vec3( 0.42, 0.4, 0.8 ), 0.9, 0.985 ) );
  v *= mix( 1.0, 0.55, bar( d.z, - 0.2, 0.02, 0.1 ) * ( 1.0 - smoothstep( 0.55, 0.8, abs( d.x ) ) ) * ( 1.0 - smoothstep( 0.7, 0.9, abs( d.y ) ) ) );
  v += 0.6 * spot( d, vec3( - 0.35, 0.3, - 0.88 ), 0.86, 0.985 );
  return v * vec3( 1.0, 1.0, 0.995 );
}`;

function baked(renderer, room, size) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${room}\nvoid main() { gl_FragColor = vec4( room( normalize( vDir ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size });
  geo.dispose(); mat.dispose(); pmrem.dispose();
  return target;
}

/** The rooms as environment maps: { map, satin, dispose() }. The watch frees them: the stage does not own them. */
export function makeRooms(renderer) {
  const mirror = baked(renderer, MIRROR, 512), satin = baked(renderer, SATIN, 256);
  return { map: mirror.texture, satin: satin.texture, dispose() { mirror.dispose(); satin.dispose(); } };
}
