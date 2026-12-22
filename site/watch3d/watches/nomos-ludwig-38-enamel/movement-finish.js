// The finishes of the DUW 4001, worked out for every pixel from the measured pattern (as kit/finishes.js does), so they hold at the
// closest view and fade to a plain satin before their lines get finer than a pixel. Each is a clone of a material of finish.js with
// relief added; colour and roughness stay that material's own, scaled by the pattern.
//   ribbed      Glashuette ribbing: every rib is a shallow trough whose far side ends in a crisp edge, cut with long bowed scratches;
//               carries the gold-filled engraving
//   swirled     sunburst whose rays bend as they run outward (the ratchet wheel); straight ones with bend 0 (the crown wheel's ring)
//   brushed     straight grain; its direction is the vertex's own (attribute finCentre holds a unit vector)
//   turned      fine rings round each part's own middle (finCentre holds the middle)
//   spotted     perlage
//   blasted     even matt grain; struck, with MADE IN GERMANY in it
//   plain       no pattern
// `soft` is how much light the ground scatters whatever it faces: a cut or matt metal is never a perfect mirror, so its pattern shows
// in a dark reflection too. It goes with the strength of the room's light, as finish.js's lifted() does.
import * as THREE from '../../vendor/three.module.js';
import { mono, monoArc } from './lettering.js';
import { RIBS, WORDS, RUBIES, MADE } from './movement-parts.js';

const f = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));

// ---------------------------------------------------------------- the engraving: one map, 150 px a mm, holding three pieces of the movement
const PX = 150, SHEET = [2048, 1536], PIECE = {           // x0, y0, x1, y1 in mm; where its top left corner lies on the sheet
  words: { box: [-6.1, -9.3, 5.6, -4.6], at: [8, 8] }, rubies: { box: [-11.15, -0.35, -9.4, 4.6], at: [8, 740] }, made: { box: [9.95, 0.55, 11.5, 3.4], at: [300, 740] },
};
/** Red: the letters. Green: the same softened, whose slope is the wall of the groove. A line that cannot be drawn is left out and reported. */
export function engravingMap(report) {
  const [w, h] = SHEET, canvas = document.createElement('canvas'), x = canvas.getContext('2d', { willReadFrequently: true });
  canvas.width = w; canvas.height = h; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff';
  const on = ({ box, at }) => x.setTransform(PX, 0, 0, -PX, at[0] - box[0] * PX, at[1] + box[3] * PX);
  const line = (text, draw) => { x.save(); try { draw(); } catch (err) { report.warnings.push(`movement: "${text}" left plain (${err.message})`); } x.restore(); };
  on(PIECE.words);
  for (const [text, left, fit, y] of WORDS.list) line(text, () => { x.translate(left, y); mono(x, text, WORDS.cap, { weight: WORDS.weight, stretch: WORDS.stretch, fit, align: 'left' }); });
  on(PIECE.rubies);
  for (const [text, clock, span] of RUBIES.list) line(text, () => monoArc(x, text, RUBIES.r, clock, RUBIES.cap, { weight: RUBIES.weight, stretch: RUBIES.stretch, span, inward: true }));
  on(PIECE.made);
  for (const [text, at, fit] of MADE.list) line(text, () => { x.translate(at[0], at[1]); x.rotate(MADE.deg * Math.PI / 180); mono(x, text, MADE.cap, { weight: MADE.weight, fit }); });
  const src = x.getImageData(0, 0, w, h).data, n = w * h; let a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = src[i * 4];
  const R = 4, box = (from, to, len, lines, step, jump) => {          // a running mean along every line
    for (let l = 0; l < lines; l++) {
      let s = 0; const o = l * jump;
      for (let i = -R; i < len; i++) { if (i + R < len) s += from[o + (i + R) * step]; if (i - R - 1 >= 0) s -= from[o + (i - R - 1) * step]; if (i >= 0) to[o + i * step] = s / (2 * R + 1); }
    }
  };
  for (let k = 0; k < 2; k++) { box(a, b, w, h, 1, w); box(b, a, h, w, w, 1); }
  const out = new Uint8Array(n * 2);
  for (let i = 0; i < n; i++) { out[i * 2] = src[i * 4]; out[i * 2 + 1] = a[i]; }
  const map = new THREE.DataTexture(out, w, h, THREE.RGFormat, THREE.UnsignedByteType);
  map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true;
  return map;
}
const piece = ({ box, at }) => `if ( p.x > ${f(box[0])} && p.x < ${f(box[2])} && p.y > ${f(box[1])} && p.y < ${f(box[3])} ) at = ( vec2( ${f(at[0])}, ${f(at[1])} ) + vec2( p.x - ${f(box[0])}, ${f(box[3])} - p.y ) * ${f(PX)} ) / size;`;
const CUT = (pieces) => /* glsl */`
uniform sampler2D uCut;
// the letters at p: how much of the pixel they cover, how deep the groove is there, and its slope
vec4 nvCut( vec2 p, vec2 dx, vec2 dy ) {
  const vec2 size = vec2( ${f(SHEET[0])}, ${f(SHEET[1])} ); vec2 at = vec2( -1.0 );
  ${pieces.map(piece).join('\n  ')}
  if ( at.x < 0.0 ) return vec4( 0.0 );
  vec2 k = vec2( ${f(PX)}, ${f(-PX)} ) / size, gx = dx * k, gy = dy * k, e = 1.5 / size;
  vec2 c = textureGrad( uCut, at, gx, gy ).rg;
  float sx = textureGrad( uCut, at + vec2( e.x, 0.0 ), gx, gy ).g - textureGrad( uCut, at - vec2( e.x, 0.0 ), gx, gy ).g;
  float sy = textureGrad( uCut, at + vec2( 0.0, e.y ), gx, gy ).g - textureGrad( uCut, at - vec2( 0.0, e.y ), gx, gy ).g;
  return vec4( c, vec2( sx, - sy ) * ${f(PX / 3)} );
}`;

