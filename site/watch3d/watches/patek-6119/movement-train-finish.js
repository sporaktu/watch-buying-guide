// What the parts set in and under the bridges of the 30-255 PS are made of. One metal shader for all of them: colour, finish and polish
// are the vertex's own, so a wheel with its pinion, or every screw together, is one draw call.
//
//   attribute color    the metal's colour (linear), already darkened where a part is shaded by its own shape
//   attribute fin      [a, b, kind, roughness]   kind 0 smooth
//                      1 circular graining about (a, b)     2 spiral sunburst about (a, b)     3 straight graining along (a, b)
//   attribute lift     [least, black]   least: the light the metal keeps when it mirrors a dark corner of the room, as a real room has none
//                      black -1: a countersink's cone, a bright ring with one soft darker arc; -2: a gold chamfer that runs from dark brown to bright
//                      black 1: 'black polish'. A flat mirror shows one spot of the room: soft grey-white seen straight, dark once it is turned
//
// Both lifts go with the strength of the room's light, so at night they are gone. The bridges' shade on what lies under them is painted
// once from their outlines (shadeMap), as the lamps' own shadows are too coarse for a gap of half a millimetre.
import * as THREE from '../../vendor/three.module.js';
import { BRIDGES, outlineOf } from './movement-parts.js';

const lin = (hex) => new THREE.Color(hex).toArray();
/** [R] middle tones of the maker's calibre picture and SJX's macros, taken as the metals' own colour. */
export const TONE = {
  steel: lin(0xd6d8da), black: lin(0xd2d3d2), grey: lin(0xa9abad), dark: lin(0x232427),
  wheel: lin(0xe6b26c), cover: lin(0xe8b669), balance: lin(0xe9b466), gold: lin(0xefba6d),
  silicon: lin(0x39445f),
};

const SHADE = { size: 512, half: 15.6 };
/** How much of each point is covered by the six bridges, softened: a small map, drawn by filling lines, no canvas. */
export function shadeMap() {
  const { size: n, half } = SHADE, k = n / (2 * half); let a = new Float32Array(n * n), b = new Float32Array(n * n);
  for (const key of Object.keys(BRIDGES)) {
    const p = outlineOf(key, 0.2), m = p.length;
    for (let j = 0; j < n; j++) {
      const y = (j + 0.5) / k - half, xs = [];
      for (let i = 0; i < m; i++) { const s = p[i], t = p[(i + 1) % m]; if ((s.y > y) !== (t.y > y)) xs.push(s.x + (y - s.y) / (t.y - s.y) * (t.x - s.x)); }
      xs.sort((u, v) => u - v);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let c = Math.max(0, Math.round((xs[i] + half) * k)); c < Math.min(n, (xs[i + 1] + half) * k); c++) a[j * n + c] = 1;
    }
  }
  const R = 4, pass = (from, to, step, jump) => { for (let l = 0; l < n; l++) { let s = 0; const o = l * jump; for (let i = -R; i < n; i++) { if (i + R < n) s += from[o + (i + R) * step]; if (i - R - 1 >= 0) s -= from[o + (i - R - 1) * step]; if (i >= 0) to[o + i * step] = s / (2 * R + 1); } } };
  for (let i = 0; i < 2; i++) { pass(a, b, 1, n); pass(b, a, n, 1); }
  const map = new THREE.DataTexture(Uint8Array.from(a, (v) => Math.round(255 * Math.min(1, Math.max(0, v)))), n, n, THREE.RedFormat);
  map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  return map;
}

