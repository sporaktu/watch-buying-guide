// The dial: the plate (navy sunray, or one of the four sibling dials of models.js), the ring round it with the minute ticks, the
// print, the twelve applied markers with their lume, and the date window with its disc. Places and sizes are [R] off FRONT (dims.js says how); the section of the
// markers and of the window was read on CROWN, dial-ambient-2 and Time+Tide's close picture.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { lightLeft, shade } from './finish.js';
import { DIAL_WIDE, PRX, WORDMARK, YEAR, arcLines } from './letters.js';
import { MODELS } from './models.js';

const n = (v) => v.toFixed(4);
/** Uniforms that hold screen colours; set() gives them new ones, sRGB 0 to 255, without a new shader. */
export function paints(names) {
  const u = Object.fromEntries(names.map(k => [k, { value: new THREE.Color() }]));
  return { u, set(row) { for (const [k, c] of Object.entries(row)) typeof c === 'string' ? u[k].value.set(c) : u[k].value.setRGB(...c.map(v => Math.min(255, v) / 255), THREE.SRGBColorSpace); } };
}

// NOT IN DIMS: [E] the minute ring lies a hair under the sunray and falls a little outward: a crisp edge on FRONT, no lip on
// CROWN or dial-ambient-2, only a soft turn of the light. Nothing on the ring depends on how far it falls.
const RING_STEP = 0.03, RING_FALL = 0.08;
const ringZ = (r) => D.dialZ - (r <= D.ringDialR ? 0 : RING_STEP + RING_FALL * (r - D.ringDialR) / (D.dialR - D.ringDialR));
const FOOT = D.dialZ - 0.16;                // walls that stand on the dial start here, under its lowest point
const PROUD = 0.02;                         // the print's height over the dial
const LIP = 15.36;                          // NOT IN DIMS: [R] FRONT: from here to the rehaut a dark line, its foot in shadow...
const LIPS = { blue: [22, 19, 18], black: [30, 30, 28], green: [42, 92, 80], purple: [72, 8, 16], red: [70, 4, 3] };   // NOT IN MODELS: [R] ...in this colour on each front picture

// NOT IN DIMS: [R] FRONT: no ticks at 28, 29, 31 and 32, where SWISS MADE stands; none shows under an hour marker either.
const TICKS = Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5 && ![28, 29, 31, 32].includes(i));
// NOT IN DIMS: [R] FRONT: SWISS inks 14.48 to 15.08 and 194.4 to 183.9 degrees, MADE 177.1 to 167.4; stroke laid over the maker's letters.
const SWISS = { stroke: 0.09, r0: 14.48, r1: 15.08, words: [['SWISS', 194.4, 183.87], ['MADE', 177.06, 167.4]] };

// ------------------------------------------------------------------------------------------------------- the painted dial
// A STATED TRICK, shared by the plate, the print and the rehaut (bezel.js): these surfaces are given the colour the SCREEN has
// to show, and three's own light only scales it. So the dial can neither bleach nor go milky when it is tipped, while the
// hands' shadows, the display case and the night still reach it.

/** What falls on a matt white dial by day; the display case gives the same within a twentieth (both measured on renders). */
const DAY = 1.63;

export const PAINT = `
/** The light that has to leave a surface for the screen to show c: three's Neutral tone curve turned round. */
vec3 sent( vec3 c ) {
  float top = max( c.r, max( c.g, c.b ) );
  if ( top > 0.76 ) {
    float seen = min( top, 0.93 ), peak = 0.0576 / ( 1.0 - seen ) + 0.52, grey = 1.0 - 1.0 / ( 0.15 * ( peak - seen ) + 1.0 );
    c = max( ( c * seen / top - seen * grey ) / ( 1.0 - grey ), 0.0 ) * peak / seen;
  }
  float low = min( c.r, min( c.g, c.b ) );
  return c + ( low < 0.04 ? sqrt( low / 6.25 ) - low : 0.04 );
}
// The lamp the brushing answers to stands over 12, so that seen from the front the wedges lie at 3 and 9 as on FRONT.
// The kit's key lamp, at half past ten, would lay them at 2 and 8, over the minute hand.
vec2 between( vec3 eye ) { return normalize( eye + vec3( 0.0, 0.68, 0.73 ) ).xy; }
/** How squarely the brushing at this point mirrors that lamp, 0 to 1: two opposite wedges. */
float wedge( vec2 at, vec3 eye, float lean ) {
  vec2 mid = between( eye );
  float across = dot( at / max( length( at ), 1e-3 ), mid / max( length( mid ), 0.05 ) ) + lean;
  return max( 1.0 - across * across, 1e-4 );
}
`;
const VARY = 'varying vec3 vAt; varying vec3 vFace; varying vec3 vX; varying vec3 vY; varying vec3 vMid;\n';

