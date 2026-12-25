// The feminine arm of the wrist view: its measures, and the two rings on its ring finger. Fetched only when that arm is chosen;
// wrist-arm.js builds the arm from WOMAN as it builds the masculine one from MAN, and wrist.js puts the rings on.
// docs/watch3d-wrist-view.md says where the measures come from.
import * as THREE from '../vendor/three.module.js';
import { WIDE, DEEP, SQUARE } from './wrist-fit.js';
import { MAN } from './wrist-arm.js';

// Like MAN's, these are millimetres on a wrist 193 round. Hers is 150, so a millimetre of hers is 1.287 here (K). Beside a wrist that
// slim a woman's hand is larger than a man's beside his: in true millimetres hers is a tenth shorter and narrower than his, and
// her fingers a sixth slimmer.
const K = 193 / 150, LONG = 1.185, BROAD = 1.15, THICK = 1.08;
const out = (x) => 24 + (x - 24) * LONG;

// A softer taper than his: the forearm fills out later and less.
const ALONG = [
  [-820, 50, 52, 2, 0, -8], [-560, 48.5, 51, 2, 0, -8], [-430, 47.6, 49.4, 2, 0, -8], [-300, 48.2, 44.6, 2.1, 0, -9], [-215, 48.6, 43, 2.1, 0, -8], [-130, 41.2, 35.4, 2.2, 0, -5.4], [-76, 33.6, 28.4, 2.5, 0, -2.6], [-52, 31.7, 26.2, 2.85, 0, -1], [-28, WIDE / 2, DEEP / 2, SQUARE, 0, 0],
  [26, WIDE / 2, DEEP / 2, SQUARE, 0, 0], [out(46), 33.4, 25, 2.8, 0, 0.2], [out(64), 37.4, 22.8, 2.55, 0.6, 1.1], [out(81), 41, 18.8, 2.5, 2.2, 2], [out(98), 44, 15.8, 2.5, 3.2, 2.3], [out(130), 44, 14.8, 2.5, 3.2, 2.3],
];
// Finer than a man's: narrower for their length, less stout at the joints, and tapering to the tip.
const FINGER = [[-0.6, 4, 4, 4], [-0.28, 5, 5, 5], [-0.08, 7.6, 7.4, 8], [0.12, 9.4, 9, 10.2], [0.35, 9.7, 8.9, 10.7], [0.68, 9.3, 8.6, 10], [0.88, 9.7, 8.9, 9.1], [1, 9.9, 9.2, 8.5], [1.14, 9.5, 8.6, 8.8], [1.45, 8.7, 7.5, 9.1], [1.78, 8.3, 7.1, 8.3], [2, 8.5, 7.2, 7.5], [2.2, 8.2, 6.5, 7.7], [2.5, 7.7, 5.6, 8.2], [2.8, 7.1, 5, 7.6], [3, 6.5, 4.6, 6.8]];
const THUMB = [[0, 4, 4, 4], [0.6, 6.4, 6.2, 6.4], [0.8, 8, 7.6, 8], [0.94, 9.4, 8.8, 9.6], [1.1, 10.7, 9.7, 10.8], [1.28, 11, 9.7, 11.1], [1.48, 10.5, 9.3, 11], [1.7, 9.8, 9, 10.5], [1.88, 10, 9.5, 10], [2, 10.3, 9.5, 9.9], [2.1, 10.7, 8.8, 10.4], [2.22, 11, 7.8, 11], [2.34, 10.9, 6.8, 11], [2.46, 10.4, 6.1, 10.5], [2.58, 9.7, 5.7, 9.6], [2.7, 8.9, 5.3, 8.5], [2.84, 7.9, 4.8, 7.2], [3, 6.9, 4.3, 5.9]];
const DIGITS = [
  { name: 'fore', start: [out(103), -28 * BROAD, 10], bones: [53, 31.5, 30], bend: [21, 56, 78], lean: 8, draw: 0.05, fat: 1.11, nail: [7.6, 5.6] },
  { name: 'middle', start: [out(108), -7.5 * BROAD, 11.4], bones: [58, 36.5, 31.5], bend: [27, 70, 95], lean: 13, draw: 0, fat: 1.12, nail: [7.9, 5.8] },
  { name: 'ring', start: [out(101.5), 13.5 * BROAD, 9.9], bones: [53.5, 34, 31.5], bend: [31, 80, 107], lean: 16.5, draw: -0.04, fat: 1.08, nail: [7.6, 5.5] },
  { name: 'little', start: [out(92), 31 * BROAD, 5.6], bones: [42.5, 25, 27.5], bend: [31, 77, 104], lean: 24, draw: -0.1, fat: 0.97, nail: [6.2, 4.5] },
  { name: 'thumb', thumb: true, line: [[32.3, -21 * BROAD, -5.4], [79.7, -51.5 * BROAD, -9.7], [112.6, -78.6, -15.9], [147, -92.8, -25.1]], up: [0.1, -0.62, 0.78], fat: 1.1, nail: [9.1, 6.6] },
];
// The two rings side by side, the wedding band nearer the hand: widths and the gap in true millimetres.
const WED = 2.2, ENG = 1.8, GAP = 0.08, HALF = (WED + ENG + GAP) / 2 * K;

