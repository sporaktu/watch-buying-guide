// The dial: a plate with a sunk round for the small seconds, its print, and the numerals, which stand on it: the lume and the line round it
// are two thin plates, so that their edges catch the light. The print (track, star, words, figures) is painted once, white on black, as a mask; the
// shader takes its color from it and draws its edge sharp at any distance. The brushing and the fine circles are worked out in the shader, so there is
// nothing to paint and no dots to run out of; lines finer than the screen's dots fade into their mean tone.
//
// The light: every color here is the one the screen shows by day. The surfaces take from the lamps and the room how much light there is, never its
// color, so the white cannot go tan under a lamp, nor bleach when the watch tips. The hands' lume takes the same light (hands.js).
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { plate } from '../../kit/finishes.js';
import { faceOf } from './faces.js';
import { STAR, NAME, SWISS_34, SWISS_30, FIGURES } from './lettering.js';
import { LEANING, SQUARE as SQUARE_34 } from './numerals-34.js';
import { SQUARE as SQUARE_30, ROMAN } from './numerals-30.js';

const f = (v) => v.toFixed(5), TAU = 2 * Math.PI;

// NOT IN DIMS: where things stand on the dial [R] Hamilton's fronts at the scales of research/watch3d/hamilton-cushion.md, each line's middle; the 34's from three
// fronts, the 30's from three, within 0.05 mm of each other.
//   subY      the round's middle. D.subY is ETA's 6.45; the six fronts give 6.57 to 6.63 both for the round and for the pin of its hand
//   out, in   the middles of the track's two lines, [at 3 and 9, at 12 and 6, corner]: D.trackOut and D.trackIn lie 0.1 to 0.2 mm further out
//   line, thin, thick   how wide the lines, the minute marks and the five minute marks are
//   dots, short, long   the small seconds: [distance, radius], [from, to, width], [from, to, width]
//   rim       the sunk round: where its slope begins and ends. name, swiss: how far the traced words move to lie on the fronts
const PLACES = {
  34: { subY: -6.62, out: [12.72, 12.73, 14.24], in: [11.83, 11.8, 13.24], line: 0.116, thin: 0.085, thick: 0.305, dots: [3.667, 0.186], short: [3.425, 3.88, 0.1], long: [2.715, 3.88, 0.138], rim: [4.1, 3.95], figures: 1.237,
    name: [-0.02, -0.034], swiss: [0.018, -0.004] },
  30: { subY: -6.6, out: [11.57, 11.57, 13.11], in: [10.72, 10.72, 12.15], line: 0.114, thin: 0.085, thick: 0.28, dots: [2.967, 0.146], short: [2.783, 3.133, 0.091], long: [2.21, 3.14, 0.112], rim: [3.34, 3.24], figures: 1,
    name: [-0.027, -0.13], swiss: [0.02, -0.03] },
};
const HOLE = [0.7, 0.26];      // [E] the holes for the hour hand's tube and for the small seconds' pin
const SUNK = 0.1;            // [E] how deep the small seconds lie; its slope is 0.15 wide on the 34 [R]
const RING = 0.0926;         // [R] from circle to circle: silver 0.0927, black 0.0925, beige 0.0923
const RISE = { line: 0.035, lume: 0.05, roman: 0.035 };      // [R] about 0.05, from the edges' light in Fratello's macros 24 and 30
export const placesOf = (size) => PLACES[size.over.across];

// ------------------------------------------------------------------------------------------------- the light

// how much light a white matt face gives back by day, in the studio and in the display case: what the colors are laid on
const DAY = 1.59, DAY_CASE = 1.57;
const SENT = `
const vec3 LIGHT = vec3( 0.2126, 0.7152, 0.0722 );
// the light that must leave a surface for the screen to show the color c: the page's Neutral tone curve turned back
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

/** Puts lines into three.js's own shader; a line it no longer has is an error, not a silent miss. */
function hook(m, key, { uniforms, vertex = [], head, swaps }) {
  const put = (src, [from, to]) => { if (!src.includes(from)) throw new Error(`the page's shader has no ${from}`); return src.replace(from, () => to); };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms); s.vertexShader = vertex.reduce(put, s.vertexShader); s.fragmentShader = [['void main() {', `${head}\nvoid main() {`], ...swaps].reduce(put, s.fragmentShader); };
  m.customProgramCacheKey = () => `hamilton cushion ${key}`;
  return m;
}

