// What the Heure H's polished metal mirrors: rooms of its own, each a brightness for every direction d in the watch's axes (+Z out of the
// dial, +Y to 12, +X to 3). Nearly every face of this case is flat, and a flat mirror shows a patch of the room only some ten degrees wide.
// In the kit's studio that patch is one even tone, so the steel looked like satin. On the maker's fronts it runs from white to a mid gray
// and back within one upright, with a hair of light and a dark line along the edges, and the links meet in near black [R].
//
//   PLATE   the front, the back: the run of tones read off the maker's fronts, and the same again every 21 degrees as the watch turns
//   FLANK   upright walls: the same run with a deeper dark
//   ROUND   crown and buckle, which are round: broad stripes of light and dark
//   EDGE    the broken edges and the glass's rim: a bright hair, then a darker line on the outside
//   LINK    the bracelet's cushions: light, with crisp near-black bars across
//   FIGURE  numerals and the raised line: a bright face between dark slopes
//   HAND    the hands: one half light, the other near black
//
// The rooms stand still while the camera goes round, so their lights slide over the metal. In the display case families/datejust/caselight.js
// keeps a dim copy; the wrist puts its own room in their place.
import * as THREE from '../../vendor/three.module.js';

const STEEL = 0.597;             // how much light the kit's steel gives back
/** The brightness that the stage's tone curve and the kit's steel turn into this tone of a picture, 0 to 255. */
const lightFor = (tone) => {
  const c = Math.min(0.965, tone / 255), v = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4, x = v < 0.04 ? Math.sqrt(v / 6.25) : v + 0.04;
  return (v <= 0.76 ? x : 0.0576 / (1 - v) + 0.56) / STEEL;
};
// [R] W403486WW00: the uprights' tones from 6 to 12, by the angle a front view mirrors there. The right upright runs the same course a little
// higher than the left one, hence SLANT. The darkest place is drawn darker than it reads, because the map softens it.
const RUN = [[-10.5, 250], [-5, 242], [-4.3, 236], [-3.6, 221], [-2.9, 206], [-2.4, 180], [-1.95, 138], [-1.52, 92], [-1.1, 138], [-0.7, 174], [-0.17, 204], [0.35, 216], [1, 222], [1.7, 227], [2.4, 234], [3.45, 243], [4.5, 249], [10.5, 250]];
const SLANT = 0.107, AGAIN = 21;
const run = RUN.map(([at, tone], i) => (i ? `  v = mix( v, ${lightFor(tone).toFixed(3)}, clamp( ( q - ${RUN[i - 1][0].toFixed(2)} ) / ${(at - RUN[i - 1][0]).toFixed(2)}, 0.0, 1.0 ) );` : `  float v = ${lightFor(tone).toFixed(3)};`)).join('\n').replace(/- -/g, '+ ');

