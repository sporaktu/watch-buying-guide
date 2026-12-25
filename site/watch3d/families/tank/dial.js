// The dial: one flat plate under the case's frame. The print is painted once, white on black, as a mask (numerals.js has the shapes); the
// shader takes everything else from it: the ink's colour, the raised edge of the pad print and its gloss. So one picture serves all.
// The silvered ground is a matt surface that takes the room's light and the hands' shadows; its tone is worked out in screen colours from
// the maker's front picture, so it can neither bleach nor turn grey when the watch tips. The black lacquer mirrors the room instead.
// The guilloché and the brushing of the Louis Cartier dials are worked out in the shader from the place on the dial, so there is no picture
// to paint and none to run out of dots: each groove is bright when it lies square to the lamp and the eye, and the light walks round as the
// watch turns. Lines finer than the screen's dots fade into their mean tone.
import * as THREE from '../../vendor/three.module.js';
import { bevelPlate, merge, roundPoly } from '../../kit/geo.js';
import { widest } from './finish.js';
import { printFor, drawPrint, drawDate } from './numerals.js';

const f = (v) => v.toFixed(5);
// How each ground takes the light. day: what a white matt dial gives back by day, on which the tones are laid; raise: how far the print
// stands up (its slope at the edge) [R] WSTA0106-4 and 0107-3 show a grey light along its upper left edges, the SolarBeat macros none;
// flat: how much light the level face of the ink swallows; grain: how far the tone moves from grain to grain [R] 1.3 % in the front picture, 2.5 % in the macro, 0.03 mm across
export const LOOK = {
  silver: { raise: 0.05, gloss: 0.24, most: 0.3, grain: 0.05 },
  solar: { raise: 0.012, gloss: 0.3, most: 0.12, grain: 0.03 },
  black: { raise: 0.012, gloss: 0.07, most: 0.35, grain: 0, lacquer: true },
  grained: { raise: 0.03, gloss: 0.26, most: 0.25, grain: 0.055, spark: 0.22 },      // [R] WGTA0343-4: 3 % from grain to grain, with light specks
  flinque: { raise: 0.012, gloss: 0.3, most: 0.12, grain: 0.02 },
  gold: { raise: 0.012, gloss: 0.3, most: 0.1, grain: 0.03 },
  gray: { raise: 0.012, gloss: 0.3, most: 0.1, grain: 0.03 },
  ripples: { raise: 0.012, gloss: 0.3, most: 0.1, grain: 0.07 },
  stamped: { raise: 0.05, gloss: 0.22, most: 0.3, grain: 0.03, spark: 0.12 },        // [R] WGTA0346-3: the print stands up and shines like the silver one's
  satin: { raise: 0.05, gloss: 0.24, most: 0.3, grain: 0.04, flat: 0.016 },                       // the Américaine's [R] WSTA0083-3, WSTA0116-3, WGTA0296-2, WGTA0371-3
  sunray: { raise: 0.05, gloss: 0.24, most: 0.3, grain: 0.05, flat: 0.016 },
  eggshell: { raise: 0.012, gloss: 0.3, most: 0.08, grain: 0.11, spark: 0.16 },
  deco: { raise: 0.02, gloss: 0.4, most: 0.1, grain: 0.05 },
  disc: { raise: 0, gloss: 0.4, most: 0.05, grain: 0.3 }, wall: { raise: 0, gloss: 0.4, most: 0.05, grain: 0.05 },
};
// NOT IN DIMS: the waves of the hand-wound dials [R] WGTA0062-1 and WGTA0061-1 (60.5 and 64 px a mm), unrolled round the middle: twelve lobes, a
// cusp towards the hub every 30 degrees from 12 on, 0.434 mm deep at every radius, one ring every 0.2103 mm. margin: from the minute track's
// inner line to the edge of their field.
const WAVES = { lobes: 12, deep: 0.434, pitch: 0.2103, phase: 0.25, margin: 0.22 };
// NOT IN DIMS: the rays of WGTA0211 and WGTA0303 [R] their macros (65.3 px a mm): 40 sectors of 9 degrees, one of them centred on 12; the grooves of a sector
// all run along its first border, 0.0502 mm apart
const RAYS = { sector: 9, pitch: 0.0502 };
// NOT IN DIMS: the rings of WSTA0053 [R] its macro (67.9 px a mm), unrolled and fitted: twelve lobes with a cusp towards the hub every 30 degrees,
// a ring every 0.202 mm, each a steep wall on its inner side and a long slope outwards. High and lit: the first harmonics of the light across a
// ring, from what lies high or deep and from what leans towards the lamp or away; [cosine, sine]. hole: where they end round the hub.
const RIPPLES = { lobes: 12, deep: 0.1725, pitch: 0.202, margin: 0.1, hole: 1.33,
  high: [[0.081, -0.079], [0.046, 0.005], [-0.01, 0.028], [-0.012, -0.027]], lit: [[-0.088, -0.213], [0.099, 0.049], [-0.089, 0.016], [0.023, -0.026]] };
