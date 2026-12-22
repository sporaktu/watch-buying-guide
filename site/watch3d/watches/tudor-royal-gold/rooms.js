// What this watch's polished steel mirrors. The kit's studio is a dark room with a few lamps, and a long flat mirror (the
// case's flanks, the clasp's middle, the ring inside the bezel) shows one patch of it at a time: mostly the dark. In the
// maker's and the press pictures the same faces are light, with one soft dark reflection across them [R]. So the polished
// steel gets a light room of its own, written as a brightness for every direction d in the watch's axes (+Z out of the
// dial, +Y to 12, +X to 3). The room stands still while the camera goes round, so its dark bands slide over the metal.
// Gold and satin steel keep the kit's studio. Night dims this room with everything else.
import * as THREE from '../../vendor/three.module.js';

const STEEL = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
vec3 room( vec3 d ) {
  float side = smoothstep( 0.3, 0.55, abs( d.x ) ) * ( 1.0 - smoothstep( 0.1, 0.4, d.z ) ), up = d.y + 0.35 * d.z;
  // over the dial and under the clasp: light, lighter towards 12, so that no face is one even tone
  float v = mix( 0.62 + 0.35 * smoothstep( 0.1, 0.5, d.z ), 1.25, smoothstep( - 0.75, 0.8, up ) );
  // straight out of the dial it is a little greyer, for the ring inside the bezel [R]
  v *= mix( 1.0, 0.8, smoothstep( 0.9, 0.995, d.z ) );
  // the clasp: its plate darkens where it bends up to the links at its long end [R]
  v = mix( v, 0.12, ( 1.0 - side ) * bar( d.y, 0.4, 0.62, 0.05 ) * smoothstep( 0.2, 0.5, - d.z ) );
  // the side walls, for the flanks: white towards 12, one soft dark reflection from the crown on, light again towards 6 [R]
  float wall = 0.5 + 1.05 * smoothstep( 0.0, 0.8, up );
  wall = mix( wall, 0.13, bar( up, - 0.62, - 0.3, 0.13 ) );
  wall += 0.75 * ( 1.0 - smoothstep( - 0.85, - 0.6, up ) );
  // two grey lines that cross them as the watch turns
  wall = mix( wall, 0.4, 0.8 * bar( d.z + 0.2 * d.y, - 0.72, - 0.58, 0.07 ) );
  wall = mix( wall, 0.3, 0.8 * bar( up, 0.86, 0.95, 0.05 ) );
  // and slow waves, so that a flat flank is never one even grey
  wall *= 1.0 + 0.3 * sin( 17.0 * up + 6.0 * d.z );
  v = mix( v, wall, side );
  // two lamps for crisp lights on the round edges
  v += 2.6 * bar( d.x, - 0.7, - 0.42, 0.03 ) * bar( d.y, 0.3, 0.66, 0.03 ) * step( 0.0, d.z );
  v += 2.2 * bar( d.x, 0.2, 0.5, 0.03 ) * bar( d.y, 0.62, 0.85, 0.03 ) * step( d.z, 0.0 );
  return v * vec3( 1.0, 0.992, 0.98 );
}`;

/** The room as an environment map: { steel, dispose() }. The watch frees it: the stage does not own it. */
export function makeRooms(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${STEEL}\nvoid main() { gl_FragColor = vec4( room( normalize( vDir ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
  geo.dispose(); mat.dispose(); pmrem.dispose();
  return { steel: target.texture, dispose() { target.dispose(); } };
}