// Lightly toned: the same muscles as his (wrist-arm.js says what each number is), broader, softer and less than half as high.
const MUSCLES = [
  [-90, -215, -400, -86, 4, 20, 7], [-75, -195, -310, -6, 30, 24, 4], [-115, -200, -290, -46, 6, 10, -2.3],
  [-62, -190, -310, 172, 206, 36, 5.6], [-105, -205, -285, 104, 113, 12, -2.4], [-105, -225, -310, -122, -94, 14, -2.8],
  [-215, -300, -385, -64, -64, 30, -2.6], [-262, -292, -324, 118, 118, 16, 5.5], [-264, -292, -320, 206, 206, 15, 3], [-262, -290, -320, 50, 50, 14, -2.2],
  [-318, -418, -560, -64, -64, 33, 11.5], [-335, -445, -640, 72, 60, 25, 7], [-335, -470, -650, 160, 168, 26, 7],
  [-312, -385, -480, 114, 114, 16, -4], [-335, -420, -560, 20, 12, 13, -4.4], [-335, -430, -570, -142, -136, 14, -4.4],
].map(([a, b, c, t0, t1, wide, high]) => [a, b, c, t0, t1, wide * 1.15, high * 0.46]);

export const WOMAN = {
  last: -880,      // on the smallest wrist an upper arm of the first one's length ended within a wide picture
  along: ALONG,
  muscles: MUSCLES,
  hand: { digits: DIGITS, finger: FINGER, thumb: THUMB, band: { at: 0.665, flat: HALF + 0.5, swell: HALF + 2.1, loose: 0.24, half: HALF, near: [12, 16.5] }, folds: [0.6, 1.7] },
  palm: { size: [LONG, BROAD, THICK], bone: 0.96, ball: 0.98, wing: 25, web: 6.6, end: MAN.palm.end.map(([y, x]) => [y * BROAD, out(x)]), cords: [0.22, 0.34, 0.3, 0.18, 0.2], ulna: 1.1 },
  grid: { to: 158, step: 2.5, cell: 2.5, y: [-90, 74], z: [-64, 58] },
  // one faint vein on the back of the hand, and a little on the inside of the wrist
  veins: (back) => [
    [0.5, 1.8, [back(out(54), 7), back(out(64), 0), back(out(72), -12), back(out(80), -22)]],
    [0.24, 1.7, [back(out(62), 22), back(out(75), 23), back(out(86), 24)]],
    [0.34, 1.5, [[46, -116], [26, -110], [6, -113], [-18, -107], [-60, -110], [-112, -103]]],
    [0.3, 1.4, [[42, -148], [22, -140], [-4, -146], [-40, -139], [-92, -146]]],
  ],
  hairs: [260, 0.6], pink: 0.75, lines: 0.6, marks: false,
};