// NOT IN DIMS: the rays pressed into the whole dial of WGTA0346 [R] its macro (59.6 px a mm): 120 soft ridges from the middle, one of them at 12; their light
// across grows with the distance: 0.0043 of the tone a mm, the ridges themselves are 1.2 % lighter than the valleys
const STAMP = { rays: 120, lit: 0.0043, high: 0.012 };
const DAY = 1.59, DAY_CASE = 1.57;

/** Puts lines into three.js's own shader; a line it no longer has is an error, not a silent miss. */
function hook(m, key, { uniforms, vertex, head, swaps }) {
  const put = (src, [from, to]) => { if (!src.includes(from)) throw new Error(`the page's shader has no ${from}`); return src.replace(from, () => to); };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms); s.vertexShader = vertex.reduce(put, s.vertexShader); s.fragmentShader = [['void main() {', `${head}\nvoid main() {`], ...swaps].reduce(put, s.fragmentShader); };
  m.customProgramCacheKey = () => `tank dial ${key}`;
  return m;
}

const HEAD = `
varying vec3 vAt; varying vec3 vAcross; varying vec3 vUp;
uniform sampler2D uPrint; uniform vec3 uGround, uInk; uniform vec2 uSize; uniform float uDots;
const vec3 LIGHT = vec3( 0.2126, 0.7152, 0.0722 );
// the light that must leave a surface for the screen to show the colour c: the page's Neutral tone curve turned back
vec3 sent( vec3 c ) {
  float top = max( c.r, max( c.g, c.b ) );
  if ( top > 0.76 ) c *= ( 0.0576 / ( 1.0 - min( top, 0.97 ) ) + 0.52 ) / top;
  float low = min( c.r, min( c.g, c.b ) );
  return c + ( low < 0.04 ? sqrt( max( low, 0.0 ) / 6.25 ) - low : 0.04 );
}
float chance( ivec2 p ) {
  uvec2 v = uvec2( p ) * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v ^= v >> 16u;
  return float( v.x ) / 4294967296.0 - 0.5;
}
/** Grain \`wide\` mm across; finer than the screen's dots it fades. */
float grain( vec2 at, float wide, float dots ) {
  vec2 p = at / wide, i = floor( p ), t = smoothstep( 0.0, 1.0, p - i ); ivec2 n = ivec2( i );
  return mix( mix( chance( n ), chance( n + ivec2( 1, 0 ) ), t.x ), mix( chance( n + ivec2( 0, 1 ) ), chance( n + ivec2( 1, 1 ) ), t.x ), t.y ) * ( 1.0 - smoothstep( 0.6, 1.8, dots / wide ) );
}`;