const NOISE = /* glsl */`
float tH( float n ) { return fract( sin( n * 91.17 + 2.3 ) * 43758.5453 ); }
float tH2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
// grooves across x, 'per' mm apart: brightness about nought, and slope; gone before they are finer than a pixel
vec2 tLine( float x, float per, float px ) {
  float i = floor( x / per ), t = fract( x / per ), a = tH( i ), b = tH( i + 1.0 ), far = 1.0 - smoothstep( 0.25, 0.65, px / per );
  return vec2( mix( a, b, t * t * ( 3.0 - 2.0 * t ) ) - 0.5, ( b - a ) * 6.0 * t * ( 1.0 - t ) ) * far;
}
// scratches that begin and end, 'len' long
vec2 tScratch( float x, float y, float per, float len, float px ) {
  vec2 q = vec2( x / per, y / len ), i = floor( q ), t = fract( q ), s = t * t * ( 3.0 - 2.0 * t ); float far = 1.0 - smoothstep( 0.25, 0.65, px / per );
  float a = tH2( i ), b = tH2( i + vec2( 1.0, 0.0 ) ), c = tH2( i + vec2( 0.0, 1.0 ) ), d = tH2( i + vec2( 1.0 ) );
  return vec2( mix( mix( a, b, s.x ), mix( c, d, s.x ), s.y ) - 0.5, mix( b - a, d - c, s.y ) * 6.0 * t.x * ( 1.0 - t.x ) ) * far;
}
vec2 tRay( float x, float n, float cell, float px ) {
  float i = floor( x ), t = fract( x ), a = tH( mod( i, n ) ), b = tH( mod( i + 1.0, n ) ), far = 1.0 - smoothstep( 0.25, 0.65, px / cell );
  return vec2( mix( a, b, t * t * ( 3.0 - 2.0 * t ) ) - 0.5, ( b - a ) * 6.0 * t * ( 1.0 - t ) ) * far;
}`;

// where the part stands: its axis and turn, so that a turning wheel still takes the bridges' shade from the right place
const VERT = /* glsl */`
uniform vec3 uSeat; varying vec2 vMove; varying float vDeep;`;
const SEAT = /* glsl */`
{ float c = cos( uSeat.z ), s = sin( uSeat.z ); vMove = mat2( c, s, - s, c ) * transformed.xy + uSeat.xy; vDeep = - transformed.z; }`;
const UNDER = /* glsl */`
uniform sampler2D uShade; varying vec2 vMove; varying float vDeep;
float tShade() { float deep = smoothstep( 0.38, 0.52, vDeep ); return 1.0 - 0.72 * deep * smoothstep( 0.25, 1.0, texture2D( uShade, vMove / ${(2 * SHADE.half).toFixed(1)} + 0.5 ).r ); }`;

const ROOM = 'smoothstep( 0.05, 0.1, envMapIntensity )';      // nought at night
const BOX = 'step( 0.6, envMapIntensity )';                   // 0 in the display case, 1 in the studio