// ---- The rings
//
// A wedding band with a row of small diamonds over its top half, held by shared prongs, and a round brilliant of one carat in six
// prongs on a slim plain band. Everything below is in true millimetres on her own wrist; k is what makes them the arm's.
const STONE = 6.45, MELEE = 1.5, PITCH = 1.6, TAU = Math.PI * 2, D = Math.PI / 180;

// The cut, for a girdle of radius 1: table 57%, crown 34.5 degrees, pavilion 40.75, lower halves 77%.
const TABLE = 0.57, STAR = 0.78, LOW = 0.23, CROWN = Math.tan(34.5 * D), DEPTH = Math.tan(40.75 * D), RIM = 0.02;
/** The corners of a brilliant's facets: { faces: [[corner, ..], ..] } from above, whole: with its underside, and planes: [x, y, z, w] of every one. */
function cut(split = 3) {
  const at = (r, i, z) => [r * Math.cos(i * TAU / 16), r * Math.sin(i * TAU / 16), z], faces = [], under = [], planes = [], cos = Math.cos(TAU / 16);
  const plane = ([a, b, c]) => { const u = b.map((q, i) => q - a[i]), v = c.map((q, i) => q - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), w = n.map((q) => q / l), d = w[0] * a[0] + w[1] * a[1] + w[2] * a[2]; return d < 0 ? [...w.map((q) => -q), -d] : [...w, d]; };
  const top = RIM + (1 - TABLE) * CROWN, T = (i) => at(TABLE, i, top), S = (i) => at(STAR, i, top - (STAR * cos - TABLE) * CROWN), G = (i, s) => at(1, i, s * RIM), L = (i) => at(LOW, i, -RIM - (1 - LOW * cos) * DEPTH), tip = [0, 0, -RIM - DEPTH];
  // the girdle is round: between two corners of a facet its edge follows the circle, on the facet's own plane
  const arc = (p, i, s) => Array.from({ length: split - 1 }, (_, k) => { const [x, y] = at(1, i + (k + 1) / split, 0); return [x, y, (p[3] - p[0] * x - p[1] * y) / p[2]]; });
  const add = (list, f) => { planes.push(plane(f)); list.push(f); };
  add(faces, [0, 2, 4, 6, 8, 10, 12, 14].map(T));
  for (let i = 0; i < 16; i += 2) {
    add(faces, [T(i), S(i + 1), T(i + 2)]); add(faces, [T(i), S(i - 1), G(i, 1), S(i + 1)]); add(under, [tip, L(i + 1), G(i, -1), L(i - 1)]);
    for (const j of [i, i + 1]) {
      const a = [S(i + 1), G(j, 1), G(j + 1, 1)], b = [L(i + 1), G(j + 1, -1), G(j, -1)], p = plane(a), q = plane(b); planes.push(p, q);
      const over = arc(p, j), below = arc(q, j); faces.push([a[0], a[1], ...over, a[2]]); under.push([b[0], b[1], ...below.reverse(), b[2]]);
      const up = [G(j, 1), ...over, G(j + 1, 1)], down = [G(j, -1), ...below.reverse(), G(j + 1, -1)]; for (let e = 0; e < split; e++) faces.push([up[e], down[e], down[e + 1], up[e + 1]]);
    }
  }
  return { faces, under, planes };
}

/** The stones' material: light goes in through the facet seen, is turned back and forth between the facets behind it (all 57 of them, in
 *  the shader) and comes out in the room, red, green and blue each its own way: so a stone shows the bright door, the dark of
 *  whoever leans over it and the sun, each many times over, and other ones as the hand turns. */
