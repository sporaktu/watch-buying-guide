// Movement finishing: the decoration a calibre shows through a sapphire back, as materials that answer the light,
// and the small finished parts every calibre is made of.
//
// A decorated surface is a field of fine grooves. What the eye reads as perlage or Geneva stripes is the way each
// patch of grooves smears the lamps across itself, and how that changes as the watch turns. So the finishes here
// are not pictures: each one works out, for every pixel, which way the grooves run (the anisotropy direction), how
// the surface leans (the normal) and how much the fine scratches show, and hands those to the physical shader.
// Nothing is tiled and nothing has a resolution, so the pattern holds up at the closest zoom, and it fades to a
// plain satin before its detail gets smaller than a pixel.
//
// A finished face lies in its mesh's XY plane, facing +Z, and the pattern is laid out in the mesh's own
// millimetres. Give the geometry UVs (the parts below carry x, y in mm).
//
//   const F = makeFinishes(M);
//   F.perlage({ pitch: 0.9 })                      overlapping ground spots, on plates
//   F.stripes({ width: 1.8, angle: 20 * DEG })     straight Geneva stripes, on bridges
//   F.circular({ width: 1.8, r0: 0.9 })            Geneva stripes struck as rings about a centre
//   F.grain(), F.sunburst(), F.brushed(), F.snail()  circular graining, sunray, straight graining, snailing
//   plate(outline, { holes, z0, z1, bevel })       a bridge: grained top, polished anglage
//   wheel(...), jewel(...), screw(...), hairspring(...), columnWheel(...)
//   beat(date), rotorSwing(...)                    the escapement's rhythm and a rotor that hangs
import * as THREE from '../vendor/three.module.js';
import { TAU, DEG, polyArea, insetPoly, merge } from './geo.js';
import { holdRotor } from './rotor.js';

// ------------------------------------------------------------------------------------------- the materials

const KIND = { perlage: 1, stripes: 2, circular: 3, grain: 4, sunburst: 5, brushed: 6, snail: 7 };

const VERT_PARS = /* glsl */`
varying vec2 vFinP;
varying vec3 vFinX;
varying vec3 vFinY;
#ifdef FIN_OWN_CENTRE
  attribute vec2 finCentre;
  varying vec2 vFinC;
#endif
`;
const VERT_MAIN = /* glsl */`
vFinP = position.xy;
vFinX = normalize( normalMatrix * vec3( 1.0, 0.0, 0.0 ) );
vFinY = normalize( normalMatrix * vec3( 0.0, 1.0, 0.0 ) );
#ifdef FIN_OWN_CENTRE
  vFinC = finCentre;
#endif
`;