// How a groove that runs along `along` (on the dial) lies to the light: 1 when it is square to the plane between lamp and eye, 0 when it points
// along it. [R] 0.164 is that plane's lean at which the darkest sectors of WGTA0211-1 are quite dark, seen from the front.
const GROOVE = `
vec2 vLean; vec3 vLamp;
float sheen( vec2 along ) {
  float q = dot( along, vLean ); q *= q / ( 0.164 + 0.55 * max( dot( vLean, vLean ) - 0.133, 0.0 ) );      // tipped far, the fan stays wide
  return q < 0.8 ? 1.0 - q : 0.2 * exp( 4.0 - 5.0 * q );
}
`;
// Each ground sets `tone` (the colour by day, light of 1), from `at` (mm from the middle), `dots` (mm a dot of the screen) and vLean.
const PATTERN = {
  rays: { head: `
uniform vec3 uLight, uShade;`, tone: `{
    float turn = degrees( atan( at.x, at.y ) ) / ${f(RAYS.sector)}, n = floor( turn + 0.5 ), far = length( at ), side = turn - n;
    // the light of this sector and, for a clean edge, of its neighbour
    float a = radians( ( n - 0.5 ) * ${f(RAYS.sector)} ), b = radians( ( n - 0.5 + sign( side ) ) * ${f(RAYS.sector)} ), edge = ( 0.5 - abs( side ) ) * radians( ${f(RAYS.sector)} ) * far;
    vec2 along = vec2( sin( a ), cos( a ) );
    float sheer = mix( sheen( along ), sheen( vec2( sin( b ), cos( b ) ) ), 0.5 - 0.5 * smoothstep( 0.0, 0.7, edge / dots ) );
    // the grooves one by one, where the screen can show them
    float across = dot( at, vec2( along.y, -along.x ) ), seen = 1.0 - smoothstep( 0.22, 0.45, dots / ${f(RAYS.pitch)} );
    sheer += seen * 0.17 * cos( across * PI2 / ${f(RAYS.pitch)} );
    // where they run out on a border a thin line stays, lighter than a dark sector and darker than a light one
    float wide = max( 0.014, 0.6 * dots ), line = ( 1.0 - smoothstep( 0.5 * wide, 1.5 * wide, edge ) ) * min( 0.014 / wide * 1.6, 1.0 ) * smoothstep( 0.8, 2.5, far );
    sheer = mix( sheer, 0.62, 0.55 * line );
    tone = mix( sqrt( uShade ), sqrt( uLight ), clamp( sheer, -0.12, 1.1 ) ); tone *= tone;
  }` },
  flinque: { head: `
uniform vec3 uLight; uniform vec2 uField;`, tone: `{
    float far = length( at ), turn = atan( at.x, at.y ); vec2 out_ = at / max( far, 1e-3 );
    // outside: brushed from the middle outwards
    float hair = grain( vec2( turn * 8.0, far * 0.012 ), 0.03, dots * 8.0 / max( far, 1.0 ) ) + 0.7 * grain( vec2( turn * 8.0 + 5.0, far * 0.03 ), 0.08, dots * 8.0 / max( far, 1.0 ) );
    vec3 brushed = uGround * ( mix( 0.84, 1.16, sheen( out_ ) ) + 0.2 * hair );
    // inside: the waves, height cos( 2 pi ring )
    float lobe = fract( turn * ${f(WAVES.lobes / (2 * Math.PI))} ) * 2.0 - 1.0, ring = ( far - ${f(WAVES.deep)} * ( 1.0 - lobe * lobe ) ) / ${f(WAVES.pitch)} - ${f(WAVES.phase)};
    vec2 climb = out_ + vec2( out_.y, -out_.x ) * ( ${f(WAVES.deep * 4 * WAVES.lobes / (2 * Math.PI))} * lobe / max( far, 0.5 ) );
    float steep = length( climb ), seen = 1.0 - smoothstep( 0.22, 0.46, dots * steep / ${f(WAVES.pitch)} );
    float lit = sin( ring * PI2 ) * dot( climb / steep, vLean ) / 0.365, high = cos( ring * PI2 );
    float relief = seen * ( 0.29 * lit + 0.15 * high - 0.09 * high * high );
    vec3 waves = uLight * exp( relief * mix( vec3( 1.0, 1.13, 1.24 ), vec3( 1.0 ), step( 0.0, relief ) ) );      // [R] their shade is warm
    // the field's edge: a low step whose wall leans outwards
    vec2 in_ = uField - abs( at ); float inside = min( in_.x, in_.y ), w = max( 0.03, dots );
    vec2 wall = in_.x < in_.y ? vec2( sign( at.x ), 0.0 ) : vec2( 0.0, sign( at.y ) );
    tone = mix( brushed, waves, smoothstep( -0.5 * dots, 0.5 * dots, inside ) );
    float step_ = ( 1.0 - smoothstep( 0.3 * w, 0.8 * w, abs( inside ) ) ) * 0.03 / w, lean = dot( wall, vLean ) / 0.365;
    tone *= exp( step_ * ( lean > 0.0 ? 0.25 : 0.75 ) * lean );
  }` },
};

