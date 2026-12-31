// The wrist view out of doors: a gravel path through a lawn, with a border of flowers, a clipped hedge and trees at its edge, and open
// sky over it. It has no lamps and no day of its own: it stands under whichever light is chosen (wrist-light.js), so sun, cloud, the
// moon and lamps along the path all come from the same figures as what falls on the watch. Like the other rooms (wrist-room.js) it is
// one mesh and one shader, always out of focus. In metres, with the watch at the origin: x to the wearer's right, y ahead, z up.
import * as THREE from '../vendor/three.module.js';
import { rng } from './geo.js';
import { builder, roomOf, v3, VERTEX, NOISE } from './wrist-room.js';
import { OPEN, PLACE, METAL } from './wrist-light.js';

const GROUND = -1.14, HEDGE = 8.2, EDGE = 15;      // the ground; how far off the hedge is, and the wood behind it
/** The trees: where each stands, how high the middle of its crown is over the watch, and how wide that is. The near one on the left is out of the picture:
 *  its shade falls on the lawn in front of the wearer, and in the wearer's own view behind the watch. */
const TREES = [[-3.5, 3.5, 2.3, 1.45], [-5.4, 7.0, 2.2, 1.9], [-1.7, 9.6, 2.5, 1.7], [3.9, 9.2, 2.1, 1.9], [6.9, 6.2, 2.4, 1.9], [0.9, 11.8, 2.9, 1.9], [-9.5, 2.0, 2.6, 2.1], [-8.5, -5.5, 2.4, 2.2]];
const POSTS = [[-0.52, 2.35], [-0.02, 4.55], [1.02, 6.75]], POST = 0.62;      // the low lamps along the path, and how tall
const KIND = { ground: 1, leaf: 2, bark: 3, wood: 4, plain: 5, glow: 6, sky: 7, petal: 8 };

