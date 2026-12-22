// The dial: the sunray plate with its white print, the twelve applied markers, and the polished wall round it (the rehaut),
// which mirrors the print when the watch is tipped. Places and sizes are [R] off the shop's straight-on front (dims.js);
// the shapes of the letters and the markers' section were checked on the maker's close-up of the 2025 watch.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, planarUV } from '../../kit/geo.js';
import { D } from './dims.js';
import { PRINT } from './finish.js';
import { fillShapes, wordmark } from './emblem.js';
import { arcLines, paint, textLines } from './letters.js';

const HALF = D.rehautR + 0.1;               // half the width of the dial's canvas, mm
const SIZE = 4096;
const WALL_TOP = D.glassIn - 0.05;          // the rehaut's upper edge, just under the glass

// The sunray, as the screen shows it. [R] F: 1,10,17 in the dark, 7,40,55 in the haze, 2,137,167 to 6,199,219 in the bright
// wedge; Q: 0,20,48 and 0,125,153. The dark is F's: the wrist pictures have it too (3,7,10 to 3,36,49), and Q, a render, is bluer.
const DARK = [1, 13, 23], MID = [0, 58, 76], BRIGHT = [3, 143, 170], HOT = [20, 196, 216];
const DAY = 1.63;                           // the light on a matt white dial by day in this studio, so that these colours land as written

// The markers' section, from the outer edge inward: [inset, depth under the top]. The outer slope is wide and polished, the
// inner one falls to the lume and reads as a dark line round it.
const SECTION = [[0, D.markH + 0.05], [0, 0.2], [0.23, 0], [0.25, 0], [0.37, 0.15]];
const LUME_IN = 0.36, LUME_DEEP = 0.13;

// ---------------------------------------------------------------------------------------------------------------- print

function paintPrint(x) {
  x.fillStyle = x.strokeStyle = 'rgb(255,0,0)';
  for (let m = 0; m < 60; m++) {
    if (m % 5 === 0) continue;
    x.save();
    x.rotate(-m * 6 * DEG);
    x.fillRect(-D.tickW / 2, D.tickR0, D.tickW, D.tickR1 - D.tickR0);
    x.restore();
  }
  for (let m = 5; m <= 60; m += 5) paint(x, arcLines(String(m).padStart(2, '0'), D.numeralR, m * 6, D.numeralH, { track: 0.07, inward: m >= 20 && m <= 40 }), 0.135, { round: true });
  x.save(); x.translate(0, D.logoY); fillShapes(x, wordmark(D.logoCap, 0.04)); x.restore();
  for (const [text, y, cap, fit, weight] of [['DECA FLUX', D.nameY, D.nameCap, D.nameW, 0.175], ['CHRONOMETER', D.line1Y, D.lineCap, D.line1W, 0.092], ['OFFICIALLY CERTIFIED', D.line2Y, D.lineCap, D.line2W, 0.092]]) {
    x.save(); x.translate(0, y); paint(x, textLines(text, cap, { fit }), weight); x.restore();
  }
  // both words are 2.4 long, so BIEL is set wide and BIENNE close [R]
  for (const [word, s] of [['BIEL', 1], ['BIENNE', -1]]) paint(x, arcLines(word, D.townR, 180 + s * D.townDeg, D.townCap, { fit: 2.4, inward: true }), 0.07);
}

/** Red is ink; green the light that reaches the plate, less beside the markers and under the wall. */
function planTexture(aniso) {
  const c = document.createElement('canvas'), k = SIZE / (2 * HALF);
  c.width = c.height = SIZE;
  const x = c.getContext('2d', { willReadFrequently: true });   // drawn by the processor: a large canvas on the card can come back blank
  x.setTransform(k, 0, 0, -k, SIZE / 2, SIZE / 2);
  x.fillStyle = 'rgb(0,255,0)';
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.lineJoin = 'round'; x.strokeStyle = 'rgba(0,0,0,0.05)';
  for (const p of markers()) for (let w = 0.05; w < 0.8; w += 0.05) {
    x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a + 0.04, b - 0.05) : x.moveTo(a + 0.04, b - 0.05))); x.closePath(); x.lineWidth = w; x.stroke();
  }
  const g = x.createRadialGradient(0, 0, 14.8, 0, 0, D.rehautR);
  for (const [t, a] of [[0, 0], [0.6, 0.08], [1, 0.45]]) g.addColorStop(t, `rgba(0,0,0,${a})`);
  x.fillStyle = g;
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.globalCompositeOperation = 'lighter';
  paintPrint(x);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = aniso;
  return t;
}

// -------------------------------------------------------------------------------------------------------------- shaders

const rgb = ([r, g, b]) => new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
const n = (v) => v.toFixed(4);

