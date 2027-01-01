// The silver dial: one plate brushed in rays from its centre, its rim rolled down, with the pressed numerals and bars standing out of it and
// all print in black. No lume.
// The plate is a matt surface that takes the room's light and the hands' shadows. What it shows is worked out in the shader, in screen
// colours, between tones measured on the front pictures, so it can neither bleach nor go flat. The bright fans follow the lamps and the eye:
// a brushed groove lights up when it lies square to the way half between the two. The minute marks are drawn there as well and stay sharp at
// any distance; TIMEX and the code come from one canvas.
import * as THREE from '../../vendor/three.module.js';
import { fade, fading } from '../../kit/left.js';
import { lathe, flatRing } from '../../kit/geo.js';
import { lifted } from './finish.js';
import { NUMERALS } from './numerals.js';
import { timex, plainArc, CODE } from './lettering.js';
import { Skin } from './hands.js';

const DEG = Math.PI / 180, f = (v) => v.toFixed(5);
// NOT IN DIMS: the plate's tones on the screen. [R] the maker's front flattened, medians at radius 5 and 8 all round: (153,146,138) in the
// dark sectors, (191,186,178) in the fans; the rim's peak at radius 13.2 is (216,212,206) there and (219,219,220) on quillandpad-1
const SHADE = [148, 141, 133], BRIGHT = [195, 190, 182], HOT = [217, 213, 206], RIM = [229, 225, 218];
// NOT IN DIMS: the pressed black turns grey where it follows the rim down, at 12 and 6 and the bars beside them, not at 2, 3, 9 and 10.
// [R] quillandpad-1: (33,32,35) at radius 11.6, (116,119,126) at 12.3, about (108,112,118) at 12.6. Tilted it goes grey all over, never white: 17 has (114,115,120)
const ROLL_GREY = [104, 107, 113];
// The light a matt white dial gives back by day in the studio and in the display case: the tones above are laid on that
const DAY = 1.63, DAY_CASE = 1.63;
// The small print has a sheet of its own: two fields, one over the other, each WIDE by HIGH mm; 465 px a mm at the 2048 every phone takes
const WIDE = 4.4, HIGH = 1.1, SHEET = 2048;
const NAME = (D) => [D.nameX + D.nameW / 2, D.nameY], CODE_MID = (D) => [0, -D.codeR + 0.07];

// NOT IN DIMS: the code's strokes and how wide its digits run. [R] quillandpad-1 flattened: a 2 is 0.25 wide and 0.27 high, its stroke about 0.035
const CODE_WEIGHT = 0.15, CODE_STRETCH = 1.25;

// ------------------------------------------------------------------------------------------------ print

function printCanvas(D, size) {
  const c = document.createElement('canvas'); c.width = size; c.height = size / 2;
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / WIDE;
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  const field = (row, [cx, cy], draw) => { x.save(); x.setTransform(k, 0, 0, -k, size / 2, size / 4 * (row + 0.5)); x.beginPath(); x.rect(-WIDE / 2, -HIGH / 2, WIDE, HIGH); x.clip(); x.translate(-cx, -cy); x.fillStyle = '#fff'; draw(); x.restore(); };
  field(0, NAME(D), () => { x.translate(...NAME(D)); timex(x, D.nameCap, { weight: D.nameStroke / D.nameCap, width: D.nameW }); });
  // digit by digit, so that their middles lie codeStep apart; read from inside the dial, the first is on the left
  field(1, CODE_MID(D), () => [...CODE].forEach((ch, i, all) => plainArc(x, ch, D.codeR, 180 + ((all.length - 1) / 2 - i) * D.codeStep, D.codeCap, { inward: true, weight: CODE_WEIGHT, stretch: CODE_STRETCH })));
  return { c, x };
}

// ------------------------------------------------------------------------------------------------ the plate

const screen = ([r, g, b]) => new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);

