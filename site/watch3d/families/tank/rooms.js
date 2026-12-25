// What the Tank's metal mirrors in the studio. The kit's studio is a dark room with a few lamps, and long straight bars showed it as hard
// stripes, flat faces as one pale tone. In the maker's pictures every bar rolls softly from light to dark [R]. So the metal gets rooms of its
// own, each written as a brightness for every direction d in the watch's axes (+Z out of the dial, +Y to 12, +X to 3). What a room says is
// what the screen shows: finish.js takes the metal's own dullness and the stage's tone curve out again.
//
//   polish  the straight cases: their sides are light at the outer left and the inner right, with a dark line between
//   broad   the same for the bent cases (Française, Américaine), whose wide sides are light in the middle and darken to 12 and to 6
//   facets  the Américaine's eight-sided crown: its upper sides light, the lower ones light grey from the front and dark from the side
//   bar     the brushed bars over and under the dial: round, so light in the middle and dark at both edges
//   bentBar the same on the Américaine, whose bars lean out to 12 and to 6
//   satin   the brushed Française: light, with one soft dark band, lower on the left side than on the right
//   band    brushed links
//   hide    leather: a wide soft light over the top and a weaker one from below. These are lights, not tones on the screen: leather is painted
//           by them as anything is
//
// Two angles serve all: a, up and down (0 straight out of the dial, 90 to 12), and b, to the side (90 to 3). Each number below was read off the
// maker's front at a place whose reflected direction was worked out on the built shape: WSTA0106, WSTA0083, WSTA0105 [R]. The rooms stand still
// while the camera goes round, so their lights slide over the metal. The display case and the wrist put their own rooms in their place, and
// night dims them.
import * as THREE from '../../vendor/three.module.js';

/** A line through [angle, brightness] pairs, as GLSL. */
const through = (v, points) => points.slice(1).reduce((s, [at, to], i) => `mix( ${s}, ${to.toFixed(3)}, smoothstep( ${points[i][0].toFixed(1)}, ${at.toFixed(1)}, ${v} ) )`, points[0][1].toFixed(3));
const AXES = `float a = degrees( atan( d.y, d.z ) ), b = degrees( atan( d.x, d.z ) ), up = abs( a ), side = abs( d.x );`;
const LINKS = [[66, 0.93], [84, 0.56], [93, 0.42], [104, 0.92], [126, 0.9], [132, 0.16], [138, 0.7], [180, 0.74]];      // polished links and round bars, light to dark each
const ACROSS = through('b', [[-160, 0.6], [-131, 0.34], [-115, 0.63], [-100, 0.85], [-80, 0.92], [-57, 0.76], [-41, 0.5], [-24, 0.41], [-10, 0.2], [0, 0.16], [6, 0.72], [22, 0.83], [41, 0.68], [57, 0.44], [71, 0.32], [98, 0.27], [106, 0.12], [118, 0.42], [160, 0.7]]);
const ROOMS = {
  polish: `${AXES}
    float across = ${ACROSS};
    float along = ${through('up', [[0, 0.93], ...LINKS])};
    float v = mix( across, along, smoothstep( 14.0, 30.0, up ) * ( 1.0 - smoothstep( 0.35, 0.7, side ) ) );
    return v * ( 1.0 + 0.1 * d.y * side );`,
  facets: `${AXES}
    return mix( ${ACROSS}, mix( 0.76 + 0.14 * d.y, 0.4, smoothstep( 0.05, 0.6, max( - d.x, - d.z ) ) * smoothstep( 0.0, 0.6, - d.y ) ), smoothstep( 14.0, 40.0, up ) );`,
  broad: `${AXES}
    float e = degrees( asin( clamp( d.y, - 1.0, 1.0 ) ) );      // not a: that runs off where a side bends away
    float v = ${through('e', [[-90, 0.6], [-70, 0.56], [-56, 0.38], [-42, 0.34], [-29, 0.43], [-14, 0.72], [4, 0.91], [20, 0.93], [37, 0.8], [59, 0.54], [72, 0.42], [90, 0.55]])};
    v *= 1.0 - 0.55 * smoothstep( 0.78, 0.98, side ) * smoothstep( - 0.5, 0.5, d.z + 0.45 );
    return mix( v, 0.62 + 0.25 * d.y, smoothstep( 0.1, 0.6, - d.z ) );`,
  bar: `${AXES}
    float v = ${through('up', [[0, 0.38], [6, 0.47], [19, 0.8], [32, 0.64], [48, 0.4], [68, 0.17], [92, 0.13]])};
    v = mix( v, 0.5 + 0.2 * d.y, smoothstep( 0.8, 0.97, side ) );
    return mix( v, 0.58 + 0.2 * d.y, smoothstep( 0.1, 0.5, - d.z ) );`,
  bentBar: `${AXES}
    float v = ${through('up', [[0, 0.42], [28, 0.22], [40, 0.32], [54, 0.62], [69, 0.8], [80, 0.5], [92, 0.2], [110, 0.2]])};
    v = mix( v, 0.5 + 0.2 * d.y, smoothstep( 0.8, 0.97, side ) );
    return mix( v, 0.58 + 0.2 * d.y, smoothstep( 0.1, 0.5, - d.z ) );`,
  satin: `${AXES}
    float at = ( a - mix( - 26.0, 2.0, smoothstep( - 8.0, 8.0, b ) ) ) / 15.0, dark = exp( - at * at );
    float v = mix( 0.88, 0.06, dark ) * mix( 1.0, 0.34, smoothstep( 46.0, 86.0, up ) );
    v = mix( v, 0.5, smoothstep( 0.84, 0.98, side ) );
    return mix( v, 0.6 + 0.2 * d.y, smoothstep( 0.0, 0.5, - d.z ) );`,
  band: `${AXES}
    return ${through('up', [[0, 0.62], [44, 0.88], [72, 0.92], [84, 0.78], [94, 0.55], [100, 0.55], [114, 0.88], [132, 0.82], [152, 0.48], [180, 0.6]])} * ( 1.0 - 0.1 * d.x );`,
  hide: `${AXES}
    float over = smoothstep( 22.0, 48.0, up ) * ( 1.0 - smoothstep( 96.0, 124.0, up ) ) * ( 1.0 - smoothstep( 0.12, 0.62, side ) );
    return 0.6 + over * ( d.y > 0.0 ? 0.8 : 0.7 );`,
};

/** Every room made here that still stands: a material that wears one of them is in the studio. */
export const OURS = new WeakSet();

/** The rooms named, as environment maps: { polish, satin, ..., dispose() }. The watch frees them: the stage does not own them. Null without a renderer. */
export function makeRooms(renderer, names) {
  if (!renderer || !renderer.getContext) return null;
  const pmrem = new THREE.PMREMGenerator(renderer), geo = new THREE.SphereGeometry(50, 48, 32), made = {}, all = [];
  for (const name of names) {
    const scene = new THREE.Scene(), mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, toneMapped: false, depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `varying vec3 vDir; float room( vec3 d ) { ${ROOMS[name]} }\nvoid main() { gl_FragColor = vec4( vec3( room( normalize( vDir ) ) ), 1.0 ); }`,
    });
    scene.add(new THREE.Mesh(geo, mat));
    const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 256 }); all.push(target); made[name] = target.texture; OURS.add(target.texture); mat.dispose();
  }
  geo.dispose(); pmrem.dispose();
  return { ...made, dispose() { for (const t of all) t.dispose(); } };
}