function gem(planes) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0 });
  m.customProgramCacheKey = () => 'wrist gem';
  m.onBeforeCompile = (s) => {
    s.uniforms.facets = { value: planes.map((p) => new THREE.Vector4(...p)) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 place, facet; attribute vec4 seat; varying vec3 vPlace, vFacet, vFar; varying mat3 vSeat;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPlace = place; vFacet = facet; vFar = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
        vec3 q = seat.xyz; float w = seat.w; mat3 own = mat3( modelMatrix ); own /= length( own[ 0 ] );
        vSeat = own * mat3( 1.0 - 2.0 * ( q.y * q.y + q.z * q.z ), 2.0 * ( q.x * q.y + w * q.z ), 2.0 * ( q.x * q.z - w * q.y ), 2.0 * ( q.x * q.y - w * q.z ), 1.0 - 2.0 * ( q.x * q.x + q.z * q.z ), 2.0 * ( q.y * q.z + w * q.x ), 2.0 * ( q.x * q.z + w * q.y ), 2.0 * ( q.y * q.z - w * q.x ), 1.0 - 2.0 * ( q.x * q.x + q.y * q.y ) );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec4 facets[ ${planes.length} ]; varying vec3 vPlace, vFacet, vFar; varying mat3 vSeat;`)
      .replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      {
        vec3 look = normalize( vFar - cameraPosition ), sun = vec3( 0.0 ), bright = vec3( 0.0 );
        #if NUM_DIR_LIGHTS > 0
          sun = normalize( ( vec4( directionalLights[ 0 ].direction, 0.0 ) * viewMatrix ).xyz ); bright = directionalLights[ 0 ].color;
        #endif
        // what is seen that way: the room, darker where whoever looks is in the way of it, and the sun
        #define SEEN( w ) ( textureLod( envMap, envMapRotation * ( w ), 0.0 ).rgb * envMapIntensity * 1.55 * ( 1.0 - 0.8 * smoothstep( 0.90, 0.97, - dot( w, look ) ) ) + bright * 14.0 * smoothstep( 0.9975, 0.9992, dot( w, sun ) ) )
        vec3 n = normalize( vFacet ), e = normalize( look * vSeat ), p = vPlace; if ( dot( n, e ) > 0.0 ) n = - n;
        float c0 = - dot( n, e ), first = 0.172 + 0.828 * pow( 1.0 - c0, 5.0 ), w = 1.0 - first;
        vec3 sum = first * SEEN( ( vSeat * reflect( e, n ) ) ), d = refract( e, n, 1.0 / 2.417 );
        for ( int i = 0; i < 8; i ++ ) {
          float t = 1e3; vec3 m = vec3( 0.0, 0.0, 1.0 );
          for ( int j = 0; j < ${planes.length}; j ++ ) { float r = dot( d, facets[ j ].xyz ); if ( r > 1e-4 ) { float q = ( facets[ j ].w - dot( p, facets[ j ].xyz ) ) / r; if ( q < t ) { t = q; m = facets[ j ].xyz; } } }
          p += d * max( t, 0.0 );
          float c = dot( d, m ), turned = ( 1.0 - c * c ) * 5.842;
          if ( turned < 0.995 ) {      // steep enough to get out; the rest goes on round
            float back = 0.172 + 0.828 * pow( 1.0 - sqrt( 1.0 - turned ), 5.0 );
            vec3 r = refract( d, - m, 2.401 ), g = refract( d, - m, 2.417 ), b = refract( d, - m, 2.448 ); if ( dot( b, b ) < 0.5 ) b = g; if ( dot( g, g ) < 0.5 ) g = r;
            sum += w * ( 1.0 - back ) * vec3( SEEN( ( vSeat * r ) ).r, SEEN( ( vSeat * g ) ).g, SEEN( ( vSeat * b ) ).b );
            w *= back; if ( w < 0.03 ) break;
          }
          d = reflect( d, m );
        }
        outgoingLight = min( sum, vec3( 16.0 ) );
      }
      #endif
      #include <opaque_fragment>`);
  };
  return m;
}

/** The two rings, for the finger wrist-hand.js describes: a group with metal (the mesh of all that is metal), and head(f), which draws the
 *  solitaire f times as large: a stone stays one carat on any hand, while the bands go with the finger. */