const FRAG_PARS = /* glsl */`
uniform vec2 uFinC;     // the pattern's centre, mm
uniform vec4 uFinP;     // the pattern's measures, by kind
uniform vec3 uFinG;     // fine grooves: relief, tone; and the depth of engraving, mm
varying vec2 vFinP;
varying vec3 vFinX;
varying vec3 vFinY;
#ifdef FIN_OWN_CENTRE
  varying vec2 vFinC;
#endif

float finHash( float n ) { return fract( sin( n * 127.1 + 1.7 ) * 43758.5453 ); }
// smooth noise about zero, and its slope
vec2 finNoise( float x ) {
  float i = floor( x ), f = fract( x );
  float a = finHash( i ), b = finHash( i + 1.0 );
  return vec2( mix( a, b, f * f * ( 3.0 - 2.0 * f ) ) - 0.5, ( b - a ) * 6.0 * f * ( 1.0 - f ) );
}
// the same, closing on itself every n steps (for grooves counted round a circle); seed tells layers apart
vec2 finNoiseRound( float x, float n, float seed ) {
  float i = floor( x ), f = fract( x );
  float a = finHash( mod( i, n ) + seed ), b = finHash( mod( i + 1.0, n ) + seed );
  return vec2( mix( a, b, f * f * ( 3.0 - 2.0 * f ) ) - 0.5, ( b - a ) * 6.0 * f * ( 1.0 - f ) );
}
vec2 finNoiseRound( float x, float n ) { return finNoiseRound( x, n, 0.0 ); }
// Fine scratches across the coordinate x (mm), the finest 'per' apart, each layer dropped as a pixel outgrows it.
// Returns their brightness about zero and their slope.
vec2 finGrooves( float x, float per, float px ) {
  float f1 = 1.0 - smoothstep( 0.22, 0.55, px / per );
  float f2 = 1.0 - smoothstep( 0.22, 0.55, px / ( per * 3.1 ) );
  float f3 = 1.0 - smoothstep( 0.22, 0.55, px / ( per * 8.3 ) );
  vec2 a = finNoise( x / per ), b = finNoise( x / ( per * 3.1 ) + 31.0 ), c = finNoise( x / ( per * 8.3 ) + 57.0 );
  return vec2( a.x * f1 * 0.6 + b.x * f2 * 0.8 + c.x * f3, a.y * f1 + b.y * f2 * 0.7 + c.y * f3 * 0.5 );
}
// The same scratches along a path that closes on itself after len mm (a ring), so that they meet where the
// angle wraps round: each layer is given a whole number of scratches to the turn.
vec2 finGroovesRound( float x, float len, float per, float px ) {
  float f1 = 1.0 - smoothstep( 0.22, 0.55, px / per );
  float f2 = 1.0 - smoothstep( 0.22, 0.55, px / ( per * 3.1 ) );
  float f3 = 1.0 - smoothstep( 0.22, 0.55, px / ( per * 8.3 ) );
  float n1 = max( 1.0, floor( len / per + 0.5 ) ), n2 = max( 1.0, floor( len / ( per * 3.1 ) + 0.5 ) );
  float n3 = max( 1.0, floor( len / ( per * 8.3 ) + 0.5 ) );
  float t = fract( x / len );
  vec2 a = finNoiseRound( t * n1, n1 ), b = finNoiseRound( t * n2, n2, 31.0 ), c = finNoiseRound( t * n3, n3, 57.0 );
  return vec2( a.x * f1 * 0.6 + b.x * f2 * 0.8 + c.x * f3, a.y * f1 + b.y * f2 * 0.7 + c.y * f3 * 0.5 );
}

// One band of Geneva stripes. u counts bands across, v runs along (mm) and, for a ring, comes back to where it
// began after len mm (len 0: a straight band); a and b are the unit directions along and across. The cutter is a turning disc drawn down the band, so its scratches are arcs, and each band is a
// shallow trough.
void finBand( float u, float v, float len, vec2 a, vec2 b, float w, float px,
              out vec2 dir, out float ani, out vec2 grad, out float tone ) {
  float k = floor( u ), f = fract( u ) - 0.5;
  float rho = w * uFinP.w;
  float sn = clamp( f * w / rho, -0.96, 0.96 ), cs = sqrt( 1.0 - sn * sn );
  float far = 1.0 - smoothstep( 0.22, 0.6, px / w );
  dir = normalize( mix( b, b * cs - a * sn, far ) );
  vec2 across = a * cs + b * sn;
  float along = v - rho * cs + finHash( k ) * 7.0;
  vec2 g;
  if ( len > 0.0 ) g = finGroovesRound( along, len, w / 26.0, px );
  else g = finGrooves( along, w / 26.0, px );
  grad = ( b * ( 2.0 * f * uFinP.z ) + across * g.y * uFinG.x ) * far;
  tone = 1.0 + g.x * uFinG.y;
  // the ridge between two bands
  float edge = 1.0 - smoothstep( 0.0, max( 1.5 * px / w, 0.018 ), 0.5 - abs( f ) );
  tone *= 1.0 - 0.14 * edge * far;
  ani = 1.0;
}

// dir: the way the grooves run (unit, in the face's plane). ani: how strongly they stretch the light, 0..1.
// grad: the slope of the surface. tone: brightness of the metal.
void finishAt( vec2 p, float px, out vec2 dir, out float ani, out vec2 grad, out float tone ) {
  #ifdef FIN_OWN_CENTRE
    vec2 d = p - vFinC;
  #else
    vec2 d = p - uFinC;
  #endif
  float r = length( d );
  vec2 er = d / max( r, 1e-4 ), et = vec2( -er.y, er.x );
  dir = vec2( 1.0, 0.0 ); ani = 0.0; grad = vec2( 0.0 ); tone = 1.0;

  #if FIN_KIND == 1
    // perlage: spots ground one after another along rows, each overlapping the last, so the pixel belongs to
    // the latest spot that covers it
    float s = uFinP.x, R = uFinP.y;
    vec2 base = floor( d / s );
    float best = -1e9; vec2 centre = d;
    for ( int dj = -1; dj <= 1; dj ++ ) {
      for ( int di = -2; di <= 1; di ++ ) {
        vec2 ij = base + vec2( float( di ), float( dj ) );
        vec2 c = ( ij + vec2( 0.5 + uFinP.w * mod( ij.y, 2.0 ), 0.5 ) ) * s;
        float order = ij.y * 64.0 + ij.x;
        if ( distance( d, c ) < R && order > best ) { best = order; centre = c; }
      }
    }
    vec2 q = d - centre;
    float rr = length( q );
    vec2 qr = q / max( rr, 1e-4 );
    float far = 1.0 - smoothstep( 0.2, 0.55, px / R );
    dir = vec2( -qr.y, qr.x );
    ani = smoothstep( 0.04, 0.28, rr / R ) * far;
    vec2 g = finGrooves( rr + finHash( best ) * 3.0, R / 16.0, px );
    grad = qr * ( uFinP.z * rr / R + g.y * uFinG.x ) * far;
    tone = 1.0 + g.x * uFinG.y;
    tone *= 1.0 - 0.12 * far * smoothstep( R - max( 2.0 * px, 0.07 * R ), R, rr );

  #elif FIN_KIND == 2
    // straight Geneva stripes at an angle
    vec2 a = vec2( cos( uFinP.y ), sin( uFinP.y ) ), b = vec2( -a.y, a.x );
    finBand( dot( d, b ) / uFinP.x, dot( d, a ), 0.0, a, b, uFinP.x, px, dir, ani, grad, tone );

  #elif FIN_KIND == 3
    // Geneva stripes struck as rings about the centre
    float u = ( r - uFinP.y ) / uFinP.x;
    float mid = uFinP.y + ( floor( u ) + 0.5 ) * uFinP.x;
    finBand( u, atan( d.y, d.x ) * mid, 6.2831853 * mid, et, er, uFinP.x, px, dir, ani, grad, tone );

  #elif FIN_KIND == 4
    // circular graining: scratches run round the centre
    vec2 g = finGrooves( r, uFinP.x, px );
    dir = et; ani = smoothstep( 0.0, 3.0 * uFinP.x, r );
    grad = er * g.y * uFinG.x; tone = 1.0 + g.x * uFinG.y;

  #elif FIN_KIND == 5
    // sunray: scratches run out from the centre
    float n = uFinP.x;
    float x = ( atan( d.y, d.x ) / 6.2831853 + 0.5 ) * n;
    float cell = 6.2831853 * r / n;
    float f1 = 1.0 - smoothstep( 0.22, 0.55, px / cell ), f2 = 1.0 - smoothstep( 0.22, 0.55, px / ( cell * 4.0 ) );
    vec2 g1 = finNoiseRound( x, n ), g2 = finNoiseRound( x / 4.0, n / 4.0 );
    dir = er; ani = smoothstep( 0.0, 0.4, r );
    grad = et * ( g1.y * f1 + g2.y * f2 * 0.7 ) * uFinG.x;
    tone = 1.0 + ( g1.x * f1 * 0.7 + g2.x * f2 ) * uFinG.y;

  #elif FIN_KIND == 6
    // straight graining at an angle
    vec2 a = vec2( cos( uFinP.y ), sin( uFinP.y ) ), b = vec2( -a.y, a.x );
    vec2 g = finGrooves( dot( d, b ), uFinP.x, px );
    dir = a; ani = 1.0;
    grad = b * g.y * uFinG.x; tone = 1.0 + g.x * uFinG.y;

  #elif FIN_KIND == 7
    // snailing: spiral bands winding out from the centre
    float arms = uFinP.x, twist = uFinP.y;
    float ph = atan( d.y, d.x ) / 6.2831853 * arms + r * twist;
    float f = fract( ph ) - 0.5;
    vec2 gp = er * twist + et * ( arms / ( 6.2831853 * max( r, 0.05 ) ) );
    float bandW = 1.0 / max( length( gp ), 1e-3 );
    float far = 1.0 - smoothstep( 0.22, 0.6, px / bandW );
    vec2 gn = normalize( gp );
    dir = vec2( -gn.y, gn.x );
    vec2 g = finGrooves( r, bandW / 14.0, px );
    grad = ( gn * ( 2.0 * f * uFinP.z ) + er * g.y * uFinG.x ) * far;
    tone = ( 1.0 + g.x * uFinG.y ) * ( 1.0 - 0.1 * far * ( 1.0 - smoothstep( 0.0, max( 1.5 * px / bandW, 0.03 ), 0.5 - abs( f ) ) ) );
    ani = smoothstep( 0.0, 0.5, r );
  #endif
}
`;