const HEAD = (D) => `
varying vec3 vAt; varying vec3 vAcross; varying vec3 vUp; varying vec3 vMiddle;
uniform vec3 uShade, uBright, uHot, uRim, uInk; uniform sampler2D uPrint; uniform float uDeep;
const vec3 LIGHT = vec3( 0.2126, 0.7152, 0.0722 );
// the light that must leave a surface for the screen to show the colour c: the page's Neutral tone curve turned back (good below its shoulder)
vec3 sent( vec3 c ) { float low = min( c.r, min( c.g, c.b ) ); return c + ( low < 0.04 ? sqrt( max( low, 0.0 ) / 6.25 ) - low : 0.04 ); }

const float FRONT = 0.366;        // how far the half way leans, seen straight on by the studio's main lamp
/** How brightly the grooves at \`at\` answer a lamp, 0 to 1. fall: how steeply the plate drops there; lean: a groove's own tilt. */
float fan( vec2 at, vec2 ray, vec3 eye, vec3 lamp, float fall, float lean ) {
  vec3 p = vec3( at, 0.0 ), mid = normalize( normalize( eye ) + normalize( lamp ) ), here = normalize( normalize( eye - p ) + normalize( lamp - p ) );
  float off = length( mid.xy ), held = clamp( off, 0.27, 0.62 );         // held: the whole dial never lights up at once
  float across = dot( ray, mid.xy ) * held / max( off, 0.02 ) + dot( ray, here.xy - mid.xy ) - fall * here.z + lean, u = min( abs( across ) / held, 1.0 );
  return pow( max( 1.0 - u * u, 1e-4 ), 1.35 * held * held / ( FRONT * FRONT ) );
}

float chance( int a, int b, int c ) {
  uvec3 v = uvec3( ivec3( a, b, c ) ) * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z;
  return float( v.x ) / 4294967296.0 - 0.5;
}
float stroke( int id, int layer, float r, float run ) {
  float s = r / run + 9.0 * chance( id, layer, 7 ), i = floor( s );
  return mix( chance( id, layer, int( i ) + 90 ), chance( id, layer, int( i ) + 91 ), smoothstep( 0.0, 1.0, s - i ) );
}
/** Brushing: strokes \`wide\` mm across at every radius (their number doubles outwards), \`run\` mm long; finer than the screen's dots they fade. */
float brushing( float r, float turn, float wide, float run, int layer, float dots ) {
  float level = log2( 6.2831853 * r / wide ), low = floor( level ), sum = 0.0;
  for ( int k = 0; k < 2; k ++ ) {
    float count = exp2( low + float( k ) ), p = turn * count, i = floor( p );
    int n = int( count + 0.5 ), id = int( i ), tag = layer + int( low ) + k;
    sum += mix( stroke( id % n, tag, r, run ), stroke( ( id + 1 ) % n, tag, r, run ), smoothstep( 0.0, 1.0, p - i ) ) * ( k == 0 ? 1.0 - level + low : level - low );
  }
  return sum * ( 1.0 - smoothstep( 0.5, 1.6, dots / wide ) );
}
/** The share of a screen dot, \`dots\` wide, that lies between -half and half. */
float covered( float x, float half_, float dots ) { return ( clamp( x + 0.5 * dots, - half_, half_ ) - clamp( x - 0.5 * dots, - half_, half_ ) ) / dots; }
`;