const sum4 = (list, lay) => list.map(([c, s], i) => `seen4[ ${i} ] * ( ${f(c)} * cos( ${i + 1}.0 * ph ) + ${f(s)} * sin( ${i + 1}.0 * ph ) )`).join(' + ');
const FAN = `/** The light of a brushing that runs along \`along\` under a lamp of the maker's that stands at \`lamp\` over the page. */
float fan( vec2 along, vec3 lamp ) {
  vec3 h = normalize( normalize( vViewPosition ) + normalize( ( viewMatrix * vec4( lamp, 0.0 ) ).xyz ) ); vec2 lean = vec2( dot( h, vAcross ), dot( h, vUp ) );
  float q = dot( along, lean ); return exp( -4.5 * q * q / ( 0.164 + 0.55 * max( dot( lean, lean ) - 0.133, 0.0 ) ) );
}`;
PATTERN.ripples = { head: `
uniform vec3 uLight, uShade; uniform vec2 uField;
${FAN}`, tone: `{
    float far = length( at ), turn = atan( at.x, at.y ); vec2 out_ = at / max( far, 1e-3 );
    // outside: brushed from the middle outwards, under two lamps [R]: brightest at 1 and 7, less at 4 and 11, darkest at 3 and 9
    float hair = grain( vec2( turn * 10.0, far * 0.05 ), 0.03, dots * 10.0 / max( far, 1.0 ) ) + 0.3 * grain( vec2( turn * 10.0 + 5.0, far * 0.06 ), 0.07, dots * 10.0 / max( far, 1.0 ) );
    vec3 brushed = mix( uShade, uGround, fan( out_, vec3( -90.0, 68.0, 122.0 ) ) + 0.72 * fan( out_, vec3( 80.0, 80.0, 122.0 ) ) ) * ( 1.0 + 0.2 * hair );
    // inside: the rings
    float lobe = fract( turn * ${f(RIPPLES.lobes / (2 * Math.PI))} ) * 2.0 - 1.0, round_ = far - ${f(RIPPLES.deep)} * ( 1.0 - lobe * lobe ), ph = round_ * ${f(2 * Math.PI / RIPPLES.pitch)};
    vec2 climb = out_ + vec2( out_.y, -out_.x ) * ( ${f(RIPPLES.deep * 4 * RIPPLES.lobes / (2 * Math.PI))} * lobe / max( far, 0.5 ) );
    float steep = length( climb ), fine = dots * steep / ${f(RIPPLES.pitch)}, lean = dot( climb, vLean ) / steep / 0.365;
    vec4 seen4 = 1.0 - smoothstep( vec4( 0.22 ), vec4( 0.46 ), fine * vec4( 1.0, 2.0, 3.0, 4.0 ) );
    float relief = 2.7 * ( ${sum4(RIPPLES.high)} + lean * ( ${sum4(RIPPLES.lit)} ) );
    vec3 waves = uLight * exp( min( relief, 0.32 ) );
    waves *= mix( 0.5, 1.0, smoothstep( -0.03 - dots, 0.03, round_ - ${f(RIPPLES.hole)} ) );       // the hole round the hub
    vec2 in_ = uField - abs( at ); float inside = min( in_.x, in_.y ), w = max( 0.03, dots );
    vec2 wall = in_.x < in_.y ? vec2( sign( at.x ), 0.0 ) : vec2( 0.0, sign( at.y ) );
    tone = mix( brushed, waves, smoothstep( -0.5 * dots, 0.5 * dots, inside ) );
    float step_ = ( 1.0 - smoothstep( 0.3 * w, 0.8 * w, abs( inside ) ) ) * 0.03 / w, side = dot( wall, vLean ) / 0.365;
    tone *= exp( step_ * ( side > 0.0 ? 0.25 : 0.75 ) * side );
  }` };
