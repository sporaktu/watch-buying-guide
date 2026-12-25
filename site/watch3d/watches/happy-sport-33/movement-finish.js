// The finishes of the calibre 09.01-C, worked out for every pixel from tones read off Chopard's picture of the back (278608-3001_04), so they hold from
// 30 mm away and fade to their own average before a line gets finer than a pixel. Nothing is tiled and no canvas is painted.
//   striped   Geneva stripes. Attribute fin: the way they run in degrees, their pitch, the place of a crisp line (movement-parts.js, STRIPES)
//   sun       the hub's disc, scratched out from its middle
//   turned    the rings of its bearing
//   matte     blasted and turned grounds. fin.x: how light a piece is, 1 for the outer plates; fin.y: 1 for fine rings about the middle, 0 for a blasted
//             ground; fin.z: 0 fine grain, 1 coarse, 2 and more the rotor's rim, which is white at its sides and grey below
//   dark      hollows and gaps
//   gold      the balance and its setting. fin.x: how light
//   stone     the jewels
//   ink       the lettering: dark blue, with a line of light on the edges that face a lamp
//
// HOW THE LIGHT IS DRAWN. A stripe is a field of fine scratches, and a scratch is lit when it lies square to the line half way between the eye and a
// lamp. The room (room.js) is too even behind the watch to show that, so most of this light is drawn: LAMPS stand still about the reader's eye, and every
// pixel knows the way its scratches run. When the watch turns, other scratches come square to a lamp, and light and dark trade places. The first lamp
// makes the picture's stripes and the two wide fans of its hub; the second and third the hub's two thin bright rays. Night puts the drawn light out.
import * as THREE from '../../vendor/three.module.js';

const DEG = Math.PI / 180, f = (v) => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : `${s}.0`; };
// degrees round (0 to the right, 90 up), degrees off the line of sight, strength, how far off square a scratch still shines. The first [R], fitted to the
// tones across a stripe; the others [E], spaced so that some are lit whichever way the watch leans
const LAMPS = [[122.5, 50, 1, 0.066], [32.5, 25.5, 0.9, 0.08], [212.5, 25.5, 0.9, 0.08], [32.5, 56, 0.85, 0.1], [212.5, 56, 0.85, 0.1]];
const CASE = 1.45;                                      // the drawn light's share in the display case, where the picture is exposed for lamps and all else comes out darker

const PARS = /* glsl */`
uniform float uDay; varying vec3 vMp, vMx, vMy, vFin;
float mHash( float n ) { return fract( sin( n * 91.17 + 2.3 ) * 43758.5453 ); }
float mHash2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
// scratches that begin and end: 'per' apart across x and about 'len' long in y; 'near' is how far apart they truly lie, 'px' a pixel, in mm. About zero
float dashes( float x, float y, float per, float len, float near, float px ) {
  float far = 1.0 - smoothstep( 0.35, 0.95, px / near ); if ( far <= 0.0 ) return 0.0;
  vec2 q = vec2( x / per, y / len ), i = floor( q ), t = q - i; t *= t * ( 3.0 - 2.0 * t );
  return far * ( mix( mix( mHash2( i ), mHash2( i + vec2( 1.0, 0.0 ) ), t.x ), mix( mHash2( i + vec2( 0.0, 1.0 ) ), mHash2( i + 1.0 ), t.x ), t.y ) - 0.5 );
}
// the light on scratches that run along 'way' (in the face's plane): over all the lamps, and the first apart
vec2 lampsOn( vec2 way, vec3 eye, float wide ) {
  vec3 along = normalize( vMx ) * way.x + normalize( vMy ) * way.y; float one, all = 0.0, off;
  ${LAMPS.map(([round, away, power, width], i) => `off = dot( along, normalize( eye + vec3( ${[Math.sin(away * DEG) * Math.cos(round * DEG), Math.sin(away * DEG) * Math.sin(round * DEG), Math.cos(away * DEG)].map(f).join(', ')} ) ) ) / ( ${f(width)} * wide ); one = ${f(power)} * exp( -0.5 * off * off ); all += one;${i ? '' : ' float first = one;'}`).join('\n  ')}
  return vec2( all, first );
}`;

