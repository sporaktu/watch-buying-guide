// The dial of the Black Bay One 41: the sunray plate with its print, the applied markers in their polished
// surrounds, and the polished rehaut that mirrors the minute track. Nothing here moves by itself.
// Shapes were read off the front picture (19.06 px a mm), the blue off Tudor's launch photograph 7: research/watch3d/black-bay-one-41.md.
// The twelve versions share every shape; what differs is a row of finish.js's DIALS, and the stones of stones.js in place of the dots.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, merge, roundPoly, planarUV } from '../../kit/geo.js';
import { polar } from '../../kit/type.js';
import { D } from './dims.js';
import { SHIELD_W, drawShield, drawGlyph, drawArcText, textWidth } from './emblem.js';

const SINK = 0.25;                        // the plate's edge and the rehaut's foot run on this far past the line where they meet
const HALF = D.dialR + SINK + 0.05;       // half the width of the dial's canvases, mm
const PLAN_SIZE = 4096, SURFACE_SIZE = 2048;
const RISE = D.rehautZ - D.dialZ, RUN = D.rehautR - D.dialR;

// --- colours, all as the screen shows them -----------------------------------------------------------------------
// The sunray has no single metal colour: it runs from `shade` to `bright`, and only where the lamp itself would stand in the mirror on to
// `hot`. These, the print's ink and the rehaut's tones are a row of finish.js's DIALS, handed to buildDial as `look`.
// The light on a matt white dial by day: what the stage's lamps and studio give, so that the colours above land as named.
const DAY = 1.63;

// --- the print, mm ------------------------------------------------------------------------------------------------
// NOT IN DIMS: read off the front picture by threshold: `at` is the left edge of each letter, so every word has its width
// and its spacing from the watch (launch photograph 7 also has CHRONOMETER 0.08 right of the middle). `broad` widens the
// alphabet's letters to the printed ones.
const SHIELD = { h: 1.61, w: 1.28, cy: 6.4 };
const LINES = [
  { face: 'slab', text: 'TUDOR', cap: 0.9, foot: 4.33, v: 0.21, h: 0.14, broad: 1, at: [-2.76, -1.62, -0.41, 0.67, 1.79] },
  { text: 'GENEVE', cap: 0.62, foot: 3.4, at: [-1.9, -1.12, -0.53, 0.12, 0.73, 1.45] },
  { text: 'CHRONOMETER', cap: 0.62, foot: -5.95, at: [-3.79, -3.03, -2.31, -1.65, -0.83, -0.15, 0.64, 1.47, 2.06, 2.72, 3.4] },
  { text: 'OFFICIALLYCERTIFIED', cap: 0.62, foot: -7.0,
    at: [-5.47, -4.65, -4.05, -3.44, -3.19, -2.45, -2.21, -1.53, -0.96, -0.5, 0.39, 1.12, 1.79, 2.45, 3.1, 3.36, 3.98, 4.23, 4.93] },
];
const PEN = { v: 0.15, h: 0.13 }, BROAD = 1.07;
// SWISS runs from 189.75 to 181.75 degrees and MADE from 178.05 to 170.2, feet outward at r 15.65
const SWISS_MADE = { feet: 15.65, cap: 0.5, words: [['SWISS', 185.75, 8.0], ['MADE', 174.12, 7.85]] };

// --- the markers --------------------------------------------------------------------------------------------------
const BEVEL = 0.1;                        // [R] the polished bevel round a baton or the triangle, 45 degrees
const ROUND_BEVEL = 0.08;                 // [E] the round markers' edge is a quarter round
const LIP = 0.05;                         // [R] the step from the rim down to the lume
const LUME_SINK = 0.03;                   // the lume lies this far under the rim
const APEX = 7.45;                        // [R] where the triangle's sides would meet; rounded, its point is D.triTip

// ------------------------------------------------------------------------------------------------------------------ paint

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  // drawn by the processor: a large canvas on the graphics card can come back blank
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * HALF);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}

