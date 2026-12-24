// The finishes of the calibre 30-255 PS, worked out for every pixel from numbers read off the pictures, so they hold from 30 mm away and
// fade to their own average before a line gets finer than a pixel. Nothing is tiled.
//
//   striped     Geneva stripes with the gold-filled engraving in them (the bridges' faces)
//   spotted     perlage in rows, or fine rings round one middle (the plate); darker where a bridge hangs over it
//   polish      mirror polish for rounded bevels and countersinks
//   satin       the bridges' and the plate's walls
//   goldMap, shadeMap   the two pictures those need, as plain textures
//
// HOW THE LIGHT IS DRAWN. A decorated face is a field of scratches, and a scratch is lit when it lies square to the line half way between
// the eye and a lamp. This site's studio is too even to show that, so most of the light here is drawn: four lamps that stand still about
// the reader's eye (LAMPS), and for every pixel the way its scratches run. When the watch turns, other scratches come square to a lamp, so
// light and dark trade places as they do on the real movement: the maker's two pictures of this calibre show the two states.
// The drawn light goes out with the room's own (night), and `keep` says how much of the studio's light stays under it.
import * as THREE from '../../vendor/three.module.js';
import { STRIPES } from './movement-parts.js';

const f = (v) => { const s = String(+v.toFixed(6)); return /[.e]/.test(s) ? s : `${s}.0`; };
const v3 = (a) => `vec3( ${a.map(f).join(', ')} )`;
const DEG = Math.PI / 180;

/** Rhodium [R] (217,211,209) in the picture of the 6119R's back, (222,222,219) in the calibre's; the studio's own light adds some blue.
 *  Gold in the letters [R] (185,124,50) in the middle, (231,178,105) lit, (126,67,0) in shade. */
export const TINT = { rhodium: [0.99, 0.965, 0.952], gold: [0.8, 0.39, 0.08] };

// Lamps about the eye: degrees round (0 to the right, 90 up), degrees off the line of sight, strength. [E] found by a search over 36 angles
// of view, view:back counted most: straight on, a stripe is light for two thirds of its width and dark only before the crisp line, as in the
// maker's calibre picture; tipped back by 25 to 30 degrees light and dark trade places, as in its picture of the 6119R's back
const LAMPS = [[230, 49, 0.68], [34, 39, 0.78], [90, 43, 0.81], [220, 49, 0.5], [194, 70, 0.34]];
const lampDir = ([round, off]) => [Math.sin(off * DEG) * Math.cos(round * DEG), Math.sin(off * DEG) * Math.sin(round * DEG), Math.cos(off * DEG)];