const BODY = (D) => `{
  mat3 own = mat3( vAcross, vUp, cross( vAcross, vUp ) );               // the dial's axes, seen from the camera
  vec3 eye = - vMiddle * own; eye *= max( 1.0, 150.0 / length( eye ) );        // from close by the fans would bend out of shape
  vec3 key = vec3( -0.42, 0.534, 0.734 ), side = vec3( 0.86, 0.18, 0.47 );
  #if NUM_DIR_LIGHTS > 1
    key = directionalLights[ 0 ].direction * own; side = directionalLights[ 1 ].direction * own;
  #endif
  key = normalize( vec3( key.xy, max( key.z, 0.05 ) ) ) * 165.0; side = normalize( vec3( side.xy, max( side.z, 0.05 ) ) ) * 165.0;

  vec2 at = vAt.xy, dx = dFdx( at ), dy = dFdy( at );
  float r = max( length( at ), 0.5 ), turn = atan( at.x, at.y ) / 6.2831853 + 0.5;
  vec2 ray = at / max( length( at ), 1e-3 ), round_ = vec2( ray.y, - ray.x );
  float dots = max( abs( dot( dx, round_ ) ) + abs( dot( dy, round_ ) ), 1e-4 );
  float fall = max( r - ${f(D.rollR)}, 0.0 ) * ${f(2 * D.rollDrop / (D.dialR - D.rollR) ** 2)};

  float fine = brushing( r, turn, 0.026, 1.6, 0, dots ), broad = brushing( r, turn, 0.075, 2.6, 40, dots ), soft = brushing( r, turn, 0.32, 8.0, 80, dots );
  float grain = 0.95 * fine + 0.32 * broad + 0.16 * soft, lean = 0.1 * grain;
  float one = fan( at, ray, eye, key, fall, lean ), two = fan( at, ray, eye, side, fall, lean ), light = 1.0 - ( 1.0 - one ) * ( 1.0 - 0.4 * two );
  vec3 h = normalize( normalize( eye - vec3( at, 0.0 ) ) + normalize( key - vec3( at, 0.0 ) ) );
  float flare = exp( - dot( h.xy, h.xy ) / 0.02 ) * one * one;                  // where the lamp itself would stand in the mirror
  vec3 tone = mix( mix( uShade, uBright, light ), uHot, 0.85 * flare );

  // the rolled rim gathers light from all round: lighter outwards, with a little less of the brushing
  float rim = pow( smoothstep( 10.3, 13.2, r ), 1.7 );
  tone = mix( tone, uRim * ( 0.88 + 0.12 * light ), rim * ( 0.9 + 0.1 * light ) );
  tone *= 1.0 + 0.4 * grain * ( 1.0 - 0.7 * rim );        // [R] between the maker's soft picture (1.2 % of the tone) and quillandpad-1 (5 %)
  tone *= 1.0 - 0.52 * smoothstep( 13.3, ${f(D.dialR)}, r );

  // print: the sixty marks, and the two fields of the canvas
  float a = ( floor( turn * 60.0 + 0.5 ) / 60.0 - 0.5 ) * 6.2831853; vec2 out_ = vec2( sin( a ), cos( a ) ), over = vec2( out_.y, - out_.x );
  float ink = covered( dot( at, over ), ${f(D.tickW / 2)}, max( abs( dot( dx, over ) ) + abs( dot( dy, over ) ), 1e-4 ) )
    * covered( dot( at, out_ ) - ${f((D.tickIn + D.tickOut) / 2)}, ${f((D.tickOut - D.tickIn) / 2)}, max( abs( dot( dx, out_ ) ) + abs( dot( dy, out_ ) ), 1e-4 ) );
  vec2 size = vec2( ${f(WIDE)}, ${f(2 * HIGH)} ), n = at - vec2( ${NAME(D).map(f)} ), c = at - vec2( ${CODE_MID(D).map(f)} ), half_ = vec2( ${f(WIDE / 2 - 0.02)}, ${f(HIGH / 2 - 0.02)} );
  float name = textureGrad( uPrint, n / size + vec2( 0.5, 0.75 ), 0.7 * dx / size, 0.7 * dy / size ).r, code = textureGrad( uPrint, c / size + vec2( 0.5, 0.25 ), 0.7 * dx / size, 0.7 * dy / size ).r;
  if ( all( lessThan( abs( n ), half_ ) ) ) ink = max( ink, name );
  if ( all( lessThan( abs( c ), half_ ) ) ) ink = max( ink, code );
  tone = mix( tone, uInk, ink );

  // the light that falls here by day is 1; a shadow is warm ([R] quillandpad-17: (177,156,128) under the counterweight)
  float day = ${f(DAY)}, warm = 1.0;
  #ifdef USE_ENVMAP
    day = mix( ${f(DAY_CASE)}, day, smoothstep( 0.15, 0.6, envMapIntensity / left ) );
    warm = smoothstep( 0.05, 0.1, envMapIntensity / left );         // at night the whole dial is dark, not in a warm shadow
  #endif
  // in the lights of an evening on the wrist (left below 1) shade is what is darker than that light, a lamp may be brighter than it, and its colour tells
  float full = dot( outgoingLight, LIGHT ) / ( day * left ), lit = min( full, 1.03 ), lamp = left < 1.0 ? max( full / 1.03, 1.0 ) : 1.0;
  vec3 hue = mix( vec3( 1.0 ), outgoingLight / max( dot( outgoingLight, LIGHT ), 1e-5 ), 1.0 - left );
  outgoingLight = min( tone * pow( vec3( max( lit, 1e-4 ) ), mix( vec3( 1.0 ), vec3( 0.7, 1.1, 1.75 ), warm ) ) * left * lamp * hue, vec3( 0.755 ) );
  outgoingLight = mix( sent( outgoingLight ), outgoingLight, uDeep );      // the page darkens deep shade once more, and in the dark this dial must not escape it
}
#include <opaque_fragment>`;