// after the base colour is known: work the finish out once, and take engraving from the colour map
const FRAG_FINISH = /* glsl */`
vec2 finDir; float finAni; vec2 finGrad; float finTone;
float finPx = length( fwidth( vFinP ) ) * 0.7071;
finishAt( vFinP, finPx, finDir, finAni, finGrad, finTone );
// where there is no direction to speak of (the very centre of a grain, plate that no spot of perlage covers) the
// light is not stretched at all: a zero direction would otherwise be normalised into nonsense further down
if ( dot( finDir, finDir ) < 1e-6 ) { finDir = vec2( 1.0, 0.0 ); finAni = 0.0; }
float finInk = 0.0;
#if defined( USE_MAP ) && ! defined( FIN_TINT )
  // anything the map paints that is not white is engraved: cut below the grain and filled
  finInk = saturate( distance( sampledDiffuseColor.rgb, vec3( 1.0 ) ) * 3.0 );
  finAni *= 1.0 - finInk; finGrad *= 1.0 - finInk; finTone = mix( finTone, 1.0, finInk );
  roughnessFactor = mix( roughnessFactor, min( 1.0, roughnessFactor + 0.12 ), finInk );
#endif
diffuseColor.rgb *= finTone;
`;
const FRAG_NORMAL = /* glsl */`
{
  vec3 finX = normalize( vFinX ), finY = normalize( vFinY );
  normal = normalize( normal - ( finX * finGrad.x + finY * finGrad.y ) );
  #if defined( USE_MAP ) && ! defined( FIN_TINT )
    if ( uFinG.z > 0.0 ) {
      // the walls of the engraving, from how fast the ink comes on across the screen
      vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition );
      float hx = - dFdx( finInk ) * uFinG.z, hy = - dFdy( finInk ) * uFinG.z;
      vec3 r1 = cross( sy, normal ), r2 = cross( normal, sx );
      float det = dot( sx, r1 );
      normal = normalize( abs( det ) * normal - sign( det ) * ( hx * r1 + hy * r2 ) );
    }
  #endif
}
`;
const FRAG_ANISO = /* glsl */`
#ifdef USE_ANISOTROPY
{
  // the light is smeared across the grooves: they are the smooth direction
  vec3 along = normalize( vFinX ) * finDir.x + normalize( vFinY ) * finDir.y;
  along = normalize( along - normal * dot( along, normal ) );
  material.anisotropy = saturate( length( anisotropyVector ) * finAni );
  material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
  material.anisotropyB = along;
  material.anisotropyT = normalize( cross( along, normal ) );
}
#endif
`;