const COMMON = /* glsl */`
varying vec3 vMv; varying vec3 vMx, vMy, vMz; varying vec4 vMa;
float mvHash( float n ) { return fract( sin( n * 91.17 + 2.3 ) * 43758.5453 ); }
float mvHash2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
// scratches that begin and end: 'per' apart across x, about 'len' long in y; near is their true distance on the metal. Brightness about zero, slope
vec2 mvScratch( float x, float y, float per, float len, float near, float px ) {
  float far = 1.0 - smoothstep( 0.35, 0.95, px / near ); if ( far <= 0.0 ) return vec2( 0.0 );
  vec2 q = vec2( x / per, y / len ), i = floor( q ), t = fract( q ), e = t * t * ( 3.0 - 2.0 * t );
  float a = mvHash2( i ), b = mvHash2( i + vec2( 1.0, 0.0 ) ), c = mvHash2( i + vec2( 0.0, 1.0 ) ), d = mvHash2( i + vec2( 1.0 ) );
  return vec2( mix( mix( a, b, e.x ), mix( c, d, e.x ), e.y ) - 0.5, mix( b - a, d - c, e.y ) * 6.0 * t.x * ( 1.0 - t.x ) ) * far;
}
// single thin cuts, darker than the rest: one in every 'per', w wide, about len long, beginning and ending where they like
float mvCut( float x, float y, float per, float len, float near, float w, float px ) {
  float i = floor( x / per ), s = y / len + mvHash( i + 0.7 ) * 5.0, j = floor( s ), a = mvHash2( vec2( i, j ) ), e = s - j;
  float d = abs( x / per - i - 0.2 - 0.6 * mvHash2( vec2( i, j + 41.0 ) ) ) * near, run = smoothstep( 0.0, 0.15, e ) * smoothstep( 1.0, 0.7, e );
  return ( 1.0 - smoothstep( 0.35 * w, 0.65 * w + px, d ) ) * min( 1.0, 1.4 * w / ( w + px ) ) * run * a * a * ( 1.0 - smoothstep( 0.12, 0.5, px / near ) );
}
vec2 mvRing( float x, float per, float px ) {
  float i = floor( x / per ), t = fract( x / per ), a = mvHash( i ), b = mvHash( i + 1.0 ), far = 1.0 - smoothstep( 0.3, 0.8, px / per );
  return vec2( mix( a, b, t * t * ( 3.0 - 2.0 * t ) ) - 0.5, ( b - a ) * 6.0 * t * ( 1.0 - t ) ) * far;
}
// into the movement's own axes
vec3 mvIn( vec3 v ) { return vec3( dot( v, normalize( vMx ) ), dot( v, normalize( vMy ) ), dot( v, normalize( vMz ) ) ); }
// half way between the eye and each lamp, in the movement's axes; w: the lamp's strength, nothing from under the face
void mvHalf( vec3 eye, out vec4 h[ ${LAMPS.length} ] ) {
  ${LAMPS.map((l, i) => `{ vec3 d = ${v3(lampDir(l))}, a = mvIn( normalize( eye + d ) ); h[ ${i} ] = vec4( a, ${f(l[2])} * smoothstep( 0.0, 0.35, dot( d, normalize( vMz ) ) ) ); }`).join('\n  ')}
}
// the light on scratches that run along 'way' (unit, in the plane), tipped by 'lean' out of it
float mvLit( vec4 h[ ${LAMPS.length} ], vec2 way, float lean, float wide ) {
  float s = 0.0;
  for ( int i = 0; i < ${LAMPS.length}; i ++ ) { float a = dot( way, h[ i ].xy ) + lean * h[ i ].z; s += h[ i ].w * exp( - a * a / ( 2.0 * wide * wide ) ); }
  return s;
}
`;

/**
 * Adds a drawn finish to a clone of m. `body` runs once a pixel; it reads vMv (mm in the movement's axes), vMa (attribute mvAux), mvPx (a
 * pixel in mm), mvEye (towards the eye, the movement's axes), half ways `h`, and sets mvGrad (slope), mvGlow (the drawn light) and mvKeep.
 */
function drawnFinish(m, name, body, { pars = '', uniforms = {}, late = '' } = {}) {
  const c = m.clone(); c.userData.sparkle = { room: m.roughness < 0.2 ? 'sharp' : 'soft', strength: 1 };      // full strength in the display case, so that the drawn light can tell it from night
  c.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 mvAux; varying vec3 vMv; varying vec3 vMx, vMy, vMz; varying vec4 vMa;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vMv = position; vMa = mvAux; vMx = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vMy = normalMatrix * vec3( 0.0, 1.0, 0.0 ); vMz = normalMatrix * vec3( 0.0, 0.0, 1.0 );`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${COMMON}\n${pars}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec2 mvGrad = vec2( 0.0 ); vec3 mvGlow = vec3( 0.0 ); float mvKeep = 0.3, mvPx = 0.7071 * length( fwidth( vMv.xy ) );
        vec3 mvView = normalize( vViewPosition ), mvEye = mvIn( mvView ); vec4 h[ ${LAMPS.length} ]; mvHalf( mvView, h );
        { ${body} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize( normal - ( normalize( vMx ) * mvGrad.x + normalize( vMy ) * mvGrad.y ) );`)
      .replace('#include <opaque_fragment>', `
        #ifdef USE_ENVMAP
        { ${late}
          float room = smoothstep( 0.05, 0.1, envMapIntensity );
          // the studio's light may add its sparkle but not wash the drawing out
          vec3 own = outgoingLight; own *= mvKeep / ( 1.0 + 0.8 * max( own.r, max( own.g, own.b ) ) );
          outgoingLight = mix( outgoingLight, own + mvGlow, room ); }
        #endif
        #include <opaque_fragment>`);
  };
  c.customProgramCacheKey = () => `6119 ${name}`;
  return c;
}