PATTERN.stamped = { head: '', tone: `{
    float far = length( at ), ph = atan( at.x, at.y ) * ${f(STAMP.rays)}, seen = 1.0 - smoothstep( 0.25, 0.5, dots * ${f(STAMP.rays / (2 * Math.PI))} / max( far, 0.3 ) );
    vec2 across = vec2( at.y, -at.x ) / max( far, 1e-3 );
    tone = uGround * exp( 2.2 * seen * ( ${f(STAMP.high)} * cos( ph ) - ${f(STAMP.lit)} * min( far, 11.0 ) * sin( ph ) * dot( across, vLean ) / 0.365 ) );
  }` };
// The Américaine's: brushed from 12 to 6; brushed from the middle outwards; and the burgundy dial's three finishes, which a second picture deals out
const HAIRS = `
/** Fine hairs along y; and hairs from the middle outwards. */
float straight( vec2 at, float dots ) { return grain( vec2( at.x, at.y * 0.07 ), 0.022, dots ) + 0.7 * grain( vec2( at.x + 9.0, at.y * 0.1 ), 0.034, dots ) + 0.3 * grain( vec2( at.x + 5.0, at.y * 0.04 ), 0.06, dots ); }
float outwards( vec2 at, float dots ) {
  float far = length( at ), turn = atan( at.x, at.y ), wide = dots * 10.0 / max( far, 1.0 );
  return grain( vec2( turn * 10.0, far * 0.05 ), 0.03, wide ) + 0.5 * grain( vec2( turn * 10.0 + 5.0, far * 0.06 ), 0.07, wide );
}
/** The light of a sunray brushing: two lamps, one on either side, so that it is darkest at 3 and 9 [R]. */
float sunrays( vec2 at ) { vec2 along = at / max( length( at ), 1e-3 ); return min( fan( along, vec3( -100.0, 45.0, 122.0 ) ) + fan( along, vec3( 100.0, 25.0, 122.0 ) ), 1.0 ); }
`;
PATTERN.satin = { head: FAN + HAIRS, tone: `tone = uGround * ( 1.0 + 0.13 * straight( at, dots ) );` };
// The mini's sunray is lit from two lamps high on either side: bright near 40, 130, 230 and 320 degrees, dark at 12 and 6 and at 3 and 9 [R] WSTA0116-3, by angle
const CROSS = `
float crossed( vec2 at ) { vec2 along = at / max( length( at ), 1e-3 ); return min( pow( fan( along, vec3( -100.0, 84.0, 122.0 ) ), 1.4 ) + pow( fan( along, vec3( 100.0, 74.0, 122.0 ) ), 1.4 ), 1.0 ); }
`;
PATTERN.sunray = { head: `uniform vec3 uShade;${FAN}${HAIRS}${CROSS}`, tone: `tone = mix( uShade, uGround, crossed( at ) ) * ( 1.0 + 0.24 * outwards( at, dots ) );` };
PATTERN.deco = { head: `uniform vec3 uShade, uLight, uSatin; uniform sampler2D uFields;${FAN}${HAIRS}`, tone: `{
    float kind = textureGrad( uFields, spot, dx / uSize, dy / uSize ).r, satin = smoothstep( 0.6, 0.9, kind ), rays = 1.0 - smoothstep( 0.1, 0.4, kind );
    tone = mix( uGround, uSatin * ( 1.0 + 0.27 * straight( at, dots ) ), satin );
    tone = mix( tone, mix( uShade, uLight, sunrays( at ) ) * ( 1.0 + 0.36 * outwards( at, dots ) ), rays );
  }` };