/** The metal. own: { twist } makes it the hairspring, whose vertices carry `hold`, the share of the balance's swing they take. */
export function metal(shade, { spring = false } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.1, vertexColors: true, anisotropy: 0.7 });
  const own = { uSeat: { value: new THREE.Vector3() }, uShade: { value: shade }, uTwist: { value: 0 } };
  if (spring) m.side = THREE.DoubleSide;
  m.userData.seat = own.uSeat.value; m.userData.twist = own.uTwist;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 fin; attribute vec2 lift; varying vec4 vFin; varying vec2 vLift, vAt; varying vec3 vAX, vAY;${VERT}${spring ? '\nuniform float uTwist; attribute float hold;' : ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>${spring ? '\nfloat tA = uTwist * hold; mat2 tR = mat2( cos( tA ), sin( tA ), - sin( tA ), cos( tA ) ); objectNormal.xy = tR * objectNormal.xy;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${spring ? '\ntransformed.xy = tR * transformed.xy * ( 1.0 - 0.012 * uTwist * hold * ( 1.0 - hold ) * 4.0 );' : ''}
        vFin = fin; vLift = lift; vAt = position.xy; vAX = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vAY = normalMatrix * vec3( 0.0, 1.0, 0.0 );${SEAT}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vFin; varying vec2 vLift, vAt; varying vec3 vAX, vAY;${UNDER}${NOISE}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec2 tGrad = vec2( 0.0 ), tDir = vec2( 1.0, 0.0 ); float tAni = 0.0, tPx = 0.7071 * length( fwidth( vAt ) ), tTone = 1.0, tKind = floor( vFin.z + 0.5 );
        roughnessFactor = vFin.w;
        if ( tKind > 2.5 ) {                                            // straight graining
          vec2 a = normalize( vFin.xy ), b = vec2( - a.y, a.x ); float u = dot( vAt, b ), v = dot( vAt, a );
          vec2 g = tScratch( u, v, 0.022, 0.6, tPx ) + tScratch( u + 9.0, v, 0.06, 1.3, tPx ) * 0.8;
          tGrad = b * g.y * 0.075; tTone = 1.0 + g.x * 0.3; tDir = a; tAni = 1.0;
        } else if ( tKind > 0.5 ) {
          vec2 d = vAt - vFin.xy; float r = max( length( d ), 1e-3 ); vec2 er = d / r, et = vec2( - er.y, er.x );
          if ( tKind < 1.5 ) {                                          // circular graining: rings, a little broken along their way
            float w = atan( d.y, d.x ) * r;
            vec2 g = tLine( r, 0.021, tPx ) * 0.8 + tScratch( r + 3.0, w, 0.034, 0.9, tPx ) + tLine( r + 50.0, 0.09, tPx ) * 0.35;
            tGrad = er * g.y * 0.05; tTone = 1.0 + g.x * 0.2; tDir = et; tAni = smoothstep( 0.05, 0.3, r );
          } else {                                                      // spiral sunburst: rays that lean over as they run out
            const float n = 1100.0, bend = 0.62; float turn = bend * log( r ), x = ( atan( d.y, d.x ) + turn ) / 6.2831853 * n + 4.0 * n, cell = 6.2831853 * r / n;
            vec2 g = tRay( x, n, cell, tPx ) + tRay( x / 5.0, n / 5.0, cell * 5.0, tPx ) * 0.9;
            tDir = normalize( er - et * bend ); tGrad = vec2( - tDir.y, tDir.x ) * g.y * 0.085; tTone = 1.0 + g.x * 0.62; tAni = 1.0;
          }
        }
        diffuseColor.rgb *= tTone;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize( normal - ( normalize( vAX ) * tGrad.x + normalize( vAY ) * tGrad.y ) * faceDirection );`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_ANISOTROPY
        { vec3 along = normalize( vAX ) * tDir.x + normalize( vAY ) * tDir.y; along = normalize( along - normal * dot( along, normal ) );
          material.anisotropy = saturate( length( anisotropyVector ) * tAni ); material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
          material.anisotropyB = along; material.anisotropyT = normalize( cross( along, normal ) ); }
        #endif`)
      .replace('#include <opaque_fragment>', `
        #ifdef USE_ENVMAP
        { float wedge = 0.0, face = saturate( dot( normal, normalize( vViewPosition ) ) ), light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
          float front = smoothstep( 0.8, 0.985, face ), least = vLift.x * mix( 0.85, 1.0, ${BOX} );
          if ( tKind > 0.5 ) {      // grained metal throws a wedge of light where its scratches lie square to a lamp: two broad ones, out of the page's corners
            vec3 eye = normalize( vViewPosition ), way = normalize( normalize( vAX ) * tDir.x + normalize( vAY ) * tDir.y );
            float a = dot( way, normalize( vec3( - 0.5, 0.72, 0.62 ) + eye ) ), b = dot( way, normalize( vec3( 0.72, - 0.3, 0.7 ) + eye ) );
            wedge = exp( - a * a * 30.0 ) + 0.55 * exp( - b * b * 36.0 ); least *= tTone * ( 0.55 + 1.5 * wedge );
          }
          float black = max( vLift.y, 0.0 ), sweep = 1.0 + black * clamp( dot( normal.xy, vec2( - 1.5, 3.2 ) ), - 0.3, 0.22 );      // the lamp fades across a head
          float hush = 1.0;
          if ( vLift.y < - 0.5 ) {                                      // a narrow cone mirrors the room as hard blocks; an eye sees the lamp's broad light run round it
            vec2 lean = normal.xy / max( length( normal.xy ), 1e-4 ); float at = dot( lean, vec2( - 0.38, - 0.925 ) ), across = dot( lean, vec2( 0.79, 0.61 ) );
            if ( vLift.y < - 1.5 ) { float dusk = max( smoothstep( 0.45, 0.95, at ), smoothstep( 0.8, 0.98, across ) ); wedge = 0.7 * ( 1.0 - dusk ); least = mix( 0.7, 0.05, dusk ); hush = 0.35; }
            else { least = mix( 0.8, 0.13, smoothstep( 0.4, 0.98, at ) ) * ( 0.88 + 0.12 * across ); hush = 0.3; }
          }
          hush = mix( 1.0, hush * mix( 1.0, mix( 0.22, 0.5, front ), black ), ${ROOM} );                   // black polish keeps a lit room dark ...
          outgoingLight *= hush; light = max( light * hush, 1e-5 );
          least = max( mix( least, mix( 0.15, 0.62, front ), black ) * sweep * ${ROOM}, 1e-5 );                    // ... but for what stands straight before it
          float up = pow( pow( light, 4.0 ) + pow( least, 4.0 ), 0.25 ); vec3 mine = pow( diffuseColor.rgb, vec3( 1.12 ) ); mine /= max( dot( mine, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 );      // light that met the gold more than once is deeper
          mine = mix( mine, vec3( 1.0 ), 0.42 * saturate( wedge ) );
          float dim = dot( diffuseColor.rgb, vec3( 0.3333 ) ); mine *= smoothstep( 0.0, 0.45, dim );           // a part in its own shade keeps it
          outgoingLight = mix( mine * up, outgoingLight * ( up / light ), clamp( light / least, 0.0, 1.0 ) );
          outgoingLight += diffuseColor.rgb * vec3( 0.0022, 0.005, 0.0105 ) * step( 0.5, abs( vLift.y ) ) * ( 1.0 - ${ROOM} ); }      // a mirror finds nothing to show at night: a trace of the blue the satin bridges round it take, less than theirs
        // [R] the maker's wheels run from (112,70,27) to (237,205,141): gold in shade is deep and brown, not a paler yellow
        { float gild = smoothstep( 0.25, 0.6, 1.0 - diffuseColor.b / max( diffuseColor.r, 1e-4 ) ) * ${ROOM}, lum = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 ), deep = clamp( pow( lum / 0.42, 1.15 ), 0.0, 1.12 );
          outgoingLight *= mix( vec3( 1.0 ), deep * pow( diffuseColor.rgb / max( diffuseColor.r, 1e-4 ), vec3( 0.3 * ( 1.0 - min( deep, 1.0 ) ) ) ), gild ); }
        #endif
        outgoingLight *= tShade();
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `6119 train metal ${spring}`;
  return m;
}

/** The rubies: clear violet-red stones. Most of what the eye gets is light that went into the dome and comes back out of its far side, so
 *  the side turned from the light is the brighter one; the rim, seen slantwise, is paler. */
export function ruby(shade) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.06, ior: 1.77, specularIntensity: 0.8, vertexColors: true });
  const own = { uSeat: { value: new THREE.Vector3() }, uShade: { value: shade } };
  m.userData.seat = own.uSeat.value;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${VERT}`).replace('#include <begin_vertex>', `#include <begin_vertex>${SEAT}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${UNDER}`).replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { vec3 eye = normalize( vViewPosition ); float face = saturate( dot( normal, eye ) ), through = 0.62 - 0.75 * normal.y + 0.25 * normal.x;
        outgoingLight += diffuseColor.rgb * ( 0.75 * saturate( through ) + 0.16 ) * ${ROOM} * mix( 2.9, 1.0, ${BOX} );      // the case's own light hardly reaches into a stone
        outgoingLight += vec3( 0.30, 0.15, 0.19 ) * pow( 1.0 - face, 2.5 ) * 0.5 * ${ROOM}; }
      #endif
      outgoingLight *= tShade();
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => '6119 train ruby';
  return m;
}
/** [R] the stones' own tones: body, the deep ring round the pivot, the pale rim. */
export const RUBY = { body: lin(0x733b48), deep: lin(0x33141f), pale: lin(0xb58893), stone: lin(0x5c2a3b) };
