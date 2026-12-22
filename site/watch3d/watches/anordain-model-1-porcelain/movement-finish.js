// The finishes of the A1's movement, worked out for every pixel from the measured pattern (as kit/finishes.js does), so they
// hold at the closest view and fade to a plain satin before their lines get finer than a pixel. Each is a clone of a material
// of finish.js with relief added: colour and roughness stay that material's own, scaled by the pattern.
//   fanned(m, fan, rotor)   stripes of a fan (movement-parts.js): half of each ground by a cutter whose arcs leave the crisp edge
//                           along the stripe, half matt; a small step at the crisp edge. rotor: { value } its turn, for its shade
//   blasted(m, tone, depth) even matt pits
//   turned(m, ...)          fine rings round each part's own middle (attribute finCentre, kit/finishes.js centred())
//   plain(m, ...)           no pattern, for what only needs the shade
// All take `dim` (how much of its light a part keeps where it lies deep) and `rotor`.
import { ROTOR, ROTOR_FAN, HUB } from './movement-parts.js';

const f = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
const NOISE = /* glsl */`
float mvHash( float n ) { return fract( sin( n * 91.17 + 2.3 ) * 43758.5453 ); }
float mvHash2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
// grooves across x, 'per' mm apart: brightness about zero, and slope
vec2 mvLine( float x, float per, float px ) {
  float i = floor( x / per ), t = fract( x / per ), a = mvHash( i ), b = mvHash( i + 1.0 ), far = 1.0 - smoothstep( 0.25, 0.6, px / per );
  return vec2( mix( a, b, t * t * ( 3.0 - 2.0 * t ) ) - 0.5, ( b - a ) * 6.0 * t * ( 1.0 - t ) ) * far;
}
// pits: slope in x and y, and brightness
vec3 mvPits( vec2 p, float per, float px ) {
  vec2 i = floor( p / per ), t = fract( p / per ), s = t * t * ( 3.0 - 2.0 * t );
  float a = mvHash2( i ), b = mvHash2( i + vec2( 1.0, 0.0 ) ), c = mvHash2( i + vec2( 0.0, 1.0 ) ), d = mvHash2( i + vec2( 1.0 ) );
  return vec3( mix( b - a, d - c, s.y ), mix( c - a, d - b, s.x ), mix( mix( a, b, s.x ), mix( c, d, s.x ), s.y ) - 0.5 ) * ( 1.0 - smoothstep( 0.25, 0.7, px / per ) );
}`;

/** The shade the rotor throws on what lies under it, soft at its edges: it turns with the rotor. */
const SHADE = /* glsl */`
uniform float uRotor;
float mvShade( vec2 p ) {
  float r = length( p ), g = ${f(ROTOR_FAN.a)} * ( r - ${f(ROTOR_FAN.r0)} );
  float from = mod( degrees( atan( p.y, p.x ) - uRotor ) - g - ${f(ROTOR.gap0 - 9.6)} + 90.0, 360.0 ) - 90.0;
  float inside = radians( min( from, ${f(ROTOR.gaps * 12 + 7.2)} - from ) ) * r;
  return mix( 1.0, 0.6, smoothstep( -0.45, 0.45, inside ) ) * mix( 0.42, 1.0, smoothstep( ${f(HUB.land + 0.3)}, ${f(ROTOR.hub + 1)}, r ) );
}`;

/**
 * Adds a pattern to a clone of m: `body` sets mvGrad (slope), mvTone and mvRough from vMv (mm in the mesh's own plane) and mvPx.
 *   soft   how much light the ground scatters whatever it faces: matt metal is never a mirror, so its grain shows in a dark
 *          reflection too. It goes out with the room's light, as finish.js's lifted() does
 */