// The date: its disc lies under the hole, whose edge throws a shadow on it; the four walls of the frame lean inwards and take the light by their lean
PATTERN.disc = { head: '\nuniform vec2 uField;', tone: `{
    vec3 l = vec3( dot( vLamp, vAcross ), dot( vLamp, vUp ), 0.0 ); l.z = max( sqrt( max( 1.0 - dot( l.xy, l.xy ), 0.0 ) ), 0.3 );
    vec2 in_ = uField - abs( at + l.xy / l.z * 0.2 );
    tone = uGround * mix( 0.42, 1.0, smoothstep( -0.09, 0.07, min( in_.x, in_.y ) ) );
  }` };
PATTERN.wall = { head: '', tone: `{
    vec3 n = normalize( cross( dFdx( vAt ), dFdy( vAt ) ) ); n *= sign( n.z ); float side = dot( n.xy, vLean );
    tone = uGround * exp( ( side < 0.0 ? 2.4 : 1.0 ) * side ) * ( 1.0 + 0.1 * grain( at * vec2( abs( n.x ) > abs( n.y ) ? 1.0 : 0.05, abs( n.x ) > abs( n.y ) ? 0.05 : 1.0 ), 0.02, dots ) );
  }` };

/** The plate's material. bent: the plate is not flat; more: the pattern's own uniforms. */
export function plateMaterial(print, dots, [w, h], face, look, field, { bent = false, more = {} } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  const cut = face.pattern && PATTERN[face.pattern], tones = { ...more }, plain = look.lacquer;
  if (face.light !== undefined) tones.uLight = { value: new THREE.Color(face.light) };
  if (face.shade !== undefined) tones.uShade = { value: new THREE.Color(face.shade) };
  if (face.satin !== undefined) tones.uSatin = { value: new THREE.Color(face.satin) };
  if (field) tones.uField = { value: new THREE.Vector2(...field) };
  m.userData.sparkle = { room: plain ? 'sharp' : 'soft', strength: 1 };       // the display case gives matt parts half its room; the dial takes all of it
  return hook(m, `${face.pattern || ''} ${bent} ${JSON.stringify(look)}`, {
    uniforms: { ...tones, uPrint: { value: print }, uGround: { value: new THREE.Color(face.ground) }, uInk: { value: new THREE.Color(face.ink) }, uSize: { value: new THREE.Vector2(w, h) }, uDots: { value: dots } },
    vertex: [['void main() {', 'varying vec3 vAt; varying vec3 vAcross; varying vec3 vUp;\nvoid main() {'], ['#include <begin_vertex>', `#include <begin_vertex>
  vAt = position; vAcross = normalize( ( modelViewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz ); vUp = normalize( ( modelViewMatrix * vec4( ${bent ? '0.0, normal.z + 1e-4, -normal.y' : '0.0, 1.0, 0.0'}, 0.0 ) ).xyz );`]],
    head: HEAD + (cut ? GROOVE + cut.head : ''),
    swaps: [
      ['#include <roughnessmap_fragment>', `
  vec2 at = vAt.xy, dx = dFdx( at ), dy = dFdy( at ), spot = at / uSize + 0.5;
  float dots = max( max( length( dx ), length( dy ) ), 1e-4 );
  float ink = textureGrad( uPrint, spot, 0.7 * dx / uSize, 0.7 * dy / uSize ).r;
  float roughnessFactor = ${plain ? f(look.gloss) : `mix( 1.0, ${f(look.gloss)}, ink )`};`],
      ['#include <normal_fragment_maps>', `
  { float blur = max( log2( 0.075 * uDots ), log2( dots * uDots ) ), e = 0.04;
    vec2 slope = vec2( textureLod( uPrint, spot + vec2( e, 0.0 ) / uSize, blur ).r - textureLod( uPrint, spot - vec2( e, 0.0 ) / uSize, blur ).r,
      textureLod( uPrint, spot + vec2( 0.0, e ) / uSize, blur ).r - textureLod( uPrint, spot - vec2( 0.0, e ) / uSize, blur ).r ) / ( 2.0 * e );
    normal = normalize( normal - ${f(look.raise)} * ink * ( vAcross * slope.x + vUp * slope.y ) ); }`],
      ['#include <opaque_fragment>', `{
  float day = ${f(DAY)}, dawn = 1.0, box = 0.0;
  #ifdef USE_ENVMAP
    box = step( envMapIntensity, 0.6 ); day = mix( day, ${f(DAY_CASE)}, box );      // the display case
    dawn = smoothstep( 0.05, 0.1, envMapIntensity );
  #endif
  float lit = min( dot( totalDiffuse, LIGHT ) / day, 1.03 ), gloss = dot( totalSpecular, LIGHT ) * mix( 1.0, 0.6, box );
  gloss *= gloss * gloss / ( gloss * gloss + ${f(look.flat ?? 0.0036)} ) / ( 1.0 + gloss / ${f(look.most)} );        // flat ink stays black, its lit edges shine
  float speck = ${look.grain ? `${f(look.grain)} * ( grain( at, 0.032, dots ) + 0.5 * grain( at + 7.3, 0.011, dots ) + 0.45 * grain( at + 3.1, 0.09, dots ) )` : '0.0'};
  lit = pow( lit, 1.35 );                       // [R] the hands' shadows are deeper than the page's lamps leave them
  ${look.spark ? `{ float s = max( grain( at + 11.7, 0.036, dots ) * 2.0, 0.0 ); speck += ${f(look.spark)} * s * s * s * s; }` : ''}
  vec3 tone = uGround;
  ${cut ? `{ vec3 eye = normalize( vViewPosition ), lamp = normalize( ( viewMatrix * vec4( -70.0, 89.0, 122.0, 0.0 ) ).xyz );      // the page's key lamp, kit/stage.js
  #if NUM_DIR_LIGHTS > 0
    lamp = directionalLights[ 0 ].direction;
  #endif
  vLamp = lamp; vec3 half_ = normalize( eye + lamp ); vLean = vec2( dot( half_, vAcross ), dot( half_, vUp ) ); }
  ${cut.tone}` : ''}
  vec3 ground = tone * lit * ( 1.0 + speck ), print = uInk * lit;
  ${plain ? 'ground += gloss * ( 1.0 - ink );' : 'print += gloss;'}
  outgoingLight = sent( mix( ground, print, ink ) );
}
#include <opaque_fragment>`],
    ],
  });
}