/** Everything printed on the dial, in the current fill. Run once for the ink and once for its relief. */
function paintPrint(x) {
  for (let i = 0; i < 60; i++) {
    const w = i % 5 ? D.tickW : D.hourTickW;
    x.save();
    x.rotate(-i * 6 * DEG);
    x.fillRect(-w / 2, D.trackR0, w, D.trackR1 - D.trackRing / 2 - D.trackR0);
    x.restore();
  }
  x.beginPath();
  x.arc(0, 0, D.trackR1, 0, TAU);
  x.arc(0, 0, D.trackR1 - D.trackRing, 0, TAU, true);
  x.fill();

  x.save();
  x.translate(0, SHIELD.cy);
  x.scale(SHIELD.w / (SHIELD_W * SHIELD.h), 1);
  drawShield(x, SHIELD.h);
  x.restore();

  for (const { face = 'grot', text, cap, foot, at, v = PEN.v, h = PEN.h, broad = BROAD } of LINES) {
    [...text].forEach((ch, i) => {
      x.save();
      x.translate(at[i], foot);
      x.scale(broad * (ch === 'E' && face === 'grot' ? 1.07 : 1), 1);      // the printed E is the wider one
      if (ch === 'U') {        // the alphabet's U has its two serifs all but touching; the watch's stand 0.2 apart
        x.beginPath();
        x.rect(-0.1, -0.1, 1.2, 1.2);
        x.rect(0.395, 0.45, 0.2, 0.6);
        x.clip('evenodd');
      }
      drawGlyph(x, face, ch, cap, { v, h });
      x.restore();
    });
  }
  const m = SWISS_MADE;
  for (const [word, deg, span] of m.words) {
    const long = span * DEG * (m.feet - m.cap / 2);
    const gap = (long / m.cap - textWidth('grot', word, { v: PEN.v, gap: 0 })) / (word.length - 1);
    drawArcText(x, 'grot', word, m.feet, deg, m.cap, { ...PEN, gap, inward: true });
  }
}

/** Red is ink, green the light that reaches the plate: less beside the markers and under the rehaut. */
function planCanvas(outlines, size) {
  const { c, x, k } = canvas(size);
  x.fillStyle = 'rgb(0,255,0)';
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.lineJoin = 'round';
  x.strokeStyle = 'rgba(0,0,0,0.04)';
  for (const poly of outlines) {
    for (let w = 0.04; w < 0.75; w += 0.04) {
      x.beginPath();
      poly.forEach(([a, b], i) => (i ? x.lineTo(a + 0.04, b - 0.05) : x.moveTo(a + 0.04, b - 0.05)));
      x.closePath();
      x.lineWidth = w;
      x.stroke();
    }
  }
  const g = x.createRadialGradient(0, 0, 14.6, 0, 0, D.dialR);
  for (const [t, a] of [[0, 0], [0.5, 0.07], [0.8, 0.24], [1, 0.5]]) g.addColorStop(t, `rgba(0,0,0,${a})`);
  x.fillStyle = g;
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.globalCompositeOperation = 'lighter';
  x.fillStyle = 'rgb(255,0,0)';
  paintPrint(x);
  return { c, x, k };
}

/** Height: the print stands a little proud of the metal. */
function surfaceCanvas() {
  const { c, x } = canvas(SURFACE_SIZE);
  x.fillStyle = '#000';
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = '#fff';
  paintPrint(x);
  return c;
}

function texture(c, aniso) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

