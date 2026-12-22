// What the Polerouter's steel mirrors. The kit's studio is a dim room with a few lamps, so broad flat polish goes dark in it.
// A STATED TRICK: each kind of surface gets a small room of its own, a brightness for every direction d in the watch's axes
// (+Z out of the dial, +Y to 12, +X to 3). The rooms stand still while the camera moves, so the bands slide over the metal.
// No room falls below 0.05 over a wide angle: a polished face may carry a dark band, but it may never be all black.
import * as THREE from '../../vendor/three.module.js';

const BAR = 'float bar( float v, float a, float b, float e ) { return smoothstep( a - e, a + e, v ) * ( 1.0 - smoothstep( b - e, b + e, v ) ); }';

const ROOMS = {
  // Lug tops and the case's shoulder. Read along the polished top on the front picture [R]: 240 beside the bezel, 193 at y 19.5 and
  // 84 at the tip, the lower lugs a little darker. ay grows along the built lug: 0.73
  // at y 17.5, 0.83 at 19.5, 0.87 at 21. Never black.
  case: `
    float ay = abs( d.y ), ax = abs( d.x );
    float v = mix( 0.42, 1.0, smoothstep( - 0.25, 0.9, d.z ) ) * ( 1.0 + 0.08 * d.y );
    v *= mix( 1.0, 1.65, smoothstep( 0.4, 0.68, ay ) * smoothstep( - 0.05, 0.35, d.z ) );
    v = mix( v, 0.22, smoothstep( 0.77, 0.9, ay ) * smoothstep( - 0.1, 0.2, d.z ) * ( 1.0 - smoothstep( 0.55, 0.85, ax ) ) );
    v = mix( v, 0.62, smoothstep( 0.6, 0.85, ax ) );
    return v * mix( 0.6, 1.0, smoothstep( - 0.95, - 0.2, d.z ) );`,
  // The bezel's polished slope looks at one ring of directions, so the room is written round the clock, c in degrees from 12.
  // Read every 6 degrees on the front picture [R]: white at 12, fading to dark from 3 to 4, a hard edge at 5 and grey from there to
  // 7; a hard edge again just before 9, fading back to white by 10. The maker's reads 2 there; ours is kept near
  // 55, for on a pale page a black stretch looks like a hole.
  bezel: `
    float c = mod( 90.0 - degrees( atan( d.y, d.x ) ), 360.0 ), v = mix( 0.5, 1.15, smoothstep( - 0.3, 0.7, d.z ) );
    float five = smoothstep( 84.0, 128.0, c ) * ( 1.0 - smoothstep( 151.5, 154.5, c ) );
    float seven = 0.7 * smoothstep( 151.5, 154.5, c ) * ( 1.0 - smoothstep( 155.0, 214.0, c ) );
    float nine = smoothstep( 259.5, 262.5, c ) * ( 1.0 - smoothstep( 268.0, 306.0, c ) );
    return mix( v, 0.08, 0.985 * max( five, max( seven, nine ) ) * smoothstep( 0.1, 0.28, length( d.xy ) ) );`,
  // The crown, axis along X: strips across the flutes, a pale domed end.
  crown: `
    float ax = abs( d.x ), t = atan( d.y, d.z );
    float strip = smoothstep( 0.35, 0.65, 0.5 + 0.5 * sin( 6.0 * t + 0.8 ) );
    return mix( mix( 0.12, 1.25, strip ), 0.95, smoothstep( 0.5, 0.85, ax ) );`,
  // Brushed steel: one wide soft light in front, so both halves of the bracelet read alike.
  brush: `
    float v = mix( 0.24, 0.9, smoothstep( - 0.15, 0.97, d.z ) );
    v += 0.75 * smoothstep( 0.6, 0.95, abs( d.y ) ) * smoothstep( - 0.75, - 0.1, d.z );
    v += 0.4 * smoothstep( 0.1, 0.8, - d.z );
    v *= 1.0 - 0.3 * bar( abs( d.y ), 0.45, 0.7, 0.14 );
    return 1.36 * v * ( 1.0 - 0.18 * smoothstep( 0.5, 0.95, abs( d.x ) ) );`,
  // The bricks' end bevels: a narrow white line against the satin tops, grey when it turns away.
  bevel: `
    float t = atan( d.y, d.z );
    return 0.45 + 1.1 * ( 0.5 + 0.5 * cos( 3.0 * t ) ) * smoothstep( - 0.6, 0.4, d.z ) + 0.3 * smoothstep( 0.2, 0.9, - d.z );`,
  // The folding clasp, seen from below and from the sides.
  clasp: `
    float v = 0.35 + 0.75 * smoothstep( - 0.1, 0.6, - d.z ) + 0.3 * smoothstep( 0.4, 0.95, d.z ), w = d.y + 0.25 * d.x;
    // the wrist's side: a pale sky toward 12, falling to grey, with one soft dark band, so the folded parts do not read as card
    float sky = 0.42 + 0.5 * smoothstep( - 0.25, 0.95, w ) - 0.3 * bar( w, - 0.42, - 0.18, 0.1 );
    v = mix( v, sky, smoothstep( 0.05, 0.45, d.z ) );
    v = mix( v, 1.45, bar( d.y + 0.2 * d.x, - 0.2, 0.12, 0.05 ) * smoothstep( 0.2, 0.5, - d.z ) );
    return mix( v, 0.09, bar( d.y + 0.2 * d.x, 0.18, 0.34, 0.03 ) * smoothstep( 0.1, 0.4, - d.z ) );`,
  // The movement: pale and nearly even, brighter toward 12 and the crown, as in the maker's picture. In the studio its bridges read
  // 115 where the picture has 170, and the stripes on them turned black and white.
  movement: `
    return 0.52 + 0.3 * dot( d, vec3( 0.45, 0.65, - 0.2 ) ) + 0.22 * smoothstep( 0.2, 0.9, sin( 2.6 * d.x + 3.4 * d.y + 0.5 ) );`,
  // The crystal: one broad light, high on the left, with no edges. In the kit's studio a flat glass mirrors the square key lamp,
  // whose straight edge then lies across the dial and the hands from below. Kept weak: glass mirrors far more at a low angle, and at
  // 2.2 it washed the dial out in the bracelet view.
  glass: `
    return 0.05 + 0.85 * pow( max( 0.0, dot( d, normalize( vec3( - 0.42, 0.51, 0.6 ) ) ) ), 5.0 );`,
  // The case back's polished ring round the glass.
  back: `
    float v = 0.9 + 0.35 * dot( d, vec3( - 0.45, 0.6, - 0.3 ) );
    return v * ( 1.0 - 0.7 * smoothstep( 0.55, 0.8, 0.5 + 0.5 * sin( 4.0 * atan( d.y, d.x ) + 0.6 ) ) * smoothstep( 0.15, 0.4, length( d.xy ) ) );`,
};

function paint(pmrem, body) {
  const geo = new THREE.SphereGeometry(50, 48, 32), scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vDir; ${BAR}\nfloat room( vec3 d ) {${body}\n}\nvoid main() { gl_FragColor = vec4( vec3( 1.0, 0.998, 0.992 ) * max( 0.0, room( normalize( vDir ) ) ), 1.0 ); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const target = pmrem.fromScene(scene, 0, 0.1, 100, { size: 256 });
  geo.dispose(); mat.dispose();
  return target;
}

/** The rooms as environment maps, by name. The stage does not own them: call dispose() when the watch is freed. */
export function makeRooms(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer), made = {};
  for (const [name, body] of Object.entries(ROOMS)) made[name] = paint(pmrem, body);
  pmrem.dispose();
  const maps = {};
  for (const name of Object.keys(made)) maps[name] = made[name].texture;
  return { ...maps, dispose() { for (const t of Object.values(made)) t.dispose(); } };
}