// A dial brushed in rays from its middle: a groove mirrors a lamp where it lies square to the way half between lamp and eye,
// so two opposite wedges light up and swing round as the watch turns. The colours are screen colours: whatever the angle, the
// dial runs from DARK to HOT and can neither bleach nor go black.
const SUNRAY = `
uniform vec3 uDark; uniform vec3 uMid; uniform vec3 uBright; uniform vec3 uHot;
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
/** at: a point of the dial, mm; eye, lamp: directions along the dial's axes; lean: a groove's own tilt. */
vec3 sunray( vec2 at, vec3 eye, vec3 lamp, float lean ) {
  vec2 mid = normalize( eye + lamp ).xy;
  float off = length( mid ), across = dot( at / max( length( at ), 1e-3 ), mid / max( off, 0.05 ) ) + lean, u = max( 1.0 - across * across, 1e-4 );
  // [R] half as bright 7 degrees off the middle on the front picture, 16 on the tilted one: the further the lamp, the wider
  float core = pow( u, mix( 46.0, 9.0, smoothstep( 0.35, 0.68, off ) ) ), skirt = pow( u, mix( 7.0, 3.5, smoothstep( 0.35, 0.68, off ) ) );
  float inner = 1.0 - smoothstep( 0.0, 9.0, length( at ) );
  vec3 c = mix( uDark, uMid, 0.5 * skirt + 0.5 * core );
  c = mix( c, uBright, pow( core, 1.35 ) );
  return mix( c, uHot, 0.55 * inner * pow( core, 4.0 ) * ( 1.0 - smoothstep( 0.4, 0.8, off ) ) );
}
`;
// The strokes of the brushing: as wide at the edge as in the middle (their number doubles outward), a millimetre or two long,
// each starting where it likes. What is finer than a screen dot fades out.
const STROKES = `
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
const VARY = 'varying vec3 vAt; varying vec3 vFace; varying vec3 vX; varying vec3 vY; varying vec3 vMid;\n';
const AXES = `
  mat3 own = mat3( vX, vY, cross( vX, vY ) );        // the dial's axes, seen from the camera
  vec3 eye = - vMid * own, lamp = vec3( -0.42, 0.53, 0.73 );
  #if NUM_DIR_LIGHTS > 0
    lamp = directionalLights[ 0 ].direction * own;
  #endif
  lamp = normalize( vec3( lamp.xy, max( lamp.z, 0.05 ) ) );
  const vec3 LIGHT = vec3( 0.2126, 0.7152, 0.0722 );