/** A material that shows `colour`, GLSL that sets vec3 paint from vAt (the point, mm), face (its true normal) and eye (towards
 *  the camera), all along the dial's axes. A hook three no longer has is an error, not a silent miss. */
export function painted(key, colour, { uniforms = {}, head = '' } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, metalness: 0, specularIntensity: 0 });
  const swap = (src, a, b) => { if (!src.includes(a)) throw new Error(`prx dial: three's shader has no ${a}`); return src.replace(a, () => b); };
  m.userData.sparkle = { room: 'soft', strength: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    // lit as if it lay flat like the dial, so that a wall and a letter answer to the same light as the plate
    s.vertexShader = VARY + swap(swap(s.vertexShader, '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = vec3( 0.0, 0.0, 1.0 );'), '#include <begin_vertex>', `#include <begin_vertex>
      vAt = position; vFace = normal;
      vX = normalize( ( modelViewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz ); vY = normalize( ( modelViewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
      vMid = ( modelViewMatrix * vec4( 0.0, 0.0, ${n(D.dialZ)}, 1.0 ) ).xyz;`);
    s.fragmentShader = VARY + swap(swap(s.fragmentShader, 'void main() {', `${PAINT}${head}\nvoid main() {`), '#include <opaque_fragment>', `{
      mat3 own = mat3( vX, vY, cross( vX, vY ) );
      vec3 eye = normalize( - vMid * own ), face = normalize( vFace ), paint = vec3( 0.0 );
      ${colour}
      outgoingLight = sent( paint ) * min( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) / ${n(DAY)}, 1.04 );
    }
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `prx-painted-${key}`;
  return m;
}

// The strokes of the brushing: as wide at the edge as in the middle (their number doubles outward), a millimetre or two long,
// each starting where it likes. What is finer than a screen dot fades out, so nothing shimmers from afar.
export const STROKES = `
float chance( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yzx + 33.33 ); return fract( ( p.x + p.y ) * p.z * 57.3 ) - 0.5; }
float stroke( float id, float ring, float r, float run ) {
  float s = r / run + 9.0 * chance( vec3( id, ring, 7.0 ) ), i = floor( s );
  return mix( chance( vec3( id, ring, i + 90.0 ) ), chance( vec3( id, ring, i + 91.0 ) ), smoothstep( 0.0, 1.0, s - i ) );
}
float strokes( vec2 at, float wide, float run, float dot_ ) {
  float r = max( length( at ), 0.5 ), turn = atan( at.y, at.x ) / 6.2831853 + 0.5, level = log2( 6.2831853 * r / wide ), low = floor( level ), sum = 0.0;
  for ( int k = 0; k < 2; k ++ ) {
    float ring = low + float( k ), count = exp2( ring ), p = turn * count, i = floor( p );
    sum += mix( stroke( mod( i, count ), ring, r, run ), stroke( mod( i + 1.0, count ), ring, r, run ), smoothstep( 0.0, 1.0, p - i ) ) * ( k == 0 ? 1.0 - level + low : level - low );
  }
  return sum * ( 1.0 - smoothstep( 0.4, 1.3, dot_ / wide ) );
}
`;
const PLATE_HEAD = `${STROKES}
uniform vec3 uDark; uniform vec3 uMid; uniform vec3 uBright; uniform vec3 uHot; uniform vec3 uRing; uniform vec3 uRingLit; uniform vec3 uLip; uniform float uUp;
/** The same strokes laid straight, from 6 to 12. */
float straight( vec2 at, float wide, float run, float dot_ ) {
  float p = at.x / wide, i = floor( p );
  return mix( stroke( i, 3.0, at.y, run ), stroke( i + 1.0, 3.0, at.y, run ), smoothstep( 0.0, 1.0, p - i ) ) * ( 1.0 - smoothstep( 0.4, 1.3, dot_ / wide ) );
}
/** The soft dark beside an applied marker: how far the point is from the nearest one. */
float beside( vec2 at ) {
  float k = floor( atan( at.x, at.y ) / 0.5235988 + 0.5 ), a = k * 0.5235988, c = cos( a ), s = sin( a );
  float from = abs( k - 3.0 ) < 0.5 ? ${n(D.markR3)} : ${n(D.markR0)}, wide = abs( k ) < 0.5 ? ${n(D.markW12 / 2)} : ${n(D.markW / 2)};
  vec2 q = vec2( abs( at.x * c - at.y * s ) - wide, abs( at.x * s + at.y * c - 0.5 * ( from + ${n(D.markR1)} ) ) - 0.5 * ( ${n(D.markR1)} - from ) );
  return length( max( q, 0.0 ) );
}
`;
const PLATE = `
      vec2 at = vAt.xy;
      float r = length( at ), dot_ = length( fwidth( at ) ) * 0.7071, tip = smoothstep( 0.12, 0.5, length( eye.xy ) );
      float u = 0.0;
      vec3 plate;
      if ( uUp > 0.5 ) {
        // Brushed from 6 to 12 (the black and the light green), the plate has no wedges: every groove answers at once, so all of it
        // brightens as 12 is tipped away from the reader and darkens as it is tipped towards him. [R] both front pictures: streaks 0.05 wide, half a millimetre long.
        float s = between( eye ).y / 0.5, all = ( exp( - s * s ) - 0.544 ) / 0.456;           // 0 in the front view
        float t = 0.8 * all + 2.3 * straight( at, 0.036, 0.42, dot_ ) + 0.9 * straight( at, 0.085, 1.0, dot_ ) + 0.45 * straight( at, 0.3, 5.0, dot_ );
        plate = t < 0.0 ? mix( uMid, uDark, min( - t, 1.0 ) ) : mix( uMid, uBright, min( t, 1.3 ) );
      } else {
      float brush = 0.6 * strokes( at, 0.03, 0.8, dot_ ) + 0.5 * strokes( at, 0.07, 1.8, dot_ ) + 0.3 * strokes( at, 0.25, 5.0, dot_ );
      // [R] FRONT, every ten degrees: half as bright 20 degrees off the wedge's middle, a quarter at 30, near black from 60
      u = wedge( at, eye, 0.07 * brush );
      plate = mix( uDark, uMid, 0.28 * tip );            // tipped, the far side is navy and not black (Time+Tide)
      plate = mix( plate, uBright, pow( u, 4.6 ) );
      plate = mix( plate, uHot, 0.4 * tip * pow( u, 18.0 ) );
      plate *= 1.0 + 0.3 * brush;
      }
      float edge = max( dot_, 1e-4 );
      plate = mix( plate, mix( uRingLit, uRing, u * u * u ), smoothstep( - edge, edge, r - ${n(D.ringDialR)} ) );   // the ring's own rays, where it has them, are lit where the plate is dark
      plate = mix( plate, uLip, smoothstep( - edge, edge, r - ${n(LIP)} ) );
      paint = plate * ( 1.0 - 0.4 * exp( - beside( at ) / 0.12 ) );`;


/** The sunray's disc with the window cut out of it, and the ring, in one surface. */
function plateGeometry() {
  const disc = new THREE.Shape(), hole = new THREE.Path(), R = D.ringDialR + 0.005;
  disc.absarc(0, 0, R, 0, Math.PI * 2, false);
  hole.moveTo(D.dateX0, -D.dateY); hole.lineTo(D.dateX0, D.dateY); hole.lineTo(D.dateX1, D.dateY); hole.lineTo(D.dateX1, -D.dateY); hole.closePath();
  disc.holes.push(hole);
  const flat = new THREE.ShapeGeometry(disc, 180).translate(0, 0, D.dialZ);
  // from the rehaut's foot inward, so that it faces up; the last short run is the step
  const ring = lathe([[[D.dialR + 0.1, ringZ(D.dialR)], [D.ringDialR + 0.03, ringZ(D.ringDialR + 0.03)]], [[D.ringDialR + 0.03, ringZ(D.ringDialR + 0.03)], [D.ringDialR, D.dialZ]]], { segs: 240 });
  return merge([flat, ring]);
}

// ---------------------------------------------------------------------------------------------------------------- facets

/** Gathers flat-shaded faces. Points are [x, y, z]; `at` turns a face built pointing at 12 to its own hour. UVs in mm / 9, U towards the rim. */
function faces() {
  const P = [], U = [];
  const tri = (at, ...pts) => { for (const [u, v, z] of pts) { const c = Math.cos(at), s = Math.sin(at); P.push(u * c + v * s, v * c - u * s, z); U.push(v / 9, u / 9); } };
  return {
    tri, quad(at, a, b, c, d) { tri(at, a, b, c); tri(at, a, c, d); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.computeVertexNormals();
      return g;
    },
  };
}

/** Centre lines [[x, y], ...] drawn `w` wide with round ends and joints, at the height z(x, y). Overlaps lie in one plane and share one colour. */
function strokeGeometry(lines, w, z) {
  const f = faces(), h = w / 2, N = 12, p3 = (x, y) => [x, y, z(x, y)];
  for (const l of lines) l.forEach(([x, y], i) => {
    for (let k = 0; k < N; k++) { const a = Math.PI * 2 * k / N, b = Math.PI * 2 * (k + 1) / N; f.tri(0, p3(x, y), p3(x + h * Math.cos(a), y + h * Math.sin(a)), p3(x + h * Math.cos(b), y + h * Math.sin(b))); }
    if (!i) return;
    const [a, b] = l[i - 1], d = Math.hypot(x - a, y - b) || 1, u = -(y - b) / d * h, v = (x - a) / d * h;
    f.quad(0, p3(a + u, b + v), p3(a - u, b - v), p3(x - u, y - v), p3(x + u, y + v));
  });
  return f.geometry();
}

// ----------------------------------------------------------------------------------------------------------------- print

const swissLines = () => {
  const { stroke: w, r0, r1, words } = SWISS, inset = w / 2 / ((r0 + r1) / 2) / DEG;   // arcLines wants centre lines, the readings are the ink's edges
  return words.flatMap(([text, from, to]) => arcLines(text, r1 - r0 - w, r1 - w / 2, from - inset, to + inset, DIAL_WIDE));
};

/** All the print as thin solids: sharper on a phone than a texture. Flat silvery-white paint: on Time+Tide's close picture the PRX has a
 *  printed edge and no side, bevel or shadow of its own, so it is printed like the rest and not applied. */
function printGeometry() {
  const word = (shapes, cap, x, y) => new THREE.ExtrudeGeometry(shapes.map(({ outline, holes }) => {
    const s = new THREE.Shape(outline.map(([a, b]) => new THREE.Vector2(x + a * cap, y + b * cap)));
    for (const h of holes || []) s.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(x + a * cap, y + b * cap))));
    return s;
  }), { depth: PROUD + 0.01, bevelEnabled: false }).translate(0, 0, D.dialZ - 0.01);
  const ticks = faces(), h = D.minuteW / 2, a = D.minuteR0, b = D.minuteR1, za = ringZ(a) + PROUD, zb = ringZ(b) + PROUD;
  for (const i of TICKS) {
    const t = i * 6 * DEG, low = FOOT;
    ticks.quad(t, [-h, a, za], [h, a, za], [h, b, zb], [-h, b, zb]);
    ticks.quad(t, [-h, a, low], [h, a, low], [h, a, za], [-h, a, za]); ticks.quad(t, [h, b, low], [-h, b, low], [-h, b, zb], [h, b, zb]);
    ticks.quad(t, [h, a, low], [h, b, low], [h, b, zb], [h, a, za]); ticks.quad(t, [-h, b, low], [-h, a, low], [-h, a, za], [-h, b, zb]);
  }
  return merge([word(WORDMARK, 1.23, -0.04, 7.03), word(YEAR, 0.94, -0.03, 5.61), word(PRX, 0.96, 0, -6.61), ticks.geometry(), strokeGeometry(swissLines(), SWISS.stroke, (x, y) => ringZ(Math.hypot(x, y)) + PROUD)]);
}

/** What the rehaut mirrors, drawn on black round the dial's middle in mm: print in red, the markers' ends in green. For bezel.js. */
export function drawMirrored(x) {
  x.fillStyle = x.strokeStyle = '#f00'; x.lineCap = x.lineJoin = 'round';
  const bar = (deg, w, a, b) => { x.save(); x.rotate(-deg * DEG); x.fillRect(-w / 2, a, w, b - a); x.restore(); };
  for (const i of TICKS) bar(i * 6, D.minuteW, D.minuteR0, D.minuteR1);
  x.lineWidth = SWISS.stroke;
  for (const l of swissLines()) { x.beginPath(); l.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); }
  x.fillStyle = '#0f0';
  for (let i = 0; i < 12; i++) bar(i * 30, i ? D.markW : D.markW12, 12.5, D.markR1);
}

// --------------------------------------------------------------------------------------------------------------- markers

// NOT IN DIMS: [R] FRONT across the marker at 6: polished bevels 0.135 wide, a satin flat 0.38 wide, the lume 0.27 wide let into it.
// The two batons at 12 stand 0.63 apart and meet in a groove. [E] depths, from CROWN and Time+Tide.
const FLAT = 0.19, LUME = 0.135, FALL = 0.15, SUNK = 0.03, END = 0.04, TWIN = 0.315;

function markerParts() {
  const steel = faces(), satin = faces(), lume = faces(), T = D.markTop, S = T - FALL;
  const baton = (at, u0, half, r0, from) => {
    // the section, left to right: foot, shoulder, flat, flat, shoulder, foot; low: lowered by the small bevel of an end
    const cut = (v, low) => [[-half, FOOT], [-half, S - low], [-FLAT, T - low], [FLAT, T - low], [half, S - low], [half, FOOT]].map(([u, z]) => [u0 + u, v, z]);
    const A = cut(r0, END), B = cut(r0 + END, 0), C = cut(D.markR1 - END, 0), E = cut(D.markR1, END);
    for (const [p, q, tops] of [[A, B, true], [B, C, false], [C, E, true]]) for (let i = 0; i < 5; i++) if (tops || i !== 2) steel.quad(at, p[i + 1], q[i + 1], q[i], p[i]);
    for (const [c, turn] of [[A, 1], [E, -1]]) for (let i = 1; i < 5; i++) steel.tri(at, ...(turn > 0 ? [c[0], c[i + 1], c[i]] : [c[0], c[i], c[i + 1]]));
    const l = u0 - FLAT, r = u0 + FLAT, a = u0 - LUME, b = u0 + LUME, v0 = r0 + END, v1 = D.markR1 - END, t = T - SUNK;
    satin.quad(at, [l, v0, T], [r, v0, T], [r, from, T], [l, from, T]);
    satin.quad(at, [l, from, T], [a, from, T], [a, v1, T], [l, v1, T]); satin.quad(at, [b, from, T], [r, from, T], [r, v1, T], [b, v1, T]);
    lume.quad(at, [a, from, t], [b, from, t], [b, v1, t], [a, v1, t]);
    satin.quad(at, [b, from, t], [a, from, t], [a, from, T], [b, from, T]);
    satin.quad(at, [a, from, t], [a, v1, t], [a, v1, T], [a, from, T]); satin.quad(at, [b, v1, t], [b, from, t], [b, from, T], [b, v1, T]);
    satin.quad(at, [a, v1, t], [b, v1, t], [b, v1, T], [a, v1, T]);
  };
  for (let i = 1; i < 12; i++) baton(i * 30 * DEG, 0, D.markW / 2, i === 3 ? D.markR3 : D.markR0, i === 3 ? 13.0 : D.markLume);
  for (const s of [-1, 1]) baton(0, s * TWIN, D.markW12 / 2 - TWIN, D.markR0, D.markLume);
  return { steel: steel.geometry(), satin: satin.geometry(), lume: lume.geometry() };
}

// ----------------------------------------------------------------------------------------------------------- date window

/** The walls: a sharp-cornered edge on the dial, sloping in to a round-cornered opening, then straight down to the disc. No frame,
 *  printed or polished, on any picture: only the cut edge catches a fine light line. */
function windowGeometry() {
  const x0 = D.dateX0, x1 = D.dateX1, y1 = D.dateY, d = D.dateIn, r = 0.17, N = 6, sill = D.dialZ - 0.2, P = [], U = [];
  const put = (...pts) => { for (const p of pts) { P.push(...p); U.push(p[0] / 9, p[1] / 9); } };
  const corners = [[x1, y1, 0], [x0, y1, 90], [x0, -y1, 180], [x1, -y1, 270]], outer = [], inner = [];
  for (const [x, y, from] of corners) {
    const sx = Math.sign(x - 10), sy = Math.sign(y), cx = x - sx * (d + r), cy = y - sy * (d + r);
    for (let k = 0; k <= N; k++) { const a = (from + 90 * k / N) * DEG; outer.push([x, y]); inner.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  }
  const M = outer.length, edge = 0.035;
  for (let i = 0; i < M; i++) {
    const j = (i + 1) % M, side = j % (N + 1) === 0;                    // side: one of the four straight walls; the rest is a round corner
    const at = (p, q, t, z) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z], [a, b, c, e] = [outer[i], outer[j], inner[i], inner[j]];
    const a1 = at(a, c, edge / d, D.dialZ - edge), b1 = at(b, e, edge / d, D.dialZ - edge);
    const c0 = [...c, sill], e0 = [...e, sill], c1 = [...c, D.dateZ - 0.02], e1 = [...e, D.dateZ - 0.02];
    put([...a, D.dialZ], b1, a1); if (side) put([...a, D.dialZ], [...b, D.dialZ], b1);
    put(a1, e0, c0, a1, b1, e0);
    put(c0, e0, c1, e0, e1, c1);
  }
  const g = new THREE.BufferGeometry();
  for (const [k, v, s] of [['position', P, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
  g.computeVertexNormals();
  return g;
}

// [R] all five front pictures: the walls at 12 and 6 are lighter than the plate's wall colour, those at 9 and 3 darker; the cut edge is lightest.
const WALLS = `
      float level = abs( face.y ) / max( abs( face.x ) + abs( face.y ), 1e-3 );
      paint = uWall * mix( 0.8, 1.9, level * level ) * mix( 0.45, 1.0, smoothstep( 0.1, 0.4, face.z ) );
      paint = mix( paint, min( uWall * 3.2 + 0.01, vec3( 0.8 ) ), step( ${n(D.dialZ - 0.034)}, vAt.z ) );`;

// The numerals, drawn after the 8 on FRONT: squarish with big round corners, one even
// stroke. NOT IN DIMS: [R] FRONT: ink 1.12 wide (upper loop 1.0), 1.51 high, stroke 0.147, middle at x 10.17, foot at y -0.80.
// The other nine figures are drawn in its style [E]; a two-figure date is set 0.8 as wide so that it clears the walls [E].
const INK = { stroke: 0.147, x: 10.17, foot: -0.8, squeeze: 0.8, gap: 0.2 };
const H = 1.363, WAIST = 0.73, A = 0.487, B = 0.43;       // centre lines: height, waist, half widths of the lower and the upper loop
const box = (w, y0, y1, r) => ({ closed: true, p: [[-w, y0, r], [w, y0, r], [w, y1, r], [-w, y1, r]] });
const SIX = [box(A, 0, 0.83, 0.33), { p: [[-A, 0.42], [-A, H, 0.44], [B, H, 0.34], [B, 1.1]] }];
const FIGURES = [
  [box(0.47, 0, H, 0.42)],
  [{ p: [[-0.27, 1.06], [0.06, H, 0.02], [0.06, 0]] }],
  [{ p: [[-B, 0.99], [-B, H, 0.35], [B, H, 0.35], [B, 0.7, 0.3], [-0.47, 0, 0.02], [A, 0]] }],
  [{ p: [[-B, 1.08], [-B, H, 0.28], [B, H, 0.32], [B, WAIST, 0.28], [-0.14, WAIST]] }, { p: [[0, WAIST], [A, WAIST, 0.33], [A, 0, 0.35], [-A, 0, 0.33], [-A, 0.29]] }],
  [{ p: [[0.2, 0], [0.2, H, 0.02], [-0.5, 0.36, 0.02], [0.5, 0.36]] }],
  [{ p: [[0.4, H], [-0.36, H, 0.02], [-0.42, 0.66, 0.02], [-0.2, 0.83, 0.12], [A, 0.83, 0.36], [A, 0, 0.36], [-A, 0, 0.33], [-A, 0.27]] }],
  SIX,
  [{ p: [[-0.46, H], [0.46, H, 0.03], [-0.13, 0]] }],
  [box(A, 0, WAIST, 0.33), box(B, WAIST, H, 0.27)],
  SIX.map(s => ({ ...s, p: s.p.map(([x, y, r]) => [-x, H - y, r]) })),
];
/** A figure's strokes as lines, corners rounded. */
const figureLines = (d) => FIGURES[d].map(({ p, closed }) => {
  const out = [], N = p.length;
  p.forEach(([x, y, r], i) => {
    if (!r || (!closed && (i === 0 || i === N - 1))) { out.push([x, y]); return; }
    const a = p[(i + N - 1) % N], b = p[(i + 1) % N], to = (q) => { const l = Math.hypot(q[0] - x, q[1] - y), k = Math.min(r, l / 2) / l; return [x + (q[0] - x) * k, y + (q[1] - y) * k]; }, s = to(a), e = to(b);
    for (let k = 0; k <= 7; k++) { const t = k / 7; out.push([x, y].map((v, c) => (1 - t) ** 2 * s[c] + 2 * t * (1 - t) * v + t * t * e[c])); }
  });
  if (closed) out.push(out[0]);
  return out;
});
function dateGeometry(day) {
  const figs = [...String(day)].map(c => figureLines(+c)), k = figs.length > 1 ? INK.squeeze : 1, lines = [];
  const ends = figs.map(f => { const x = f.flat().map(p => p[0]); return [Math.min(...x) * k - INK.stroke / 2, Math.max(...x) * k + INK.stroke / 2]; });
  let x = INK.x - (ends.reduce((s, [a, b]) => s + b - a, 0) + INK.gap * (figs.length - 1)) / 2;
  figs.forEach((f, i) => { const dx = x - ends[i][0]; for (const l of f) lines.push(l.map(([a, b]) => [dx + a * k, INK.foot + INK.stroke / 2 + b])); x += ends[i][1] - ends[i][0] + INK.gap; });
  return strokeGeometry(lines, INK.stroke, () => D.dateZ + 0.02);
}

/** Light over `from` is squeezed in under `most`, so that bevel, flat and lume keep three tones when a lamp stands in all of them at once. */
const knee = (from, most) => `{ float top = max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) ); if ( top > ${from} ) outgoingLight *= ( ${from} + ( ${most} - ${from} ) * ( 1.0 - exp( ( ${from} - top ) / ( ${most} - ${from} ) ) ) ) / top; }`;

/** The finely brushed flats of markers and hands: the finish's satin rhodium with the kit's scratches on it. The maps stay the kit's. */
export function brushedFlat(M, F) {
  const m = F.rhodiumSatin.clone();
  Object.assign(m, { map: M.brushC, normalMap: M.brushN, normalScale: new THREE.Vector2(0.14, 0.14) });
  return shade(m, 'flat', knee('0.36', '0.62'));
}

/** The finish's lume with the day's cream taken out: [R] FRONT has the strips a neutral 252, 253, 252. The night colour stays the finish's. */
export function whiteLume(F) {
  const m = F.lume.clone();
  m.color.set(0xeaeff2);   // a little blue, against the warm key lamp
  return m;
}

/** A copy of one of the finish's polished steels with `glsl` of its own after everything else. clone() leaves behind what the finish does to the
 *  steel in the display case, so it is put back here: `shop` is 1 there and 0 in the kit's studio. */
export function steel(source, key, glsl, over = {}) {
  const m = source.clone(), shop = { value: 0 };
  Object.assign(m, over);
  const home = m.envMap;
  m.onBeforeRender = (r, scene) => { const s = scene.environmentIntensity; shop.value = m.envMap !== home && m.envMap === scene.environment && m.envMapIntensity > 1.05 * s ? lightLeft(scene) : 0; };
  m.onBeforeCompile = (sh, r) => { source.onBeforeCompile(sh, r); sh.uniforms.shop = shop; };
  m.customProgramCacheKey = () => source.customProgramCacheKey();
  return shade(m, key, glsl);
}
/** Polished rhodium for markers and hands. On FRONT every bevel is near white and lighter than the brushed flat beside it; in the kit's dark studio
 *  the same bevels went slate on a navy dial. So by day they mirror the head's pale room, lifted. A STATED TRICK. */
export const polish = (F) => shade(steel(F.mirror, 'rhodium', `if ( shop < 0.5 ) { outgoingLight *= 1.55; ${knee('0.6', '0.95')} }`, { color: F.rhodium.color.clone(), roughness: 0.05, envMapIntensity: 1.1 }),
  // the lamps' own sparks are held back, and go out at night, when the dimmed key lamp still burnt a white patch into the minute hand
  'sparks', '#if NUM_DIR_LIGHTS > 0\n  reflectedLight.directSpecular *= 0.3 * smoothstep( 0.1, 0.6, directionalLights[ 0 ].color.g );\n#endif', { hook: '#include <lights_fragment_end>' });

export async function buildDial({ M, F, model }) {
  const group = new THREE.Group(), own = [], mine = (m) => { own.push(m); return m; };
  const add = (geo, mat, name, casts = false) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = casts; m.receiveShadow = true; group.add(m); return m; };
  const colours = paints(['uDark', 'uMid', 'uBright', 'uHot', 'uRing', 'uRingLit', 'uLip', 'uInk', 'uWall']), up = { value: 0 }, { uInk, uWall, ...plate } = colours.u;
  /** Puts a row of models.js on: colours only, no geometry and no new shader. */
  const wear = (row) => {
    up.value = row.grain === 'up' ? 1 : 0;
    colours.set({ uDark: row.dark, uMid: row.mid, uBright: row.bright, uHot: row.bright.map(v => 1.25 * v + 12), uRing: row.ring, uRingLit: row.ringLit || row.ring, uLip: LIPS[row.dial] || LIPS.blue, uInk: row.print, uWall: row.wall });
  };
  wear(model || MODELS[0]);
  add(plateGeometry(), mine(painted('plate', PLATE, { head: PLATE_HEAD, uniforms: { ...plate, uUp: up } })), 'dial');
  add(printGeometry(), mine(painted('print', 'paint = uInk;', { head: 'uniform vec3 uInk;', uniforms: { uInk } })), 'dial print');
  const parts = markerParts();
  add(parts.steel, mine(polish(F)), 'markers', true);
  add(parts.satin, mine(brushedFlat(M, F)), 'marker flats');
  add(parts.lume, mine(whiteLume(F)), 'marker lume');
  add(windowGeometry(), mine(painted('walls', WALLS, { head: 'uniform vec3 uWall;', uniforms: { uWall } })), 'date window');
  add(new THREE.PlaneGeometry(D.dateX1 - D.dateX0, 2 * D.dateY).translate((D.dateX0 + D.dateX1) / 2, 0, D.dateZ), F.disc, 'date disc');
  let day = new Date().getDate();
  const numeral = add(dateGeometry(day), mine(painted('numeral', 'paint = vec3( 0.003, 0.003, 0.004 );')), 'date numeral');   // the kit's ink went grey when the great lamp stood in it
  return {
    group, wear,
    tick(date) {
      if (date.getDate() === day) return;
      day = date.getDate(); numeral.geometry.dispose(); numeral.geometry = dateGeometry(day);
    },
    dispose() { own.forEach(m => m.dispose()); },
  };
}
