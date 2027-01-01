// What the Cushion's polished metal mirrors: rooms of its own, each a brightness for every direction d in the watch's axes (+Z out of the
// dial, +Y to 12, +X to 3). The case is mirror polished all over, so it looks like whatever stands round it. On Hamilton's fronts each of
// the bezel's four slopes runs from near white to gray along its length, and at the corners light meets dark: that is what shows the edge.
//
//   SLOPE   the bezel's slopes and the ring on them: tones read round Hamilton's front of H36129730, by the direction a front view mirrors there
//   BODY    the bowed flank and the lugs: light above, a dark horizon, a paler floor
//   ROUND   crown and buckle: broad stripes of light and dark
//   END     the crown's outer face: pale all over, a little lighter above
//   PLATE   the flat back: one slow run from light to gray, so that the face is never one even tone
//
// The rooms stand still while the camera goes round, so their lights slide over the metal. In the display case families/datejust/caselight.js
// keeps a dim copy of them; the wrist and the real room put their own in their place.
import * as THREE from '../../vendor/three.module.js';

const STEEL = 0.597;             // how much light the kit's steel gives back
/** The brightness that the stage's tone curve and the kit's steel turn into this tone of a picture, 0 to 255. */
const lightFor = (tone) => {
  const c = Math.min(0.965, tone / 255), v = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4, x = v < 0.04 ? Math.sqrt(v / 6.25) : v + 0.04;
  return (v <= 0.76 ? x : 0.0576 / (1 - v) + 0.56) / STEEL;
};
// [R] Hamilton's front of H36129730, the middle of the slope: [direction round the watch in degrees, counterclockwise from 3; tone]. A side
// faces 30 degrees to either hand of 3, 12, 9 or 6, so the directions between are only met by the corners' edges. The dark ends are drawn some
// 5 degrees wider than they read: from as near as a visitor looks, a side's far end mirrors that much less.
const ROUND_ABOUT = [[-30, 30], [-22, 42], [-16, 110], [-10, 200], [-4, 236], [6, 241], [20, 242], [29, 245], [45, 190], [61, 128], [69, 172], [77, 216], [85, 236], [92, 240], [101, 237], [110, 222], [119, 204],
  [135, 90], [151, 50], [159, 104], [166, 176], [172, 222], [182, 246], [193, 243], [209, 241], [225, 190], [241, 150], [250, 196], [259, 226], [270, 234], [288, 226], [299, 232], [315, 110], [330, 30]];
const around = ROUND_ABOUT.map(([at, tone], i) => (i ? `  v = mix( v, ${lightFor(tone).toFixed(3)}, smoothstep( ${ROUND_ABOUT[i - 1][0].toFixed(1)}, ${at.toFixed(1)}, a ) );` : `  float v = ${lightFor(tone).toFixed(3)};`)).join('\n');

const HELP = `
float around( float a ) {
  a = mod( a + 30.0, 360.0 ) - 30.0;
${around}
  return v;
}
float turnOf( vec3 d ) { return degrees( atan( d.y, d.x + 0.00001 ) ); }
float lowOf( vec3 d ) { return degrees( acos( clamp( d.z, - 1.0, 1.0 ) ) ); }
float band( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }`;

// A front view mirrors the horizon in the slopes (low 80 to 95). Tipping the watch moves that up or down, and the run slides along with it.
const SLOPE = `${HELP}
float room( vec3 d ) {
  float low = lowOf( d ), v = around( turnOf( d ) + 0.5 * ( low - 88.0 ) );
  v = mix( v, 1.25, 0.55 * ( 1.0 - smoothstep( 20.0, 52.0, low ) ) );
  // tipped towards the eye a side mirrors the upper half of the room, and on Hamilton's slanted pictures a crisp dark patch lies there
  v *= 1.0 - 0.88 * ( 1.0 - smoothstep( 64.0, 80.0, low ) ) * band( mod( turnOf( d ), 90.0 ), 32.0, 47.0, 2.5 );
  return v * mix( 1.0, 0.45, smoothstep( 108.0, 135.0, low ) );
}`;
const BODY = `${HELP}
float room( vec3 d ) {
  float low = lowOf( d ), a = turnOf( d ), v = mix( 1.65, 1.15, smoothstep( 18.0, 66.0, low ) );
  v *= 1.0 - 0.8 * band( mod( a + 0.5 * low + 8.0, 90.0 ), 30.0, 45.0, 3.5 );
  v = mix( v, 0.05, smoothstep( 77.0, 83.0, low ) );
  v = mix( v, 1.4, smoothstep( 97.0, 101.0, low ) );
  v *= 1.0 - 0.8 * smoothstep( 95.0, 103.0, low ) * band( mod( a + 8.0, 90.0 ), 32.0, 46.0, 3.0 );
  v = mix( v, 0.1, smoothstep( 129.0, 134.0, low ) );
  return mix( v, 0.6, smoothstep( 144.0, 158.0, low ) );
}`;
const ROUND = `${HELP}
float room( vec3 d ) {
  float a = degrees( atan( d.y, d.z ) ) - 0.35 * degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) ), w = 0.5 + 0.5 * sin( radians( a * 5.0 + 70.0 ) );
  return mix( 0.12, 1.75, smoothstep( 0.2, 0.72, w ) );
}`;
const PLATE = `${HELP}
float room( vec3 d ) {
  float u = degrees( atan( 0.8 * d.y + 0.6 * d.x, abs( d.z ) + 0.0001 ) ), w = 0.5 + 0.5 * sin( radians( u * 9.0 + 35.0 ) );
  return mix( 0.5, 1.35, w * w * ( 3.0 - 2.0 * w ) );
}`;

const END = `${HELP}
float room( vec3 d ) { return mix( 1.05, 1.6, smoothstep( - 0.75, 0.75, 0.8 * d.y + 0.5 * d.z ) ); }`;

function baked(renderer, room, side) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene(), ball = new THREE.SphereGeometry(50, 48, 32);
  const paint = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 at; void main() { at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    // the kit's steel is a little blue, Hamilton's is neutral: the rooms are as much warmer
    fragmentShader: `varying vec3 at; ${room}\nvoid main() { gl_FragColor = vec4( room( normalize( at ) ) * vec3( 1.018, 1.0, 0.972 ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(ball, paint));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: side });
  ball.dispose(); paint.dispose(); pmrem.dispose();
  return target;
}

/** The rooms: { slope, body, round, plate, end }, each { map, text }: the map to mirror, and the room as text for the display case. */
export function makeRooms(renderer) {
  const made = [], out = {};
  for (const [name, text, side] of [['slope', SLOPE, 512], ['body', BODY, 512], ['round', ROUND, 256], ['plate', PLATE, 256], ['end', END, 128]]) { const t = baked(renderer, text, side); made.push(t); out[name] = { map: t.texture, text }; }
  return { ...out, dispose() { for (const t of made) t.dispose(); } };
}
