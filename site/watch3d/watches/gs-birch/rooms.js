// What the case metal of the Birch mirrors: rooms of its own, each written as a brightness for every direction d in the watch's
// axes (+X to 3, +Y to 12, +Z out of the dial). The kit's studio is a dark room with a few lamps, and a broad flat Zaratsu face
// shows one small patch of it at a time, mostly one grey. In the maker's pictures those faces are white with crisp darks across.
//
// [R] How they were read: this watch was laid under the solved cameras of the maker's front and three-quarter pictures, which
// says which way every pixel of metal looks, and the pictures say how bright it is there. On the bracelet that is one clean curve
// from the front, for both rows: a mirror angle of 83 degrees shows 240 of 255, 92 shows 217, 101 shows 170, 112 shows 100 and 125
// shows 58. So every link falls from pale to dark by its own ground curve, and no shade is painted on it.
//
//   POLISH  the Zaratsu faces: white, with dark bars standing round the horizon and a dark floor in front
//   BAND    the brushed links and the clasp
//   SATIN   the brushed case: lug tops, flanks, the ring on the bezel
//
// A room stands still while the camera goes round, so its lights slide over the metal as the watch is turned.
import * as THREE from '../../vendor/three.module.js';

const HELP = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
float spot( vec3 d, vec3 at, float r, float e ) { return 1.0 - smoothstep( r - e, r + e, degrees( acos( clamp( dot( d, normalize( at ) ), - 1.0, 1.0 ) ) ) ); }`;

export const POLISH = `${HELP}
float room( vec3 d ) {
  float phi = degrees( atan( d.y, d.x ) ), th = degrees( acos( clamp( d.z, - 1.0, 1.0 ) ) );      // phi: 0 at 3 o'clock, 90 at 12; th: 0 straight out, 90 the horizon
  float v = mix( 0.95, 0.6, smoothstep( 128.0, 140.0, th ) );                                     // a pale grey room
  v = mix( v, 1.75, bar( th, 100.0, 134.0, 4.0 ) * max( smoothstep( 128.0, 138.0, phi ), 1.0 - smoothstep( - 152.0, - 146.0, phi ) ) );     // white to the left: the left lugs' long facet
  v = mix( v, 0.3, bar( th, 100.0, 134.0, 4.0 ) * max( bar( phi, 3.0, 15.0, 4.0 ), bar( phi, 41.0, 100.0, 3.0 ) ) );                          // the right one: a mid grey with two darks...
  v = mix( v, 1.75, bar( th, 108.0, 134.0, 4.0 ) * bar( phi, - 25.5, - 18.0, 2.5 ) ); v = mix( v, 0.14, bar( th, 108.0, 134.0, 4.0 ) * bar( phi, - 60.0, - 26.5, 1.5 ) );   // ...and a white flash before its end
  v = mix( v, 1.75, bar( th, 11.0, 46.0, 7.0 ) * bar( phi, - 62.0, 74.0, 14.0 ) );                // the window over the right shoulder
  v = mix( v, 0.3, bar( th, 69.0, 80.0, 3.0 ) * smoothstep( 84.0, 100.0, phi ) );                 // a dark line over the white one, from 12 to 9
  // from three-quarter the facet runs from white in the middle to near black at the lug's end
  v = mix( v, 1.5, bar( th, 46.0, 80.0, 5.0 ) * bar( phi, - 14.0, 76.0, 5.0 ) );
  v = mix( v, 0.1, bar( th, 50.0, 78.0, 4.0 ) * max( bar( phi, - 62.0, - 25.0, 6.0 ), bar( phi, - 131.0, - 114.0, 3.0 ) ) );
  // the white band that stands round the horizon: the bezel's slope and the lug facets from the front
  float band = bar( th, 82.0, 110.0, 4.0 );
  float w = mix( 1.8, 0.95, bar( phi, - 6.0, 32.0, 8.0 ) );                                       // right of 2 a mid grey...
  w = mix( w, 0.12, bar( phi, 45.0, 60.0, 3.0 ) ); w = mix( w, 0.75, bar( phi, 60.0, 84.0, 5.0 ) );      // ...past it one crisp upright, then up to white at 12
  w = mix( w, 0.13, bar( phi, - 76.0, - 36.0, 4.0 ) ); w = mix( w, 0.6, bar( phi, - 90.0, - 78.0, 5.0 ) );   // the broad dark from 4 to 6
  w = mix( w, 0.12, bar( phi, - 143.0, - 130.0, 2.5 ) );                                          // its narrower fellow at half past 7
  v = mix( v, w, band );
  v *= 1.0 - 0.93 * spot( d, vec3( - 0.33, - 0.49, 0.8 ), 18.0, 9.0 );                             // the dark table in front: the bezel's lower side from three-quarter
  v = mix( v, 0.08, bar( th, 138.0, 160.0, 6.0 ) * ( 1.0 - bar( phi, 96.0, 178.0, 10.0 ) ) );
  return v;
}`;
export const BAND = `${HELP}
float room( vec3 d ) {
  float a = degrees( atan( d.y, d.z ) ), s = abs( degrees( asin( clamp( d.x, - 1.0, 1.0 ) ) ) );
  a += sign( a ) * 0.75 * s;                       // [R] from the side the same falls come 33 degrees earlier
  float down = - a, v;
  // towards 6: up to white at 68, down from 88 to black at 114, and up again
  float six = mix( 0.08, 2.35, smoothstep( 52.0, 70.0, down ) );
  six = mix( six, 0.02, smoothstep( 86.0, 115.0, down ) );
  six = mix( six, 1.5, smoothstep( 126.0, 140.0, down ) );
  // towards 12: white from 80 to 113, a dip at 128, pale past it
  float twelve = mix( 0.08, 2.1, smoothstep( 62.0, 82.0, a ) );
  twelve = mix( twelve, 0.05, bar( a, 119.0, 136.0, 5.0 ) );
  v = a < 0.0 ? six : twelve;
  return mix( v, 1.25, smoothstep( 150.0, 172.0, abs( a ) ) );
}`;
export const SATIN = `${HELP}
float room( vec3 d ) {
  float phi = degrees( atan( d.y, d.x ) ), th = degrees( acos( clamp( d.z, - 1.0, 1.0 ) ) );
  float v = 0.85;
  v = mix( v, 1.6, bar( th, 14.0, 80.0, 10.0 ) * max( bar( phi, 92.0, 146.0, 8.0 ), bar( phi, - 158.0, - 138.0, 6.0 ) ) );    // up to the left
  v = mix( v, 1.6, bar( th, 10.0, 36.0, 6.0 ) * bar( phi, - 44.0, 40.0, 10.0 ) );            // the window over the right shoulder, in the flank
  v = mix( v, 0.12, bar( th, 70.0, 112.0, 8.0 ) * bar( phi, - 134.0, - 44.0, 7.0 ) );        // the lug tops towards 6...
  v = mix( v, 0.25, bar( th, 82.0, 116.0, 8.0 ) * bar( phi, 47.0, 80.0, 6.0 ) );             // ...and the right one towards 12
  v = mix( v, mix( 0.42, 1.5, bar( phi, 14.0, 74.0, 9.0 ) ), bar( th, 108.0, 126.0, 4.0 ) * bar( phi, - 30.0, 110.0, 10.0 ) );   // the flank from three-quarter: pale by the crown, dark at both ends
  v = mix( v, 0.3, bar( th, 24.0, 60.0, 8.0 ) * bar( phi, - 130.0, - 62.0, 12.0 ) );         // the dark table in front, in the flank's lower end
  return v;
}`;
/**
 * In the display case, whose own room is nearly black between its lamps, this steel keeps a dim copy of the room it mirrors in the
 * studio: families/datejust/caselight.js, which says why. That one lifts every dark to 0.4, which turned the crisp darks of these
 * Zaratsu faces grey (nothing under 88 of 255, where the maker's go to 56), so the Birch has its own with a lower floor.
 *   text: the room;  k: how strong it stands there;  name: one per room and strength.  A clone() of m loses this.
 */
const FILL = 0.3, FLOOR = 0.12, CASE_DAY = 1 / 8;      // CASE_DAY: envMapIntensity the case gives this steel by day (kit/display.js)
export function keepRoom(m, text, k, name) {
  const own = m.envMap, fill = { value: 0 }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  const onWrist = (scene) => scene.children.some((o) => o.name === 'wrist room');
  m.onBeforeRender = (_, scene) => { fill.value = m.envMap === own || onWrist(scene) ? 0 : FILL * k * Math.min(1, m.envMapIntensity / CASE_DAY); };
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.uniforms.birchFill = fill;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float birchFill;${text}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if ( birchFill > 0.0 ) {
        vec3 ray = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        vec3 least = birchFill * max( ${FLOOR.toFixed(2)}, room( ray ) ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + least * least ); }`);
  };
  m.customProgramCacheKey = () => `${key}|birch room ${name}`;
  return m;
}

function baked(renderer, room, size) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 64, 48);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${room}\nvoid main() { gl_FragColor = vec4( vec3( room( normalize( vDir ) ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size });
  geo.dispose(); mat.dispose(); pmrem.dispose();
  return target;
}
/** The rooms as environment maps. The watch frees them: the stage does not own them. */
export function makeRooms(renderer) {
  const made = [baked(renderer, POLISH, 512), baked(renderer, BAND, 256), baked(renderer, SATIN, 256)];
  return { polish: made[0].texture, band: made[1].texture, satin: made[2].texture, dispose() { for (const t of made) t.dispose(); } };
}
