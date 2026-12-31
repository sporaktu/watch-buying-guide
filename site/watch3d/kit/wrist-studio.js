// The wrist view's plain room: a photographer's backdrop, floor into wall through one curve, so there is no corner and no horizon.
// Two tones, charcoal and stone. Nothing is modelled: what stands behind the arm is worked out for each pixel from where it looks
// (`plain`, one triangle over the picture, no blur and no pass of its own), and what the steel mirrors is a ring of soft boxes round the
// watch, drawn into the map as the other rooms are (wrist-room.js). In metres, with the watch at the origin: x to the wearer's right, y ahead, z up.
import * as THREE from '../vendor/three.module.js';
import { roomOf, v3, DUSK } from './wrist-room.js';
import { OPEN } from './wrist-light.js';

const FLOOR = -0.30;                              // the paper under the arm
/** The soft boxes: where each hangs, how wide and how tall it is (as tangents), and how bright by day and at dusk. The first is the key lamp. */
const BOXES = [
  { at: [-0.46, 0.42, 0.78], wide: 0.46, tall: 0.30, day: [3.7, 3.65, 3.5], dusk: [0.46, 0.32, 0.18] },      // the large one, over the left shoulder's far side
  { at: [0.86, -0.30, 0.42], wide: 0.15, tall: 0.62, day: [2.5, 2.55, 2.65], dusk: [0.10, 0.08, 0.06] },     // a tall strip on the right
  { at: [0.12, 0.95, 0.30], wide: 0.85, tall: 0.12, day: [1.7, 1.72, 1.75], dusk: [0.09, 0.065, 0.045] },    // a long low one ahead, for faces that lean away
  { at: [-0.55, -0.80, 0.22], wide: 0.40, tall: 0.34, day: [1.15, 1.13, 1.1], dusk: [0.07, 0.05, 0.035] },   // and a weak one behind
];
/** The least light anything gives in what the steel mirrors, above the watch and below it (docs/watch3d-wrist-view.md, "Dark rooms and steel"). */
const LEAST = [0.46, 0.36];
/** The paper: where the light pools on it, and out at the edges. */
const TONES = { charcoal: { pool: [0.072, 0.073, 0.078], edge: [0.0105, 0.0107, 0.0118], shade: 0.42 }, stone: { pool: [0.46, 0.435, 0.40], edge: [0.115, 0.108, 0.098], shade: 0.34 } };

/** The stage's three lamps here, and the evening, as the other rooms have them. */
export const LIGHT = {
  key: { dir: BOXES[0].at, share: 0.78, color: 0xfffaf2 },
  rim: { dir: BOXES[1].at, share: 0.55, color: 0xeef3ff },
  back: { dir: BOXES[3].at, share: 0.2, color: 0xfff4e6 },
};
export const EVENING = { env: DUSK, lamp: 0.04, color: 0xffd9b0, strength: 0.2, dir: BOXES[0].at, core: 0.8, halo: [0.24, 0.035, 0, 0] };

const f = (x) => x.toFixed(4);
const LIT = `
  uniform float dusk; uniform float gain; uniform float glare;
  vec3 lit( vec3 p, vec3 n ) {
    return mix( vec3( 0.80, 0.79, 0.78 ) * ( 0.72 + 0.28 * n.z ) + vec3( 0.55, 0.54, 0.52 ) * max( dot( n, ${v3(new THREE.Vector3(...BOXES[0].at).normalize().toArray())} ), 0.0 ),
      vec3( 0.066, 0.049, 0.033 ) * ( 0.8 + 0.2 * n.z ) + vec3( 0.10, 0.071, 0.043 ) * max( dot( n, ${v3(new THREE.Vector3(...BOXES[0].at).normalize().toArray())} ), 0.0 ), dusk );
  }`;
const box = ({ at, wide, tall, day, dusk }) => {
  const c = new THREE.Vector3(...at).normalize(), r = new THREE.Vector3(c.y, -c.x, 0).normalize(), u = new THREE.Vector3().crossVectors(r, c), V = (a) => v3(a.toArray());
  return `{ float k = dot( d, ${V(c)} ); if ( k > 0.05 ) { vec2 q = abs( vec2( dot( d, ${V(r)} ), dot( d, ${V(u)} ) ) / k ) - vec2( ${f(wide)}, ${f(tall)} );
            float in_ = smoothstep( 0.012, -0.012, max( q.x, q.y ) ); c = mix( c, mix( ${v3(day)}, ${v3(dusk)}, dusk ) * BOX * ( 1.0 - 0.22 * length( max( q + vec2( ${f(wide)}, ${f(tall)} ), 0.0 ) / vec2( ${f(wide)}, ${f(tall)} ) ) ), in_ ); } }`;
};
/** How much brighter than a wall the boxes are for metal, and how dark the set is round them: a photographer's boxes stand in a dark room.
 *  What lights the skin and the dial (the plain map) stays calm. */