/**
 * A finish as a material. `kind` is one of perlage, stripes, circular, grain, sunburst, brushed, snail.
 *   color, roughness, anisotropy   the metal
 *   centre [x, y]                  where the pattern is centred, in the mesh's mm
 *   ownCentre                      take each part's centre from its `finCentre` attribute instead (see centred())
 *   measures [a, b, c, d]          the pattern's sizes, by kind (the makers in makeFinishes name them)
 *   relief, tone                   how much the fine scratches lean the surface and vary its brightness
 *   map, engrave                   a colour map whose non-white marks are engraving `engrave` mm deep
 *   glare                          how much of the lamps' own mirror image is kept (1 is all of it)
 *   tint                           the map only colours the metal and the finish runs on across it (a dark part
 *                                  with pale lettering, which engraving cannot be: ink is never lighter than metal)
 */
export function finishMaterial(kind, {
  color = 0xd9dadd, roughness = 0.26, anisotropy = 0.75, metalness = 1, centre = [0, 0], ownCentre = false,
  measures = [1, 1, 0, 0], relief = 0.05, tone = 0.1, map = null, engrave = 0.03, tint = false, envMapIntensity = 1, glare = 0.45,
} = {}) {
  if (!KIND[kind]) throw new Error(`finishes: no finish called ${kind}`);
  const m = new THREE.MeshPhysicalMaterial({ color, metalness, roughness, anisotropy, map, envMapIntensity });
  const uniforms = {
    uFinC: { value: new THREE.Vector2(centre[0], centre[1]) },
    uFinP: { value: new THREE.Vector4(...measures) },
    uFinG: { value: new THREE.Vector3(relief, tone, engrave) },
  };
  m.userData.finish = { kind, uniforms };
  m.defines = { ...m.defines, FIN_KIND: KIND[kind] };
  if (ownCentre) m.defines.FIN_OWN_CENTRE = '';
  if (tint) m.defines.FIN_TINT = '';
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_MAIN}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${FRAG_FINISH}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${FRAG_NORMAL}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${FRAG_ANISO}`)
      // The studio's lamps are single points of light. On a broad, flat, grained plate each one makes a glare
      // that fills the plate and bleaches the finish out; a real lamp has a size and the glare a soft edge.
      // So the lamps' own mirror image is turned down here and the room (the environment) left as it is.
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.directSpecular *= ${glare.toFixed(3)};`);
  };
  m.customProgramCacheKey = () => `finish-${kind}-${ownCentre ? 1 : 0}-${tint ? 1 : 0}-${glare.toFixed(3)}`;
  Object.assign(m.userData.finish, { hook: m.onBeforeCompile, key: m.customProgramCacheKey() });      // the pattern alone, for the real room (kit/real-room.js)
  return m;
}

// Colours of a movement's metals and stones.
export const CALIBRE = {
  rhodium: 0xd9dadd,     // rhodium-plated bridges and plates
  nickel: 0xcfcdc8,      // plain nickel silver, a touch warmer
  gilt: 0xe2bd76,        // gilt wheels and engraving
  brass: 0xcfa85e,       // raw brass wheels
  rose: 0xdba078,        // red gold chatons
  steel: 0xc9cbce,
  blued: 0x1d3fb4,       // heat-blued screws
  ruby: 0xc4123c,
  spring: 0x6f7f9c,      // the grey-blue of a balance spring
};