/** A material whose light is mostly drawn. body sets `glow`, the drawn light, and `keep`, the share of the room's light left under it. */
function drawn(F, name, look, body, fill = 0.6) {
  const m = new THREE.MeshPhysicalMaterial(look), day = { value: 1 };
  m.name = `calibre ${name}`;
  m.onBeforeCompile = (s) => {
    s.uniforms.uDay = day;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fin; varying vec3 vMp, vMx, vMy, vFin;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMp = position; vFin = fin; vMx = normalMatrix * vec3( 1.0, 0.0, 0.0 ); vMy = normalMatrix * vec3( 0.0, 1.0, 0.0 );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}`).replace('#include <opaque_fragment>', `
      { vec3 glow = vec3( 0.0 ), eye = normalize( vViewPosition ); float keep = 0.2, px = 0.7071 * length( fwidth( vMp.xy ) );
        ${body}
        outgoingLight = outgoingLight * keep + glow * uDay; }
      #include <opaque_fragment>`);
  };
  F.light(m, { fill });
  const before = m.onBeforeRender;
  m.onBeforeRender = (r, scene, ...rest) => { before.call(m, r, scene, ...rest); const inCase = F.lightOf(m, scene) === 'case'; day.value = inCase ? CASE * Math.min(1, m.envMapIntensity * 8) : Math.min(1, m.envMapIntensity); };
  m.customProgramCacheKey = () => `happy sport calibre ${name}`;
  return m;
}