const BRIGHT = 3.6, DIM = 0.46;
/** What the steel mirrors, all round: a pale wall, brighter on the left, that darkens to the floor's edge, and the boxes. */
const material = (state) => new THREE.ShaderMaterial({
  uniforms: state, side: THREE.BackSide, toneMapped: false,
  vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
  fragmentShader: `varying vec3 vP; uniform float dusk, gain, glare;
    #ifdef STEEL
    #define BOX ${f(BRIGHT)}
    #else
    #define BOX 1.0
    #endif
    void main() {
      vec3 d = normalize( vP ), c = vec3( mix( 0.53, 0.46, smoothstep( 0.30, 0.75, d.z ) ) - 0.10 * d.x );
      c = mix( c, vec3( ${f(LEAST[1])} ), smoothstep( 0.02, -0.34, d.z ) ); c = mix( c, vec3( 0.42, 0.415, 0.41 ), smoothstep( -0.55, -0.95, d.z ) );
      #ifdef STEEL
        c *= ${f(DIM)} * mix( 1.0, 0.45, smoothstep( -0.1, 0.8, d.x ) );      // and one side of it darker
      #else
      c = max( c, vec3( mix( ${f(LEAST[1])}, ${f(LEAST[0])}, smoothstep( -0.2, 0.1, d.z ) ) ) );
      #endif
      c = mix( c, c * vec3( 0.112, 0.080, 0.052 ), dusk );
      ${BOXES.map(box).join('\n')}
      gl_FragColor = vec4( c * gain, 6.0 );
    }`,
});

const APART_OPEN = 1.8;
/** Under any other light (wrist-light.js) the boxes are put away: the steel mirrors that sky or those lamps over the same paper, and the paper takes their light. */
const under = {
  LIT: `uniform float gain; ${OPEN} vec3 lit( vec3 p, vec3 n ) { return openOn( n ); }`,
  material: (state) => new THREE.ShaderMaterial({
    uniforms: state, side: THREE.BackSide, toneMapped: false,
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 vP; uniform float gain; ${OPEN} void main() {
      vec3 c = openAt( normalize( vP ) );
      #ifdef STEEL      // light and dark pulled apart for metal, as in the other rooms (forSteel in wrist-room.js), round what the sky and the ground come to; most of the sky's blue goes, or gold turns olive
        float l = max( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 ), middle = SEEN * dot( 0.42 * hor + 0.30 * zen + 0.12 * ground, vec3( 0.2126, 0.7152, 0.0722 ) );
        c = mix( c, vec3( l ), mix( 0.2, 0.75, smoothstep( 0.0, 0.25, ( c.b - c.r ) / l ) ) ) * clamp( pow( l / middle, ${f(APART_OPEN - 1)} ), 0.18, 1.7 );
      #endif
      gl_FragColor = vec4( c * gain, 6.0 );
    }`,
  }),
};

/** What the camera sees behind the arm: the paper where this pixel's line of sight meets it. How far out that is runs from 0 under the watch
 *  to 1 at the horizon and on up the wall without a break, which is the curve; the light lies on it as one pool. */
const paper = (state, { pool, edge, shade }) => new THREE.ShaderMaterial({
  uniforms: state, depthTest: false, depthWrite: false,
  vertexShader: `varying vec3 vWay; void main() { vec4 p = inverse( projectionMatrix ) * vec4( position.xy, 1.0, 1.0 ); vWay = transpose( mat3( viewMatrix ) ) * ( p.xyz / p.w ); gl_Position = vec4( position.xy, 1.0, 1.0 ); }`,
  fragmentShader: `varying vec3 vWay; uniform mat3 toRoom; uniform float dusk;
    #ifdef LIT
      ${OPEN} uniform vec3 sunOn;
    #endif
    void main() {
      vec3 d = normalize( toRoom * vWay ), o = toRoom * cameraPosition * 0.001; float open = 1.0;
      vec2 at = normalize( d.xy + 1e-5 ) * ( 1.0 + 0.8 * max( d.z, 0.0 ) );
      if ( d.z < -0.002 ) {
        vec2 p = o.xy + d.xy * ( ( o.z - ${f(FLOOR)} ) / - d.z ); at = p / ( length( p ) + 0.75 );
        // the one shade: soft and wide, under the arm
        vec2 along = normalize( ( toRoom * vec3( 1.0, 0.0, 0.0 ) ).xy ), q = p - vec2( 0.07, -0.06 ); float a = dot( q, along ), b = q.x * along.y - q.y * along.x;
        open -= ${f(shade)} * exp( - b * b / 0.011 ) * smoothstep( 0.30, 0.05, a );
      }
      vec2 q = ( at - vec2( -0.12, 0.30 ) ) * vec2( 1.0, 0.92 );
      vec3 c = mix( ${v3(edge)}, ${v3(pool)}, exp( - dot( q, q ) / 0.23 ) ) * open;
      #ifdef LIT
        c *= ( openOn( vec3( 0.0, 0.0, 1.0 ) ) + sunOn * max( sunWay.z, 0.12 ) ) * 1.15;
      #else
        c *= mix( vec3( 1.0 ), vec3( 0.30, 0.215, 0.14 ), dusk );
      #endif
      gl_FragColor = vec4( c, 1.0 );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 255.0;      // no steps in so slow a gradient
    }`,
});

/** The studio in one of its tones, as makeRoom() of wrist-room.js gives the beach home; plain: what to draw behind the arm in place of a room out of focus. */
export function makeStudio(tone = 'charcoal') {
  const room = roomOf(new THREE.BoxGeometry(12, 12, 12), material, LIT, 1, under, true), own = paper(room.state, TONES[tone]), { dispose, light } = room; let other = null;
  return Object.assign(room, { plain: own,
    light(l) { light.call(room, l); if (l && !other) { other = paper({ ...room.state, ...room.sky }, TONES[tone]); other.defines = { LIT: '' }; } room.plain = l ? other : own; },
    dispose() { dispose.call(room); own.dispose(); if (other) other.dispose(); } });
}
