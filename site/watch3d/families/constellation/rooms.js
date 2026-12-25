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
/** The polish's room as shader text: `vec3 room( vec3 d )`. finish.js draws it a second time, dimmed, under the display case's lamps. */
export const MIRROR = `${HELP}
vec3 room( vec3 d ) {
  float side = smoothstep( 0.45, 0.75, abs( d.x ) );
  // straight over the dial a light grey, whiter round it, where the bezel's arc looks; a step greyer again towards the sides, for the cone
  float v = mix( 1.0, 1.95, smoothstep( 0.52, 0.72, d.z ) ) - 0.6 * smoothstep( 0.84, 0.97, d.z );
  // two dark reflections opposite each other, which the claws and the bezel beside them catch; kept off black
  v = mix( v, 0.2, max( spot( d, vec3( 0.78, 0.34, 0.52 ), 0.945, 0.985 ), spot( d, vec3( - 0.78, - 0.34, 0.52 ), 0.945, 0.985 ) ) );
  // a grey sheen that parts the flat faces, softer at the lower right
  v *= 1.0 - 0.3 * spot( d, vec3( 0.25, 0.55, 0.8 ), 0.93, 0.985 ) - 0.18 * spot( d, vec3( - 0.3, - 0.75, 0.6 ), 0.92, 0.985 );
  // the half-moons look out low over 12 and 6: the whitest faces of all
  v = mix( v, 1.9, smoothstep( 0.1, 0.2, - d.z ) * smoothstep( 0.55, 0.8, abs( d.y ) ) );
  // the horizon: a thin dark band, which draws the black line along every rounded edge
  v = mix( v, mix( 0.13, 0.4, smoothstep( 0.6, 0.85, abs( d.y ) ) ), bar( d.z, - 0.12, 0.04, 0.06 ) * ( 1.0 - 0.7 * side ) );
  // the side walls, for the flanks and the claws' outer faces: white above, one soft dark reflection low down
  float wall = 0.8 + 0.4 * smoothstep( - 0.6, 0.7, d.y );
  wall *= mix( 1.0, 0.45, bar( d.z + 0.15 * d.y, - 0.6, - 0.36, 0.09 ) ) * ( 1.0 + 0.14 * sin( 9.0 * d.y + 4.0 * d.z ) );
  v = mix( v, wall, side * ( 1.0 - smoothstep( 0.2, 0.55, d.z ) ) );
  // under the watch, for the back and the clasp: light, with a grey fall towards 6
  v = mix( v, mix( 0.7, 1.2, smoothstep( - 0.7, 0.6, d.y ) ), smoothstep( 0.4, 0.62, - d.z ) );
  // two lamps for crisp lights on the round edges
  v += 2.2 * bar( d.x, - 0.66, - 0.4, 0.03 ) * bar( d.y, 0.32, 0.66, 0.03 ) * step( 0.0, d.z );
  v += 1.8 * bar( d.x, 0.22, 0.5, 0.03 ) * bar( d.y, 0.62, 0.85, 0.03 ) * step( d.z, 0.0 );
  return v * vec3( 1.0, 0.997, 0.99 );
}`;
const SATIN = `${HELP}
vec3 room( vec3 d ) {
  float v = 0.78 + 0.6 * smoothstep( 0.5, 0.74, d.z ) - 0.2 * smoothstep( 0.86, 0.98, d.z );
  // the half-moons, a step lighter, from straight on (they look out low) and from the upper right alike
  v += ( 0.5 + mix( 1.1, 0.75, step( 0.0, d.y ) ) * smoothstep( 0.0, 0.25, - d.z ) ) * smoothstep( 0.68, 0.92, abs( d.y ) );
  v *= 1.0 + 0.09 * sin( 5.0 * d.x + 2.6 * d.y + 0.6 );        // broad soft panels: brushed metal is never one even grey
  // soft lamps overhead with a grey gap between: what slides over the links as the watch turns
  v += 0.3 * spot( d, vec3( 0.7, - 0.25, 0.66 ), 0.9, 0.985 ) + 0.25 * spot( d, vec3( 0.1, - 0.8, 0.6 ), 0.9, 0.985 );
  v *= mix( 1.0, 0.76, spot( d, vec3( 0.6, 0.3, 0.74 ), 0.92, 0.985 ) );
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
