// The crown: a domed cup whose edge rises into four split prongs, and the pink rubellite cabochon they hold.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo } from '../../kit/geo.js';
import { D } from './dims.js';
import { lights, withLight } from './finish.js';

const { PI, cos, sin, min, max, sqrt } = Math, TAU = 2 * PI, C = D.crown;
const ease = (t) => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
const TURN = 27 * PI / 180;                               // how the crown happens to be turned  [R] side
// Here z is the crown's own axis, 0 at C.x0 inside the flank. NOT IN DIMS: the figures below, [E] from the side picture and two close-ups.
const STONE = { r: C.stoneR + 0.03, foot: 1.25, high: C.tip - C.x0 - 1.25 };                      // half an ellipsoid on this foot
const stoneAt = (z) => STONE.r * sqrt(max(0, 1 - ((z - STONE.foot) / STONE.high) ** 2));
const EDGE = { tip: C.x1 - C.x0 + 0.12, scoop: 1.28, round: 1.12, cleft: 1.55, wide: 0.36 };      // the cup's edge: at a tip, at the bottom of a scoop, its radius, the cleft's foot and half width
const MID = PI * 2.0 / C.prongs;                          // from a prong to the middle of a scoop, mm along the edge

/** The cup's outside. */
const cup = (z) => { const t = (z - 0.55) / 2.0; return z < 0.55 ? C.r - 0.16 * ((0.55 - z) / 0.55) ** 2 : C.r - 0.72 * t ** 2.1 / 1.12; };
const away = (a) => { const s = TAU / C.prongs, q = (((a - TURN) % s) + s) % s; return min(q, s - q) * 2.0; };                 // mm from the nearest prong's middle
/** Where the edge is: round scoops between the prongs, a pointed cleft in the middle of each. */
function edgeAt(u) {
  const x = MID - u, scoop = x < EDGE.round ? EDGE.scoop + EDGE.round - sqrt(EDGE.round ** 2 - x * x) : 9, cleft = EDGE.cleft + (EDGE.tip + 0.12 - EDGE.cleft) * (u / EDGE.wide) ** 0.85, k = 0.05;
  const low = (a, b) => { const h = min(1, max(0, 0.5 + (b - a) / (2 * k))); return b + (a - b) * h - k * h * (1 - h); };         // the smaller of the two, its corner rounded
  return low(low(scoop, cleft), EDGE.tip);
}
/** The V-shaped groove from the base to the cleft, wider and deeper towards it. */
const groove = (u, z) => { const w = 0.1 + 0.26 * min(1, max(0, z / 1.6)), q = u / w; return q >= 1 ? 0 : (0.06 + 0.26 * ease((z - 0.1) / 1.5)) * (1 - sqrt(q * q + 0.01) / 1.005); };

function cupGeo() {
  // up the outside, over a small round lip, and down the inside to behind the stone's edge; columns closer together at the prongs
  const PER = 80, cols = PER * C.prongs, S = TAU / C.prongs, angle = (j) => { const q = (j % PER) / PER, s = q < 0.5 ? 2 * q : 2 * (1 - q), t = 0.45 * s + 0.55 * s * s; return TURN + S * (Math.floor(j / PER) + (q < 0.5 ? t / 2 : 1 - t / 2)); };
  const UP = 26, LIP = 6, IN = 5, lip = 0.08;
  return gridGeo(3 + UP + LIP + IN, cols, (i, j, out) => {
    const a = angle(j), u = away(a), e = edgeAt(u); let r, z;
    if (i < 3) { r = [2.05, 2.2, 2.22][i]; z = [-0.5, -0.5, 0.02][i]; }                              // the stem behind it
    else if (i < 3 + UP) { const t = (i - 3) / (UP - 1); z = 0.05 + (e - lip - 0.05) * t; r = cup(z) - groove(u, z); }
    else {
      const z0 = e - lip, r0 = cup(z0) - groove(u, z0), inner = stoneAt(max(STONE.foot, e - 0.16)) - 0.1;
      if (i < 3 + UP + LIP) { const f = (i - 2 - UP) / LIP * PI / 2; r = r0 - lip * (1 - cos(f)); z = z0 + lip * sin(f); }
      else { const t = (i - 2 - UP - LIP) / IN; r = r0 - lip + (inner - r0 + lip) * t; z = e - 0.16 * t * t; }
    }
    out[0] = r * cos(a); out[1] = r * sin(a); out[2] = z;
  }, null, { closedJ: true, flip: true });
}

