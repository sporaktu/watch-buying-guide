// What the Santos's metal mirrors. The kit's studio is a dark room with a few lamps: the bezel is one long mirror bent towards 12 and 6
// and would show mostly the dark, and the wide, gently bent links would each take one even tone from its big soft panels. In the maker's
// pictures the bezel is light with crisp dark bands where it bends away, and every link runs from light to dark [R]. So the metal gets
// two rooms of its own, each written as a brightness for every direction d in the watch's axes (+Z out of the dial, +Y to 12, +X to 3):
// `light` for polished metal, `shade` for brushed. They stand still while the camera goes round, so their lights slide over the metal.
// Night dims them with everything else. The wrist puts its own room in their place; so does the display case, whose small lamps leave a
// long bezel and wide links in one tone, so there finish.js draws a share of these rooms over it.
import * as THREE from '../../vendor/three.module.js';

export const ROOM = `
float santosBar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
// What polished metal mirrors: light over the dial with one slanting soft edge, so that a flat face runs from bright at the upper left to gray at
// the lower right and the edge travels over it as the watch turns; and crisp dark bands where the metal bends away to 12 and 6.
float santosLight( vec3 d ) {
  float a = degrees( atan( d.y, d.z ) ), b = degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) ), s = abs( d.x );
  float v = mix( 0.56, 1.1, smoothstep( - 9.0, 5.0, a - b ) );
  v = mix( v, 1.25, smoothstep( 26.0, 34.0, a ) );
  v = mix( v, 0.3, 0.7 * santosBar( a, 17.0, 23.0, 2.0 ) );
  float ahead = 1.0 - smoothstep( 0.3, 0.5, s );      // not on the crown's guards, which lean out to 3
  v = mix( v, 0.2, ahead * santosBar( a, 44.0, 54.0, 5.0 ) );
  v = mix( v, 0.2, ahead * santosBar( a, - 52.0, - 42.0, 5.0 ) + santosBar( a, - 88.0, - 76.0, 4.0 ) );
  v = mix( v, 1.3, santosBar( a, 74.0, 104.0, 5.0 ) + santosBar( a, - 72.0, - 57.0, 3.0 ) );
  // two uprights: they cross the bezel as the watch is turned from side to side
  v = mix( v, 0.14, 0.9 * step( 0.0, d.z ) * ( santosBar( b, 28.0, 36.0, 1.5 ) + santosBar( b, - 47.0, - 39.0, 1.5 ) ) );
  // behind the watch: a light table, with darker lines across it
  float back = smoothstep( 0.05, 0.4, - d.z );
  v = mix( v, 0.8 + 0.35 * d.y, back );
  v = mix( v, 0.14, back * ( santosBar( d.y, - 0.52, - 0.36, 0.03 ) + santosBar( d.y, 0.3, 0.42, 0.03 ) ) );
  // to the sides, for the bevels and the flanks: white down to the horizon (the crown's guards look there), one crisp dark line, light again low down
  float wall = mix( 0.5, 1.35, smoothstep( - 0.6, 0.7, d.z + 0.5 * d.y ) );
  wall = mix( wall, 0.06, santosBar( d.z + 0.15 * d.y, - 0.27, - 0.05, 0.025 ) );
  wall = mix( wall, 0.2, 0.85 * santosBar( d.y, - 0.62, - 0.4, 0.05 ) );
  v = mix( v, wall, smoothstep( 0.62, 0.8, s ) );
  // two lamps for crisp lights on round edges
  v += 2.4 * santosBar( d.x, - 0.62, - 0.4, 0.03 ) * santosBar( d.y, 0.38, 0.66, 0.03 ) * step( 0.0, d.z );
  v += 2.0 * santosBar( d.x, 0.3, 0.55, 0.03 ) * santosBar( d.y, 0.5, 0.75, 0.03 ) * step( d.z, 0.0 );
  return v;
}
// What brushed metal mirrors: soft boxes one after another from 12 round to 6, 52 degrees apart. That is what one rounded link takes in, so every
// link runs from light to dark and back, and the light goes from link to link as the watch turns. A flat face looks at the slope of a box.
float santosShade( vec3 d ) {
  float a = degrees( atan( d.y, d.z ) ), b = degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) ), s = abs( d.x );
  float wave = 0.5 + 0.5 * sin( radians( a * 360.0 / 52.0 ) );
  float v = 0.05 + 1.25 * pow( wave, 0.85 );
  v *= 0.74 + 0.5 * smoothstep( 42.0, - 42.0, b );      // brighter from the left, as in the maker's pictures
  float wall = mix( 0.12, 1.0, smoothstep( - 0.35, 0.55, d.z + 0.55 * d.y ) );
  wall = mix( wall, 0.9, 0.8 * santosBar( d.y, - 0.75, - 0.45, 0.14 ) );
  return mix( v, wall, smoothstep( 0.62, 0.9, s ) );
}`;

/** The two rooms as environment maps: { light, shade, dispose() }. The watch frees them: the stage does not own them. */
export function makeRooms(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer), geo = new THREE.SphereGeometry(50, 48, 32), made = [];
  for (const name of ['santosLight', 'santosShade']) {
    const scene = new THREE.Scene(), mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, toneMapped: false, depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `varying vec3 vDir; ${ROOM}\nvoid main() { gl_FragColor = vec4( ${name}( normalize( vDir ) ) * vec3( 1.0, 0.995, 0.985 ), 1.0 ); }`,
    });
    scene.add(new THREE.Mesh(geo, mat));
    made.push(pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 })); mat.dispose();
  }
  geo.dispose(); pmrem.dispose();
  return { light: made[0].texture, shade: made[1].texture, dispose() { for (const t of made) t.dispose(); } };
}
