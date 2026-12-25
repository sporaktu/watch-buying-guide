// What the polished metal of this watch mirrors. In the kit's studio, a dim room with a few lamps, broad polished faces go black. So the
// metal gets a room of its own, a brightness for every direction d in the watch's axes (+Z out of the dial, +Y to 12, +X to 3), fitted to
// Chopard's front pictures: on the domed bezel, which mirrors the ring 66 degrees off the front, they read 217, 175, 72, 204, 233, 178, 62
// and 194 of 255 from 12 round by 3 in steps of 45 degrees. The room stands still while the camera goes round, so its bands slide over
// the metal as the watch turns. The text is GLSL that also runs inside a metal's own shader (finish.js, the display case's fill).
import * as THREE from '../../vendor/three.module.js';

export const ROOM = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
float room( vec3 d, float whose ) {
  float dome = step( 0.5, whose ) * step( whose, 1.5 ), link = step( 1.5, whose );
  float away = acos( clamp( d.z, -1.0, 1.0 ) ), flat2 = max( length( d.xy ), 1e-4 ), side = abs( d.x ) / flat2;
  // a white room, greyer straight in front, so that flat faces and hands keep their edges
  float v = mix( 0.52, 1.12, smoothstep( 0.1, 0.75, away ) ) + 0.1 * smoothstep( 0.3, 1.0, - d.y ) * smoothstep( 0.6, 1.0, away );
  // a tall black card to the left and one to the right: the bezel's dark sides
  v = mix( v, 0.09, bar( away, 0.84, 1.34, 0.12 ) * smoothstep( 0.5, 0.97, side ) );
  // the walls, which the flanks see: folds of light and shade, with one dark line at the horizon
  float wall = smoothstep( 1.3, 1.5, away ) * ( 1.0 - smoothstep( 1.9, 2.2, away ) ), fold = 4.6 * d.y + 1.2 * sign( d.x );
  v = mix( v, 0.74 + 0.36 * sin( fold ) + 0.12 * sin( 2.3 * fold + 0.8 ), wall * smoothstep( 0.35, 0.8, side ) );
  v = mix( v, 0.16, bar( away, 1.62, 1.72, 0.03 ) * 0.8 );
  // behind the watch: pale, with two soft grey folds for the bright rings of the back
  v = mix( v, 0.92 + 0.22 * sin( 5.0 * d.x + 3.0 * d.y + 0.6 ), smoothstep( 2.0, 2.4, away ) );
  // the links' own room (2): [R] on 278608-3002_01 and _06 each runs from white to near black at one end, less at the other, and the lugs do not
  float ends = bar( d.y, - 0.93, - 0.72, 0.035 ) + 0.55 * bar( d.y, 0.76, 0.9, 0.03 );
  v = mix( v, 0.1, ends * ( 1.0 - smoothstep( 0.3, 0.6, abs( d.x ) ) ) * link * 0.85 );
  // the case back's ring has dark patches at 4 and 8 o'clock [R]
  v = mix( v, 0.13, bar( d.y, - 0.44, - 0.14, 0.06 ) * smoothstep( 0.46, 0.56, abs( d.x ) ) * smoothstep( 2.2, 2.35, away ) * 0.9 );
  // the bezel's own room (dome 1): Chopard's stands between two tall dark cards, and its outer two thirds mirror them at 3 and at 9. The links'
  // flat flanks would go black in the same cards from the side, so nothing else sees them. Under them, at the bezel's edge, is light again
  float tall = bar( away, 1.27, 1.62, 0.035 );
  v = mix( v, mix( 0.62, 0.95, smoothstep( 0.35, -0.5, d.x * sign( d.y ) ) ) * mix( 2.6, 1.0, smoothstep( 0.1, 0.62, side ) ), dome * smoothstep( 1.2, 1.3, away ) * ( 1.0 - smoothstep( 1.7, 1.8, away ) ) );
  v = mix( v, 0.07, dome * tall * smoothstep( 0.74, 0.93, side ) );
  v = mix( v, 0.09, dome * bar( away, 1.52, 1.62, 0.02 ) * smoothstep( 0.8, 0.95, - d.y / flat2 ) );
  // thin cards in front: something for the flat faces to flash against as the watch turns
  v = mix( v, 0.14, bar( d.y - 0.35 * d.x, 0.5, 0.57, 0.02 ) * bar( away, 0.4, 0.95, 0.05 ) * 0.75 );
  v = mix( v, 0.2, bar( d.x + 0.3 * d.y, - 0.5, - 0.4, 0.03 ) * smoothstep( 0.6, 0.7, d.z ) * 0.8 );
  // two lamps
  v += 1.7 * bar( d.x, - 0.42, - 0.18, 0.04 ) * bar( d.y, 0.62, 0.84, 0.04 ) * step( 0.0, d.z );
  v += 1.3 * bar( d.x, 0.3, 0.46, 0.03 ) * bar( d.y, - 0.82, - 0.4, 0.04 ) * step( 0.0, d.z );
  return v;
}`;

/** The room (0), the bezel's (1) or the links' (2) as an environment map: { texture, dispose() }. The stage does not own it, so the watch frees it. */
export function makeRoom(renderer, whose = 0) {
  const pmrem = new THREE.PMREMGenerator(renderer), geo = new THREE.SphereGeometry(50, 48, 32), scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${ROOM}\nvoid main() { gl_FragColor = vec4( room( normalize( vDir ), ${whose.toFixed(1)} ) * vec3( 0.99, 0.996, 1.0 ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
  mat.dispose(); geo.dispose(); pmrem.dispose();
  return { texture: target.texture, dispose() { target.dispose(); } };
}