export function makeFinishes(M) {
  const F = { colors: CALIBRE };
  const opt = (o, measures, base) => ({ ...base, ...o, measures });

  /** Perlage: spots `pitch` apart, each `spot` in radius (they overlap), dished by `dish`; `stagger` shifts odd rows. */
  F.perlage = ({ pitch = 0.9, spot = pitch * 0.98, dish = 0.16, stagger = 0.5, ...o } = {}) =>
    finishMaterial('perlage', opt(o, [pitch, spot, dish, stagger], { roughness: 0.3, anisotropy: 0.85, relief: 0.07, tone: 0.16 }));
  /** Straight Geneva stripes `width` wide running along `angle` (radians from +X); `dish` is how hollow a band is. */
  F.stripes = ({ width = 1.8, angle = 0, dish = 0.1, arc = 0.62, ...o } = {}) =>
    finishMaterial('stripes', opt(o, [width, angle, dish, arc], { roughness: 0.24, anisotropy: 0.8, relief: 0.045, tone: 0.1 }));
  /** Geneva stripes as rings about the centre, the first starting at radius `r0`. */
  F.circular = ({ width = 1.8, r0 = 0, dish = 0.1, arc = 0.62, ...o } = {}) =>
    finishMaterial('circular', opt(o, [width, r0, dish, arc], { roughness: 0.24, anisotropy: 0.8, relief: 0.045, tone: 0.1 }));
  /** Circular graining: fine scratches round the centre, the finest `fine` mm apart. Wheels, screw heads, rims. */
  F.grain = ({ fine = 0.035, ...o } = {}) =>
    finishMaterial('grain', opt(o, [fine, 0, 0, 0], { roughness: 0.28, anisotropy: 0.85, relief: 0.06, tone: 0.14 }));
  /** Sunray: scratches out from the centre, `rays` of them round the circle. */
  F.sunburst = ({ rays = 900, ...o } = {}) =>
    finishMaterial('sunburst', opt(o, [rays, 0, 0, 0], { roughness: 0.26, anisotropy: 0.85, relief: 0.06, tone: 0.14 }));
  /** Straight graining along `angle`. Levers, springs, a rotor's satin. */
  F.brushed = ({ fine = 0.035, angle = 0, ...o } = {}) =>
    finishMaterial('brushed', opt(o, [fine, angle, 0, 0], { roughness: 0.3, anisotropy: 0.8, relief: 0.06, tone: 0.14 }));
  /** Snailing: `arms` spiral bands, turning by `twist` bands per mm of radius. Ratchet and barrel wheels. */
  F.snail = ({ arms = 14, twist = 0.35, dish = 0.1, ...o } = {}) =>
    finishMaterial('snail', opt(o, [arms, twist, dish, 0], { roughness: 0.24, anisotropy: 0.8, relief: 0.04, tone: 0.1 }));

  // plain metals and stones
  F.polished = M.polished;
  F.gold = new THREE.MeshPhysicalMaterial({ color: CALIBRE.gilt, metalness: 1, roughness: 0.09 });
  F.rose = new THREE.MeshPhysicalMaterial({ color: CALIBRE.rose, metalness: 1, roughness: 0.08 });
  F.blued = new THREE.MeshPhysicalMaterial({ color: CALIBRE.blued, metalness: 1, roughness: 0.1, clearcoat: 0.5, clearcoatRoughness: 0.08 });
  // A ruby is clear: most of what the eye gets from it is red light coming back out of the stone, not the room
  // mirrored on its dome. So it glows a little of its own accord and reflects the studio only weakly; left to
  // reflect in full, a polished red dome in a bright studio reads as silver.
  F.ruby = new THREE.MeshPhysicalMaterial({
    color: 0x9c0026, metalness: 0, roughness: 0.1, ior: 1.77, clearcoat: 0.35, clearcoatRoughness: 0.05,
    emissive: 0x6a041c, emissiveIntensity: 0.55, specularIntensity: 0.6, envMapIntensity: 0.45,
  });
  F.shadow = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, metalness: 0.3, roughness: 0.7 });
  return F;
}

// ------------------------------------------------------------------------------------------------ the parts

const geo = (p, n, u) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  return g;
};
const ccw = p => (polyArea(p) < 0 ? p.slice().reverse() : p);

/** Points on a circle, anticlockwise from angle a0 (radians), n of them, not closed. */
export function ringPts(r, n = 48, cx = 0, cy = 0, a0 = 0) {
  const out = [];
  for (let i = 0; i < n; i++) out.push([cx + r * Math.cos(a0 + TAU * i / n), cy + r * Math.sin(a0 + TAU * i / n)]);
  return out;
}

/** Give every vertex of a geometry the centre its finish is laid out from (for materials made with ownCentre). */
export function centred(g, at) {
  const n = g.attributes.position.count, a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { a[i * 2] = at[0]; a[i * 2 + 1] = at[1]; }
  g.setAttribute('finCentre', new THREE.BufferAttribute(a, 2));
  return g;
}

/**
 * A bridge, plate or wheel blank: the outline ([x, y] points) rises from z0 as a wall and turns over a polished,
 * slightly rounded bevel (the anglage) `bevel` wide to a flat top at z1. `holes` are openings and countersinks cut
 * right through, bevelled the same way by `holeBevel`. Returns the flat top and the edge apart, so the top takes a
 * finish and the edge a polish. Curved runs of edge are shaded smooth and corners stay sharp. UVs are (x, y) in mm.
 */