// ---------------------------------------------------------------- the engraving, as distances to the letters' edges
const REACH = 0.12, PX = 72;       // mm the distances run to either side of an edge; texels a mm
/**
 * strokes: [{ points, width }], round-ended; fills: [{ outer, hole? }]; areas: [x0, y0, x1, y1] of the pieces of the movement that carry words.
 * One texture holds the areas side by side: at each texel the distance to the nearest edge in mm, less than 0 inside a letter. A distance
 * changes evenly, so an edge read between texels stays sharp at any closeness, and its slope is the wall of the groove.
 */
export function goldMap({ strokes, fills }, areas) {
  const pad = 3, spots = []; let w = 0, h = 0;
  for (const a of areas) { const cw = Math.ceil((a[2] - a[0]) * PX), ch = Math.ceil((a[3] - a[1]) * PX); spots.push({ a, x: w + pad, cw, ch }); w += cw + 2 * pad; h = Math.max(h, ch + 2 * pad); }
  const d = new Float32Array(w * h).fill(REACH);
  const lost = [];
  const over = (x0, y0, x1, y1, dist, what) => {
    let hit = false;
    for (const s of spots) {
      if (x0 < s.a[0] || x1 > s.a[2] || y0 < s.a[1] || y1 > s.a[3]) continue;
      hit = true;
      const i0 = Math.max(0, Math.floor((x0 - REACH - s.a[0]) * PX)), i1 = Math.min(s.cw - 1, Math.ceil((x1 + REACH - s.a[0]) * PX)), j0 = Math.max(0, Math.floor((y0 - REACH - s.a[1]) * PX)), j1 = Math.min(s.ch - 1, Math.ceil((y1 + REACH - s.a[1]) * PX));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const v = dist(s.a[0] + (i + 0.5) / PX, s.a[1] + (j + 0.5) / PX), k = (j + pad) * w + s.x + i;
        if (v < d[k]) d[k] = v;
      }
    }
    if (!hit) lost.push(`${what} at ${x0.toFixed(2)}, ${y0.toFixed(2)}`);
  };
  const seg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
  for (const { points, width } of strokes) for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1], r = width / 2;
    over(Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r, (x, y) => seg(x, y, a, b) - r, 'a stroke');
  }
  for (const { outer, hole } of fills) {
    const loops = hole ? [outer, hole] : [outer], xs = outer.map((p) => p[0]), ys = outer.map((p) => p[1]);
    over(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => {
      let near = 9, inside = false;
      for (const l of loops) for (let i = 0, n = l.length; i < n; i++) { const a = l[i], b = l[(i + 1) % n]; near = Math.min(near, seg(x, y, a, b)); if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; }
      return inside ? -near : near;
    }, 'a filled mark');
  }
  const out = new Uint16Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = THREE.DataUtils.toHalfFloat(Math.max(-REACH, d[i]));
  const map = new THREE.DataTexture(out, w, h, THREE.RedFormat, THREE.HalfFloatType);
  map.minFilter = map.magFilter = THREE.LinearFilter; map.generateMipmaps = false; map.needsUpdate = true;
  const at = spots.map((s) => `if ( p.x > ${f(s.a[0])} && p.x < ${f(s.a[2])} && p.y > ${f(s.a[1])} && p.y < ${f(s.a[3])} ) at = vec2( ${f(s.x)}, ${f(pad)} ) + ( p - vec2( ${f(s.a[0])}, ${f(s.a[1])} ) ) * ${f(PX)};`).join('\n  ');
  const glsl = /* glsl */`
uniform sampler2D uGold;
// x: the distance to the nearest letter's edge, less than 0 inside; yz: which way it grows
vec3 mvGold( vec2 p ) {
  vec2 at = vec2( -1.0 );
  ${at}
  if ( at.x < 0.0 ) return vec3( ${f(REACH)}, 0.0, 0.0 );
  const vec2 size = vec2( ${f(w)}, ${f(h)} );
  float c = textureLod( uGold, at / size, 0.0 ).r; if ( c > ${f(REACH * 0.9)} ) return vec3( c, 0.0, 0.0 );
  vec2 e = vec2( 0.8, 0.0 );
  return vec3( c, vec2( textureLod( uGold, ( at + e.xy ) / size, 0.0 ).r - textureLod( uGold, ( at - e.xy ) / size, 0.0 ).r,
    textureLod( uGold, ( at + e.yx ) / size, 0.0 ).r - textureLod( uGold, ( at - e.yx ) / size, 0.0 ).r ) * ${f(PX / 1.6)} );
}`;
  return { map, glsl, lost, size: [w, h] };
}