function buildMesh() {
  const { add, quad, box, turned, done } = builder(), rand = rng(47), G = GROUND;
  const P = [], N = [], I = [], flush = (colour, kind = KIND.leaf) => { if (P.length) add(P.splice(0), N.splice(0), I.splice(0), colour, kind); };
  const blade = (p, d, long, wide, lit) => {         // a leaf of two triangles from p along d
    const l = Math.hypot(...d) || 1, e = d.map((x) => x / l), s = Math.hypot(e[0], e[1]) || 1, a = [-e[1] / s, e[0] / s, 0], o = P.length, m = p.map((x, i) => x + e[i] * long * 0.45);
    P.push(p, m.map((x, i) => x + a[i] * wide), m.map((x, i) => x - a[i] * wide), p.map((x, i) => x + e[i] * long - (i === 2 ? long * 0.12 : 0))); N.push(lit, lit, lit, lit); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  };
  // leaves all over a mass, r wide and h high, in a few greens
  const mass = (x, y, z, r, h, count, long, green, kind = KIND.leaf, deep = r) => {
    for (let b = 0; b < 4; b++) {
      for (let i = 0; i < count / 4; i++) {
        const a = rand() * 2 * Math.PI, u = rand() * 1.8 - 0.8, q = Math.sqrt(Math.max(0, 1 - u * u)), k = 0.5 + 0.5 * Math.sqrt(rand()), n = [q * Math.cos(a), q * Math.sin(a), u];
        blade([x + n[0] * r * k, y + n[1] * deep * k, z + n[2] * h * k], [n[0] + rand() - 0.5, n[1] + rand() - 0.5, n[2] * 0.5 + rand() * 0.7 - 0.45], long * (0.7 + 0.6 * rand()), long * 0.24, [n[0] * 0.75, n[1] * 0.75, 0.25 + 0.7 * u]);
      }
      const t = 0.66 + 0.24 * b; flush(green.map((v, i) => v * t * (i || b < 3 ? 1 : 1.25)), kind);
    }
  };
  // ---- The sky all round, the ground, and a wood far off with a broken top (its shader cuts it)
  turned(0, 0, [[24, -2], [24, 16]], [1, 1, 1], KIND.sky, 32); quad([-24, -24, 15], [24, -24, 15], [24, 24, 15], [-24, 24, 15], [0, 0, -1], [1, 1, 1], KIND.sky);
  quad([-24, -24, G], [24, -24, G], [24, 24, G], [-24, 24, G], [0, 0, 1], [0.128, 0.186, 0.060], KIND.ground);
  turned(0, 0, [[EDGE, G], [EDGE, 2.6]], [0.050, 0.078, 0.034], KIND.wood, 64);

  // ---- The hedge, in two parts with the path between them, and what grows before it
  for (const [x0, x1] of [[-12, 1.05], [2.85, 12]]) {
    box(x0, x1, HEDGE, HEDGE + 0.8, G, 0.08, [0.040, 0.075, 0.028], KIND.leaf);
    for (let b = 0; b < 4; b++) {
      for (let i = 0; i < (x1 - x0) * 34; i++) { const top = rand() < 0.35; blade([x0 + rand() * (x1 - x0), HEDGE + (top ? rand() * 0.7 : -0.02), top ? 0.08 : G + 0.1 + rand() * 1.1], [rand() - 0.5, -0.5, rand() - 0.3], 0.13, 0.035, top ? [0, -0.2, 0.95] : [0, -0.85, 0.35]); }
      flush([0.055 + 0.018 * b, 0.105 + 0.030 * b, 0.036 + 0.008 * b]);
    }
  }
  const MID = [0.080, 0.155, 0.055], DEEP = [0.045, 0.092, 0.036], FRESH = [0.135, 0.225, 0.075];
  for (const [x, y, r, h, green] of [[-4.9, 6.6, 0.7, 0.55, MID], [-3.7, 7.1, 0.8, 0.7, DEEP], [-2.5, 6.9, 0.6, 0.5, FRESH], [-1.4, 7.2, 0.7, 0.6, MID], [-0.35, 7.3, 0.55, 0.42, DEEP], [3.5, 7.2, 0.6, 0.5, MID], [4.6, 7.0, 0.8, 0.65, DEEP], [5.9, 6.8, 0.7, 0.5, FRESH]]) mass(x, y, G + h * 0.55, r, h, 240, 0.13, green);
  for (const [x, y, r, colour] of [[-4.4, 6.0, 0.55, [0.80, 0.78, 0.74]], [-3.1, 6.25, 0.6, [0.62, 0.20, 0.32]], [-1.95, 6.3, 0.5, [0.34, 0.30, 0.66]], [-0.8, 6.55, 0.45, [0.80, 0.78, 0.70]], [3.3, 6.5, 0.4, [0.36, 0.30, 0.64]], [4.2, 6.3, 0.5, [0.78, 0.50, 0.14]], [5.3, 6.1, 0.55, [0.80, 0.78, 0.74]]]) {
    mass(x, y, G + 0.16, r, 0.24, 120, 0.11, FRESH); mass(x, y, G + 0.36, r * 0.95, 0.20, 130, 0.075, colour, KIND.petal);
  }

  // ---- The trees: a trunk, a few limbs, and a crown in clumps with sky between them
  for (const [x, y, z, r] of TREES) {
    turned(x, y, [[0.20, G], [0.13, G + 0.35], [0.10, z - r * 0.4], [0.05, z + r * 0.3]], [0.105, 0.080, 0.058], KIND.bark, 10);
    const fresh = rand(), green = [0.060 + 0.050 * fresh, 0.118 + 0.060 * fresh, 0.040 + 0.014 * fresh], n = 9;
    for (let i = 0; i < n; i++) { const a = i * 2.4 + rand(), q = i ? 0.62 * Math.sqrt((i + 0.4) / n) : 0, up = (i / n - 0.45) * -0.9; mass(x + Math.cos(a) * r * q * 1.15, y + Math.sin(a) * r * q, z + r * up, r * 0.46, r * 0.34, 150, 0.24, green); }
  }

  // ---- A bench at the lawn's edge, and the low lamps
  { const x = -2.15, y = 4.95, oak = [0.30, 0.225, 0.150], s = 0.78;
    for (const e of [-1, 1]) { box(x + e * s - 0.03, x + e * s + 0.03, y - 0.22, y - 0.16, G, G + 0.62, oak, KIND.bark); box(x + e * s - 0.03, x + e * s + 0.03, y + 0.18, y + 0.24, G, G + 0.88, oak, KIND.bark); box(x + e * s - 0.035, x + e * s + 0.035, y - 0.24, y + 0.2, G + 0.6, G + 0.64, oak, KIND.bark); }
    for (let i = 0; i < 4; i++) box(x - s, x + s, y - 0.2 + i * 0.1, y - 0.12 + i * 0.1, G + 0.41, G + 0.44, oak, KIND.bark);
    for (let i = 0; i < 4; i++) box(x - s, x + s, y + 0.19, y + 0.215, G + 0.5 + i * 0.1, G + 0.575 + i * 0.1, oak, KIND.bark); }
  for (const [x, y] of POSTS) {
    turned(x, y, [[0.045, G], [0.045, G + POST - 0.12]], [0.030, 0.031, 0.032], KIND.plain, 14); turned(x, y, [[0.040, G + POST - 0.12], [0.040, G + POST - 0.03]], [1, 1, 1], KIND.glow, 14); turned(x, y, [[0.060, G + POST - 0.03], [0.060, G + POST], [0, G + POST + 0.012]], [0.030, 0.031, 0.032], KIND.plain, 14);
  }
  return done();
}