// ----------------------------------------------------------------------------------------------------------- the sunray
// The plate is brushed in rays from the centre. A groove mirrors a lamp when it lies square to the way half between lamp
// and eye, so two opposite wedges light up, across that way, and swing round as the watch turns. The lamp is the stage's
// key lamp, wherever it stands. The wedges' shape is Tudor's launch photograph 7, sampled every 10 degrees: half as bright
// 32 degrees off their middle, which is the fourth power of the cosine. Working in screen colours keeps the dial its colour at
// every angle: it runs between shade and bright and can neither bleach nor go black.
const screen = ([r, g, b]) => new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
const f = (v) => v.toFixed(4);
const SUNRAY = `
uniform vec3 uShade; uniform vec3 uBright; uniform vec3 uHot;
// the light that must leave a surface for the screen to show the colour c: three's Neutral tone curve turned back
vec3 sent( vec3 c ) {
  float top = max( c.r, max( c.g, c.b ) );
  if ( top > 0.76 ) {
    float seen = min( top, 0.93 ), peak = 0.0576 / ( 1.0 - seen ) + 0.52, grey = 1.0 - 1.0 / ( 0.15 * ( peak - seen ) + 1.0 );
    c = max( ( c * seen / top - seen * grey ) / ( 1.0 - grey ), 0.0 ) * peak / seen;
  }
  float low = min( c.r, min( c.g, c.b ) );
  return c + ( low < 0.04 ? sqrt( low / 6.25 ) - low : 0.04 );
}
const float FRONT = 0.365;      // how far that half way leans, seen straight on in the studio
// at: a point of the dial, mm. eye, lamp: where they stand, mm from the dial's centre. lean: a groove's own tilt.
vec3 sunray( vec2 at, vec3 eye, vec3 lamp, float lean, out float fan ) {
  vec2 ray = at / max( length( at ), 1e-3 );
  vec3 p = vec3( at, 0.0 );
  vec2 mid = normalize( normalize( eye ) + normalize( lamp ) ).xy, here = normalize( normalize( eye - p ) + normalize( lamp - p ) ).xy;
  float off = length( mid ), held = clamp( off, 0.27, 0.62 );
  // the wedges bend toward a near lamp; they never open so far that the whole dial lights up at once
  float across = dot( ray, mid ) * held / max( off, 0.02 ) + dot( ray, here - mid ) + lean;
  float u = min( abs( across ) / held, 1.0 ), n = 2.0 * held * held / ( FRONT * FRONT );
  fan = pow( max( 1.0 - u * u, 1e-4 ), n );
  float flare = exp( - dot( here, here ) / 0.011 ) * pow( fan, 4.0 );      // hottest round the lamp's own image
  float power = mix( 1.0, 0.72, smoothstep( 0.42, 0.8, off ) );
  return mix( mix( uShade, uBright, fan * power ), uHot, 0.8 * flare );
}
`;
// The strokes of the brushing: about 0.025 mm wide wherever they lie, so their number doubles outward, a millimetre or
// three long, each starting where it likes. What is finer than a screen dot fades out.
const BRUSHING = `
float chance( int a, int b, int c ) {
  uvec3 v = uvec3( ivec3( a, b, c ) ) * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  return float( v.x ) / 4294967296.0 - 0.5;
}
float streak( int id, int layer, float r, float run ) {
  float s = r / run + 9.0 * chance( id, layer, 7 ), i = floor( s );
  return mix( chance( id, layer, int( i ) + 90 ), chance( id, layer, int( i ) + 91 ), smoothstep( 0.0, 1.0, s - i ) );
}
float brushing( vec2 at, float wide, float run, int layer, float dot_ ) {
  float r = max( length( at ), 0.5 ), turn = atan( at.y, at.x ) / 6.2831853 + 0.5;
  float level = log2( 6.2831853 * r / wide ), low = floor( level ), sum = 0.0;
  for ( int k = 0; k < 2; k ++ ) {
    float count = exp2( low + float( k ) ), p = turn * count, i = floor( p );
    int n = int( count + 0.5 ), id = int( i ), tag = layer + int( low ) + k;
    float v = mix( streak( id % n, tag, r, run ), streak( ( id + 1 ) % n, tag, r, run ), smoothstep( 0.0, 1.0, p - i ) );
    sum += v * ( k == 0 ? 1.0 - ( level - low ) : level - low );
  }
  return sum * ( 1.0 - smoothstep( 0.4, 1.2, dot_ / wide ) );
}
`;
// Points and directions are taken in the dial's own axes, millimetres, from the middle of the plate's face.
const VARY = 'varying vec3 vAt; varying vec3 vAcross; varying vec3 vUp; varying vec3 vMiddle; varying vec3 vFace;\n';
const VARY_SET = `#include <begin_vertex>
  vAt = position - vec3( 0.0, 0.0, ${f(D.dialZ)} );
  vFace = normal;
  vAcross = normalize( ( modelViewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz );
  vUp = normalize( ( modelViewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  vMiddle = ( modelViewMatrix * vec4( 0.0, 0.0, ${f(D.dialZ)}, 1.0 ) ).xyz;`;