const NOISE = /* glsl */`
float nvHash( float n ) { return fract( sin( n * 91.17 + 2.3 ) * 43758.5453 ); }
float nvHash2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
// grooves across x, 'per' mm apart: brightness about zero, and slope
vec2 nvLine( float x, float per, float px ) {
  float i = floor( x / per ), t = fract( x / per ), a = nvHash( i ), b = nvHash( i + 1.0 ), far = 1.0 - smoothstep( 0.25, 0.6, px / per );
  return vec2( mix( a, b, t * t * ( 3.0 - 2.0 * t ) ) - 0.5, ( b - a ) * 6.0 * t * ( 1.0 - t ) ) * far;
}
// scratches that begin and end: across x and about 'len' long in y. per is their distance, near what that is on the metal here
vec2 nvScratch( float x, float y, float per, float len, float near, float px ) {
  vec2 q = vec2( x / per, y / len ), i = floor( q ), t = fract( q ), s = t * t * ( 3.0 - 2.0 * t );
  float a = nvHash2( i ), b = nvHash2( i + vec2( 1.0, 0.0 ) ), c = nvHash2( i + vec2( 0.0, 1.0 ) ), d = nvHash2( i + vec2( 1.0 ) ), far = 1.0 - smoothstep( 0.25, 0.6, px / near );
  return vec2( mix( mix( a, b, s.x ), mix( c, d, s.x ), s.y ) - 0.5, mix( b - a, d - c, s.y ) * 6.0 * t.x * ( 1.0 - t.x ) ) * far;
}
// rays: x counts them round the circle, n to the turn
vec2 nvRay( float x, float n, float seed, float cell, float px ) {
  float i = floor( x ), t = fract( x ), a = nvHash( mod( i, n ) + seed ), b = nvHash( mod( i + 1.0, n ) + seed ), far = 1.0 - smoothstep( 0.25, 0.6, px / cell );
  return vec2( mix( a, b, t * t * ( 3.0 - 2.0 * t ) ) - 0.5, ( b - a ) * 6.0 * t * ( 1.0 - t ) ) * far;
}
// matt grain: slope in x and y, and brightness
vec3 nvPits( vec2 p, float per, float px ) {
  vec2 i = floor( p / per ), t = fract( p / per ), s = t * t * ( 3.0 - 2.0 * t );
  float a = nvHash2( i ), b = nvHash2( i + vec2( 1.0, 0.0 ) ), c = nvHash2( i + vec2( 0.0, 1.0 ) ), d = nvHash2( i + vec2( 1.0 ) );
  return vec3( mix( b - a, d - c, s.y ), mix( c - a, d - b, s.x ), mix( mix( a, b, s.x ), mix( c, d, s.x ), s.y ) - 0.5 ) * ( 1.0 - smoothstep( 0.25, 0.7, px / per ) );
}`;