const LIT = `
  float day = ${f(DAY)}, box = 0.0;
  #ifdef USE_ENVMAP
    box = step( envMapIntensity, 0.6 ); day = mix( day, ${f(DAY_CASE)}, box );      // the display case
  #endif
  float lit = dot( totalDiffuse, LIGHT ) / day, gloss = dot( totalSpecular, LIGHT ) * mix( 1.0, 0.6, box );`;

/**
 * A matt or glossy material of one color that takes the dial's light. lamp: a color the wrist view dims at dusk, as it does paint; lume is left out of that
 * dimming (kit/wrist.js) and would outshine the dial, so it is given the color of something painted beside it. was: that color by day.
 * most: how far its edges may shine over the color. gloss: how much of the room's reflection it adds, and at most.
 */
export function dialLit(color, { lamp = null, was = 1, rough = 0.6, most = 1.06, gloss = 0, grain = 0 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: rough, metalness: 0 });
  m.userData.sparkle = { room: 'soft', strength: 1 };
  return hook(m, `lit ${!!lamp} ${most} ${gloss} ${grain}`, {
    uniforms: { uTone: { value: new THREE.Color(color) }, uLamp: { value: lamp || new THREE.Color(1, 1, 1) }, uWas: { value: was } },
    vertex: [['void main() {', 'varying vec3 vAt;\nvoid main() {'], ['#include <begin_vertex>', '#include <begin_vertex>\n  vAt = position;']],
    head: `varying vec3 vAt; uniform vec3 uTone, uLamp; uniform float uWas;${SENT}`,
    swaps: [['#include <opaque_fragment>', `{${LIT}
  lit = min( pow( lit * dot( uLamp, LIGHT ) / uWas, 1.35 ), ${f(most)} );
  ${grain ? `float dots = max( length( dFdx( vAt.xy ) ), length( dFdy( vAt.xy ) ) ); lit *= 1.0 + ${f(grain)} * ( grain( vAt.xy, 0.03, dots ) + 0.6 * grain( vAt.xy + 3.3, 0.075, dots ) );` : ''}
  outgoingLight = sent( uTone * lit + ${f(gloss)} * gloss / ( 1.0 + gloss * 3.0 ) ) + totalEmissiveRadiance;
}
#include <opaque_fragment>`]],
  });
}

// ------------------------------------------------------------------------------------------------- the plate

// How the ground answers. flat and round (the small seconds) set `tone`, the color by day, from `at` (mm), `from` (the way out from the middle), `dots` (mm a dot).
// fan(): the light of hairs or grooves that run along `along`, under a lamp at `lamp` over the page: brightest where they lie square to the plane between lamp and eye.
const FAN = `
vec2 leaning( vec3 lamp ) { vec3 h = normalize( normalize( vViewPosition ) + normalize( ( viewMatrix * vec4( lamp, 0.0 ) ).xyz ) ); return vec2( dot( h, vAcross ), dot( h, vUp ) ); }
float fan( vec2 along, vec3 lamp, float narrow ) {
  vec2 lean = leaning( lamp ); float q = dot( along, lean ); return exp( -narrow * q * q / ( 0.129 + 0.5 * max( dot( lean, lean ) - 0.129, 0.0 ) ) );
}
/** Hairs that run out from the middle. */
float hairs( vec2 at, float dots ) {
  float far = max( length( at ), 0.4 ), turn = atan( at.x, at.y ), wide = dots * 9.0 / far;
  return grain( vec2( turn * 9.0, far * 0.028 ), 0.016, wide ) + 0.75 * grain( vec2( turn * 9.0 + 5.0, far * 0.07 ), 0.034, wide ) + 0.3 * grain( vec2( turn * 9.0 + 11.0, far * 0.07 ), 0.09, wide );
}
const vec3 SIDE = vec3( -112.0, 18.0, 122.0 );      // the lamp of the pictures: the fan stands towards 12 and 6 on the front [R], and walks as the watch turns
float rings( float far, float dots ) { return cos( far * ${f(TAU / RING)} ) * ( 1.0 - smoothstep( 0.25, 0.5, dots / ${f(RING)} ) ); }`;
const GROUND = {
  // [R] the front at 5 mm, by clock angle: 245 at 12, 236 at 1:30, 225 at 2:30, 205 at 4, 230 at 5 and 7, 187 at 8, 199 at 9, 212 at 10:30; the close picture 208, 210,
  // 203, 204, 214 and 195, 164, 174, 212: brightest up and down, and the right side lighter than the left. Both parts follow the lamp and the eye
  sunray: {
    flat: `float s = clamp( fan( from, SIDE, 2.1 ) + 0.04 - 0.62 * dot( from, leaning( SIDE ) ), -0.12, 1.04 );
    tone = mix( uShade, uGround, s ) * ( 1.0 + 0.12 * hairs( at, dots ) + 0.03 * grain( at, 0.03, dots ) );`,
    // the circles turn the fan by a quarter: bright at 3 and 9 [R] close picture 240 there, 150 above and below beside a ground of 209
    round: `float s = fan( vec2( in_.y, -in_.x ), SIDE, 2.6 );
    tone = mix( uShade * 0.93, uGround * 1.03, s ) * ( 1.0 + 0.13 * uRings * rings( far, dots ) );`,
  },
  // quiet: twice as light in the fan as beside it, and both nearly black
  gloss: {
    flat: 'tone = mix( uShade, uGround, fan( from, SIDE, 2.0 ) ) * ( 1.0 + 0.3 * hairs( at, dots ) );',
    round: 'float s = fan( vec2( in_.y, -in_.x ), SIDE, 2.0 ); tone = mix( uShade, uGround, s ) + uRings * ( 0.012 + 0.05 * s ) * ( 0.5 + 0.5 * rings( far, dots ) );',
  },
  matt: {
    flat: 'tone = uGround * ( 1.0 + 0.075 * grain( at, 0.035, dots ) + 0.05 * grain( at + 7.3, 0.012, dots ) + 0.045 * grain( at + 3.1, 0.1, dots ) );',
    round: 'tone = uGround * ( 1.0 + 0.04 * grain( at, 0.035, dots ) + 0.13 * uRings * rings( far, dots ) );',
  },
  enamel: { flat: 'tone = uGround;', round: 'tone = uGround;' },
};
const GLOSS = { sunray: [0.9, 0], gloss: [0.09, 0.022], matt: [1, 0], enamel: [0.1, 0.02] };      // roughness; the most that the mirrored room adds