export function makeCalibre(F) {
  const S = {}, steel = { color: F.COL.steel, metalness: 1 };
  // Across a stripe s runs from 0 at a crisp line, where it is light, to 1 at the next, where it is dark. The scratches leave the first line almost along
  // it and bow away to 28 degrees at the second [R]: run is the cotangent of that angle.
  S.striped = drawn(F, 'striped', { ...steel, roughness: 0.4 }, /* glsl */`
    vec2 a = vec2( cos( radians( vFin.x ) ), sin( radians( vFin.x ) ) ), b = vec2( - a.y, a.x ); float w = vFin.y;
    float u = dot( vMp.xy, b ) / w - vFin.z, k = floor( u ), s = 1.0 - ( u - k ), back = 1.0 - s, seen = fwidth( u );
    float run = 1.84 + 7.0 * back * back, near = 1.0 / sqrt( 1.0 + run * run ), l = s * w * 1.6 + mHash( k ) * 9.0;
    float q = dot( vMp.xy, a ) - w * ( 1.84 * s + 2.333 * ( 1.0 - back * back * back ) ) + mHash( k + 0.5 ) * 17.0;
    float dark = smoothstep( 0.32, 0.84, s ), crisp = smoothstep( 0.0, max( 1.3 * seen, 0.006 ), s );
    dark = mix( 0.85, dark, crisp );
    float lit = mix( lampsOn( normalize( a * run - b ), eye, 1.0 ).x, 0.45, smoothstep( 0.15, 0.5, seen ) );
    // the dark side shows fine even lines 0.1 mm apart that come and go; the light side is nearly clean, flecked with short dark marks
    float fine = 1.0 - smoothstep( 0.35, 0.95, px / ( 0.1 * near ) ), wave = cos( 6.28318 * ( q / 0.205 + 0.9 * dashes( q, l, 0.9, 1.3, 0.9 * near, px ) ) );
    float hair = 0.42 * fine * wave * ( 0.75 + dashes( q + 5.0, l, 0.4, 0.7, 0.4 * near, px ) ) + 0.5 * dashes( q + 31.0, l + 3.0, 0.11, 0.7, 0.11 * near, px ) + 0.5 * dashes( q + 57.0, l, 0.06, 0.4, 0.06 * near, px );
    float fleck = 0.55 * dashes( q + 11.0, l, 0.16, 0.16, 0.16 * near, px ) + 0.45 * dashes( q + 83.0, l + 5.0, 0.09, 0.3, 0.09 * near, px ), g = mix( 1.15 * fleck, 1.3 * hair, dark );
    float pit = smoothstep( 0.08, 0.3, fleck );
    float line = ( 1.0 - smoothstep( 0.0, max( 1.5 * seen, 0.014 ), abs( s - 0.006 ) ) ) * min( 1.0, 0.02 / seen );
    glow = vec3( 0.995, 0.998, 1.0 ) * ( 0.035 + 0.33 * ( 1.0 - dark ) + 0.31 * lit ) * max( 0.12, 1.0 + g ) * ( 1.0 - 0.62 * pit * ( 1.0 - dark ) ) * ( 1.0 - 0.4 * line );
    keep = 0.13 * max( 0.2, 1.0 + 0.8 * g );`);
  S.sun = drawn(F, 'sun', { ...steel, roughness: 0.34 }, /* glsl */`
    float r = max( length( vMp.xy ), 0.05 ), turn = atan( vMp.y, vMp.x ); vec2 way = vMp.xy / r;
    float g = 0.75 * dashes( turn, r, 0.0165, 1.5, 0.0165 * r, px ) + 0.75 * dashes( turn + 9.0, r + 4.0, 0.042, 3.0, 0.042 * r, px ) + 0.3 * dashes( turn + 21.0, r, 0.13, 6.0, 0.13 * r, px );
    vec2 lit = lampsOn( way, eye, 1.9 ), few = lampsOn( way, eye, 0.33 ); float thin = few.x - few.y;
    glow = vec3( 0.99, 0.995, 1.0 ) * ( 0.13 + 0.46 * lit.y + 0.42 * thin ) * ( 1.0 + 0.7 * g ); keep = 0.22 * ( 1.0 + 0.5 * g );`);
  // A blasted ground mirrors the room as a blur: light from windows to the left and the right, dark from above, a little lighter at the left.
  S.matte = drawn(F, 'matte', { ...steel, roughness: 0.5 }, /* glsl */`
    vec3 m = reflect( - eye, normal ); float side = abs( m.x );
    float window = smoothstep( 0.05, 0.24, side ) * ( 1.0 - 0.75 * smoothstep( 0.4, 0.75, side ) ), over = smoothstep( 0.04, 0.32, m.y ) * ( 1.0 - 0.7 * window );
    float r = length( vMp.xy ), a = atan( vMp.y, vMp.x ) * r, rim = step( 1.5, vFin.z );
    float n = dashes( vMp.x, vMp.y, 0.036, 0.036, 0.036, px ) + 0.8 * dashes( vMp.x + 9.0, vMp.y - 4.0, 0.021, 0.021, 0.021, px );
    float rings = dashes( r, a, 0.05, 2.4, 0.05, px ) + dashes( r + 7.0, a, 0.17, 5.0, 0.17, px );
    float g = mix( mix( 0.13, 0.32, min( vFin.z, 1.0 ) ) * n, 1.1 * rings, vFin.y ), shade = 1.0 - rim * 0.4 * smoothstep( 0.03, 0.12, - m.y );
    glow = vec3( 0.985, 0.99, 1.0 ) * vFin.x * max( 0.0, 0.39 - 0.07 * tanh( 11.0 * m.x ) + ( 0.26 + 0.22 * rim ) * window - 0.27 * over ) * shade * ( 1.0 + g ); keep = 0.12 * vFin.x * ( 1.0 + g );`);
  // [R] the bearing's rings are turned: they shine where the hub's disc shines, more softly
  S.turned = drawn(F, 'turned', { ...steel, roughness: 0.3 }, /* glsl */`
    float r = max( length( vMp.xy ), 0.05 ), a = atan( vMp.y, vMp.x ) * r;
    glow = vec3( 0.985, 0.99, 1.0 ) * ( 0.2 + 0.4 * lampsOn( vMp.xy / r, eye, 1.5 ).y ) * ( 1.0 + 0.4 * dashes( r, a, 0.035, 2.5, 0.035, px ) + 0.3 * dashes( r + 5.0, a, 0.09, 4.0, 0.09, px ) ); keep = 0.2;`);
  S.dark = drawn(F, 'dark', { color: 0x1a1a1b, metalness: 0.2, roughness: 0.55 }, /* glsl */`
    float r = length( vMp.xy ); glow = vec3( 0.023 ) * ( 1.0 + 0.8 * dashes( r, atan( vMp.y, vMp.x ) * r, 0.06, 1.6, 0.06, px ) ); keep = 0.22;`, 0.2);
  S.ink = drawn(F, 'ink', { color: F.COL.ink, metalness: 0, roughness: 0.25 }, /* glsl */`
    vec3 plate = normalize( cross( vMx, vMy ) ), slope = normal - plate * dot( normal, plate );      // only the rounded edge shines, however the watch is held
    float lean = length( slope ), face = dot( slope.xy / max( lean, 1e-3 ), vec2( 0.62, -0.785 ) );
    glow = vec3( 0.03, 0.032, 0.085 ) + vec3( 0.9, 0.93, 1.0 ) * pow( max( face, 0.0 ), 3.0 ) * smoothstep( 0.35, 0.7, lean ) + vec3( 0.03, 0.035, 0.1 ) * max( - face, 0.0 ) * lean; keep = 0.1;`, 0.2);
  // [R] gilt flats read (224, 178, 98), the rim's (240, 205, 125), and every edge that turns away a dark copper brown
  S.gold = drawn(F, 'gold', { color: 0xf0bd62, metalness: 1, roughness: 0.2 }, /* glsl */`
    vec3 m = reflect( - eye, normal ); float level = smoothstep( 0.72, 0.97, dot( normal, eye ) ), edge = 1.0 - level, up = dot( normal.xy, vec2( -0.5, 0.86 ) );
    vec3 tone = vFin.x < 0.5 ? vec3( 0.15, 0.05, 0.006 ) : mix( vec3( 0.68, 0.41, 0.107 ), vec3( 0.84, 0.575, 0.185 ), clamp( ( vFin.x - 1.0 ) * 4.5, 0.0, 1.0 ) );
    glow = mix( vec3( 0.12, 0.03, 0.001 ) + vec3( 0.9, 0.62, 0.25 ) * pow( max( up, 0.0 ), 6.0 ), tone * ( 1.0 + 0.7 * m.x - 0.5 * m.y ), level );
    keep = vFin.x < 0.5 ? 0.02 : 0.1 + 0.1 * edge;`, 0.3);
  // a stone takes its depth from its own colours (movement.js, STONES) and shows the lamps as small white points
  S.stone = drawn(F, 'stone', { vertexColors: true, metalness: 0, roughness: 0.05, ior: 1.77 }, /* glsl */`
    float glint = 0.0; ${[[-0.16, 0.3, 900], [0.24, -0.2, 1400], [-0.2, -0.24, 1600], [0.1, 0.12, 2200]].map(([x, y, p]) => `glint += pow( max( dot( normal, normalize( eye + vec3( ${f(x)}, ${f(y)}, 1.0 ) ) ), 0.0 ), ${f(p)} );`).join(' ')}
    glow = diffuseColor.rgb * 0.8 + vec3( 0.85 ) * min( glint, 1.0 ); keep = 0.25;`, 0.06);

  const own = Object.values(S), copy = (key, m, more) => { S[key] = F.copy(m, more); S[key].name = `calibre ${key}`; own.push(S[key]); return S[key]; };
  copy('flat', F.steel.hand, { roughness: 0.2 });       // screw heads, the regulator
  copy('grey', F.steel.hand, { color: new THREE.Color(0xa5a6a9), roughness: 0.24 });      // the hub's rings, slots' floors
  S.edge = F.steel.polished;
  S.dispose = () => { for (const m of own) m.dispose(); };
  return S;
}