/** Puts lines into three.js's own shader; a line it no longer has is an error, not a silent miss. */
function hook(m, key, { uniforms = {}, vertex = [], head = '', swaps = [] }) {
  const put = (src, [from, to]) => { if (!src.includes(from)) throw new Error(`the page's shader has no ${from}`); return src.replace(from, () => to); };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms); fade(s); s.vertexShader = vertex.reduce(put, s.vertexShader); s.fragmentShader = [['void main() {', `${head}\nvoid main() {`], ...swaps].reduce(put, s.fragmentShader); };
  m.customProgramCacheKey = () => `marlin ${key} 2`;
  return fading(m);
}
const PLACE = (D) => [['void main() {', 'varying vec3 vAt; varying vec3 vAcross; varying vec3 vUp; varying vec3 vMiddle;\nvoid main() {'], ['#include <begin_vertex>', `#include <begin_vertex>
  vAt = position; vMiddle = ( modelViewMatrix * vec4( 0.0, 0.0, ${f(D.dialTop)}, 1.0 ) ).xyz;
  vAcross = normalize( ( modelViewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz ); vUp = normalize( ( modelViewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );`]];

function plateMaterial(D, F, print) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 0, specularIntensity: 0 });
  m.userData.sparkle = { room: 'soft', strength: 1 };       // the display case gives matt parts half its room; the dial takes all of it
  const tones = Object.fromEntries(Object.entries({ uShade: SHADE, uBright: BRIGHT, uHot: HOT, uRim: RIM }).map(([k, v]) => [k, { value: screen(v) }]));
  const deep = { value: 0 };       // 1 on the wrist where there is hardly any light at all, such as under a new moon
  m.onBeforeRender = (_, scene) => { const by = m.envMap ? m.envMapIntensity : scene.environmentIntensity; deep.value = scene.children.some((o) => o.name === 'wrist') ? 1 - THREE.MathUtils.smoothstep(by, 0.003, 0.06) : 0; };
  return hook(m, 'plate', { uniforms: { ...tones, uDeep: deep, uInk: { value: new THREE.Color(F.COL.ink) }, uPrint: { value: print } }, vertex: PLACE(D), head: HEAD(D), swaps: [
    ['#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( cross( vAcross, vUp ) );'],        // the roll is not a shadow: the light is taken as on the flat
    ['#include <opaque_fragment>', BODY(D)]] });
}

// ------------------------------------------------------------------------------------------------ numerals and bars