export function makeRings({ at, way, up, r, half }) {
  const k = K, inner = r / k - 0.15, P = [], N = [], I = [];
  // axes: y along the finger to its tip, z out of its back
  const wed = -half / k + WED / 2, eng = half / k - ENG / 2, spin = (a, y, h) => [h * Math.sin(a), y, h * Math.cos(a)];
  const quads = (rows, cols, base, round, turned) => { for (let i = 0; i < rows - 1; i++) for (let j = 0; j < (round ? cols : cols - 1); j++) { const a = base + i * cols + j, b = base + i * cols + (j + 1) % cols; const c = b + cols, d = a + cols; if (turned) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); } };
  /** A band: for each angle from the top, half its width and how thick it is; its outside rounded, its edges softened. */
  const hoop = (y, shape, round) => {
    const base = P.length / 3, M = 108, C = 13;
    for (let i = 0; i <= M; i++) {
      const a = i / M * TAU, [w, t] = shape(a > Math.PI ? TAU - a : a);
      for (let j = 0; j < C; j++) {
        // the profile: from one inner edge over the outside to the other, then the inside
        let u, h, nu, nh; if (j < 11) { const q = (j / 10 - 0.5) * Math.PI, s = Math.sin(q), c = Math.cos(q); u = w * Math.sign(s) * Math.abs(s) ** 0.8; h = t * (1 - round) * Math.min(1, c * 3.2) ** 0.6 + t * round * c; nu = s * 1.1; nh = c * 1.0 + (Math.abs(s) < 0.9 ? 0.25 : 0); } else { u = w * (1 - 2 * (j - 11)); h = 0; nu = 0; nh = -1; }
        const l = Math.hypot(nu, nh); P.push(...spin(a, y + u, inner + h)); N.push(nh / l * Math.sin(a), nu / l, nh / l * Math.cos(a));
      }
    }
    quads(M + 1, C, base, false, true);
  };
  /** A wire through points, [x, y, z, radius], with a round end. */
  const wire = (list, sides, steps) => {
    const curve = new THREE.CatmullRomCurve3(list.map((q) => new THREE.Vector3(...q))), base = P.length / 3, n = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), c = new THREE.Vector3(), CAP = 3;
    n.set(0.3, 0.8, 0.52);
    for (let i = 0; i <= steps + CAP; i++) {
      const s = Math.min(1, i / steps), e = Math.max(0, i - steps) / CAP * Math.PI / 2, f = s * (list.length - 1), g = Math.min(list.length - 2, Math.floor(f)), R = list[g][3] + (list[g + 1][3] - list[g][3]) * (f - g);
      curve.getPoint(s, c); curve.getTangent(s, t); n.addScaledVector(t, -n.dot(t)).normalize(); b.crossVectors(t, n); c.addScaledVector(t, R * Math.sin(e));
      for (let j = 0; j < sides; j++) { const a = j / sides * TAU, x = Math.cos(a), y = Math.sin(a), q = R * Math.max(0.02, Math.cos(e)); for (let d = 0; d < 3; d++) { const v = n.getComponent(d) * x + b.getComponent(d) * y; P.push(c.getComponent(d) + q * v); N.push(v * Math.cos(e) + t.getComponent(d) * Math.sin(e)); } }
    }
    quads(steps + CAP + 1, sides, base, true);
  };

  // The wedding band: where the stones are it is a low bed, and the prongs between them stand on its two edges.
  const SEAT = 0.95, THICK_ = 1.75, girdle = inner + SEAT + 0.5, step = PITCH / girdle, count = 2 * Math.floor(Math.PI / 2 / step + 0.5) + 1, end = (count / 2) * step;
  const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  hoop(wed, (a) => { const q = ease(end + 0.01, end + 0.07, a); return [WED / 2 - 0.16 * (1 - q), SEAT + (THICK_ - SEAT) * q]; }, 0.35);
  for (let i = 0; i <= count; i++) for (const s of [-1, 1]) {
    const a = (i - count / 2) * step, y = MELEE * 0.375; wire([[...spin(a, wed + s * (y + 0.2), inner + SEAT - 0.25), 0.25], [...spin(a, wed + s * (y + 0.16), girdle - 0.12), 0.24], [...spin(a, wed + s * y, girdle + 0.13), 0.23]], 6, 3);
  }
  // The engagement ring: a slim plain band, narrower to the top, and six prongs that part from one foot.
  hoop(eng, (a) => [ENG / 2 - 0.12 * (1 - ease(0.2, 1.3, a)), 1.6], 0.45);
  const metalHead = P.length / 3, R = STONE / 2, foot = inner + 1.6, sits = foot + 0.35 + R * (DEPTH + RIM);
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) / 6 * TAU, on = (q, z, w) => [q * Math.cos(a), eng + q * Math.sin(a), z, w];
    wire([on(0.45, foot - 0.35, 0.5), on(1.15, foot + 0.55, 0.42), on(R * 0.72, sits - 1.25, 0.37), on(R + 0.06, sits - 0.1, 0.34), on(R - 0.06, sits + 0.4, 0.34), on(R - 0.6, sits + 0.76, 0.27)], 8, 14);
  }

  // The stones, all one mesh: each corner's place in its own stone, and how that stone is turned.
  const { faces, under, planes } = cut(), small = cut(1).faces, V = { position: [], normal: [], place: [], facet: [], seat: [] };
  const set = (list, c, size, q) => {
    const v = new THREE.Vector3();
    for (const f of list) {
      const [a, b, d] = f, u = b.map((w, i) => w - a[i]), w = d.map((e, i) => e - a[i]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n), side = n[0] * a[0] + n[1] * a[1] + n[2] * a[2] < 0 ? -1 : 1; n = n.map((e) => e / l * side);
      for (let i = 1; i < f.length - 1; i++) for (const p of side > 0 ? [a, f[i], f[i + 1]] : [a, f[i + 1], f[i]]) {
        v.set(...p).multiplyScalar(size).applyQuaternion(q); V.position.push(v.x + c[0], v.y + c[1], v.z + c[2]); V.place.push(...p); V.facet.push(...n); V.seat.push(q.x, q.y, q.z, q.w);
        v.set(...n).applyQuaternion(q); V.normal.push(v.x, v.y, v.z);
      }
    }
  };
  // no two small stones sit quite alike
  for (let i = 0; i < count; i++) { const a = (i - (count - 1) / 2) * step, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.03 * Math.sin(i * 2.4), a + 0.03 * Math.cos(i * 4.1), (i * 47 % 45) * D, 'YXZ')); set(small, spin(a, wed, girdle), MELEE / 2, q); }
  const stoneHead = V.position.length / 3;
  set([...faces, ...under], [0, eng, sits], R, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.1)));

  const group = new THREE.Group(), build = (list, material) => { const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(list)) g.setAttribute(n, new THREE.Float32BufferAttribute(a, n === 'seat' ? 4 : 3)); const m = new THREE.Mesh(g, material); m.scale.setScalar(k); m.receiveShadow = true; m.raycast = () => {}; group.add(m); return m; };
  const metal = build({ position: P, normal: N }, new THREE.MeshStandardMaterial({ metalness: 1 })), stones = build(V, gem(planes)); metal.geometry.setIndex(I);
  const Yy = new THREE.Vector3(...way), Zz = new THREE.Vector3(...up), Xx = new THREE.Vector3().crossVectors(Yy, Zz);
  group.position.set(...at); group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xx, Yy, Zz));
  metal.name = 'wrist ring'; stones.name = 'wrist stones'; group.name = 'wrist rings';
  const heads = [[metal, metalHead, new Float32Array(P)], [stones, stoneHead, new Float32Array(V.position)]];
  group.metal = metal; group.stones = { count, melee: MELEE, solitaire: STONE };
  group.head = (f) => { for (const [m, from, was] of heads) { const p = m.geometry.getAttribute('position'); for (let i = from; i < p.count; i++) p.setXYZ(i, was[3 * i] * f, eng + (was[3 * i + 1] - eng) * f, foot - 0.3 + (was[3 * i + 2] - foot + 0.3) * f); p.needsUpdate = true; } };
  return group;
}