export function plate(outline, { holes = [], z0 = 0, z1 = 0.4, bevel = 0.06, holeBevel = bevel, steps = 2 } = {}) {
  // an outline that repeats its first point at the end is taken without it (the triangulation drops it, and the
  // indices would no longer agree); holes are turned the other way in copies, the caller's arrays left alone
  const open = l => (l.length > 3 && Math.hypot(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1]) < 1e-9 ? l.slice(0, -1) : l);
  const loops = [ccw(open(outline)), ...holes.map(h => ccw(open(h)).slice().reverse())];
  const bev = loops.map((_, i) => (i ? holeBevel : bevel));
  const tops = loops.map((l, i) => (bev[i] > 0 ? insetPoly(l, bev[i]) : l));
  const P = [], N = [], U = [];
  const flat = tops.flat();
  const faces = THREE.ShapeUtils.triangulateShape(
    tops[0].map(p => new THREE.Vector2(p[0], p[1])),
    tops.slice(1).map(l => l.map(p => new THREE.Vector2(p[0], p[1]))),
  );
  for (const [a, b, c] of faces) {
    const A = flat[a], B = flat[b], C = flat[c];
    const up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    for (const v of up ? [A, B, C] : [A, C, B]) { P.push(v[0], v[1], z1); N.push(0, 0, 1); U.push(v[0], v[1]); }
  }
  const EP = [], EN = [], EU = [];
  loops.forEach((loop, li) => {
    const n = loop.length, top = tops[li], b = Math.min(bev[li], z1 - z0);
    const out = loop.map((p, i) => {
      const q = loop[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    });
    // the normal an edge uses at one of its ends: shared with its neighbour unless the corner is sharp
    const at = (edge, other) => {
      const a = out[edge], o = out[(other + n) % n];
      if (a[0] * o[0] + a[1] * o[1] < 0.8) return a;
      const l = Math.hypot(a[0] + o[0], a[1] + o[1]);
      return [(a[0] + o[0]) / l, (a[1] + o[1]) / l];
    };
    // the profile from the foot of the wall to the top: [share of the way in, height, lean of the normal]
    const prof = [[0, z0, 0], [0, z1 - b, 0]];
    if (b > 0) {
      // the bevel bulges a little and its normal sweeps from 22 to 68 degrees, so it catches a line of light
      prof.push([0, z1 - b, 22 * DEG]);
      for (let s = 1; s <= steps; s++) {
        const t = s / steps, bulge = 0.12 * Math.sin(Math.PI * t);
        prof.push([t - bulge * 0.7, z1 - b + b * (t + bulge * 0.7), (22 + 46 * t) * DEG]);
      }
    }
    const put = (i, k, nn) => {
      const [t, z, lean] = prof[k];
      const x = loop[i][0] + (top[i][0] - loop[i][0]) * t, y = loop[i][1] + (top[i][1] - loop[i][1]) * t;
      EP.push(x, y, z); EN.push(nn[0] * Math.cos(lean), nn[1] * Math.cos(lean), Math.sin(lean)); EU.push(x, y);
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, na = at(i, i - 1), nb = at(i, i + 1);
      for (let k = 0; k + 1 < prof.length; k++) {
        if (prof[k][1] === prof[k + 1][1] && prof[k][0] === prof[k + 1][0]) continue;   // the turn onto the bevel
        put(i, k, na); put(j, k, nb); put(j, k + 1, nb);
        put(i, k, na); put(j, k + 1, nb); put(i, k + 1, na);
      }
    }
  });
  return { top: geo(P, N, U), edge: geo(EP, EN, EU) };
}

/** Lean the normals of a flat top outward from `at`, as a domed, polished head would: it then mirrors a spread of the room. */
export function domed(g, at = [0, 0], r = 1, lean = 0.3) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    if (n.getZ(i) < 0.99) continue;
    const x = (p.getX(i) - at[0]) / r * lean, y = (p.getY(i) - at[1]) / r * lean, l = Math.hypot(x, y, 1);
    n.setXYZ(i, x / l, y / l, 1 / l);
  }
  return g;
}

/**
 * The outline of a toothed wheel of tip radius r: `teeth` teeth `depth` tall. `club` gives the hooked teeth of
 * an escape wheel. Anticlockwise.
 */
export function gearOutline(r, teeth, depth, { club = false, phase = 0 } = {}) {
  const out = [], p = TAU / teeth, root = r - depth;
  const at = (rad, a) => out.push([rad * Math.cos(a), rad * Math.sin(a)]);
  for (let i = 0; i < teeth; i++) {
    const a = phase + i * p;
    if (club) {
      at(root, a); at(r * 0.985, a + p * 0.3); at(r, a + p * 0.42); at(r * 0.955, a + p * 0.5); at(root, a + p * 0.62);
    } else {
      at(root, a - p * 0.24); at(r, a - p * 0.1); at(r, a + p * 0.1); at(root, a + p * 0.24);
    }
  }
  return out;
}

/** The openings between the spokes of a wheel: `spokes` straight arms `spokeW` wide between radii r0 and r1. */
export function crossings(r0, r1, spokes, spokeW, { phase = 0, steps = 8 } = {}) {
  const holes = [];
  for (let s = 0; s < spokes; s++) {
    const a0 = phase + TAU * s / spokes, a1 = a0 + TAU / spokes;
    const d0 = Math.asin(Math.min(0.9, spokeW / 2 / r0)), d1 = Math.asin(Math.min(0.9, spokeW / 2 / r1));
    if (a1 - d0 <= a0 + d0) continue;
    const h = [];
    for (let i = 0; i <= steps; i++) { const a = a0 + d1 + (a1 - a0 - 2 * d1) * i / steps; h.push([r1 * Math.cos(a), r1 * Math.sin(a)]); }
    const inner = Math.max(2, Math.round(steps * r0 / r1));
    for (let i = inner; i >= 0; i--) { const a = a0 + d0 + (a1 - a0 - 2 * d0) * i / inner; h.push([r0 * Math.cos(a), r0 * Math.sin(a)]); }
    holes.push(h);
  }
  return holes;
}

/**
 * A wheel centred on the origin: toothed rim (teeth 0 for a smooth one, as a balance), spokes and hub.
 * Returns { top, edge } as plate() does; the top wants F.grain or F.sunburst.
 *   r, teeth, depth     tip radius, tooth count and height
 *   rim, hub            width of the rim below the teeth and radius of the hub
 *   spokes, spokeW      crossings (0 spokes leaves a solid disc)
 *   bore                radius of a hole through the middle
 */