/** A smooth closed curve through the traced points (centripetal, so long sides stay straight), cut into steps of at most `step` mm. */
function smooth(pts, step = 0.1) {
  const n = pts.length, out = [], knot = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 0; i < n; i++) {
    const p = [-1, 0, 1, 2].map((k) => pts[(i + k + n) % n]), t = [0]; for (let k = 0; k < 3; k++) t.push(t[k] + knot(p[k], p[k + 1]));
    const count = Math.max(1, Math.ceil(Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) / step));
    for (let s = 0; s < count; s++) {
      const u = t[1] + (t[2] - t[1]) * s / count, mix = (a, b, ta, tb) => [0, 1].map((q) => (a[q] * (tb - u) + b[q] * (u - ta)) / (tb - ta));
      const a1 = mix(p[0], p[1], t[0], t[1]), a2 = mix(p[1], p[2], t[1], t[2]), a3 = mix(p[2], p[3], t[2], t[3]);
      out.push(mix(mix(a1, a2, t[0], t[2]), mix(a2, a3, t[1], t[3]), t[1], t[2]));
    }
  }
  return out;
}
/** The outline moved out by d along its own normals (a hole, running clockwise, moves into itself). Points that would cross are drawn together. */
function grown(pts, d) {
  const n = pts.length, q = pts.map((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [p[0] + d * x / l, p[1] + d * y / l]; });
  for (let pass = 0; pass < 12; pass++) {
    let crossed = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, u = [pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]], v = [q[j][0] - q[i][0], q[j][1] - q[i][1]];
      if (u[0] * v[0] + u[1] * v[1] < -1e-9) { const m = [(q[i][0] + q[j][0]) / 2, (q[i][1] + q[j][1]) / 2]; q[i] = m; q[j] = [...m]; crossed++; }
    }
    if (!crossed) break;
  }
  return q;
}
/** Halves every side longer than `most` until none is left; neighbours halve the same side, so no gap opens. */
function split(tri, most, out) {
  const l = [0, 1, 2].map((i) => { const a = tri[i], b = tri[(i + 1) % 3]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }), k = l.indexOf(Math.max(...l));
  if (l[k] <= most) { out.push(tri); return; }
  const a = tri[k], b = tri[(k + 1) % 3], c = tri[(k + 2) % 3], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  split([a, m, c], most, out); split([m, b, c], most, out);
}