const f = (x) => x.toFixed(4), is = (k) => `k == ${k.toFixed(1)}`;
const material = (state) => new THREE.ShaderMaterial({
  uniforms: state, side: THREE.DoubleSide, toneMapped: false, vertexShader: VERTEX,
  fragmentShader: `varying vec3 vP, vN, vC, vEye; varying float vK; uniform float gain, glare; ${OPEN} ${PLACE} ${METAL}
      ${NOISE}
      // the path runs ahead and bends away to the right: how far p is outside it
      float path( vec2 p ) { return abs( p.x - 0.62 - 0.018 * p.y * p.y ) - 0.62 - 0.04 * noise( p * 3.0 ); }
      // what the trees and whoever wears the watch leave of the sun at p
      float shade( vec3 p ) {
        float a = 1.0;
        ${TREES.map(([x, y, z, r]) => `{ vec3 l = ${v3([x, y, z])} - p; float m = dot( l, sunWay ); vec3 o = l - m * sunWay; float d = length( o ) / ${f(r)};
          if ( m > 0.0 && d < 1.3 ) { vec2 q = vec2( dot( o, normalize( vec3( sunWay.y, - sunWay.x, 0.0 ) ) ), o.z / max( length( sunWay.xy ), 0.2 ) ); a *= 1.0 - smoothstep( 1.18, 0.72, d + 0.35 * ( noise( q * 1.7 ) - 0.5 ) ) * ( 0.62 + 0.38 * smoothstep( 0.30, 0.58, noise( q * 5.5 + 3.0 ) ) ); } }`).join('\n        ')}
        vec3 A = vec3( 0.0, -0.34, ${f(GROUND)} ) - p, B = vec3( 0.0, -0.34, 0.52 ) - p;
        if ( dot( B, sunWay ) > 0.0 ) { A -= dot( A, sunWay ) * sunWay; B -= dot( B, sunWay ) * sunWay; vec3 w = B - A; float u = clamp( - dot( A, w ) / max( dot( w, w ), 1e-5 ), 0.0, 1.0 ); a *= smoothstep( 0.13, 0.27, length( A + u * w ) + 0.10 * step( 0.86, u ) ); }
        return a * held( p );
      }
      void main() {
        vec3 n = normalize( vN ), e = normalize( vEye - vP ), c = vC, d = normalize( vP ); float k = floor( vK + 0.5 ), far = length( vEye - vP );
        if ( dot( n, e ) < 0.0 && k != ${KIND.leaf.toFixed(1)} && k != ${KIND.petal.toFixed(1)} ) n = - n;
        bool map = glare > 1.0; vec3 o;
        if ( ${is(KIND.wood)} ) {      // cut to a line of tree tops
          float a = atan( vP.x, vP.y ), top = 0.35 + 1.5 * noise( vec2( a * 7.0, 1.0 ) ) + 0.45 * noise( vec2( a * 24.0, 2.0 ) ) + 0.12 * noise( vec2( a * 80.0, 3.0 ) ); if ( vP.z > top ) discard;
        }
        if ( ${is(KIND.sky)} ) {
          if ( map ) o = openAt( d );
          else {      // a picture of the sky is bluer than what is left of it for the steel, and has clouds in it
            vec3 w = - e; o = skyAt( w ); float l = dot( o, vec3( 0.2126, 0.7152, 0.0722 ) ); o = max( mix( vec3( l ), o, 1.9 ), 0.0 ) * 1.35;
            vec2 q = w.xy / ( max( w.z, 0.0 ) + 0.25 ) * 1.6; o = mix( o, max( vec3( l ), o ) * 1.45, 0.75 * smoothstep( 0.52, 0.78, 0.65 * noise( q ) + 0.35 * noise( q * 2.7 + 5.0 ) ) );
          }
        } else if ( ${is(KIND.glow)} ) o = vec3( 0.10 ) * openOn( n ) + lamps * vec3( 2.6, 1.75, 0.85 );
        else {
          float ao = 1.0, sunny = ( ${is(KIND.leaf)} || ${is(KIND.petal)} ) ? 1.0 : 0.0;
          if ( ${is(KIND.ground)} ) {
            float off_ = path( vP.xy ), px = clamp( fwidth( off_ ), 0.01, 0.2 ), g = noise( vP.xy * 46.0 ), m = noise( vP.xy * vec2( 5.0, 4.0 ) ) * 0.6 + 0.4 * noise( vP.xy * 17.0 );
            vec3 lawn = c * ( 0.72 + 0.56 * m ) * ( 0.80 + 0.40 * g ) * mix( 0.93, 1.07, smoothstep( -0.15, 0.15, sin( ( vP.x + 0.35 * vP.y ) * 5.2 ) ) );      // mown in stripes
            vec3 gravel = vec3( 0.335, 0.292, 0.235 ) * ( 0.62 + 0.76 * noise( vP.xy * 62.0 ) ) * ( 0.88 + 0.24 * noise( vP.xy * 3.0 ) );
            c = mix( gravel, lawn, smoothstep( - px, px, off_ ) ); c = mix( c, vec3( 0.20, 0.185, 0.165 ), smoothstep( 0.045 + px, 0.045, abs( off_ - 0.02 ) ) * 0.8 );      // a stone edge
            c = mix( c, vec3( 0.060, 0.044, 0.030 ), smoothstep( 5.75, 5.95, vP.y + 0.25 * noise( vP.xy * 1.3 ) ) * step( 0.15, off_ ) );      // the border's earth
            ${TREES.slice(0, 6).map(([x, y]) => `ao *= under( length( vP.xy - vec2( ${f(x)}, ${f(y)} ) ) - 0.15, 0.6 );`).join(' ')}
            ao *= under( off( vP.xy, vec4( -3.0, -1.3, 4.72, 5.2 ) ), 0.25 ); if ( vP.y > 0.0 ) ao *= mix( 0.55, 1.0, smoothstep( 0.0, 0.9, abs( ${f(HEDGE)} - vP.y ) + step( ${f(HEDGE)}, vP.y ) ) );
          } else if ( ${is(KIND.wood)} ) c *= 0.55 + 0.9 * noise( vec2( atan( vP.x, vP.y ) * 60.0, vP.z * 5.0 ) );
          else if ( ${is(KIND.bark)} ) c *= 0.72 + 0.55 * noise( vP.xy * 30.0 + vP.z * 4.0 );
          float to = dot( n, sunWay ), lit = max( to, 0.0 ), a = shade( vP + n * 0.03 );
          if ( sunny > 0.5 ) lit = 0.35 + 0.65 * lit;      // leaves let light through, and turn every way
          else if ( ${is(KIND.wood)} ) { lit = 0.30 + 0.5 * max( to, 0.0 ); a = 1.0; }
          vec3 l = openOn( n ) * ao * ( sunny > 0.5 ? mix( 0.45, 1.0, smoothstep( -0.9, 0.6, n.z ) ) : 1.0 );
          if ( src > 2.5 ) { vec3 q = 3.1 * sunWay / max( sunWay.z, 0.25 ) - vP; a *= 12.0 / ( 3.0 + dot( q, q ) ); }      // a lamp's light falls off
          l += sunOn * lit * a;
          // the sun on what stands further off, where the wearer is in the shade
          l += max( beyond - hor, 0.0 ) * smoothstep( 2.6, 4.4, vP.y + 0.35 * vP.x + 0.5 * noise( vP.xy * 1.3 ) ) * ( 0.4 + 0.6 * max( dot( n, vec3( 0.42, -0.42, 0.80 ) ), 0.0 ) ) * ( 0.72 + 0.4 * noise( vP.xy * 1.1 + 4.0 ) );
          if ( lamps > 0.0 ) { vec3 w; float d2; ${POSTS.map(([x, y]) => `w = ${v3([x, y, GROUND + POST - 0.07])} - vP; d2 = dot( w, w ) + 0.02; l += lamps * vec3( 0.34, 0.225, 0.11 ) * ( 0.25 + 0.75 * max( dot( n, w * inversesqrt( d2 ) ), 0.0 ) ) / d2;`).join(' ')} }
          o = c * l;
          if ( map ) o = mix( o, vec3( dot( o, vec3( 0.2126, 0.7152, 0.0722 ) ) ), 0.5 );      // calmer in colour for the watch
        }
        if ( map ) {
          if ( ! ( ${is(KIND.sky)} ) ) o = mix( o, ground * vec3( 0.32, 0.34, 0.38 ), wearer( d ) );
          #ifdef STEEL
            o = metal( o );
          #endif
        }
        gl_FragColor = vec4( o * gain, ${is(KIND.sky)} ? 20.0 : far );
      }`,
});

/** The garden, as makeRoom() of wrist-room.js gives the beach home. It is always under one of the lights, so it has one shader. */
export const makeGarden = () => Object.assign(roomOf(buildMesh(), material, `uniform float gain; ${OPEN} vec3 lit( vec3 p, vec3 n ) { return openOn( n ); }`, 2, { material, LIT: `uniform float gain; ${OPEN} vec3 lit( vec3 p, vec3 n ) { return openOn( n ); }` }, true), { fine: 4 });