const PLACES = `
  mat3 own = mat3( vAcross, vUp, cross( vAcross, vUp ) );     // the dial's axes, seen from the camera
  vec3 eye = - vMiddle * own;
  #if NUM_DIR_LIGHTS > 0
    vec3 lamp = directionalLights[ 0 ].direction * own;
  #else
    vec3 lamp = vec3( -0.42, 0.534, 0.734 );
  #endif
  lamp = normalize( vec3( lamp.xy, max( lamp.z, 0.05 ) ) ) * 165.0;
  const vec3 LIGHT = vec3( 0.2126, 0.7152, 0.0722 );
`;

/** Puts our lines into three's physical shader; a hook that three no longer has is an error, not a silent miss. */
function hook(material, name, uniforms, head, swaps) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    const put = (src, from, to) => {
      if (!src.includes(from)) throw new Error(`black-bay-one-41 dial: three's shader has no ${from}`);
      return src.replace(from, () => to);
    };
    s.vertexShader = VARY + put(s.vertexShader, '#include <begin_vertex>', VARY_SET);
    for (const [from, to] of swaps) s.fragmentShader = put(s.fragmentShader, from, to);
    s.fragmentShader = VARY + put(s.fragmentShader, 'void main() {', `${head}\nvoid main() {`);
  };
  material.customProgramCacheKey = () => `bb1 ${name}`;
  return material;
}

const rays = (look) => ({ uShade: { value: screen(look.shade) }, uBright: { value: screen(look.bright) }, uHot: { value: screen(look.hot) } });

function plateMaterial(plan, surface, look) {
  const m = new THREE.MeshPhysicalMaterial({ map: plan, bumpMap: surface, bumpScale: 0.6, roughness: 1, metalness: 0, specularIntensity: 0 });
  // the display case gives matt parts about half of its room; the dial takes all of it, or it would be darker there
  m.userData.sparkle = { room: 'soft', strength: 1 };
  return hook(m, 'plate', { ...rays(look), uInk: { value: screen(look.ink) }, uGrain: { value: look.grain } }, `uniform vec3 uInk; uniform float uGrain;\n${SUNRAY}${BRUSHING}`, [
    ['#include <map_fragment>', ''],
    ['#include <opaque_fragment>', `{
      ${PLACES}
      eye *= max( 1.0, 150.0 / length( eye ) );      // from close by the wedges would bend out of shape
      vec2 at = vAt.xy;
      float dot_ = length( fwidth( at ) ) * 0.7071, fan;
      float fine = brushing( at, 0.025, 0.9, 0, dot_ ), broad = brushing( at, 0.065, 2.2, 40, dot_ ), soft = brushing( at, 0.3, 7.0, 80, dot_ );
      float stroke = 0.55 * fine + 0.5 * broad + 0.35 * soft;
      vec3 blue = sunray( at, eye, lamp, 0.06 * stroke, fan ) * ( 1.0 + 0.25 * uGrain * stroke ), over = blue / uHot;
      blue /= max( max( over.r, max( over.g, over.b ) ), 1.0 );       // a bright stroke in the flare stays under it, and stays blue
      vec3 plan = texture2D( map, vMapUv, - 0.7 ).rgb;
      vec3 ink = uInk * ( 0.9 + 0.1 * fan + 0.06 * broad );
      // the light that falls here by day is 1: this carries the hands' shadows, the print's relief and the night
      // shade is laid on before the tone curve is turned back, or the blue in it would drift to cyan
      float lit = min( dot( outgoingLight, LIGHT ) / ${f(DAY)}, 1.04 );
      outgoingLight = sent( mix( blue * plan.g, ink * ( 0.4 + 0.6 * plan.g ), plan.r ) * lit );
    }
    #include <opaque_fragment>`],
  ]);
}