/** A flat plate from z0 to z1 with a hole; its edge is square, the case's frame hides it. */
function pierced(outline, hole, z0, z1) {
  const v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), P = [], tri = (...t) => t.forEach((p) => P.push(...p));
  const all = [...outline, ...hole];
  for (const t of THREE.ShapeUtils.triangulateShape(v(outline), [v(hole)])) {
    const [a, b, c] = t.map((i) => all[i]), up = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0, [p, q, s] = up ? [a, b, c] : [a, c, b];
    tri([...p, z1], [...q, z1], [...s, z1]); tri([...p, z0], [...s, z0], [...q, z0]);
  }
  const turn = outline.reduce((s, a, i) => { const b = outline[(i + 1) % outline.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0;
  outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length], [p, q] = turn ? [a, b] : [b, a]; tri([...p, z0], [...q, z0], [...q, z1]); tri([...p, z0], [...q, z1], [...p, z1]); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
/** Four walls from an upper rectangle [x, y half sizes] at z1 down to a lower one at z0, seen from above. */
function walls(upper, lower, z1, z0) {
  const P = [], at = ([x, y], z) => [[x, y, z], [-x, y, z], [-x, -y, z], [x, -y, z]], a = at(upper, z1), b = at(lower, z0);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; P.push(...a[i], ...a[j], ...b[j], ...a[i], ...b[j], ...b[i]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}

/** The hole for the date, its slanted frame and the disc under it; gives the tick that turns the disc at midnight. */
function buildDate(group, own, [x0, y0, w, h, W, H, high, pen], D, face, renderer) {
  const well = 0.24, under = 0.07,      // the disc lies clear of the case's floor, which is dialT + 0.05 under the dial
     z = D.dialTop, dots = 200, c = document.createElement('canvas'), sizes = [w + 0.3, h + 0.3]; c.width = Math.round(sizes[0] * dots); c.height = Math.round(sizes[1] * dots);
  const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.format = THREE.RedFormat; t.colorSpace = THREE.NoColorSpace; t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  const show = (day) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.setTransform(dots, 0, 0, -dots, c.width / 2, c.height / 2); x.strokeStyle = '#fff'; drawDate(x, day, high, pen); t.needsUpdate = true;
  };
  const part = (g, kind, tone, name) => { const m = plateMaterial(t, dots, sizes, { ground: tone, ink: face.ink, pattern: kind }, LOOK[kind], [w / 2, h / 2]), o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; own.push(g, m); o.position.set(x0, y0, 0); group.add(o); return m; };
  const disc = new THREE.PlaneGeometry(...sizes); disc.translate(0, 0, z - well - under); part(disc, 'disc', face.disc, 'date disc');
  part(merge([walls([W / 2, H / 2], [w / 2, h / 2], z, z - well), walls([w / 2, h / 2], [w / 2, h / 2], z - well, z - well - under)]), 'wall', face.frame, 'date frame');
  own.push(t);
  let day = 0; const tick = (now) => { const d = now.getDate(); if (d !== day) { day = d; show(d); } }; show(9);
  return tick;
}

/** A picture painted in white on black, millimetres from the middle, y up, as a texture of one channel. */
export function picture(w, h, high, renderer, paint) {
  const k = high / h, c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = high;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
  x.fillStyle = x.strokeStyle = '#fff'; paint(x);
  const t = new THREE.CanvasTexture(c); t.format = THREE.RedFormat; t.colorSpace = THREE.NoColorSpace; t.anisotropy = renderer ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 8;
  return t;
}

export default (size) => ({
  buildDial({ face, model, renderer }) {
    const D = size.of(model), kind = face(model), look = kind.mini && D.openX < 6 ? { ...kind, ground: kind.mini } : kind, group = new THREE.Group(), own = []; group.name = 'dial';

    // the print, white on black: only what the opening shows
    const w = 2 * D.openX, h = 2 * D.openY, high = widest(renderer), k = high / h, p = printFor(D, look.print);
    const print = picture(w, h, high, renderer, (x) => drawPrint(x, p)); own.push(print);

    const X = D.bezelX - 0.1, Y = D.bezelY - 0.1, r = Math.max(D.bezelR - 0.1, 0.1);
    const edge = roundPoly([[X, -Y], [X, Y], [-X, Y], [-X, -Y]], r, 8), date = p.set.date;
    const plate = date ? pierced(edge, [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => [date[0] + a * date[4] / 2, date[1] + b * date[5] / 2]), D.dialTop - 0.02, D.dialTop) : bevelPlate(edge, D.dialTop - D.dialT, D.dialTop, 0.03, { under: true });
    const margin = { flinque: WAVES.margin, ripples: RIPPLES.margin }[look.pattern], field = margin && p.set.track ? [2, 3].map((i) => p.set.track[i] * p.scale[i - 2] - margin) : null;
    const m = plateMaterial(print, k, [w, h], look, LOOK[look.finish], field); own.push(plate, m);
    const mesh = new THREE.Mesh(plate, m); mesh.name = 'dial plate'; mesh.receiveShadow = true; group.add(mesh);
    const tick = date && buildDate(group, own, date, D, look, renderer);
    return { group, ...(tick && { tick }), dispose() { for (const o of own) o.dispose(); } };
  },
});