/** The stone, clear without transmission: the way of the light through it is worked out at every pixel. The line of sight is bent on entering
 *  and followed to where it leaves: on the metal seat, which is bright with one dark line across it, or through the dome. What
 *  it finds there is coloured by the length of its way. Its own mirror light comes on top, from the stage as ever. */
export function stoneMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.03, ior: 1.62 }), f = (v) => v.toFixed(3);
  m.userData.sparkle = { gem: false, room: 'soft', strength: 1 };            // seventy small lamps in one drop read as glitter: it gets their soft light, and two windows of its own
  m.onBeforeCompile = (s) => {
    s.vertexShader = `varying vec3 vStone; varying vec3 vEye;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvStone = position; vEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz;')}`;
    s.fragmentShader = `varying vec3 vStone; varying vec3 vEye;
      vec3 through( vec3 at, vec3 eye ) {
        vec3 size = vec3( ${f(STONE.r)}, ${f(STONE.r)}, ${f(STONE.high)} ), p = ( at - vec3( 0.0, 0.0, ${f(STONE.foot)} ) ) / size;
        vec3 n = normalize( p / size ), q = refract( normalize( at - eye ), n, 1.0 / 1.62 ), d = q / size;
        float way = max( 0.0, - 2.0 * dot( p, d ) / dot( d, d ) ); vec3 e = p + way * d; float light;
        if ( e.z < 0.0 && d.z < 0.0 ) { way = max( 0.0, - p.z / d.z ); e = p + way * d; light = mix( 0.8, 1.2, smoothstep( 0.1, 0.8, length( e.xy ) ) ) * ( 1.0 - 0.8 * exp( - 70.0 * e.y * e.y ) * ( 1.0 - smoothstep( 0.6, 0.95, abs( e.x ) ) ) ); }
        else light = mix( 0.82, 0.38, smoothstep( 0.0, 0.6, e.z ) );
        light *= mix( 0.7, 1.4, smoothstep( - 0.75, 0.75, - e.y ) );                              // the lamp is above: its light gathers on the far side
        vec3 c = 0.92 * light * exp( - way * vec3( 0.14, 0.82, 0.46 ) );
        return c + 0.2 * vec3( 0.9, 0.1, 0.2 ) * exp( - 7.0 * dot( e.xy - vec2( 0.12, - 0.3 ), e.xy - vec2( 0.12, - 0.3 ) ) );
      }
      ${s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
        // as bright as the room it stands in: full in the studio, less in the display case, nothing at night (finish.js does the same)
        { float plain = smoothstep( 0.45, 0.7, envMapIntensity ), lit = smoothstep( 0.04, 0.12, envMapIntensity );
          vec3 size = vec3( ${f(STONE.r)}, ${f(STONE.r)}, ${f(STONE.high)} ), n = normalize( ( vStone - vec3( 0.0, 0.0, ${f(STONE.foot)} ) ) / ( size * size ) ), r = reflect( normalize( vStone - vEye ), n );
          float window = smoothstep( 0.95, 0.965, dot( r, normalize( vec3( - 0.45, 0.75, 0.5 ) ) ) ) + 0.5 * smoothstep( 0.975, 0.985, dot( r, normalize( vec3( 0.6, - 0.1, 0.8 ) ) ) );
          outgoingLight += ( dayLeft < 1.0 ? dayLeft : lit ) * ( through( vStone, vEye ) * mix( 0.72, 1.0, plain ) + 0.6 * window * ( 1.0 - plain ) ); }
      #endif
      #include <opaque_fragment>`)}`; withLight(s);
  };
  m.customProgramCacheKey = () => 'serpenti cabochon 5';
  return lights(m);
}

function buildCrown({ model, trim }) {
  // the automatic versions (model.auto) have a fluted crown; until it is built they get this one
  const group = new THREE.Group(); group.name = 'crown';
  const a = new THREE.Mesh(cupGeo(), trim(model).metal); a.name = 'crown cup'; group.add(a);
  const N = 32, down = -0.2;                              // the stone goes on a little below its widest place, inside the cup
  const b = new THREE.Mesh(gridGeo(N + 1, 60, (i, j, out) => { const z = i === N ? 1 : sin(Math.asin(down) + (PI / 2 - Math.asin(down)) * i / N), r = STONE.r * sqrt(max(0, 1 - z * z)), t = TAU * j / 60; out[0] = r * cos(t); out[1] = r * sin(t); out[2] = STONE.foot + STONE.high * z; }, null, { closedJ: true, flip: true }), stoneMaterial());
  b.name = 'crown cabochon'; group.add(b);
  group.rotation.y = PI / 2; group.position.set(C.x0, C.y, C.z);
  return { group };
}
export default { buildCrown };