/**
 * Adds a pattern to a clone of m. `body` may set nvGrad (slope), nvTone, nvRough, and nvDir with nvAni (the way the scratches run and
 * how strongly they stretch the light) from vNv (mm in the movement's plane), vNvC (attribute finCentre) and nvPx (a pixel, mm).
 *   box                         the share of `soft` kept in the display case, whose room is the darker one: over 1 makes up for that, as the maker's pictures have the metal bright
 *   pale                        how far that scattered light is the lamps' white rather than the metal's own colour
 *   cut { map, pieces, fill }   engraving: letters filled with the colour `fill`, or bare and a little darker without it
 */
function pattern(m, name, body, { soft = 0.3, box = 1.1, pale = 0, ani = 0, cut = null } = {}) {
  const c = m.clone(), base = m.onBeforeCompile, key = m.customProgramCacheKey();
  c.vertexColors = true; c.anisotropy = ani;
  c.onBeforeCompile = (s, r) => {
    base.call(c, s, r);                                                              // finish.js's lift of dark reflections, where it has one
    if (cut) s.uniforms.uCut = { value: cut.map };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 finCentre; varying vec2 vNv, vNvC; varying vec3 vNvX, vNvY;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vNv = position.xy; vNvC = finCentre; vNvX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vNvY = normalMatrix * vec3( 0.0, 1.0, 0.0 );`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vNv, vNvC; varying vec3 vNvX, vNvY;\n${NOISE}${cut ? CUT(cut.pieces) : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec2 nvGrad = vec2( 0.0 ), nvDir = vec2( 1.0, 0.0 ); float nvTone = 1.0, nvRough = 1.0, nvAni = 0.0, nvPx = 0.7071 * length( fwidth( vNv ) );
        { ${body} }
        ${cut ? `vec4 nvInk = nvCut( vNv, dFdx( vNv ), dFdy( vNv ) );
        nvGrad = mix( nvGrad, - nvInk.zw * ${f(cut.depth)}, nvInk.r ); nvAni *= 1.0 - nvInk.r; nvTone = mix( nvTone, 1.0, nvInk.r );
        ${cut.fill ? `diffuseColor.rgb = mix( diffuseColor.rgb, vec3( ${cut.fill.map(f).join(', ')} ) * mix( 0.5, 1.12, smoothstep( 0.4, 0.72, nvInk.g ) ), nvInk.r );` : 'nvTone *= 1.0 - 0.55 * nvInk.r;'}` : ''}
        diffuseColor.rgb *= nvTone; roughnessFactor = clamp( roughnessFactor * nvRough, 0.05, 1.0 );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize( normal - ( normalize( vNvX ) * nvGrad.x + normalize( vNvY ) * nvGrad.y ) * faceDirection );`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_ANISOTROPY
        { vec3 along = normalize( vNvX ) * nvDir.x + normalize( vNvY ) * nvDir.y; along = normalize( along - normal * dot( along, normal ) );
          material.anisotropy = saturate( length( anisotropyVector ) * nvAni ); material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
          material.anisotropyB = along; material.anisotropyT = normalize( cross( along, normal ) ); }
        #endif`)
      .replace('#include <opaque_fragment>', `
        #ifdef USE_ENVMAP
        outgoingLight += mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), ${f(pale)} ) * ${f(soft)} * smoothstep( 0.05, 0.1, envMapIntensity ) * mix( ${f(box)}, 1.0, step( 0.6, envMapIntensity ) );
        #endif
        #include <opaque_fragment>`);
  };
  c.customProgramCacheKey = () => `${key} duw ${name}`;
  return c;
}