function markers(D, warnings) {
  const lip = new Skin(), black = new Skin(), up = D.raise, z = (p) => D.dialZ(Math.hypot(p[0], p[1])), k = 2 * D.rollDrop / (D.dialR - D.rollR) ** 2;
  const lean = (p) => { const r = Math.hypot(p[0], p[1]), s = Math.max(0, r - D.rollR) * k, l = Math.hypot(1, s); return [p[0] / r * s / l, p[1] / r * s / l, 1 / l]; };
  const shapes = Object.values(NUMERALS).flat().map(({ outer, holes = [] }) => ({ outer: smooth(outer), holes: holes.map((h) => smooth(h)) }));
  const w = D.markW / 2;
  for (let h = 1; h < 12; h += 2) {
    const line = [], a = -h * 30 * DEG, c = Math.cos(a), s = Math.sin(a), side = 34;
    for (const [mid, from] of [[D.markOut - w, 0], [D.markIn + w, Math.PI]]) for (let i = 0; i <= 14; i++) line.push([w * Math.cos(from + Math.PI * i / 14), mid + w * Math.sin(from + Math.PI * i / 14)]);
    const cut = line.flatMap((p, i) => { const q = line[(i + 1) % line.length], n = Math.hypot(q[0] - p[0], q[1] - p[1]) > 1 ? side : 1; return Array.from({ length: n }, (_, j) => [p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]); });
    shapes.push({ outer: cut.map(([x, y]) => [x * c - y * s, x * s + y * c]), holes: [] });
  }
  let worst = 0;
  for (const { outer, holes } of shapes) {
    // the slope, from a foot just under the dial over a soft shoulder to the edge of the black
    for (const line of [outer, ...holes]) {
      const foot = grown(line, D.lip + 0.02), part = (t) => line.map((p, i) => [p[0] + (foot[i][0] - p[0]) * t, p[1] + (foot[i][1] - p[1]) * t]);
      lip.sweep([[1, -0.035], [0.74, 0.02], [0.42, up - 0.022], [0.2, up - 0.004], [0, up]].map(([t, h]) => [part(t), (p) => z(p) + h]), { smooth: true, crease: 1.2 });
    }
    const v = (list) => list.map((p) => new THREE.Vector2(...p)), all = [outer, ...holes].flat(), cuts = [];
    for (const t of THREE.ShapeUtils.triangulateShape(v(outer), holes.map(v))) split(t.map((i) => all[i]), 0.3, cuts);
    for (const [A, B, C] of cuts) {
      const left = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      for (const p of left ? [A, B, C] : [A, C, B]) black.put(p, z(p) + up, lean(p), [1, 1, 1]);
      worst = Math.max(worst, Math.abs((z(A) + z(B) + z(C)) / 3 - z([(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3])));
    }
  }
  if (worst > 0.01) warnings.push(`dial: a numeral's top leaves the dial's curve by ${worst.toFixed(3)} mm`);
  return { lip: lip.geometry(false), black: black.geometry(false) };
}

// ------------------------------------------------------------------------------------------------ the part

export function buildDial({ F, D, renderer, report }) {
  const group = new THREE.Group(), own = [], began = performance.now(); group.name = 'dial';
  let triangles = 0;
  const add = (name, g, m, take = false) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = take; group.add(o); own.push(g); triangles += (g.index ? g.index.count : g.attributes.position.count) / 3; return o; };

  const size = Math.min(SHEET, renderer ? renderer.capabilities.maxTextureSize : SHEET), { c, x } = printCanvas(D, size), print = new THREE.CanvasTexture(c); own.push(print);
  print.colorSpace = THREE.NoColorSpace; print.anisotropy = renderer ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 8;
  const inked = (row) => { const d = x.getImageData(0, size / 4 * row, size, size / 4).data; let n = 0; for (let i = 0; i < d.length; i += 64) if (d[i] > 128) n++; return n / (d.length / 64); };
  if (inked(0) < 0.02 || inked(1) < 0.005) report.warnings.push('dial: the print did not reach its canvas');

  const face = []; for (let i = 0; i <= 28; i++) { const r = D.dialR - (D.dialR - D.rollR + 0.3) * i / 28; face.push([r, D.dialZ(r)]); }
  const plate = plateMaterial(D, F, print); own.push(plate);
  add('dial plate', lathe([[[D.dialR, D.dialZ(D.dialR) - D.dialT], face[0]], [...face, [6, D.dialTop], [0.001, D.dialTop]]], { segs: 256 }), plate, true);
  add('dial underside', flatRing(0, D.dialR, D.dialZ(D.dialR) - D.dialT, { segs: 96, down: true }), F.dark);

  const set = markers(D, report.warnings);
  const edge = lifted(new THREE.MeshPhysicalMaterial({ color: F.COL.markerLip, metalness: 1, roughness: 0.3 }), 0.36, 0.32); own.push(edge);
  add('pressed edges', set.lip, edge);
  const ink = hook(new THREE.MeshPhysicalMaterial({ color: F.COL.marker, metalness: 0, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.14 }), 'pressed black', {
    uniforms: { uRoll: { value: screen(ROLL_GREY) } }, vertex: PLACE(D), head: 'varying vec3 vAt; uniform vec3 uRoll;',
    swaps: [['#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
        float out_ = length( vAt.xy );
        outgoingLight /= 1.0 + dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) / 0.24;
        outgoingLight = max( outgoingLight, ( uRoll + 0.04 ) * smoothstep( 11.85, 12.4, out_ ) * smoothstep( 0.6, 0.86, abs( vAt.y ) / out_ ) * smoothstep( 0.05, 0.1, envMapIntensity / left ) * left );
      #endif
      #include <opaque_fragment>`]],
  }); own.push(fading(ink));
  add('pressed numerals and bars', set.black, ink);

  for (const g of own) if (g.attributes) for (const key of ['position', 'normal']) if (!g.attributes[key].array.every(Number.isFinite)) report.warnings.push(`dial: a broken ${key}`);
  report.dial = { triangles, paintedInMs: Math.round(performance.now() - began) };
  return { group, dispose() { for (const o of own) o.dispose(); } };
}