export function wheel({
  r, teeth = 0, depth = 0.12, rim = r * 0.16, hub = r * 0.24, spokes = 5, spokeW = r * 0.12, bore = 0,
  z0 = 0, z1 = 0.15, bevel = 0.025, club = false, phase = 0, round = 64,
}) {
  const outline = teeth ? gearOutline(r, teeth, depth, { club, phase }) : ringPts(r, round);
  const holes = spokes ? crossings(hub, r - (teeth ? depth : 0) - rim, spokes, spokeW, { phase }) : [];
  if (bore) holes.push(ringPts(bore, 20));
  return plate(outline, { holes, z0, z1, bevel: teeth ? 0 : bevel, holeBevel: bevel });
}

// A profile of [radius, z] points given from the middle outward, turned round +Z with its faces looking up and out
// (LatheGeometry faces outward when the profile is walked upward, so the points go in backwards).
const latheZ = (pts, segs) => {
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])).reverse(), segs);
  g.rotateX(Math.PI / 2);
  return g;
};

/**
 * A jewel bearing, centred on `at` with its top at z: a ruby with a polished dome and an oil cup, the steel pivot
 * showing in the middle, and (if `chaton` is a width) a gold ring pressed round it. Returns { stone, pivot, chaton }.
 */
export function jewel(at, r, z, { chaton = 0, pivot = true, segs = 20 } = {}) {
  const move = g => g.translate(at[0], at[1], z);
  const stone = move(latheZ([
    [r * 0.16, -r * 0.34], [r * 0.2, -r * 0.3], [r * 0.5, -r * 0.03], [r * 0.62, 0], [r * 0.82, 0], [r * 0.95, -r * 0.07], [r, -r * 0.2], [r, -r * 0.5],
  ], segs));
  const out = { stone };
  if (pivot) out.pivot = move(latheZ([[0, -r * 0.2], [r * 0.1, -r * 0.22], [r * 0.17, -r * 0.3], [r * 0.17, -r * 0.5]], 10));
  if (chaton > 0) {
    const R = r + chaton;
    out.chaton = move(latheZ([
      [r * 0.98, -r * 0.3], [r * 1.0, -0.01], [r + chaton * 0.25, 0.03], [r + chaton * 0.6, 0.035], [R - chaton * 0.12, 0.012], [R, -0.04], [R, -r * 0.5],
    ], segs + 8));
  }
  return out;
}

/**
 * A slotted screw head of radius r centred on `at`, its top at z1 and its foot at z0, the slot lying at `deg`.
 * Returns { head, slot }: the head polished or blued, slightly domed so it mirrors more than one tone, and the
 * dark floor of the slot.
 */
export function screw(at, r, z0, z1, deg = 0, { slot = 0.17, bevel = Math.min(0.05, r * 0.12) } = {}) {
  const s = r * slot, a0 = Math.asin(s / r), n = 14, half = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI - 2 * a0) * i / n; half.push([r * Math.cos(a), r * Math.sin(a)]); }
  const place = g => { g.rotateZ(deg * DEG); g.translate(at[0], at[1], 0); return g; };
  const parts = [];
  for (const turn of [0, Math.PI]) {
    const h = plate(half, { z0, z1, bevel });
    const g = merge([domed(h.top, [0, 0], r, 0.28), h.edge]);
    g.rotateZ(turn);
    parts.push(g);
  }
  const floor = new THREE.CircleGeometry(r * 0.97, 20).toNonIndexed();
  floor.translate(0, 0, z1 - Math.min(0.14, r * 0.32, (z1 - z0) * 0.8));
  return { head: place(merge(parts)), slot: place(floor) };
}

/**
 * A column wheel centred on the origin: a ratchet of `pillars` x 3 teeth with the pillars standing on it and a
 * capped screw in the middle. Returns { top, edge } (grain the top, polish the edge) and { screwHead, screwSlot }.
 */
export function columnWheel({ r, pillars = 6, z0 = 0, base = 0.22, z1 = 0.75, phase = 0 }) {
  const tops = [], edges = [];
  const ratchet = plate(gearOutline(r, pillars * 3, r * 0.13, { club: true, phase }), { z0, z1: z0 + base, bevel: 0 });
  tops.push(ratchet.top); edges.push(ratchet.edge);
  const rin = r * 0.42, rout = r * 0.8, p = TAU / pillars;
  for (let i = 0; i < pillars; i++) {
    const a = phase + i * p, w0 = p * 0.2, w1 = p * 0.27, pts = [];
    for (let k = 0; k <= 4; k++) { const t = a - w1 + 2 * w1 * k / 4; pts.push([rout * Math.cos(t), rout * Math.sin(t)]); }
    for (let k = 3; k >= 0; k--) { const t = a - w0 + 2 * w0 * k / 3; pts.push([rin * Math.cos(t), rin * Math.sin(t)]); }
    const pil = plate(pts, { z0: z0 + base - 0.02, z1, bevel: 0.03 });
    tops.push(pil.top); edges.push(pil.edge);
  }
  const cap = plate(ringPts(rin * 0.92, 28), { z0: z0 + base - 0.02, z1: z1 + 0.04, bevel: 0.04 });
  edges.push(cap.edge);
  const s = screw([0, 0], rin * 0.6, z1, z1 + 0.14, phase / DEG + 35);
  tops.push(cap.top);
  return { top: merge(tops), edge: merge(edges), screwHead: s.head, screwSlot: s.slot };
}