const PITS = /* glsl */`vec3 pit = nvPits( vNv, 0.016, nvPx ) + nvPits( mat2( 0.8, 0.6, -0.6, 0.8 ) * vNv + 7.0, 0.027, nvPx ) * 0.6;`;

/** The bridges. dish: how steep a rib's sides are; tone: how much darker the metal scatters under the crisp edge. */
export const ribbed = (m, map, gold, { dish = 0.2, depth = 0.1, scratch = 0.42, dark = 0.46, soft = 0.68, box = 1.45, ...more } = {}) => pattern(m, 'ribbed', /* glsl */`
    const vec2 a = vec2( ${f(Math.cos(RIBS.angle * Math.PI / 180))}, ${f(Math.sin(RIBS.angle * Math.PI / 180))} ), b = vec2( - a.y, a.x ); const float w = ${f(RIBS.pitch)}, R = ${f(RIBS.arc)};
    float u = ( dot( vNv, b ) - ${f(RIBS.at)} ) / w, k = floor( u ), t = u - k, edge = smoothstep( 0.0, max( 1.5 * nvPx / w, 0.012 ), t ), on = mix( 1.0, t, edge );
    // the scratches: arcs of radius R that run into the crisp edge above
    float e = max( ( 1.0 - t ) * w, 0.004 ), s = sqrt( 2.0 * R * e - e * e ), q = dot( vNv, a ) + s + nvHash( k ) * 9.0, l = R * asin( s / R );
    vec2 over = ( a * s - b * ( R - e ) ) / R; float thin = s / R;
    vec2 g = nvScratch( q, l, 0.05, 0.8, 0.05 * thin, nvPx ) + nvScratch( q + 31.0, l + 5.0, 0.13, 1.4, 0.13 * thin, nvPx ) * 0.8 + nvScratch( q + 70.0, l, 0.026, 0.45, 0.026 * thin, nvPx ) * 0.9;
    float deep = on * on * on * on;
    nvGrad = b * ${f(dish)} * ( on * 0.9 + deep * 0.6 - 0.45 ) + over * g.y * ${f(depth)};
    nvTone = ( 1.04 - ${f(dark)} * ( 0.35 * on + 0.65 * deep ) ) * ( 1.0 + g.x * ${f(scratch)} );
    nvDir = ( a * ( R - e ) + b * s ) / R; nvAni = 0.9;`, { ani: 0.6, cut: { map, pieces: [PIECE.words, PIECE.rubies], fill: gold, depth: 0.055 }, soft, box, ...more });

export const swirled = (m, name, { bend = 0, rays = 700, depth = 0.09, scratch = 0.22, ...more } = {}) => pattern(m, name, /* glsl */`
    vec2 d = vNv - vNvC; float r = max( length( d ), 1e-3 ); vec2 er = d / r, et = vec2( - er.y, er.x );
    const float n = ${f(rays)}; float x = ( atan( d.y, d.x ) + ${f(bend)} * r ) / 6.2831853 * n, cell = 6.2831853 * r / n;
    vec2 g = nvRay( x + 4.0 * n, n, 0.0, cell, nvPx ) + nvRay( x / 4.0 + n, n / 4.0, 31.0, cell * 4.0, nvPx ) * 0.8;
    nvDir = normalize( er - et * ${f(bend)} * r ); nvAni = 1.0;
    nvGrad = vec2( - nvDir.y, nvDir.x ) * g.y * ${f(depth)}; nvTone = 1.0 + g.x * ${f(scratch)};`, { ani: 0.8, ...more });

