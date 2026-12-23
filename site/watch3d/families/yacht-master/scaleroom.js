// What the polished figures of the black ceramic bezel mirror. Ceramic sends back an eighth of the light, so in the kit's studio, a dim
// room with a few lamps, the figures were as dark as the ground they stand on. A STATED TRICK, as in families/datejust/rooms.js: a room
// painted for them alone. The bezel is a shallow cone, so from in front each figure mirrors the part of the room that lies out past
// it, and the room can be written as a clock face: m is the minute a direction points to. The levels are those of Rolex's own fronts of
// the 126655, 226659 and 268655 of 2026, which light all three alike (sRGB of the tops): 45 min 14, 50 min 231, 55 min 250, the triangle
// 227 on its left half and 20 on its right, 5 min 25, 10 min 185, 15 min 14, 20 min 72, 25 min 157, 30 min 172, 35 min 170, 40 min 18.
// Rolex's camera stands a little low, which moves what 45 and 15 mirror some three minutes toward 12: the edges allow for that.
// The room stands still when the bezel is turned, so the light runs over the figures. Night dims it; the display case and the wrist
// view put their own rooms in its place.
import * as THREE from '../../vendor/three.module.js';

const ROOM = `
float to( float m, float at ) { return smoothstep( at - 0.35, at + 0.35, m ); }
void main() {
  vec3 d = normalize( vDir );
  float m = mod( atan( d.x, d.y ) * 60.0 / 6.2831853 + 60.0, 60.0 );
  float v = 0.12;                                   // 0 to 6: the triangle's right half and the first minutes, black
  v = mix( v, 3.6, to( m, 6.6 ) );                  // 10
  v = mix( v, 0.05, to( m, 11.2 ) );                // 15
  v = mix( v, 0.75, to( m, 16.2 ) );                // 20: Rolex's 0.5 made a little lighter, to be read on a small screen
  v = mix( v, 2.6, to( m, 22.0 ) );                 // 25
  v = mix( v, 3.1, smoothstep( 25.0, 28.0, m ) );   // 30 and 35
  v = mix( v, 0.3, to( m, 38.7 ) );                 // 40: lighter than Rolex's, for the same reason
  v = mix( v, 0.05, to( m, 43.8 ) );                // 45
  v = mix( v, 6.0, to( m, 48.8 ) );                 // 50
  v = mix( v, 7.2, to( m, 53.5 ) );                 // 55 and the triangle's left half
  v = mix( v, 0.12, smoothstep( 59.8, 60.0, m ) );
  float out_ = length( d.xy );
  v = mix( 1.6, v, smoothstep( 0.03, 0.14, out_ ) );                       // straight ahead: one soft light
  v = mix( 0.5, v, smoothstep( - 0.2, 0.3, d.z ) );                        // behind and to the sides: dim
  gl_FragColor = vec4( vec3( 1.0, 0.997, 0.99 ) * v, 1.0 );
}`;

/** The room as an environment map: { texture, dispose() }. The part that asks for it frees it. */
export function scaleRoom(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer), scene = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 48, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${ROOM}`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 });
  geo.dispose(); mat.dispose(); pmrem.dispose();
  return target;
}