const HELP = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
float run( float at ) {
  float q = mod( at + ${(AGAIN / 2).toFixed(1)}, ${AGAIN.toFixed(1)} ) - ${(AGAIN / 2).toFixed(1)};
${run}
  return v;
}
float upOf( vec3 d ) { return degrees( atan( d.y, abs( d.z ) + 0.0001 ) ); }
float sideOf( vec3 d ) { return degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) ); }
float lowOf( vec3 d ) { return degrees( acos( clamp( d.z, - 1.0, 1.0 ) ) ); }`;

/** k: the size's height against the Small's, so that every size shows the same run from the front. Further round the same run comes again, set so
 *  that its dark band crosses the plate in the opening view too. */
const PLATE = (k) => `${HELP}
float room( vec3 d ) {
  float u = upOf( d ) - ${SLANT.toFixed(3)} * sideOf( d );
  return mix( run( u / ${k.toFixed(3)} ), run( u + 27.0 ), smoothstep( 11.0, 15.0, lowOf( d ) ) );
}`;
const FLANK = `${HELP}
float room( vec3 d ) {
  float around = degrees( atan( d.x, abs( d.z ) + 0.0001 ) ), v = run( degrees( asin( clamp( d.y, - 1.0, 1.0 ) ) ) - 0.45 * around + 4.0 );
  return 0.92 * v - 0.12;
}`;
const EDGE = `${HELP}
float room( vec3 d ) {
  float low = lowOf( d ), v = mix( 1.5, 2.9, smoothstep( 10.0, 30.0, low ) );
  v = mix( v, 0.24, smoothstep( 66.0, 76.0, low ) );
  return mix( v, 0.8, smoothstep( 118.0, 132.0, low ) );
}`;
const ROUND = `${HELP}
float room( vec3 d ) {
  float a = degrees( atan( d.y, d.z ) ) - 0.35 * sideOf( d ), w = 0.5 + 0.5 * sin( radians( a * 6.0 + 70.0 ) );
  return mix( 0.1, 1.9, smoothstep( 0.22, 0.7, w ) );
}`;
// From the front the first cushion by the case mirrors 25 to 55 degrees up or down, the next 46 to 76, then 69 to 100 and 96 to 127 (Small).
const LINK = `${HELP}
float room( vec3 d ) {
  float a = degrees( atan( d.y, d.z ) ), up = abs( a ) + 0.1 * sideOf( d );
  float v = mix( 1.95, 1.15, smoothstep( 36.0, 72.0, up ) );                    // the two rows by the case: light, a little grayer further off
  v = mix( v, mix( 0.8, 0.04, step( a, 0.0 ) ), bar( up, 20.0, 34.5, 0.8 ) );     // the black band under the case, only towards 6 [R]
  v = mix( v, 0.45, smoothstep( 74.0, 87.0, up ) );
  v = mix( v, 0.04, smoothstep( 87.5, 89.0, up ) );                              // the black end of the third row
  v = mix( v, mix( 1.1, 0.25, smoothstep( 103.0, 126.0, up ) ), smoothstep( 102.0, 103.5, up ) );
  v = mix( v, 0.05, smoothstep( 127.0, 128.5, up ) );
  return mix( v, mix( 1.5, 0.5, smoothstep( 137.0, 176.0, up ) ), smoothstep( 136.0, 137.5, up ) );
}`;
const FIGURE = `${HELP}
float room( vec3 d ) {
  float low = lowOf( d );
  return mix( 1.5, mix( 0.05, 0.3, smoothstep( - 0.3, 0.8, d.y - 0.4 * d.x ) ), smoothstep( 24.0, 48.0, low ) );
}`;
const HAND = `${HELP}
float room( vec3 d ) {
  float lit = dot( d.xy, vec2( - 0.34, 0.94 ) ), v = mix( 0.03, 0.85, smoothstep( - 0.06, 0.06, lit ) );
  return mix( 1.15, v, smoothstep( 7.0, 16.0, lowOf( d ) ) );                      // level parts, the hubs: light
}`;

function baked(renderer, room, side) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene(), ball = new THREE.SphereGeometry(50, 48, 32);
  const paint = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 at; void main() { at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    // the kit's steel is a little blue, the maker's is neutral: the rooms are as much warmer
    fragmentShader: `varying vec3 at; ${room}\nvoid main() { gl_FragColor = vec4( room( normalize( at ) ) * vec3( 1.018, 1.0, 0.972 ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(ball, paint));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: side });
  ball.dispose(); paint.dispose(); pmrem.dispose();
  return target;
}

/** The rooms: { plate, flank, edge, round, link, figure, hand }, each { map, text }: the map to mirror and the room as text, for the display case. */
export function makeRooms(renderer, k = 1) {
  const rooms = { plate: [PLATE(k), 512], flank: [FLANK, 256], edge: [EDGE, 256], round: [ROUND, 256], link: [LINK, 512], figure: [FIGURE, 256], hand: [HAND, 256] }, made = [], out = {};
  for (const [name, [text, side]] of Object.entries(rooms)) { const t = baked(renderer, text, side); made.push(t); out[name] = { map: t.texture, text }; }
  return { ...out, dispose() { for (const t of made) t.dispose(); } };
}