function plateMaterial(print, half, face, P) {
  const [rough, most] = GLOSS[face.finish], g = GROUND[face.finish];
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: rough, metalness: 0 });
  m.userData.sparkle = { room: most ? 'sharp' : 'soft', strength: 1 };
  return hook(m, `plate ${face.finish}`, {
    uniforms: {
      uPrint: { value: print }, uGround: { value: new THREE.Color(face.ground) }, uShade: { value: new THREE.Color(face.shade ?? face.ground) }, uInk: { value: new THREE.Color(face.ink) },
      uHalf: { value: half }, uTexel: { value: 2 * half / print.image.width }, uSub: { value: new THREE.Vector3(0, P.subY, P.rim[0] + 0.01) }, uRings: { value: face.rings },
    },
    vertex: [['void main() {', 'varying vec3 vAt, vFace, vAcross, vUp;\nvoid main() {'], ['#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = vec3( 0.0, 0.0, 1.0 );      // the slope is lit like the flat; its own shade is drawn below'], ['#include <begin_vertex>', `#include <begin_vertex>
  vAt = position; vFace = normal; vAcross = normalize( ( modelViewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz ); vUp = normalize( ( modelViewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );`]],
    head: `varying vec3 vAt, vFace, vAcross, vUp; uniform sampler2D uPrint; uniform vec3 uGround, uShade, uInk, uSub; uniform float uHalf, uTexel, uRings;${SENT}${FAN}`,
    swaps: [['#include <opaque_fragment>', `{${LIT}
  lit = pow( min( lit, 1.03 ), 1.15 );
  vec2 at = vAt.xy, in_ = at - uSub.xy; float far = length( in_ ), dots = max( max( length( dFdx( at ) ), length( dFdy( at ) ) ), 1e-4 );
  in_ /= max( far, 1e-3 ); vec2 from = at / max( length( at ), 1e-3 );
  // the print's edge: the picture's own blur is taken back where the screen shows more than the picture has
  float ink = clamp( ( texture2D( uPrint, at / ( 2.0 * uHalf ) + 0.5 ).r - 0.5 ) * max( uTexel / dots * 1.2, 1.0 ) + 0.5, 0.0, 1.0 );
  vec3 tone = uGround;
  if ( far < uSub.z ) { ${g.round} } else { ${g.flat} }
  if ( far < uSub.z ) ink *= 1.0 - 0.13 * uRings * smoothstep( 0.2, 1.0, rings( far, dots ) );      // [R] the print lies thinner over the circles' crests
  // the slope round the small seconds turns towards the lamp or away from it: [R] on the pale dials 8 to 15 % darker at the top, 5 % lighter at the foot
  vec3 lamp = normalize( ( viewMatrix * vec4( -70.0, 89.0, 122.0, 0.0 ) ).xyz );      // the page's key lamp, kit/stage.js
  if ( vFace.z < 0.95 ) tone *= ${face.finish === 'gloss' ? '1.4' : face.finish === 'sunray' ? '1.02' : '0.98'} * exp( ${face.finish === 'enamel' ? '0.28' : face.finish === 'matt' ? '0.3' : '0.4'} * dot( vFace.xy, vec2( dot( lamp, vAcross ), dot( lamp, vUp ) ) ) );
  vec3 shown = mix( tone, uInk, ink ) * lit;
  ${most ? `shown += ${f(most)} * gloss / ( 1.0 + gloss ) * ( 1.0 - ink * 0.5 );` : ''}
  outgoingLight = sent( shown );
}
#include <opaque_fragment>`]],
  });
}