/**
 * A balance spring: a flat spiral ribbon from radius r0 (the collet, which turns with the balance) out to r1 (the
 * stud, which is fixed). Returns a mesh; set `mesh.userData.wind(angle)` to the balance's angle each frame and the
 * coils wind and unwind between the two ends, breathing as a real spring does.
 */
export function hairspring({ r0 = 0.35, r1 = 2.2, turns = 12, width = 0.022, height = 0.11, z = 0, color = CALIBRE.spring, segs = 40 } = {}) {
  const n = Math.round(turns * segs), P = [], N = [], T = [];
  const section = [[-1, 0, -1, 0], [-1, 1, 0, 1], [1, 1, 0, 1], [1, 0, 1, 0]];   // [side, top, normal radial, normal up]
  const pt = (i, k) => {
    const t = i / n, a = TAU * turns * t, r = r0 + (r1 - r0) * t + section[k][0] * width / 2;
    return [r * Math.cos(a), r * Math.sin(a), z + section[k][1] * height, t, a];
  };
  const push = (i, k, nr, nz) => {
    const [x, y, zz, t, a] = pt(i, k);
    P.push(x, y, zz); N.push(nr * Math.cos(a), nr * Math.sin(a), nz); T.push(t);
  };
  for (let i = 0; i < n; i++) {
    // inner wall, top, outer wall
    for (const [k0, k1, nr, nz] of [[1, 0, -1, 0], [2, 1, 0, 1], [3, 2, 1, 0]]) {
      push(i, k0, nr, nz); push(i + 1, k0, nr, nz); push(i + 1, k1, nr, nz);
      push(i, k0, nr, nz); push(i + 1, k1, nr, nz); push(i, k1, nr, nz);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('finTurn', new THREE.Float32BufferAttribute(T, 1));
  const twist = { value: 0 };
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.22, side: THREE.DoubleSide });
  m.onBeforeCompile = shader => {
    shader.uniforms.uFinTwist = twist;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uFinTwist;\nattribute float finTurn;')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float finA = uFinTwist * ( 1.0 - finTurn );
        mat2 finR = mat2( cos( finA ), sin( finA ), - sin( finA ), cos( finA ) );
        objectNormal.xy = finR * objectNormal.xy;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xy = finR * transformed.xy;');
  };
  m.customProgramCacheKey = () => 'finish-hairspring';
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'hairspring';
  mesh.frustumCulled = false;
  mesh.userData.wind = angle => { twist.value = angle; };
  return mesh;
}

// ------------------------------------------------------------------------------------------------- the motion

/**
 * Where the escapement is at a moment: a balance swinging at `hz` (4 Hz is 28,800 beats an hour) and the escape
 * wheel it lets through one half-tooth a beat. Taken from the clock, so a frozen clock gives a still movement.
 * Returns { swing: -1..1, beats: whole beats since the epoch, step: 0..1 through the escape wheel's jump }.
 */
export function beat(date, hz = 4) {
  const ms = date.getTime(), period = 1000 / hz, half = period / 2;
  const phase = (((ms % period) + period) % period) / period;
  const beats = Math.floor(ms / half);
  const into = (((ms % half) + half) % half) / half;
  // the wheel is released as the balance passes the middle and is caught again a few milliseconds later
  const step = Math.min(1, into / 0.14);
  return { swing: Math.sin(TAU * phase), beats, step: step * step * (3 - 2 * step) };
}

/**
 * A rotor that hangs: a damped pendulum on the movement's axis, pulled toward whichever way is down on the screen.
 * `heavy` is the direction (radians, in the rotor's own frame) of its mass at rotation 0; `rest` is the rotation
 * it holds when the clock is frozen. Call swing.step(dt, camera, parent, frozen) and it returns the rotation.
 * `rotor` is the object that turns; with it the reader can hold the rotor still or take it off (`clear`, `bare`: see rotor.js).
 */
export function rotorSwing({ heavy = -Math.PI / 2, rest = 0, pull = 30, drag = 1.6, rotor = null, clear = null, bare = null } = {}) {
  const down = new THREE.Vector3(), q = new THREE.Quaternion();
  const state = { angle: rest, speed: 0 };
  const hold = rotor && holdRotor(rotor, { clear, bare, kick: (v) => { state.speed += v; } });
  return {
    state,
    step(dt, camera, parent, frozen) {
      if (hold && hold.held) { state.speed = 0; return (state.angle = hold.at(state.angle, dt)); }
      if (frozen || !camera) { state.angle = rest; state.speed = 0; return hold ? hold.at(rest) : rest; }
      // down on the screen, in the frame the rotor turns in
      down.set(0, -1, 0).applyQuaternion(camera.quaternion);
      parent.getWorldQuaternion(q).invert();
      down.applyQuaternion(q);
      const g = Math.hypot(down.x, down.y), want = Math.atan2(down.y, down.x);
      let left = Math.min(dt, 0.1);
      while (left > 1e-5) {
        const h = Math.min(left, 1 / 240);
        state.speed += (-pull * g * Math.sin(state.angle + heavy - want) - drag * state.speed) * h;
        state.angle += state.speed * h;
        left -= h;
      }
      return hold ? hold.at(state.angle) : state.angle;
    },
    kick(v) { state.speed += v; },
  };
}
