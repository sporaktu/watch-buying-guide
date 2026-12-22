// What this watch's steel mirrors. In the kit's studio, a dim room with a few lamps, its steel read 25 to 40 levels darker
// than in Chopard's front picture, and the bezel's polished bevel was dark on the diagonals where the maker's is nearly
// white. So the steel gets a room of its own, written as a brightness for every direction d (the watch's axes: +Z out of the
// dial, +Y to 12, +X to 3) and fitted to that picture: work figures in NOTES.md. The room stands still while the camera
// goes round, so its bands slide over the metal as the watch turns. Every edge in it is at least 3 degrees soft: a flat
// polished cap magnifies the room so much that a sharper one shows the steps of the map.
import * as THREE from '../../vendor/three.module.js';

const STEEL = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
vec3 room( vec3 d ) {
  float away = acos( clamp( d.z, - 1.0, 1.0 ) );                                     // angle from straight in front
  // A white room lit from 12, dimmer straight in front (so flat faces, hands and numerals keep their edges) and brightest
  // 50 to 100 degrees off, where the lugs' fall and the bezel's bevel look.
  float v = ( 1.02 + 0.62 * bar( away, 0.95, 1.85, 0.3 ) - 0.42 * smoothstep( 1.9, 2.6, away ) ) * ( 0.98 + 0.13 * d.y + 0.05 * d.x );
  // Under the watch, towards 6: the dark floor the bevel shows there [R, a-chopard-01.jpg: 72 of 255].
  v = mix( v, 0.1, bar( away, 0.98, 1.44, 0.04 ) * smoothstep( 0.5, 0.66, - d.y ) * ( 1.0 - smoothstep( 0.4, 0.56, abs( d.x ) ) ) );
  // Straight down, between that floor and the horizon line below: light for the lower lugs' fall, which looks there. And the
  // four diagonals, where the maker's bevel is nearly white.
  v += 1.9 * bar( away, 1.5, 1.74, 0.06 ) * smoothstep( 0.8, 0.95, - d.y );
  v *= 1.0 + 0.55 * smoothstep( 0.14, 0.38, abs( d.x * d.y ) ) * bar( away, 0.98, 1.32, 0.09 );
  // Black cards: a slanting one to the left, a thin one above, a line round the horizon. They give the flat polished
  // faces something to flash against as the watch turns.
  v = mix( v, 0.05, bar( d.x + 0.45 * d.y, 0.40, 0.56, 0.035 ) * smoothstep( 0.5, 0.6, d.z ) );
  v = mix( v, 0.09, bar( d.x - 0.5 * d.y, - 0.62, - 0.52, 0.03 ) * smoothstep( 0.55, 0.65, d.z ) );
  v = mix( v, 0.16, bar( d.y - 0.2 * d.x, 0.66, 0.74, 0.03 ) * bar( away, 0.3, 1.0, 0.03 ) );
  v = mix( v, 0.12, bar( d.z + 0.1 * d.y, - 0.34, - 0.2, 0.03 ) );
  // The side walls, which the flanks and the polished blocks see: folds of light and shade, so that two flat faces side by
  // side never come out the same grey, and one black card.
  float aside = smoothstep( 0.6, 0.8, abs( d.x ) ) * ( 1.0 - smoothstep( 0.22, 0.38, d.z ) ), fold = 5.2 * d.y + 3.4 * d.z + 0.7 * sign( d.x );
  v = mix( v, 0.92 + 0.72 * sin( fold ) + 0.1 * sin( 2.0 * fold + 1.0 ), aside );
  v = mix( v, 0.06, aside * bar( d.y - 0.5 * d.z, - 0.3, - 0.2, 0.035 ) );
  // Two lamps for crisp lights.
  v += 2.6 * bar( d.x, - 0.7, - 0.46, 0.03 ) * bar( d.y, 0.3, 0.62, 0.03 ) * smoothstep( - 0.03, 0.03, d.z );
  v += 2.2 * bar( d.x, 0.6, 0.7, 0.028 ) * bar( d.y, - 0.35, 0.5, 0.03 ) * smoothstep( - 0.03, 0.03, d.z );
  return v * vec3( 0.992, 0.997, 1.0 );
}`;

// The second room, for the broad flat mirrors: the bracelet's caps and wrist-side faces, the clasp, and the case's own caps
// and flank blocks. Each of them shows a patch of a few degrees, so in the bezel's room above any that met a dark card
// turned into a black slab, where Chopard's front picture has every cap between 230 and 255. This one is pale all round:
// slow waves of light, never under 0.45, so that neighbours differ in tone and none is darker than mid-grey.
// (It is written so that the text also runs as JavaScript, for the check in NOTES.md that adds up what each face mirrors.)
export const PALE = `
float dip( float a, float at, float wide ) { float t = abs( mod( a - at + 3.14159, 6.28318 ) - 3.14159 ) / wide; return exp( - t * t ); }
float pale( float x, float y, float z ) {
  float a = atan( y, z ) + 0.5 * x;                                                  // round the 3-9 axis, as the band runs
  float grey = dip( a, 0.55, 0.11 ) + dip( a, 1.5, 0.12 ) + dip( a, 2.45, 0.11 ) + dip( a, 3.5, 0.12 ) + dip( a, 4.4, 0.11 ) + dip( a, 5.35, 0.12 );
  float band = 1.16 + 0.12 * sin( 3.0 * a + 0.5 ) - 0.66 * grey;
  float fold = 7.0 * y + 5.0 * z;                                                    // toward 3 and 9, where that angle closes up
  float wall = 0.74 + 0.24 * sin( fold );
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