function pattern(m, name, body, { rotor: shade = null, own = false, dim = 1, soft = 0 } = {}) {
  const c = m.clone(), base = m.onBeforeCompile, key = m.customProgramCacheKey();
  c.onBeforeCompile = (s, r) => {
    base.call(c, s, r);                                                              // finish.js's lift of dark reflections, where it has one
    if (shade) s.uniforms.uRotor = shade;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vMv, vMvAt; varying vec3 vMvX, vMvY;${own ? ' attribute vec2 finCentre;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vMvAt = position.xy; vMv = position.xy${own ? ' - finCentre' : ''}; vMvX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vMvY = normalMatrix * vec3( 0.0, 1.0, 0.0 );`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vMv, vMvAt; varying vec3 vMvX, vMvY;\n${NOISE}${shade ? SHADE : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec2 mvGrad = vec2( 0.0 ); float mvTone = 1.0, mvRough = 1.0, mvPx = 0.7071 * length( fwidth( vMv ) );
        { ${body} }
        diffuseColor.rgb *= mvTone; roughnessFactor = clamp( roughnessFactor * mvRough, 0.05, 1.0 );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize( normal - ( normalize( vMvX ) * mvGrad.x + normalize( vMvY ) * mvGrad.y ) * faceDirection );`)
      .replace('#include <opaque_fragment>', `
        #ifdef USE_ENVMAP
        outgoingLight += diffuseColor.rgb * ${f(soft)} * smoothstep( 0.05, 0.1, envMapIntensity ) * mix( 0.6, 1.0, step( 0.6, envMapIntensity ) );
        #endif
        outgoingLight *= ${f(dim)}${shade ? ' * mvShade( vMvAt )' : ''};
        #include <opaque_fragment>`);
  };
  c.customProgramCacheKey = () => `${key} mv ${name}`;
  return c;
}

const PITS = /* glsl */`vec3 pit = mvPits( vMv, 0.015, mvPx ) + mvPits( mat2( 0.8, 0.6, -0.6, 0.8 ) * vMv + 7.0, 0.025, mvPx ) * 0.5;`;

export function fanned(m, fan, name, { sweep, depth = 0.09, ground = 1.18, matt = 1, ...more }) {
  // the band's half width in degrees: a constant, or the rotor's fins between their openings
  const half = fan === ROTOR_FAN ? '3.525 + 0.575 * exp( - ( r - 4.2 ) / 1.2 )' : f(fan.half(8));
  return pattern(m, name, /* glsl */`
    vec2 d = vMv - vec2( ${f(fan.at[0])}, ${f(fan.at[1])} );
    float r = max( length( d ), 0.05 ), q = r - ${f(fan.r0)};
    float bent = r * radians( ${f(fan.a)} + 2.0 * ${f(fan.b)} * q ), lean = inversesqrt( 1.0 + bent * bent );
    vec2 er = d / r, et = vec2( - er.y, er.x ), along = ( er + et * bent ) * lean, across = ( et - er * bent ) * lean * ${f(fan.hand)};
    float u = degrees( atan( d.y, d.x ) ) - ( ${f(fan.a)} + ${f(fan.b)} * q ) * q - ${f(fan.mid)};
    float k = floor( u / 12.0 + 0.5 ), w = radians( ${half} ) * r * lean, x = radians( u - 12.0 * k ) * r * lean * ${f(fan.hand)};
    float soft = max( mvPx, 0.006 ), on = smoothstep( - soft, soft, x + w ) * smoothstep( - soft, soft, w - x );
    // the cutter's arcs: circles that touch the crisp edge, x = w
    float R = ${f(sweep)} * w, e = clamp( R - ( w - x ), 0.0, R * 0.9999 ), s = sqrt( R * R - e * e );
    float v = r / lean + s + mvHash( mod( k, 30.0 ) ) * 9.0;
    vec2 g = mvLine( v, 0.034, mvPx ) + mvLine( v + 40.0, 0.017, mvPx ) * 0.5 + mvLine( v + 80.0, 0.12, mvPx ) * 0.25;
    vec2 cut = ( along * s - across * e ) / R;
    float step1 = smoothstep( w - 0.035 - soft, w - 0.02, x ) * smoothstep( w + soft, w, x );
    ${PITS}
    mvGrad = on * ( cut * g.y * ${f(depth)} - across * 0.04 ) + across * step1 * 0.45 + ( 1.0 - on ) * pit.xy * 0.06;
    mvTone = mix( ${f(matt)} * ( 1.0 + pit.z * 0.12 ), ${f(ground)} * ( 1.0 + g.x * 0.28 ), on );
    mvRough = mix( 1.35, 0.95, on );`, { soft: 0.78, ...more });
}
export const blasted = (m, name, { tone = 1, depth = 0.06, grain = 0.12, rough = 1.35, ...more } = {}) => pattern(m, name, /* glsl */`
    ${PITS}
    mvGrad = pit.xy * ${f(depth)}; mvTone = ${f(tone)} * ( 1.0 + pit.z * ${f(grain)} ); mvRough = ${f(rough)};`, { soft: 0.78, ...more });
export const turned = (m, name, { depth = 0.05, tone = 0.16, rough = 1.4, ...more } = {}) => pattern(m, name, /* glsl */`
    float r = max( length( vMv ), 1e-3 ); vec2 g = mvLine( r, 0.028, mvPx ) + mvLine( r + 50.0, 0.09, mvPx ) * 0.4;
    mvGrad = vMv / r * g.y * ${f(depth)} * smoothstep( 0.0, 0.1, r ); mvTone = 1.0 + g.x * ${f(tone)}; mvRough = ${f(rough)};`, { own: true, ...more });
/**
 * The bridges' grey for the movement: F.bridgeAO a little lighter and nearly without its blue. The stage's tone mapping takes
 * most of a dark colour's smallest channel away, so COL.bridge (0x4c4e53) came out navy; this one comes out at the maker's
 * neutral (62,64,69) to (118,121,127) in the display case's light.
 */
export const bridgeGrey = (m) => { const c = m.clone(); c.color.setHex(0x57585a); return c; };
export const plain = (m, name, more = {}) => pattern(m, name, '', more);