/** How open the sky is over each point of the plate, 0 to 1: the bridges' outlines (lists of [x, y]) blurred. Red: a narrow blur, for what lies close under them; green: a wide one. */
export function shadeMap(outlines, holes = []) {
  const n = 512, half = 16, k = n / (2 * half), canvas = document.createElement('canvas'), x = canvas.getContext('2d', { willReadFrequently: true });
  canvas.width = canvas.height = n; x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.setTransform(k, 0, 0, k, n / 2, n / 2);
  x.fillStyle = '#000'; for (const o of outlines) { x.beginPath(); o.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.fill(); }
  x.fillStyle = '#fff'; for (const o of holes) { x.beginPath(); o.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.fill(); }
  const src = x.getImageData(0, 0, n, n).data, first = new Float32Array(n * n); for (let i = 0; i < n * n; i++) first[i] = src[i * 4] / 255;
  const blur = (from, r) => {
    let a = from.slice(), b = new Float32Array(n * n);
    for (let pass = 0; pass < 3; pass++) for (const [step, jump] of [[1, n], [n, 1]]) {
      for (let l = 0; l < n; l++) { let s = 0; const o = l * jump; for (let i = -r; i <= r; i++) s += a[o + Math.min(n - 1, Math.max(0, i)) * step]; for (let i = 0; i < n; i++) { b[o + i * step] = s / (2 * r + 1); s += a[o + Math.min(n - 1, i + r + 1) * step] - a[o + Math.max(0, i - r) * step]; } }
      [a, b] = [b, a];
    }
    return a;
  };
  const near = blur(first, 2), wide = blur(first, 6), out = new Uint8Array(n * n * 2);
  for (let i = 0; i < n * n; i++) { out[i * 2] = near[i] * 255; out[i * 2 + 1] = wide[i] * 255; }
  const map = new THREE.DataTexture(out, n, n, THREE.RGFormat, THREE.UnsignedByteType);      // canvas rows and the texture's both begin at y = -16 here, so nothing is flipped
  map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  return { map, glsl: `uniform sampler2D uShade; vec2 mvOpen( vec2 p ) { return texture2D( uShade, p / ${f(2 * half)} + 0.5 ).rg; }` };
}

// ---------------------------------------------------------------- the finishes
const metal = (color, roughness, more = {}) => new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(...color), metalness: 1, roughness, ...more });

