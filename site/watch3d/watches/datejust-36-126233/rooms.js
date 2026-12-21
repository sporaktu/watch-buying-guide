// What this watch's polished metal mirrors. The kit's studio is a dim room with a few lamps: on this case, whose lug tops
// and flanks are broad and nearly flat, that came out dark grey, where the maker's picture and photographs show bright
// steel crossed by a few black bands. So the steel, the band's steel ends and the band's gold each get a room of their
// own, written as a brightness for every direction d (the watch's axes: +Z out of the dial, +Y to 12, +X to 3). The rooms
// stand still while the camera goes round, so the bands slide over the metal as the watch turns. Night dims them with
// everything else.
import * as THREE from '../../vendor/three.module.js';

const COMMON = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
`;

// Steel: white in front, a black band towards 12 and 6 that crosses the lugs near their tips [R, _front.png], a darker
// floor behind, a dark line along the flanks [R, jubilee-side-1.jpg], and two brighter boxes for crisp lights.
const STEEL = `
vec3 room( vec3 d ) {
  float v = mix( 0.7, 1.9, smoothstep( - 0.35, 0.75, d.z ) ) * ( 0.94 + 0.16 * d.y );
  float ay = abs( d.y );
  v = mix( v, 0.03, bar( atan( ay, d.z ), 1.25, 1.49, 0.02 ) );
  v = mix( v, 0.1, bar( d.z + 0.12 * d.y, - 0.46, - 0.27, 0.03 ) * ( 1.0 - smoothstep( 0.6, 0.8, ay ) ) );
  v = mix( v, 0.16, bar( d.y + 0.35 * abs( d.x ), - 0.33, - 0.21, 0.02 ) * smoothstep( 0.25, 0.4, abs( d.x ) ) * smoothstep( 0.0, 0.2, d.z ) );
  // What the flanks see when the watch is turned: white walls to either side, a black sweep towards 6, a grey one towards 12.
  float aside = smoothstep( 0.3, 0.5, abs( d.x ) ) * ( 1.0 - smoothstep( 0.12, 0.32, d.z ) );
  float wall = mix( 0.5, 1.12, smoothstep( - 0.55, 0.45, d.y - 0.35 * d.z ) );
#ifndef ENDS
  wall = mix( wall, 0.06, bar( d.y - 0.3 * d.z, - 0.38, - 0.17, 0.03 ) );
  wall = mix( wall, 0.42, bar( d.y + 0.25 * d.z, 0.2, 0.29, 0.03 ) );
#endif
  v = mix( v, wall, aside );
  // Behind the watch the room falls off, or the backs of the lugs come out as flat as white paper.
  v *= mix( 0.62, 1.0, smoothstep( - 0.95, - 0.15, d.z + 0.35 * d.y ) );
  v += 3.2 * bar( d.x, - 0.72, - 0.46, 0.015 ) * bar( d.y, 0.25, 0.62, 0.015 ) * step( 0.0, d.z );
  v += 2.6 * bar( d.x, 0.78, 0.88, 0.012 ) * bar( d.y, - 0.5, 0.55, 0.02 ) * step( - 0.1, d.z );
  return v * vec3( 1.0, 0.995, 0.985 );
}`;

// The band's flat steel ends: the same room without the sweeps on its side walls. An end is so small and flat that a sweep
// turned the whole of it black, and in side-on photographs the ends are white [R, jubilee-side-1.jpg].
const ENDS = `#define ENDS\n${STEEL}`;

// The band's gold: strips lying across it, a broad cream one, a black, a tan and a thin black line, as each polished link
// shows them on the maker's picture. They go once round in 2.6 radians, so a link shows each of them about once, and every
// link meets them a little later than the one before.
const BAND = `
vec3 room( vec3 d ) {
  float t = fract( atan( d.y, d.z ) / 2.6 + 0.3 + 0.03 * d.x );
  float v = mix( 1.9, 1.15, smoothstep( 0.0, 0.5, t ) );
  v = mix( v, 0.02, bar( t, 0.52, 0.67, 0.012 ) );
  v = mix( v, 0.46, bar( t, 0.67, 0.82, 0.012 ) );
  v = mix( v, 0.02, bar( t, 0.82, 0.86, 0.01 ) );
  return vec3( v );
}`;

function paint(pmrem, glsl) {
  const scene = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${COMMON} ${glsl}\nvoid main() { gl_FragColor = vec4( room( normalize( vDir ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
  geo.dispose(); mat.dispose();
  return target;
}

/** The three rooms as environment maps. Call dispose() when the watch is freed: the stage does not own them. */
export function makeRooms(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const steel = paint(pmrem, STEEL), ends = paint(pmrem, ENDS), band = paint(pmrem, BAND);
  pmrem.dispose();
  return { steel: steel.texture, ends: ends.texture, band: band.texture, dispose() { for (const t of [steel, ends, band]) t.dispose(); } };
}