// ------------------------------------------------------------------------------------------------- the print

/** A traced line as points: a curve gets a step for every five degrees it turns, so that it stays round at the closest zoom. */
function points(path) {
  const out = []; let [x, y] = path[0];
  const turn = (a, b) => { const la = Math.hypot(...a), lb = Math.hypot(...b); return la < 1e-4 || lb < 1e-4 ? 0 : Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / la / lb))); };
  for (const q of path.slice(1)) {
    if (q.length === 2) out.push([q[0], q[1]]);
    else {
      const u0 = [q[0] - x, q[1] - y], u1 = [q[2] - q[0], q[3] - q[1]], u2 = [q[4] - q[2], q[5] - q[3]], n = Math.max(3, Math.min(30, Math.ceil((turn(u0, u1) + turn(u1, u2)) / 0.087)));
      for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; out.push([a * x + b * q[0] + c * q[2] + d * q[4], a * y + b * q[1] + c * q[3] + d * q[5]]); }
    }
    [x, y] = q.slice(-2);
  }
  return out;
}

/** Everything flat on the dial, in white on black, in mm with y up. */
function paint(x, size, face, P) {
  const big = size.over.across === 34, trace = (path) => { x.moveTo(path[0][0], path[0][1]); for (const q of path.slice(1)) { if (q.length === 2) x.lineTo(q[0], q[1]); else x.bezierCurveTo(...q); } x.closePath(); };
  /** Traced outlines, printed `bold` mm wider on each side (thinner when negative). */
  const print = (paths, [dx, dy] = [0, 0], k = 1, bold = face.bold) => {
    x.save(); x.translate(dx, dy); x.scale(k, k); x.beginPath(); paths.forEach(trace); x.fill();
    if (bold) { x.lineJoin = 'round'; x.lineWidth = Math.abs(bold) * 2 / k; if (bold < 0) x.strokeStyle = '#000'; x.stroke(); }
    x.restore();
  };
  const wide = (w) => w + 2 * Math.max(face.bold, 0);
  // the railway track: two lines with sharp corners on the diagonals, a mark each minute
  x.lineJoin = 'miter'; x.miterLimit = 8; x.lineWidth = wide(P.line);
  for (const l of [P.out, P.in]) { x.beginPath(); size.cushion(l, { n: 48 }).forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.stroke(); }
  for (let n = 0; n < 60; n++) {
    const a = Math.PI / 2 - n * TAU / 60, r0 = size.reach(P.in, a), r1 = size.reach(P.out, a);
    x.lineWidth = wide(n % 5 ? P.thin : P.thick); x.beginPath(); x.moveTo(r0 * Math.cos(a), r0 * Math.sin(a)); x.lineTo(r1 * Math.cos(a), r1 * Math.sin(a)); x.stroke();
  }
  // the small seconds
  for (let n = 0; n < 60; n++) {
    const a = Math.PI / 2 - n * TAU / 60, c = Math.cos(a), s = Math.sin(a);
    if (n % 10 === 0) { x.beginPath(); x.arc(P.dots[0] * c, P.subY + P.dots[0] * s, P.dots[1] + Math.max(face.bold, 0), 0, TAU); x.fill(); continue; }
    const [r0, r1, w] = n % 5 ? P.short : P.long; x.lineWidth = wide(w); x.beginPath(); x.moveTo(r0 * c, P.subY + r0 * s); x.lineTo(r1 * c, P.subY + r1 * s); x.stroke();
  }
  // [R] on the 34 the figures are 1.237 times as large but printed with nearly the same pen
  print(Object.values(FIGURES).flat(), [0, P.subY], P.figures, face.bold - (big ? 0.004 : 0));
  print([...STAR, ...NAME], P.name); print(big ? SWISS_34 : SWISS_30, P.swiss);
}