// ----------------------------------------------------------------------------------------------------------- the rehaut
// A STATED TRICK: the studio's reflections know nothing of the dial. So each point of the rehaut follows its own mirror
// line down to the plate and shows what is printed there: the ring, the marks, the foot of SWISS MADE. It is worked out
// from where the eye is, so the marks slide and stretch as on a real mirror when the watch turns; where the line goes
// up instead, the wall mirrors the studio like any polished steel.
function rehautMaterial(M, plan, look) {
  const m = M.polished.clone();
  m.vertexColors = false;
  return hook(m, 'rehaut', { ...rays(look), uPlan: { value: plan }, uWall: { value: screen(look.wall) }, uWallInk: { value: screen(look.wallInk) } },
    `uniform sampler2D uPlan; uniform vec3 uWall; uniform vec3 uWallInk;\n${SUNRAY}`, [
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
      {
        ${PLACES}
        vec3 ray = reflect( normalize( vAt - eye ), normalize( vFace ) );
        vec2 hit = vAt.xy + ray.xy * max( vAt.z, 0.0 ) / max( - ray.z, 0.04 );
        float fan, reach = length( hit );
        vec3 blue = sunray( hit, vec3( hit, 0.0 ) - ray * 165.0, lamp, 0.0, fan );
        vec3 there = texture2D( uPlan, 0.5 + clamp( hit / ${f(2 * HALF)}, - 0.499, 0.499 ) ).rgb;
        vec3 image = mix( mix( uWall, blue, 0.16 ), uWallInk * ( 0.8 + 0.4 * fan ), there.r );
        image = mix( image, uWall * 0.7, smoothstep( ${f(D.dialR - 0.1)}, ${f(D.dialR + 0.3)}, reach ) );     // the wall across the dial
        float lit = 1.0;
        #ifdef USE_ENVMAP
          vec3 day = getIBLIrradiance( own[ 2 ] );
          #if NUM_DIR_LIGHTS > 0
            day += directionalLights[ 0 ].color * lamp.z / 165.0;
          #endif
          lit = min( dot( day, LIGHT ) * RECIPROCAL_PI / ${f(DAY)}, 1.15 );
        #endif
        float down = smoothstep( 0.03, - 0.07, ray.z ), low = smoothstep( 0.4, 0.0, ray.z );       // low lines meet the wall across
        reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular * ( 1.0 - 0.45 * low ), sent( image ) * lit, down );
      }`],
    ]);
}

// ----------------------------------------------------------------------------------------------------------- the markers

/** A closed outline as a function of how far it is drawn in: at(d) has as many points for every d. pts: [x, y, radius], anticlockwise. */
function outline(pts, steps = 5) {
  const n = pts.length;
  return (d) => {
    const side = pts.map((p, i) => {
      const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = (q[0] - p[0]) / l, v = (q[1] - p[1]) / l;
      return [p[0] - v * d, p[1] + u * d, u, v];
    });
    return roundPoly(pts.map((p, i) => {
      const a = side[(i + n - 1) % n], b = side[i], turn = a[2] * b[3] - a[3] * b[2];
      const t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / turn;
      return [a[0] + a[2] * t, a[1] + a[3] * t, Math.max(0.012, p[2] - Math.sign(turn) * d)];
    }), 0, steps);
  };
}
const round = (r, segs) => (d) => Array.from({ length: segs }, (_, i) => [(r - d) * Math.cos(TAU * i / segs), (r - d) * Math.sin(TAU * i / segs)]);

/** Collects faces; normals are true: smooth round an outline's curves, sharp at every edge of the profile. */
class Faces {
  constructor() { this.P = []; this.N = []; this.U = []; }

  put(p, z, n) { this.P.push(p[0], p[1], z); this.N.push(n[0], n[1], n[2]); this.U.push(p[0], p[1]); }

  /** The band an outline sweeps along a profile of [drawn in by, height, normal [out, up] where the profile is round]. */
  sweep(at, profile) {
    const base = at(0), n = base.length;
    const edge = base.map((p, i) => { const q = base[(i + 1) % n]; return [q[1] - p[1], p[0] - q[0]]; });   // outward, as long as the side
    const out = base.map((_, i) => {        // the longer side counts for more, so a straight side stays flat
      const a = edge[(i + n - 1) % n], b = edge[i], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y);
      return [x / l, y / l];
    });
    for (let k = 1; k < profile.length; k++) {
      const [d0, z0, r0] = profile[k - 1], [d1, z1, r1] = profile[k], l = Math.hypot(d1 - d0, z1 - z0), flat = [(z1 - z0) / l, (d1 - d0) / l];
      const [na, nb] = r0 && r1 ? [r0, r1] : [flat, flat];       // between two points of a rounding the normal turns
      const lo = at(d0), hi = at(d1), a = out.map((o) => [o[0] * na[0], o[1] * na[0], na[1]]), b = out.map((o) => [o[0] * nb[0], o[1] * nb[0], nb[1]]);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        this.put(lo[i], z0, a[i]); this.put(lo[j], z0, a[j]); this.put(hi[j], z1, b[j]);
        this.put(lo[i], z0, a[i]); this.put(hi[j], z1, b[j]); this.put(hi[i], z1, b[i]);
      }
    }
    return this;
  }

  /** A flat face looking up. */
  face(poly, z) {
    const n = [0, 0, 1];
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(poly.map(([x, y]) => new THREE.Vector2(x, y)), [])) {
      const A = poly[a], B = poly[b], C = poly[c], left = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      this.put(A, z, n); this.put(left ? B : C, z, n); this.put(left ? C : B, z, n);
    }
    return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, list, size] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    return g;
  }
}

/** A quarter round for a profile, from the wall at `d0` up to the top at `d1`, or (down) from the top at `d0` into an opening
 *  at `d1`. A straight bevel round a circle shows each lamp as one short dash; a round one shows it as a long arc. */
function quarter(d0, d1, top, drop, { down = false, steps = 7 } = {}) {
  const w = d1 - d0;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = (i / steps) * Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
    const [d, z, h, v] = down ? [d0 + w * s, top - drop * (1 - c), -s / w, c / drop] : [d1 - w * c, top - drop * (1 - s), c / w, s / drop];
    const l = Math.hypot(h, v);
    return [d, z, [h / l, v / l]];
  });
}

/** The outlines of the twelve markers: [at(d), width of the surround, is it round, is it a stone's]. gems: stones.js, if it has the dots' places. */
function markerShapes(gems) {
  const shapes = [];
  const turned = (at, x, y, deg) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return (d) => at(d).map(([a, b]) => [x + a * c + b * s, y - a * s + b * c]); };
  shapes.push([outline([[0, APEX, 0.1], [D.triHalf, D.triBase, 0.06], [-D.triHalf, D.triBase, 0.06]], 8), D.surround]);
  const w = D.batonW / 2, l = (D.batonR1 - D.batonR0) / 2, bar = outline([[-w, -l, 0.05], [w, -l, 0.05], [w, l, 0.05], [-w, l, 0.05]]);
  for (let h = 1; h < 12; h++) {
    if (h % 3 && gems) shapes.push([turned(round(gems.COLLET.r, 128), ...polar(D.dotR, h * 30), 0), 0, true, true]);
    else if (h % 3) shapes.push([turned(round(D.dotOuter, 128), ...polar(D.dotR, h * 30), 0), D.dotOuter - D.dotLume, true]);
    else shapes.push([turned(bar, ...polar((D.batonR0 + D.batonR1) / 2, h * 30), h * 30), D.surround]);
  }
  return shapes;
}

function markers(shapes, gems) {
  const steel = new Faces(), collets = new Faces(), lume = new Faces(), top = D.dialZ + D.markerH;
  for (const [at, wide, circle, stone] of shapes) {
    if (stone) { collets.sweep(at, gems.colletProfile(D.dialZ)); continue; }
    const foot = [0, D.dialZ - 0.04], sunk = LUME_SINK + 0.01;
    steel.sweep(at, circle
      ? [foot, ...quarter(0, ROUND_BEVEL, top, ROUND_BEVEL), ...quarter(wide - LIP, wide, top, sunk, { down: true, steps: 4 })]
      : [foot, [0, top - BEVEL], [BEVEL, top], [wide - LIP, top], [wide, top - sunk]]);
    lume.face(at(wide - LIP / 2), top - LUME_SINK);
  }
  return { steel: steel.geometry(), collets: gems && merge([collets.geometry(), gems.claws(D.dialZ)]), lume: lume.geometry(), top };
}

// ----------------------------------------------------------------------------------------------------------------------

export async function buildDial({ M, gold, lume = M.lume, look, stones = false, renderer, report }) {
  const group = new THREE.Group(), own = [];
  group.name = 'dial';
  const gems = stones ? await import('./stones.js') : null, size = Math.min(PLAN_SIZE, renderer.capabilities.maxTextureSize || PLAN_SIZE);
  const aniso = M.maxAniso ?? renderer.capabilities.getMaxAnisotropy();
  const add = (name, geometry, material, { cast = false, take = false } = {}) => {
    const m = new THREE.Mesh(geometry, material);
    m.name = name; m.castShadow = cast; m.receiveShadow = take;
    group.add(m);
    own.push(geometry);
    return m;
  };

  const shapes = markerShapes(gems), t0 = performance.now();
  const drawn = planCanvas(shapes.map(([at]) => at(0)), size), t1 = performance.now();
  const plan = texture(drawn.c, aniso), surface = texture(surfaceCanvas(), aniso), t2 = performance.now();
  // has the print reached the canvas? the block at 12 and TUDOR's T against the plain plate
  const ink = (a, b) => drawn.x.getImageData(Math.round(size / 2 + a * drawn.k), Math.round(size / 2 - b * drawn.k), 1, 1).data[0];
  const probe = { block: ink(0, 14.2), T: ink(-2.32, 4.8), plain: ink(3, 0) };
  if (probe.block < 200 || probe.T < 200 || probe.plain > 20) report.warnings.push(`dial: the print did not reach the canvas (${Object.values(probe)})`);

  const edge = D.dialR + SINK, rings = [];
  for (let i = 0; i <= 6; i++) rings.push([edge * (1 - i / 6), D.dialZ]);
  const plate = plateMaterial(plan, surface, look), wall = rehautMaterial(M, plan, look);
  add('dial plate', planarUV(lathe([rings], { segs: 128 }), HALF), plate, { take: true });

  // the surrounds throw a shadow but take none: the shadow map is too coarse for faces 0.1 wide and leaves teeth on them
  const set = markers(shapes, gems);
  add('dial marker surrounds', set.steel, (gold || M).polished, { cast: true });
  add('dial marker lume', set.lume, lume, { take: true });
  const gem = gems && gems.stoneMaterial(M), collet = gems && gems.colletMaterial((gold || M).polished);
  if (gems) { add('dial marker collets', set.collets, collet, { cast: true }); add('dial marker stones', gems.stones(D.dialZ), gem); }

  const slant = RUN / RISE, cone = [];
  for (let i = 0; i <= 8; i++) { const z = D.dialZ - SINK + (RISE + SINK) * i / 8; cone.push([D.dialR + (z - D.dialZ) * slant, z]); }
  add('dial rehaut', lathe([cone.reverse()], { segs: 256 }), wall);

  let triangles = 0;
  for (const g of own) {
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    for (const key of ['position', 'normal']) if (!g.attributes[key].array.every(Number.isFinite)) report.warnings.push(`dial: a broken ${key}`);
  }
  report.dial = { triangles, meshes: own.length, pxPerMm: +drawn.k.toFixed(1), paintMs: [Math.round(t1 - t0), Math.round(t2 - t1)], markerTop: +set.top.toFixed(3) };
  if (triangles > 90000) report.warnings.push(`dial: ${triangles} triangles, over its 90,000`);
  return {
    group,
    dispose() { for (const o of [plan, surface, plate, wall, gem, collet, ...own]) if (o) o.dispose(); },
  };
}