export const brushed = (m, name, { depth = 0.09, scratch = 0.28, ...more } = {}) => pattern(m, name, /* glsl */`
    vec2 a = normalize( vNvC ), b = vec2( - a.y, a.x ); float u = dot( vNv, b ), v = dot( vNv, a );
    vec2 g = nvScratch( u, v, 0.03, 0.8, 0.03, nvPx ) + nvScratch( u + 9.0, v, 0.09, 1.6, 0.09, nvPx ) * 0.7;
    nvGrad = b * g.y * ${f(depth)}; nvTone = 0.96 + g.x * ${f(scratch)}; nvDir = a; nvAni = 1.0;`, { ani: 0.6, ...more });

export const turned = (m, name, { depth = 0.05, scratch = 0.16, rough = 1.2, ...more } = {}) => pattern(m, name, /* glsl */`
    vec2 d = vNv - vNvC; float r = max( length( d ), 1e-3 ); vec2 g = nvLine( r, 0.026, nvPx ) + nvLine( r + 50.0, 0.085, nvPx ) * 0.5;
    nvGrad = d / r * g.y * ${f(depth)} * smoothstep( 0.0, 0.1, r ); nvTone = 1.0 + g.x * ${f(scratch)}; nvRough = ${f(rough)}; nvDir = vec2( - d.y, d.x ) / r; nvAni = smoothstep( 0.05, 0.3, r );`, { ani: 0.6, ...more });

export const spotted = (m, { pitch = 0.72, spot = 0.92, depth = 0.05, scratch = 0.2, ...more } = {}) => pattern(m, 'spotted', /* glsl */`
    // spots set by hand, so not quite in rows, each over the last; the pixel belongs to the latest that covers it
    vec2 d = vNv / ${f(pitch)}, base = floor( d ), centre = vec2( 0.0 ); float best = -1e9;
    for ( int j = -2; j <= 2; j ++ ) for ( int i = -2; i <= 2; i ++ ) {
      vec2 ij = base + vec2( float( i ), float( j ) ), c = ( ij + vec2( 0.5 + 0.5 * mod( ij.y, 2.0 ), 0.5 ) + 0.5 * ( vec2( nvHash2( ij ), nvHash2( ij + 9.0 ) ) - 0.5 ) ) * ${f(pitch)};
      float order = ij.x + ij.y * 0.7 + 1.6 * nvHash2( ij + 3.0 ); if ( distance( vNv, c ) < ${f(spot)} && order > best ) { best = order; centre = c; }
    }
    vec2 q = vNv - centre; float r = max( length( q ), 1e-3 ), far = 1.0 - smoothstep( 0.2, 0.55, nvPx / ${f(spot)} ); vec2 er = q / r;
    vec2 g = nvLine( r + nvHash( best ) * 3.0, 0.035, nvPx ) + nvLine( r + nvHash( best ) * 7.0, 0.1, nvPx ) * 0.6;
    nvGrad = er * ( 0.05 * r / ${f(spot)} + g.y * ${f(depth)} ) * far; nvTone = ( 1.0 + g.x * ${f(scratch)} ) * ( 1.0 - 0.07 * far * smoothstep( 0.88, 1.0, r / ${f(spot)} ) );
    nvDir = vec2( - er.y, er.x ); nvAni = smoothstep( 0.04, 0.2, r ) * far;`, { ani: 0.35, soft: 0.45, ...more });
/** The plain matt field the maker's MADE IN GERMANY is struck in. */
export const struck = (m, map, more = {}) => blasted(m, 'struck', { rough: 1.2, tone: 0.72, cut: { map, pieces: [PIECE.made], depth: 0.05 }, ...more });

export const blasted = (m, name, { depth = 0.07, grain = 0.16, rough = 1.5, tone = 1, ...more } = {}) => pattern(m, name, /* glsl */`
    ${PITS} nvGrad = pit.xy * ${f(depth)}; nvTone = ${f(tone)} * ( 1.0 + pit.z * ${f(grain)} ); nvRough = ${f(rough)};`, { soft: 0.5, ...more });
export const plain = (m, name, more = {}) => pattern(m, name, '', { soft: 0, ...more });