/**
 * Geneva stripes. Across a stripe t runs 0 to 1 from one crisp line to the next. The scratches cross it at STRIPES.scratch degrees where t is
 * small and bow over towards the stripe's own direction as t nears 1 [R], so they crowd together there; that bow is what makes a stripe run
 * from light to dark, and which end is light depends on where the lamp stands. `fixed` of the light keeps the measured tone whatever the angle.
 */
export function striped(gold, { fixed = 0.12, floor = 0.13, lit = 0.47, keep = 0.2 } = {}) {
  const a = STRIPES.deg * DEG, base = 1 / Math.tan((STRIPES.scratch - STRIPES.deg) * DEG), bow = 1.8, arc = 1.25;      // [R] from 100 degrees to about 71 where a stripe ends, off the macros. The lines bow evenly (arc); the light takes the bend later (bow), as the measured tone does
  return drawnFinish(metal(TINT.rhodium, 0.42), 'striped', /* glsl */`
    const vec2 along = vec2( ${f(Math.cos(a))}, ${f(Math.sin(a))} ), over = vec2( - along.y, along.x ); const float w = ${f(STRIPES.pitch)};
    float u = ( dot( vMv.xy, over ) - ${f(STRIPES.phase)} ) / w, k = floor( u ), t = u - k;
    float edge = smoothstep( 0.0, max( 1.5 * fwidth( u ), 0.006 ), t ), on = mix( 1.0, t, edge );                 // the crisp line, never finer than a pixel
    float t2 = t * t, bend = ${f(base)} + ${f(bow)} * pow( on, 4.5 ), run = ${f(base)} + ${f(arc)} * t2, near = 1.0 / sqrt( 1.0 + run * run );
    vec2 way = normalize( over + along * bend );
    float q = dot( vMv.xy, along ) - w * ( ${f(base)} * t + ${f(arc / 3)} * t2 * t ) + mvHash( k ) * 17.0, l = t * w * 1.5;     // q: which scratch, l: how far along it
    vec2 g = mvScratch( q, l + k * 7.0, 0.19, 5.0, 0.19 * near, mvPx ) * 0.13 + mvScratch( q + 31.0, l + 3.0 + k * 5.0, 0.067, 3.6, 0.067 * near, mvPx ) * 0.7
           + mvScratch( q + 57.0, l + k * 3.0, 0.029, 2.6, 0.029 * near, mvPx ) * 1.15 + mvScratch( q + 83.0, l, 0.013, 1.6, 0.013 * near, mvPx ) * 1.1;
    float cuts = mvCut( q + 11.0, l, 0.12, 4.6, 0.12 * near, 0.013, mvPx ) + 0.8 * mvCut( q + 5.0, l + 9.0, 0.06, 3.1, 0.06 * near, 0.009, mvPx );
    float tone = 1.0 - pow( on, 5.0 );
    float light = mvLit( h, way, g.y * 0.05, 0.14 );
    mvGlow = ${v3(TINT.rhodium)} * ( ${f(floor)} + ${f(fixed)} * tone + ${f(lit)} * light ) * ( 1.0 + 0.62 * g.x ) * ( 1.0 - 0.5 * min( cuts, 1.0 ) );
    mvGrad = over * 0.05 * ( on - 0.5 ) + vec2( - way.y, way.x ) * g.y * 0.05; mvKeep = ${f(keep)} * ( 1.0 + 0.5 * g.x ) * ( 1.0 - 0.5 * min( cuts, 1.0 ) );
    vec3 cut = mvGold( vMv.xy ); cut.x += 0.007;                       // the gold ends a hair inside the cut
    if ( cut.x < ${f(REACH * 0.9)} ) {
      float in_ = smoothstep( 0.6 * mvPx, - 0.6 * mvPx, cut.x ), facing = dot( cut.yz, vec2( -0.45, 0.89 ) ), rim = smoothstep( 0.02 + mvPx, 0.0, cut.x ) * ( 0.65 + 0.35 * facing );      // the cut's thin dark edge, plainest on one side
      // a groove with sloping sides: the side that faces a lamp is bright, the other in shade, a thin line of light along the bottom
      vec2 slope = cut.yz * smoothstep( -0.085, -0.055, cut.x ); vec3 n = normalize( vec3( slope * -0.85, 1.0 ) ); float side = 0.0;
      for ( int i = 0; i < ${LAMPS.length}; i ++ ) side += h[ i ].w * pow( max( dot( n, h[ i ].xyz ), 0.0 ), 9.0 );
      side += 0.32 * max( dot( n.xy, vec2( -0.45, 0.89 ) ), 0.0 );
      vec3 ink = ${v3(TINT.gold)} * ( 0.12 + 0.62 * side ) * mix( 0.3, 1.0, smoothstep( 0.004, -0.016, cut.x + 0.012 * max( facing, 0.0 ) ) );
      ink += vec3( 1.0, 0.6, 0.2 ) * 0.13 * smoothstep( 0.55, 0.05, length( cut.yz ) ) * smoothstep( -0.02, -0.045, cut.x );
      mvGlow = mix( mvGlow * ( 1.0 - 0.75 * rim ), ink, in_ );
      diffuseColor.rgb = mix( diffuseColor.rgb, ${v3(TINT.gold)}, in_ ); mvGrad = mix( mvGrad, slope * 0.5, in_ ); mvKeep = mix( mvKeep, 0.35, in_ );
    }`, { pars: gold.glsl, uniforms: { uGold: { value: gold.map } } });
}

