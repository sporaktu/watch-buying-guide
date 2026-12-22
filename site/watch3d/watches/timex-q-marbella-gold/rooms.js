// What this watch's polished metal mirrors. The kit's studio is a dark room with a few lamps, and a small flat mirror (a
// bezel facet, a crown flat, a cut corner) shows one patch of it at a time, mostly the dark. In the maker's pictures the
// same faces are light gold with soft brown bands crossing them [R]. So the polished metal gets a light room of its own,
// written as a brightness for every direction d in the watch's axes (+Z out of the dial, +Y to 12, +X to 3). The room
// stands still while the camera goes round, so its darker bands slide over the metal. Brushed gold keeps the kit's
// studio. Night dims this room with everything else.
import * as THREE from '../../vendor/three.module.js';

const GOLD_ROOM = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
vec3 room( vec3 d ) {
  float up = 0.8 * d.y - 0.45 * d.x + 0.35 * d.z, around = atan( d.y, d.x );
  // light everywhere, lightest towards the upper left where the maker's lamp stands
  float v = mix( 0.5, 1.3, smoothstep( - 0.9, 0.9, up ) );
  // soft darker bands standing round the watch at 2, 6 and 10 o'clock; straight out to 3 stays light, or the crown's end goes dark
  v *= 1.0 - 0.68 * bar( sin( 3.0 * around ), 0.45, 0.95, 0.2 ) * smoothstep( 0.25, 0.6, length( d.xy ) );
  v *= 1.0 - 0.35 * bar( d.z, - 0.25, 0.02, 0.1 );
  // straight out of the dial and straight down a little greyer
  v *= mix( 1.0, 0.82, smoothstep( 0.92, 0.995, abs( d.z ) ) );
  // two lamps, for a crisp light on the round edges
  v += 2.6 * bar( d.x, - 0.72, - 0.4, 0.04 ) * bar( d.y, 0.28, 0.66, 0.04 ) * step( 0.0, d.z );
  v += 1.6 * bar( d.x, 0.35, 0.6, 0.04 ) * bar( d.y, 0.3, 0.6, 0.04 );
  return v * vec3( 1.0, 0.985, 0.96 );
}`;

/** The room as an environment map: { gold, dispose() }. The watch frees it: the stage does not own it. */
export function makeRooms(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${GOLD_ROOM}\nvoid main() { gl_FragColor = vec4( room( normalize( vDir ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
  geo.dispose(); mat.dispose(); pmrem.dispose();
  return { gold: target.texture, dispose() { target.dispose(); } };
}