`;

/** Put our lines into three's shader; a hook three no longer has is an error, not a silent miss. */
function hook(material, name, uniforms, head, from, to) {
  const swap = (src, a, b) => { if (!src.includes(a)) throw new Error(`decaflux dial: three's shader has no ${a}`); return src.replace(a, () => b); };
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = VARY + swap(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      vAt = position; vFace = normal;
      vX = normalize( ( modelViewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz ); vY = normalize( ( modelViewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
      vMid = ( modelViewMatrix * vec4( 0.0, 0.0, ${n(D.dialZ)}, 1.0 ) ).xyz;`);
    s.fragmentShader = VARY + swap(swap(s.fragmentShader, from, to), 'void main() {', `${head}\nvoid main() {`);
  };
  material.customProgramCacheKey = () => `decaflux ${name}`;
  return material;
}

const colours = () => ({ uDark: { value: rgb(DARK) }, uMid: { value: rgb(MID) }, uBright: { value: rgb(BRIGHT) }, uHot: { value: rgb(HOT) }, uInk: { value: new THREE.Color(PRINT) } });

function plateMaterial(plan) {
  const m = new THREE.MeshPhysicalMaterial({ map: plan, roughness: 1, metalness: 0, specularIntensity: 0 });
  m.userData.sparkle = { room: 'soft', strength: 1 };
  hook(m, 'plate', colours(), `uniform vec3 uInk;\n${SUNRAY}${STROKES}`, '#include <opaque_fragment>', `{
      ${AXES}
      vec2 at = vAt.xy;
      float dot_ = length( fwidth( at ) ) * 0.7071;
      float brush = 0.6 * strokes( at, 0.03, 0.8, dot_ ) + 0.5 * strokes( at, 0.07, 1.8, dot_ ) + 0.3 * strokes( at, 0.25, 5.0, dot_ );
      vec3 blue = sunray( at, normalize( eye ), lamp, 0.09 * brush ) * ( 1.0 + 0.3 * brush );
      vec3 plan = texture2D( map, vMapUv, - 0.7 ).rgb;
      // what falls here by day is 1: this carries the hands' shadows and the night
      float lit = min( dot( outgoingLight, LIGHT ) / ${n(DAY)}, 1.04 );
      outgoingLight = sent( mix( blue * plan.g, uInk * ( 0.45 + 0.55 * plan.g ), plan.r ) ) * lit;
    }
    #include <opaque_fragment>`);
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s) => { before(s); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', ''); };
  return m;
}

/** A STATED TRICK: the studio's reflections know nothing of the dial, so each point of the polished wall follows its own mirror
 *  line down to the plate and shows what is printed there. That is what puts BIEL, BIENNE and the minutes in the wall. */
function wallMaterial(F, plan) {
  const m = F.mirror.clone();
  return hook(m, 'wall', { ...colours(), uPlan: { value: plan } }, `uniform sampler2D uPlan; uniform vec3 uInk;\n${SUNRAY}`, '#include <lights_fragment_end>', `#include <lights_fragment_end>
    {
      ${AXES}
      vec3 ray = reflect( normalize( vAt - vec3( 0.0, 0.0, ${n(D.dialZ)} ) - eye ), normalize( vFace ) );
      vec2 hit = vAt.xy + ray.xy * ( vAt.z - ${n(D.dialZ)} ) / max( - ray.z, 0.05 );
      vec3 there = texture2D( uPlan, 0.5 + clamp( hit / ${n(2 * HALF)}, - 0.499, 0.499 ) ).rgb;
      vec3 image = mix( sunray( hit, - ray, lamp, 0.0 ) * 0.75 + vec3( 0.02, 0.024, 0.03 ), uInk * 0.55, there.r );
      image = mix( image, vec3( 0.03 ), smoothstep( ${n(D.rehautR - 0.15)}, ${n(D.rehautR + 0.2)}, length( hit ) ) );
      float lit = 1.0;
      #ifdef USE_ENVMAP
        lit = min( dot( getIBLIrradiance( own[ 2 ] ), LIGHT ) * RECIPROCAL_PI, 1.0 );
      #endif
      float down = smoothstep( 0.05, - 0.08, ray.z );
      reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular * 0.7, sent( image ) * lit, down );
      reflectedLight.directSpecular *= 0.3;
    }`);
}

// -------------------------------------------------------------------------------------------------------------- markers

/** The twelve outlines, anticlockwise: four batons at 12, 3, 6 and 9, wedges between. */
function markers() {
  return Array.from({ length: 12 }, (_, i) => {
    const [a, b] = i % 3 ? [D.wedgeW0 / 2, D.wedgeW1 / 2] : [D.markW / 2, D.markW / 2], t = -i * 30 * DEG, c = Math.cos(t), s = Math.sin(t);
    return [[-a, D.markR0], [a, D.markR0], [b, D.markR1], [-b, D.markR1]].map(([u, v]) => [u * c - v * s, u * s + v * c]);
  });
}
/** A four-sided outline moved in by d on every side. */
function drawnIn(p, d) {
  const L = p.map((a, i) => { const b = p[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] - u[1] * d, a[1] + u[0] * d, ...u]; });
  return L.map((b, i) => { const a = L[(i + 3) % 4], t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / (a[2] * b[3] - a[3] * b[2]); return [a[0] + a[2] * t, a[1] + a[3] * t]; });
}
/** Flat-faced geometry from triangles, with plain UVs. */
function facets(P) {
  const g = new THREE.BufferGeometry(), uv = [];
  for (let i = 0; i < P.length; i += 3) uv.push(P[i] / 9, P[i + 1] / 9);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function markerParts() {
  const steel = [], inner = [], lume = [], top = D.dialZ + D.markH, quad = (to, a, b, c, d) => to.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const p of markers()) {
    const rings = SECTION.map(([d, deep]) => drawnIn(p, d).map(q => [...q, top - deep]));
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(k === SECTION.length - 2 ? inner : steel, rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]); }
    quad(lume, ...drawnIn(p, LUME_IN).map(q => [...q, top - LUME_DEEP]));
  }
  return { steel: facets(steel), inner: facets(inner), lume: facets(lume) };
}

export async function buildDial({ M, F }) {
  const group = new THREE.Group(), plan = planTexture(M.maxAniso);
  const add = (geo, mat, name, casts = false) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = casts; m.receiveShadow = true; group.add(m); };
  const plate = planarUV(new THREE.CircleGeometry(D.rehautR + 0.05, 160), HALF);
  plate.translate(0, 0, D.dialZ);
  add(plate, plateMaterial(plan), 'dial');
  const { steel, inner, lume } = markerParts();
  add(steel, F.rhodium, 'markers', true);
  add(inner, F.hub, 'marker inner slopes');           // [R] F: near black all round the lume
  add(lume, F.lume, 'marker lume');
  const r = D.rehautR;
  add(lathe([[[r + 0.12, WALL_TOP], [r, D.dialZ - 0.05]]], { segs: 288 }), wallMaterial(F, plan), 'rehaut');
  add(lathe([[[D.gasketR0 + 0.05, WALL_TOP], [r + 0.12, WALL_TOP]]], { segs: 288 }), F.mirror, 'rehaut lip');
  return { group };
}