/**
 * Perlage. mvAux of the geometry: x, y a middle; z the spots' distance in mm, or 0 for fine rings round that middle; w how deep under the
 * bridges the face lies, 0 to 1. Spots stand in rows, each half over the last; the pixel belongs to the latest that covers it.
 */
export function spotted(shade, { keep = 0.14, over = 0.68 } = {}) {
  return drawnFinish(metal([0.9, 0.9, 0.92], 0.42), 'spotted', /* glsl */`
    float pitch = vMa.z, turned = step( pitch, 0.01 ), R = 1.0; vec2 c = vMa.xy; float best = -1e9;
    if ( pitch > 0.01 ) {
      R = pitch * ${f(over)};
      vec2 p = mat2( 0.891, -0.454, 0.454, 0.891 ) * vMv.xy, cell = floor( p / pitch );                              // the rows lie askew, as the worker's did
      for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) {
        vec2 ij = cell + vec2( float( i ), float( j ) ), at = ( ij + vec2( 0.25 + 0.5 * mod( ij.y, 2.0 ), 0.5 ) + 0.08 * ( vec2( mvHash2( ij ), mvHash2( ij + 9.0 ) ) - 0.5 ) ) * pitch;
        float order = ij.y * 64.0 + ij.x; if ( distance( p, at ) < R && order > best ) { best = order; c = at; }
      }
      if ( best < -1e8 ) c = ( cell + 0.5 ) * pitch;
      c = mat2( 0.891, 0.454, -0.454, 0.891 ) * c;
    }
    vec2 d = vMv.xy - c; float r = max( length( d ), 1e-3 ), seed = mvHash( best * 0.013 + 3.0 ); vec2 out_ = d / r, way = vec2( - out_.y, out_.x );
    vec2 g = mvRing( r + seed * 3.0, 0.023, mvPx ) * 0.7 + mvRing( r + seed * 7.0, 0.06, mvPx ) * 0.85 + mvRing( r + seed * 11.0, 0.15, mvPx ) * 0.55;
    float far = 1.0 - smoothstep( 0.18, 0.5, mvPx / max( R, 0.3 ) );
    // a wide soft fan either side of the middle: with a narrow one the pieces of spots left showing look like splinters of glass
    float all = 1e-3; for ( int i = 0; i < ${LAMPS.length}; i ++ ) all += h[ i ].w;
    float light = mix( 0.5, mvLit( h, way, g.y * 0.04 + ( seed - 0.5 ) * 0.1, 0.2 ) / all, far * smoothstep( 0.0, 0.3, r ) );
    float lip = turned > 0.5 ? 0.0 : far * smoothstep( R - max( 1.5 * mvPx, 0.03 ), R, r );                        // the outline of the spot on top
    vec2 open = mvOpen( vMv.xy ); float sky = mix( mix( open.r, 1.0, 0.1 ), mix( open.g, 1.0, 0.24 ), vMa.w );
    mvGlow = vec3( 0.96, 0.94, 0.925 ) * ( mix( 0.1, 0.24, turned ) + 0.05 * seed + mix( 0.58, 0.36, turned ) * light ) * ( 1.0 + 0.4 * g.x ) * ( 1.0 - 0.34 * lip ) * sky;
    mvGrad = out_ * g.y * 0.025; mvKeep = ${f(keep)} * sky;`, { pars: shade.glsl, uniforms: { uShade: { value: shade.map } } });
}