/** The print as a texture of one channel. */
function printed(size, face, P, half, renderer) {
  const px = Math.min(4096, renderer?.capabilities?.maxTextureSize || 4096), c = document.createElement('canvas'); c.width = c.height = px;
  const x = c.getContext('2d'), k = px / (2 * half);
  x.fillStyle = '#000'; x.fillRect(0, 0, px, px); x.setTransform(k, 0, 0, -k, px / 2, px / 2); x.fillStyle = x.strokeStyle = '#fff';
  paint(x, size, face, P);
  const t = new THREE.CanvasTexture(c); t.format = THREE.RedFormat; t.colorSpace = THREE.NoColorSpace; t.anisotropy = renderer ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 8;
  return t;
}

// ------------------------------------------------------------------------------------------------- the shapes

const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
function within([x, y], p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
/** Every corner moved inwards by d, across both of its sides. */
function inset(p, d) {
  return p.map((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.hypot(c[0] - b[0], c[1] - b[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [(c[0] - b[0]) / k, (c[1] - b[1]) / k], s = d / Math.max(0.2, 1 + u[0] * v[0] + u[1] * v[1]); return [b[0] - (u[1] + v[1]) * s, b[1] + (u[0] + v[0]) * s]; });
}
/** Lines sorted into shapes: each outer one (counterclockwise) with the holes that lie in it. */
function shapes(lines) {
  const outer = lines.filter((p) => area(p) > 0).map((p) => ({ outline: p, holes: [] })).sort((a, b) => area(a.outline) - area(b.outline));
  for (const h of lines.filter((p) => area(p) < 0)) outer.find((o) => within(h[0], o.outline))?.holes.push(h);
  return outer;
}
/** Thin plates from the dial's face up, in one mesh; short of a hole or a corner if their area is not that of their lines. */
function raised(list, z, rise, bevel, report, name) {
  const parts = []; let want = 0, got = 0;
  for (const { outline, holes } of list) {
    const g = plate(outline, { holes, z0: z - 0.01, z1: z + rise, bevel, steps: 2 }), p = g.top.attributes.position;
    for (let i = 0; i < p.count; i += 3) got += Math.abs((p.getX(i + 1) - p.getX(i)) * (p.getY(i + 2) - p.getY(i)) - (p.getX(i + 2) - p.getX(i)) * (p.getY(i + 1) - p.getY(i))) / 2;
    const round = (l) => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);
    want += area(outline) + holes.reduce((s, h) => s + area(h), 0) - bevel * (round(outline) + holes.reduce((s, h) => s + round(h), 0));
    parts.push(g.top, g.edge);
  }
  if (Math.abs(got - want) > 0.03 * want) report?.warnings.push(`dial: the ${name} cover ${got.toFixed(1)} square mm, not ${want.toFixed(1)}`);
  const all = merge(parts); all.deleteAttribute('uv'); return all;
}
/** The plate in two: its printed face, with the sunk round let into it and the slope and floor of that; and the bare metal: underside, edge and the walls of both holes. */
function plateShape(size, P) {
  const { D } = size, z = D.dialZ, under = z - D.dialThick + 0.02, out = size.cushion(D.dialOpen, { n: 24, grow: 0.25 }), c = [0, P.subY], [r0, r1] = P.rim;      // 0.02 of air over the movement, whose seat is at D.dialThick
  const mesh = () => ({ pos: [], nor: [] }), face = mesh(), bare = mesh(), v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y));
  const ring = ([x, y], r, n) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(TAU * i / n), y + r * Math.sin(TAU * i / n)]), put = (g, p, m) => { g.pos.push(...p); g.nor.push(...m); };
  /** A flat face with holes, turned up (1) or down (-1). */
  const flat = (g, outline, holes, zed, m) => {
    const all = [outline, ...holes.map((h) => h.slice().reverse())], pts = all.flat();
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(v(all[0]), all.slice(1).map(v)).map((t) => t.map((i) => pts[i]))) {
      const up = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]) > 0; for (const p of up === m > 0 ? [a, b, d] : [a, d, b]) put(g, [...p, zed], [0, 0, m]);
    }
  };
  /** The wall of a line between two heights. side 1 looks out of a counterclockwise line, -1 into it. */
  const wall = (g, line, z0, z1, side) => line.forEach((a, i) => {
    const b = line[(i + 1) % line.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = [side * (b[1] - a[1]) / l, -side * (b[0] - a[0]) / l, 0], [p, q] = side > 0 ? [a, b] : [b, a];
    for (const w of [[...p, z0], [...q, z0], [...q, z1], [...p, z0], [...q, z1], [...p, z1]]) put(g, w, m);
  });
  const n = 120, low = ring(c, r1, n), high = ring(c, r0, n), middle = ring([0, 0], HOLE[0], 48), small = ring(c, HOLE[1], 32), lean = Math.atan2(SUNK, r0 - r1);
  flat(face, out, [high, middle], z, 1); flat(face, low, [small], z - SUNK, 1);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, N = (q) => { const a = TAU * q / n; return [-Math.cos(a) * Math.sin(lean), -Math.sin(a) * Math.sin(lean), Math.cos(lean)]; };
    put(face, [...low[i], z - SUNK], N(i)); put(face, [...high[i], z], N(i)); put(face, [...high[j], z], N(j)); put(face, [...low[i], z - SUNK], N(i)); put(face, [...high[j], z], N(j)); put(face, [...low[j], z - SUNK], N(j));
  }
  flat(bare, out, [middle, small], under, -1); wall(bare, out, under, z, 1); wall(bare, middle, under, z, -1); wall(bare, small, under, z - SUNK, -1);
  for (const h of [middle, small]) { flat(bare, h, [], under, -1); flat(bare, h, [], under + 0.02, 1); }      // the movement's tubes fill the holes on the real watch; open, they let lamplight through on to the strap
  return [face, bare].map(({ pos, nor }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; });
}

