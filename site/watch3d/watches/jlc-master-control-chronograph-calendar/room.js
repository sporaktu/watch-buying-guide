// What this watch's steel mirrors: two rooms, written as a brightness for every direction d in the watch's own axes (+Z out of the
// dial, +Y to 12, +X to 3). They stand still while the camera goes round, so their bands slide over the metal as it turns.
// STEEL is fitted to the maker's front picture of Q4138130: the bezel's slope leans 37 degrees, so straight on it mirrors a ring
// about 75 degrees off the axis; the picture has that ring at 227 to 246 of 255 all round, but for one black flash just under 3 and
// one just under 9, sharp above and soft below. PALE is for broad flat mirrors, which see only a few degrees of the room each and
// would turn into black slabs wherever they met a dark card.
// Every edge is at least a degree and a half soft, or a flat face magnifies it into steps.
import * as THREE from '../../vendor/three.module.js';

const STEEL = `
float band( float v, float a, float b, float e, float f ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - f, b + f, v ) ); }
vec3 room( vec3 d ) {
  float off = acos( clamp( d.z, - 1.0, 1.0 ) );
  // White all round, a little dimmer straight in front so that flat faces keep an edge against the sloping ones.
  float v = 0.94 + 0.66 * band( off, 0.92, 1.9, 0.3, 0.3 ) - 0.3 * smoothstep( 1.95, 2.7, off );
  v *= 0.97 + 0.08 * d.y - 0.03 * d.x;
  // The sides: a grey shade above 3 and 9 (159 and 177 there), then the two flashes under them.
  float side = smoothstep( 0.6, 0.82, abs( d.x ) ) * band( off, 0.85, 1.8, 0.12, 0.12 );
  v *= 1.0 - 0.52 * side * exp( - pow( ( d.y - 0.12 ) / 0.2, 2.0 ) );
  v = mix( v, 0.1, side * band( d.y, - 0.46, - 0.075, 0.12, 0.018 ) );
  // Where the lugs' tips look as they fall away: one dark bar towards 12 and one towards 6, as on the picture.
  v = mix( v, 0.12, band( off, 2.16, 2.42, 0.05, 0.1 ) * smoothstep( 0.35, 0.55, abs( d.y ) ) );
  // Thin slanting cards in front, for flat polished facets to flash against as the watch turns.
  v = mix( v, 0.1, band( d.x - 0.4 * d.y, 0.36, 0.47, 0.03, 0.03 ) * smoothstep( 0.52, 0.62, d.z ) );
  v = mix( v, 0.14, band( d.x + 0.55 * d.y, - 0.6, - 0.5, 0.03, 0.03 ) * smoothstep( 0.55, 0.65, d.z ) );
  v = mix( v, 0.2, band( d.y + 0.22 * d.x, 0.58, 0.66, 0.03, 0.03 ) * smoothstep( 0.5, 0.6, d.z ) );
  // Lamps, for crisp lights.
  v += 2.6 * band( d.x, - 0.62, - 0.42, 0.03, 0.03 ) * band( d.y, 0.38, 0.66, 0.03, 0.03 ) * smoothstep( - 0.03, 0.03, d.z );
  v += 2.0 * band( d.x, 0.52, 0.62, 0.028, 0.028 ) * band( d.y, - 0.1, 0.62, 0.03, 0.03 ) * smoothstep( - 0.03, 0.03, d.z );
  return v * vec3( 0.995, 0.998, 1.0 );
}`;

// (Written so that the text also runs in finish.js's shader for the display case.) White, crossed by narrow dark cards about 27
// degrees apart, each with one sharp edge and one that fades: a link's flat sees about ten degrees of it, so it shows a sweep from
// white to dark and never turns dark as a whole. Never under 0.18 (a dark grey on screen, 117 of 255).
export const PALE = `
float card( float a, float at, float wide, float fade ) { float t = mod( a - at + 3.14159, 6.28318 ) - 3.14159; return smoothstep( - 0.03, 0.03, t ) * ( 1.0 - smoothstep( wide, wide + fade, t ) ); }
float pale( float x, float y, float z ) {
  float a = atan( y, z ) + 0.3 * x;                                                  // round the 3 to 9 axis, the way the bracelet runs
  float dark = card( a, 0.30, 0.08, 0.16 ) + card( a, 0.80, 0.06, 0.20 ) + card( a, 1.24, 0.10, 0.14 ) + card( a, 1.77, 0.07, 0.20 ) + card( a, 2.22, 0.10, 0.16 ) + card( a, 2.74, 0.08, 0.18 ) + card( a, 3.22, 0.12, 0.12 ) + card( a, 3.66, 0.06, 0.20 ) + card( a, 4.14, 0.10, 0.16 ) + card( a, 4.62, 0.07, 0.18 ) + card( a, 5.10, 0.10, 0.18 ) + card( a, 5.52, 0.06, 0.16 ) + card( a, 5.90, 0.09, 0.10 );
  float round_ = 1.12 + 0.12 * sin( 2.0 * a + 0.9 ) - 0.92 * dark;
  float wall = 0.8 + 0.42 * sin( 8.0 * y + 5.0 * z + 0.6 );                           // towards 3 and 9, where that angle closes up
  return max( 0.18, mix( round_, wall, smoothstep( 0.76, 0.95, abs( x ) ) ) );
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
  const steel = bake(STEEL, 'room( d )'), pale = bake(PALE, 'pale( d.x, d.y, d.z ) * vec3( 0.995, 0.998, 1.0 )');
  geo.dispose(); pmrem.dispose();
  return { steel: steel.texture, pale: pale.texture, dispose() { steel.dispose(); pale.dispose(); } };
}