/**
 * Mirror polish on a rounded edge. A bevel a fifth of a millimetre wide mirrors half the room, so a line of light runs along every curve with
 * dark beside it; the studio's panels leave gaps in that line, so a large window above the watch and a strip below it are drawn into the mirror.
 */
export function polish({ keep = 0.45, bright = 1.0 } = {}) {
  return drawnFinish(metal(TINT.rhodium, 0.07), 'polish', '', { late: /* glsl */`
    vec3 mirror = reflect( - normalize( vViewPosition ), normal ); float z = mirror.z, side = dot( mirror.xy / max( length( mirror.xy ), 0.05 ), vec2( -0.42, 0.907 ) );
    float blur = 0.6 * fwidth( z ), window = smoothstep( -0.12 - blur, 0.06 + blur, z ) * ( 1.0 - smoothstep( 0.46 - blur, 0.66 + blur, z ) ) * mix( 0.42, 1.0, smoothstep( -0.75, 0.55, side ) );
    float strip = smoothstep( -0.72, -0.66, z ) * ( 1.0 - smoothstep( -0.56, -0.48, z ) ) * 0.4;
    mvKeep = ${f(keep)}; mvGlow = ${v3(TINT.rhodium)} * ( 0.06 + ${f(bright)} * window + strip + 0.16 * smoothstep( 0.86, 1.0, z ) );
    // from afar the whole bevel is a pixel or two wide: its average then, or the line of light breaks into dots
    float thin = smoothstep( 0.25, 0.8, length( fwidth( normal ) ) ); mvKeep *= 1.0 - 0.7 * thin; mvGlow = mix( mvGlow, ${v3(TINT.rhodium)} * mix( 0.24, 0.68, smoothstep( -0.8, 0.6, side ) ), thin );` });
}

/** Walls: fine upright marks, darker the deeper they stand. */
export function satin() {
  return drawnFinish(metal([0.8, 0.8, 0.83], 0.38), 'satin', '', { late: /* glsl */`
    vec3 n = mvIn( normal ); float k = mix( 0.55, 1.0, smoothstep( -1.9, -0.15, vMv.z ) ), run = dot( vMv.xy, vec2( - n.y, n.x ) );
    float grain = mvRing( run + vMv.z * 0.12, 0.03, mvPx ).x + mvRing( run * 1.3, 0.11, mvPx ).x * 0.7;
    mvKeep = 0.16 * k; mvGlow = vec3( 0.88, 0.86, 0.845 ) * ( 0.15 + 0.2 * smoothstep( -0.8, 0.9, dot( n.xy, vec2( -0.42, 0.907 ) ) ) + 0.3 * max( n.z, 0.0 ) ) * k * ( 1.0 + 0.3 * grain );` });
}