export default (size) => ({
  async buildDial({ M, renderer, report, model }) {
    const { D } = size, P = placesOf(size), face = faceOf(model.dial), big = size.over.across === 34, group = new THREE.Group(), own = []; group.name = 'dial';
    const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; own.push(g); group.add(o); return o; };

    const half = Math.max(D.dialOpen[0], D.dialOpen[1]) + 0.05, print = printed(size, face, P, half, renderer), m = plateMaterial(print, half, face, P); own.push(print, m);
    const [top, bare] = plateShape(size, P), metal = M.polished.clone(); metal.roughness = 0.55; metal.userData.sparkle = { room: 'soft', strength: 0.8 }; own.push(metal);
    m.side = THREE.FrontSide; add(top, m, 'dial plate').castShadow = false; add(bare, metal, 'dial, underside');      // the print is seen from the front only; the underside throws the shadow for both, or lamplight falls through the watch on to the strap

    // the numerals: lines and fillings, sorted into shapes
    let line, lume = [];
    if (face.numerals === 'roman') line = ROMAN.map((p) => points(p));
    else if (face.numerals === 'leaning') { line = LEANING.ink.map((p) => points(p)); lume = LEANING.fill.map((p) => points(p)); } else {
      const LINE = 0.12; line = [];      // [R] how wide the line round a square numeral is, on all three
      for (const { outer, holes = [] } of Object.values(big ? SQUARE_34 : SQUARE_30)) {
        for (const p of outer) { const q = inset(p, LINE); line.push(p, q.slice().reverse()); lume.push(q); }
        for (const h of holes) { const q = inset(h, -LINE); line.push(q, h.slice().reverse()); lume.push(q.slice().reverse()); }
      }
    }
    const ink = dialLit(face.line, { rough: 0.3, most: 1.3, gloss: face.numerals === 'square' && face.finish === 'gloss' ? 0.02 : 0.05 }); own.push(ink);
    add(raised(shapes(line), D.dialZ, face.numerals === 'roman' ? RISE.roman : RISE.line, 0.012, report, 'numerals'), ink, 'numerals');
    if (lume.length) {
      const fill = dialLit(face.lume, { lamp: m.color, most: 1.05, grain: 0.05 }); own.push(fill); fill.userData.lume = { color: face.glow, strength: 0.85 };
      add(raised(shapes(lume), D.dialZ, RISE.lume, 0.03, report, 'numerals\' lume'), fill, 'numerals lume');
    }
    return { group, dispose() { for (const o of own) o.dispose(); } };
  },
});
