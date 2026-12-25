// What the polished steel mirrors. The kit's studio is a dark room with a few lamps, and a Cape Cod is nearly all mirror: in it the
// rails and the body came out black. In Hermès's own pictures they are light, white to pale grey, with thin dark lines along the
// rails' edges and grey only where a face turns away [R]. So the polished steel gets a light room of its own, written as a brightness
// for every direction d in the watch's axes (+Z out of the dial, +Y to 12, +X to 3). It stands still while the camera goes round, so
// its bands slide over the metal. Brushed steel keeps the kit's studio. Night dims this room with everything else.
import * as THREE from '../../vendor/three.module.js';

const STEEL = `
float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }
vec3 room( vec3 d ) {
  float side = smoothstep( 0.25, 0.7, abs( d.x ) ), low = 1.0 - smoothstep( - 0.35, 0.1, d.z );
  // over the dial: a wide soft light, lighter towards 12, a shade greyer straight ahead where the camera stands
  float v = mix( 0.5, 1.22, smoothstep( - 0.55, 0.7, d.y + 0.4 * d.z ) );
  v *= mix( 1.0, 0.86, smoothstep( 0.93, 0.998, d.z ) );
  // the dark line along a rail: a narrow black card low on both sides, never as wide as the light over it
  v = mix( v, 0.09, bar( d.z, - 0.02, 0.2, 0.05 ) * side );
  // and a thin grey one higher up, which is where the rail's top light ends
  v = mix( v, 0.62, 0.7 * bar( d.z, 0.46, 0.54, 0.03 ) * side );
  // the floor: a mid grey with a light strip, for the undersides of the lugs and the bulge of the body
  float under = 0.42 + 0.5 * bar( d.z, - 0.72, - 0.34, 0.12 ) + 0.18 * sin( 5.0 * d.y + 1.0 );
  v = mix( v, under, low );
  // both ends: a soft dark card towards 12 and 6, so that the rolled ends of the body read as round
  v = mix( v, 0.2, 0.75 * bar( abs( d.y ), 0.74, 0.9, 0.06 ) * ( 1.0 - side ) * smoothstep( - 0.2, 0.15, d.z ) );
  // two lamps for crisp lights
  v += 2.4 * bar( d.x, - 0.62, - 0.4, 0.03 ) * bar( d.y, 0.25, 0.62, 0.03 ) * step( 0.0, d.z );
  v += 2.0 * bar( d.x, 0.3, 0.5, 0.03 ) * bar( d.y, 0.5, 0.75, 0.03 ) * step( 0.0, d.z );
  return v * vec3( 1.0, 0.996, 0.99 );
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
