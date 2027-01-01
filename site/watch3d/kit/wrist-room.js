// The room of the wrist view: a beach house by day and at dusk. It is a backdrop, always far out of focus behind the arm,
// so it is one mesh of simple shapes with everything on it (planks, weave, the sea, sun on the floor) worked out in one
// shader. In metres, with the watch at the origin: x to the wearer's right, y ahead, z up. kit/wrist.js draws it, small and
// blurred, behind the watch, and once all round into the map that the steel and the skin are lit by.
import * as THREE from '../vendor/three.module.js';
import { rng } from './geo.js';
import { DUSK, lightly, makeShine, shine, WEARER } from './wrist-light.js';

const FLOOR = -1.12, CEILING = 1.5, AHEAD = 3.6, LEFT = -3, RIGHT = 3.1, BEHIND = -2.4;
const DOOR = [-2.45, 0.15, 1.02];                 // the sliding door in the wall ahead: from, to, its top (it starts at the floor)
const LAMP = [0.42, 3.22, 0.3];                   // the floor lamp's shade
const TABLE = [-0.42, 1.78, 0.4], RUG = [0.2, 1.95, 1.12], SOFA = [0.5, 2.4, 2.35, 3.0], POT = [-1.35, 2.95, 0.19];
/** The direction to the sun, in the room's axes: over the wearer's left shoulder, through two windows in the roof. So it
 *  lights the watch, and throws the arm's shadow on the floor ahead, where the wearer sees it. */
export const SUN = new THREE.Vector3(-0.5, -0.62, 0.6).normalize();
const ROOF = [-2.55, -0.45, -1.95, -0.5];         // the roof windows: x from, to, y from, to; a beam between them
/** The sea's edge, as the slope down to it: a little under true level, so that the wearer, looking down, has sky in view. */
const HORIZON = -0.1;
/** How much brighter the door and the sun are in what the steel mirrors: a picture cannot show how bright a window is. */
const GLARE = 2.4;

const KIND = { wood: 1, wall: 2, linen: 3, jute: 4, table: 5, leaf: 6, plain: 7, out: 8, shade: 9, sky: 10 };

/** What a room is put together from: pieces with a colour and a kind (what the shader draws on them), and done(), the one
 *  shape they all make. */
export function builder() {
  const P = [], N = [], C = [], K = [], I = [];
  const add = (pts, nrm, idx, colour, kind) => {
    const o = P.length / 3;
    pts.forEach((p, i) => { P.push(...p); N.push(...nrm[i]); C.push(...colour); K.push(kind); });
    for (const i of idx) I.push(o + i);
  };
  // a flat four-sided piece facing n
  const quad = (a, b, c, d, n, colour, kind) => add([a, b, c, d], [n, n, n, n], [0, 1, 2, 0, 2, 3], colour, kind);
  const box = (x0, x1, y0, y1, z0, z1, colour, kind) => {
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], colour, kind); quad([x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [0, 0, -1], colour, kind);
    quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], colour, kind); quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [0, 1, 0], colour, kind);
    quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [-1, 0, 0], colour, kind); quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], colour, kind);
  };
  // a cushion: a box with full, round sides
  const soft = (c, h, colour, kind, e = 0.35, tilt = 0) => {
    const U = 20, V = 12, pts = [], nrm = [], idx = [], f = (v, q) => Math.sign(v) * Math.abs(v) ** q, ct = Math.cos(tilt), st = Math.sin(tilt);
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const a = i / U * 2 * Math.PI, b = (j / V - 0.5) * Math.PI, cb = Math.cos(b), sb = Math.sin(b), ca = Math.cos(a), sa = Math.sin(a);
      const p = [h[0] * f(cb, e) * f(ca, e), h[1] * f(cb, e) * f(sa, e), h[2] * f(sb, e)], n = [f(cb, 2 - e) * f(ca, 2 - e) / h[0], f(cb, 2 - e) * f(sa, 2 - e) / h[1], f(sb, 2 - e) / h[2]], l = Math.hypot(...n) || 1;
      pts.push([c[0] + p[0], c[1] + p[1] * ct - p[2] * st, c[2] + p[1] * st + p[2] * ct]); nrm.push([n[0] / l, (n[1] * ct - n[2] * st) / l, (n[1] * st + n[2] * ct) / l]);
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const o = j * (U + 1) + i; idx.push(o, o + 1, o + U + 2, o, o + U + 2, o + U + 1); }
    add(pts, nrm, idx, colour, kind);
  };
  // a turned shape: [radius, height] from the bottom up
  const turned = (x, y, line, colour, kind, M = 40) => {
    for (let k = 0; k < line.length - 1; k++) {
      const [r0, z0] = line[k], [r1, z1] = line[k + 1], l = Math.hypot(z1 - z0, r0 - r1) || 1, nr = (z1 - z0) / l, nz = (r0 - r1) / l, pts = [], nrm = [], idx = [];
      for (let i = 0; i <= M; i++) { const a = i / M * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); pts.push([x + r0 * c, y + r0 * s, z0], [x + r1 * c, y + r1 * s, z1]); nrm.push([nr * c, nr * s, nz], [nr * c, nr * s, nz]); }
      for (let i = 0; i < M; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 1);
      add(pts, nrm, idx, colour, kind);
    }
  };
  const done = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I);
    return g;
  };
  return { add, quad, box, soft, turned, done };
}

function buildMesh() {
  const { add, quad, box, soft, turned, done } = builder(), rand = rng(12);
  const WALL = [0.90, 0.88, 0.84], LINEN = [0.78, 0.73, 0.65], OAK = [0.62, 0.505, 0.37], F = FLOOR;
  quad([LEFT, BEHIND, F], [RIGHT, BEHIND, F], [RIGHT, AHEAD, F], [LEFT, AHEAD, F], [0, 0, 1], OAK, KIND.wood);
  quad([LEFT, AHEAD, CEILING], [RIGHT, AHEAD, CEILING], [RIGHT, BEHIND, CEILING], [LEFT, BEHIND, CEILING], [0, 0, -1], WALL, KIND.wall);
  quad([LEFT, BEHIND, F], [LEFT, AHEAD, F], [LEFT, AHEAD, CEILING], [LEFT, BEHIND, CEILING], [1, 0, 0], WALL, KIND.wall);
  quad([RIGHT, AHEAD, F], [RIGHT, BEHIND, F], [RIGHT, BEHIND, CEILING], [RIGHT, AHEAD, CEILING], [-1, 0, 0], WALL, KIND.wall);
  quad([RIGHT, BEHIND, F], [LEFT, BEHIND, F], [LEFT, BEHIND, CEILING], [RIGHT, BEHIND, CEILING], [0, 1, 0], WALL, KIND.wall);
  // the wall ahead, round the door, and what is outside
  const ahead = (x0, x1, z0, z1) => quad([x0, AHEAD, z0], [x1, AHEAD, z0], [x1, AHEAD, z1], [x0, AHEAD, z1], [0, -1, 0], WALL, KIND.wall);
  ahead(LEFT, DOOR[0], F, CEILING); ahead(DOOR[1], RIGHT, F, CEILING); ahead(DOOR[0], DOOR[1], DOOR[2], CEILING);
  quad([DOOR[0] - 0.2, AHEAD + 0.12, F], [DOOR[1] + 0.2, AHEAD + 0.12, F], [DOOR[1] + 0.2, AHEAD + 0.12, DOOR[2] + 0.1], [DOOR[0] - 0.2, AHEAD + 0.12, DOOR[2] + 0.1], [0, -1, 0], [1, 1, 1], KIND.out);
  const frame = [0.8, 0.79, 0.76], bar = (x0, x1, z0, z1) => box(x0, x1, AHEAD - 0.04, AHEAD + 0.07, z0, z1, frame, KIND.plain), mid = (DOOR[0] + DOOR[1]) / 2;
  bar(DOOR[0] - 0.05, DOOR[0] + 0.05, F, DOOR[2]); bar(DOOR[1] - 0.05, DOOR[1] + 0.05, F, DOOR[2]); bar(mid - 0.045, mid + 0.045, F, DOOR[2]);
  bar(DOOR[0] - 0.05, DOOR[1] + 0.05, DOOR[2] - 0.05, DOOR[2] + 0.05); bar(DOOR[0], DOOR[1], F, F + 0.07);
  for (const [x0, x1] of [[LEFT, DOOR[0] - 0.06], [DOOR[1] + 0.06, RIGHT]]) box(x0, x1, AHEAD - 0.025, AHEAD, F, F + 0.13, frame, KIND.plain);
  // the two windows in the roof, sky beyond them
  for (const [y0, y1] of [[ROOF[2], (ROOF[2] + ROOF[3]) / 2 - 0.06], [(ROOF[2] + ROOF[3]) / 2 + 0.06, ROOF[3]]]) quad([ROOF[0], y1, CEILING - 0.01], [ROOF[1], y1, CEILING - 0.01], [ROOF[1], y0, CEILING - 0.01], [ROOF[0], y0, CEILING - 0.01], [0, 0, -1], [1, 1, 1], KIND.sky);
  // linen curtains, drawn back
  for (const [x0, x1] of [[DOOR[0] - 0.28, DOOR[0] + 0.24], [DOOR[1] - 0.16, DOOR[1] + 0.2]]) {
    const M = 48, pts = [], nrm = [], idx = [];
    for (let i = 0; i <= M; i++) { const t = i / M, a = t * 2 * Math.PI * 6, x = x0 + (x1 - x0) * t, y = AHEAD - 0.12 + 0.035 * Math.sin(a), l = Math.hypot(1, 2.2 * Math.cos(a)); for (const z of [F + 0.02, DOOR[2] + 0.22]) { pts.push([x, y, z]); nrm.push([2.2 * Math.cos(a) / l, -1 / l, 0]); } }
    for (let i = 0; i < M; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 1);
    add(pts, nrm, idx, [0.88, 0.86, 0.8], KIND.linen);
  }
  // the rug, and on it a round table of light wood with a bowl and a book
  const [rx, ry, rr] = RUG; turned(rx, ry, [[rr, F], [rr, F + 0.014], [0, F + 0.014]], [0.46, 0.375, 0.27], KIND.jute, 72);
  const [tx, ty, tr] = TABLE, tz = F + 0.4;
  turned(tx, ty, [[0.2, F + 0.014], [0.13, F + 0.16], [0.17, tz - 0.05]], [0.40, 0.285, 0.185], KIND.table);
  turned(tx, ty, [[tr - 0.03, tz - 0.05], [tr, tz - 0.02], [tr - 0.01, tz], [0, tz]], [0.44, 0.315, 0.205], KIND.table, 64);
  turned(tx - 0.12, ty + 0.1, [[0.05, tz], [0.11, tz + 0.05], [0.13, tz + 0.09], [0.115, tz + 0.09], [0, tz + 0.03]], [0.83, 0.82, 0.78], KIND.plain, 32);
  box(tx + 0.03, tx + 0.25, ty - 0.2, ty - 0.03, tz, tz + 0.03, [0.07, 0.20, 0.31], KIND.plain); box(tx + 0.05, tx + 0.23, ty - 0.18, ty - 0.05, tz + 0.03, tz + 0.05, [0.72, 0.34, 0.20], KIND.plain);
  // a low linen sofa
  const [s0, s1, f0, f1] = SOFA, mx = (s0 + s1) / 2, w = (s1 - s0) / 2;
  for (const x of [s0 + 0.12, s1 - 0.12]) for (const y of [f0 + 0.1, f1 - 0.1]) box(x - 0.025, x + 0.025, y - 0.025, y + 0.025, F, F + 0.12, [0.5, 0.36, 0.23], KIND.plain);
  soft([mx, (f0 + f1) / 2, F + 0.21], [w, (f1 - f0) / 2, 0.1], LINEN, KIND.linen, 0.2);
  for (const e of [-1, 1]) {
    soft([mx + e * (w - 0.09), (f0 + f1) / 2, F + 0.36], [0.1, (f1 - f0) / 2, 0.2], LINEN, KIND.linen, 0.3);
    soft([mx + e * (w - 0.2) / 2, (f0 + f1) / 2 - 0.07, F + 0.38], [(w - 0.2) / 2, 0.38, 0.09], LINEN, KIND.linen);
    soft([mx + e * (w - 0.2) / 2, f1 - 0.2, F + 0.62], [(w - 0.2) / 2, 0.12, 0.22], LINEN, KIND.linen, 0.45, 0.2);
  }
  soft([s0 + 0.4, f1 - 0.42, F + 0.63], [0.2, 0.08, 0.19], [0.10, 0.27, 0.36], KIND.linen, 0.55, 0.35);
  soft([s1 - 0.42, f1 - 0.42, F + 0.62], [0.19, 0.08, 0.18], [0.62, 0.29, 0.15], KIND.linen, 0.55, 0.35);
  // the floor lamp, with a woven shade
  turned(LAMP[0], LAMP[1], [[0.13, F], [0.13, F + 0.02], [0.012, F + 0.03], [0.012, LAMP[2] - 0.13]], [0.55, 0.42, 0.28], KIND.plain, 24);
  turned(LAMP[0], LAMP[1], [[0.2, LAMP[2] - 0.14], [0.13, LAMP[2] + 0.14]], [0.8, 0.7, 0.54], KIND.shade);
  // a surfboard against the far wall
  { const M = 36, pts = [], nrm = [], idx = [], bx = 2.88, half = 0.25, tall = 2.0;
    for (let i = 0; i <= M; i++) { const t = i / M, r = half * Math.sin(Math.PI * Math.min(1, 0.04 + 0.96 * t)) ** 0.55 * (1 - 0.25 * t), z = F + t * tall, y = AHEAD - 0.4 + t * 0.34; for (const u of [-1, 0, 1]) { pts.push([bx + u * r, y - (u ? 0 : 0.04), z]); nrm.push([u * 0.5, -0.85, 0.17]); } }
    for (let i = 0; i < M; i++) for (const u of [0, 1]) { const o = 3 * i + u; idx.push(o, o + 1, o + 4, o, o + 4, o + 3); }
    add(pts, nrm, idx, [0.28, 0.62, 0.62], KIND.plain); }
  // a potted palm: arching stems, each with two rows of hanging leaflets
  const [px, py, pr] = POT, pz = F + 0.4;
  turned(px, py, [[pr * 0.74, F], [pr, F + 0.2], [pr * 0.95, pz], [pr * 0.85, pz], [0, pz - 0.05]], [0.62, 0.40, 0.27], KIND.plain, 32);
  for (let n = 0; n < 17; n++) {
    const a = n * 2.39996, lift = 0.95 + rand() * 0.45, long = 0.85 + rand() * 0.45, ca = Math.cos(a), sa = Math.sin(a), hue = 0.8 + rand() * 0.4, pts = [], nrm = [], idx = [];
    const stem = (t) => { const out = long * (0.12 * t + 0.88 * t * t * (1.25 - 0.25 * t)) * 0.8, up = lift * (1.5 * t - 0.85 * t * t * t); return [px + ca * out, py + sa * out, pz + up]; };
    for (let i = 0; i < 26; i++) {
      const t = 0.22 + 0.78 * i / 25, s = stem(t), l = 0.34 * Math.sin(Math.PI * (0.12 + 0.82 * (i / 25))) ** 0.7, q = stem(Math.min(1, t + 0.02));
      for (const e of [-1, 1]) {
        const o = pts.length, dx = -sa * e * 0.78 + ca * 0.55, dy = ca * e * 0.78 + sa * 0.55, tip = [s[0] + dx * l, s[1] + dy * l, s[2] - l * (0.25 + 0.5 * t)];
        const m = [(s[0] + tip[0]) / 2, (s[1] + tip[1]) / 2, (s[2] + tip[2]) / 2 + 0.03], g = [q[0] - s[0], q[1] - s[1], q[2] - s[2]], gl = 0.016 / (Math.hypot(...g) || 1);
        pts.push(s, [m[0] + g[0] * gl, m[1] + g[1] * gl, m[2] + g[2] * gl], [m[0] - g[0] * gl, m[1] - g[1] * gl, m[2] - g[2] * gl], tip);
        for (let k = 0; k < 4; k++) nrm.push([dx * 0.3, dy * 0.3, 0.9]);
        idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
    }
    add(pts, nrm, idx, [0.085 * hue, 0.19 * hue, 0.06 * hue], KIND.leaf);
  }
  return done();
}

export const v3 = (a) => `vec3( ${a.map(x => x.toFixed(4)).join(', ')} )`, f = (x) => x.toFixed(4);
/** For any room's shader: what each corner hands on, and the noise that grain and weave are drawn with. */
export const VERTEX = `attribute vec3 color; attribute float kind; varying vec3 vP, vN, vC, vEye; varying float vK;
      uniform mat3 toRoom;
      void main() {
        vP = position; vN = normal; vC = color; vK = kind;
        vec4 w = modelMatrix * vec4( position, 1.0 );
        vEye = toRoom * ( cameraPosition - modelMatrix[ 3 ].xyz ) / length( modelMatrix[ 0 ].xyz );
        gl_Position = projectionMatrix * viewMatrix * w;
      }`;
export const NOISE = `float hash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
      float noise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
        return mix( mix( hash( i ), hash( i + vec2( 1, 0 ) ), f.x ), mix( hash( i + vec2( 0, 1 ) ), hash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
      // how far p is outside a box on the floor, and the soft darkness under what stands there
      float off( vec2 p, vec4 b ) { vec2 q = max( b.xz - p, p - b.yw ); return length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ); }
      float under( float d, float r ) { return 1.0 - 0.62 * ( 1.0 - smoothstep( - 0.1, r, d ) ); }`;
// How anything in the room is lit: by the sky in the door, by the light the walls and floor pass round, and at dusk by the
// lamp. Shared by the room and by the plain arm that is drawn into the map the steel mirrors.
const LIT = `
  uniform float dusk; uniform float gain; uniform float glare;
  vec3 lit( vec3 p, vec3 n ) {
    vec3 e = vec3( 0.0 ), sky = mix( vec3( 2.7, 3.0, 3.35 ), vec3( 0.26, 0.29, 0.44 ), dusk );
    for ( int i = 0; i < 6; i ++ ) {
      vec3 w = vec3( mix( ${f(DOOR[0])}, ${f(DOOR[1])}, ( float( i / 2 ) + 0.5 ) / 3.0 ), ${f(AHEAD)}, i % 2 == 0 ? -0.55 : 0.5 ) - p;
      float d2 = max( dot( w, w ), 0.12 ); w *= inversesqrt( d2 );
      e += sky * max( dot( n, w ), 0.0 ) * max( w.y, 0.0 ) / d2 * ${f((DOOR[1] - DOOR[0]) * (DOOR[2] - FLOOR) / 6 / Math.PI)};
    }
    // day: what the sunlit floor sends up is warm. dusk: what the lamp leaves in the room
    float open = smoothstep( -1.6, 3.4, p.y );
    e += mix( mix( vec3( 0.60, 0.605, 0.60 ), vec3( 0.60, 0.50, 0.39 ), 0.5 - 0.5 * n.z ) * ( 0.62 + 0.55 * open ), vec3( 0.075, 0.066, 0.060 ), dusk );
    vec3 l = ${v3(LAMP)} - p; float d2 = dot( l, l ) + 0.03; l *= inversesqrt( d2 );
    e += dusk * vec3( 0.60, 0.43, 0.28 ) * ( 0.35 + 0.65 * max( dot( n, l ), 0.0 ) ) / d2;
    return e;
  }`;

function roomMaterial(state) {
  return new THREE.ShaderMaterial({
    uniforms: state, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: VERTEX,
    fragmentShader: `varying vec3 vP, vN, vC, vEye; varying float vK; ${LIT}
      ${NOISE}
      // the sun: does the way from p to it pass the roof windows, and miss the arm, the table and the palm?
      uniform float own;      // the arm's size, of the first one's on its own wrist
      uniform mat3 toRoom;
      float band( float v, float a, float b, float s ) { return smoothstep( a - s, a + s, v ) * smoothstep( b + s, b - s, v ); }
      // what a limb from A to B leaves of the sun S: its radius goes from ra to rb at the share m of its length, and is rc past that
      float limb( vec3 A, vec3 B, vec3 S, float ra, float rb, float m, float rc ) {
        A -= dot( A, S ) * S; B -= dot( B, S ) * S; vec3 w = B - A; float u = clamp( - dot( A, w ) / dot( w, w ), 0.0, 1.0 ), r = u < m ? mix( ra, rb, u / m ) : rc;
        return mix( 0.08, 1.0, smoothstep( r - 0.016, r + 0.02, length( A + u * w ) ) );
      }
      float sunAt( vec3 p ) {
        const vec3 S = ${v3(SUN.toArray())}; float t = ( ${f(CEILING)} - p.z ) / S.z; if ( t < 0.0 ) return 0.0;
        vec3 q = p + t * S; float s = 0.01 + 0.0055 * t;
        float a = band( q.x, ${f(ROOF[0])}, ${f(ROOF[1])}, s ) * band( q.y, ${f(ROOF[2])}, ${f(ROOF[3])}, s );
        a *= 1.0 - band( q.y, ${f((ROOF[2] + ROOF[3]) / 2 - 0.06)}, ${f((ROOF[2] + ROOF[3]) / 2 + 0.06)}, s );
        a *= 1.0 - band( q.x, ${f((ROOF[0] + ROOF[1]) / 2 - 0.025)}, ${f((ROOF[0] + ROOF[1]) / 2 + 0.025)}, s );
        float k = ( ${f(FLOOR + 0.38)} - p.z ) / S.z;
        if ( k > 0.02 ) { vec3 c = p + k * S; a *= smoothstep( ${f(TABLE[2] - 0.02)}, ${f(TABLE[2] + 0.02)}, length( c.xy - ${`vec2( ${f(TABLE[0])}, ${f(TABLE[1])} )`} ) ); }
        // the sofa, as a low box: the way in over its front and its left end
        k = ( ${f(FLOOR + 0.5)} - p.z ) / S.z; if ( k > 0.02 ) { vec2 c = ( p + k * S ).xy; a *= 1.0 - band( c.x, ${f(SOFA[0])}, ${f(SOFA[1])}, 0.03 ) * band( c.y, ${f(SOFA[2])}, ${f(SOFA[3])}, 0.03 ); }
        // the arm that wears the watch: fingers to elbow, and from there bent up to the shoulder
        if ( p.z < -0.3 ) { vec3 E = toRoom * own * vec3( -0.285, -0.001, -0.041 ) - p; a *= min( limb( E, toRoom * own * vec3( 0.15, -0.005, -0.012 ) - p, S, 0.047 * own, 0.031 * own, 0.633, 0.042 * own ), limb( E, toRoom * own * vec3( -0.76, -0.181, 0.059 ) - p, S, 0.047 * own, 0.06 * own, 1.0, 0.06 * own ) ); }
        vec3 l = vec3( ${f(POT[0])}, ${f(POT[1])}, ${f(FLOOR + 1.1)} ) - p; float m = dot( l, S ); vec3 o = l - m * S;
        if ( m > 0.1 ) a *= 1.0 - smoothstep( 0.85, 0.25, length( o ) ) * smoothstep( 0.35, 0.6, noise( o.xz * 9.0 + o.y * 4.0 ) ) * 0.85;
        return a;
      }
      void main() {
        vec3 n = normalize( vN ), e = normalize( vEye - vP ), c = vC, extra = vec3( 0.0 ); float k = floor( vK + 0.5 ), shine = 0.0;
        if ( k == ${KIND.out.toFixed(1)} ) {
          vec3 d = - e; float h = d.z / length( d.xy ), day = 1.0 - dusk;
          h -= ${f(HORIZON)};
          vec3 sky = mix( mix( vec3( 0.98, 1.22, 1.42 ), vec3( 0.26, 0.68, 1.45 ), smoothstep( 0.0, 0.42, h ) ), mix( vec3( 0.75, 0.33, 0.15 ), vec3( 0.07, 0.09, 0.2 ), smoothstep( 0.0, 0.32, h ) ), dusk );
          float az = d.x / d.y;
          float glint = mix( 0.45, 1.0, dusk ) * smoothstep( 0.45, 0.0, abs( az + 0.35 ) ) * step( 0.55, noise( vec2( az * 60.0, h * 900.0 ) ) );
          vec3 sea = mix( mix( vec3( 0.40, 0.70, 0.74 ), vec3( 0.17, 0.38, 0.54 ), smoothstep( -0.17, -0.03, h ) ) + glint * vec3( 0.9, 0.9, 0.85 ), vec3( 0.07, 0.085, 0.15 ) + glint * vec3( 0.25, 0.12, 0.06 ), dusk );
          vec3 sand = mix( vec3( 1.18, 0.98, 0.70 ), vec3( 0.12, 0.09, 0.08 ), dusk ) * ( 0.92 + 0.16 * noise( vec2( az * 30.0, h * 90.0 ) ) );
          float shore = - 0.17 + 0.008 * sin( az * 7.0 );
          c = mix( sky, sea, smoothstep( 0.002, - 0.002, h ) );
          c = mix( c, vec3( mix( 1.5, 0.2, dusk ) ), smoothstep( 0.014, 0.0, abs( h - shore ) ) * 0.8 );
          c = mix( c, sand, smoothstep( shore, shore - 0.008, h ) );
          c = mix( c, mix( vec3( 0.62, 0.53, 0.42 ), vec3( 0.09, 0.07, 0.06 ), dusk ), smoothstep( - 0.245, - 0.255, h ) );
          gl_FragColor = vec4( c * gain * glare, 20.0 ); return;
        }
        if ( k == ${KIND.sky.toFixed(1)} ) { gl_FragColor = vec4( mix( vec3( 1.5, 1.9, 2.5 ), vec3( 0.10, 0.12, 0.22 ), dusk ) * gain * glare, 6.0 ); return; }
        float ao = 1.0;
        if ( k == ${KIND.wood.toFixed(1)} ) {
          float w = 0.17, row = floor( vP.x / w ), y = vP.y + hash( vec2( row, 3.0 ) ) * 2.4, board = floor( y / 2.2 ), id = hash( vec2( row, board ) );
          vec2 px = fwidth( vP.xy ) + 1e-5, edge = vec2( abs( fract( vP.x / w + 0.5 ) - 0.5 ) * w, abs( fract( y / 2.2 + 0.5 ) - 0.5 ) * 2.2 );
          vec2 dark = ( 1.0 - smoothstep( vec2( 0.0 ), 0.004 + px, edge ) ) * 0.004 / ( 0.004 + px ); float gap = ( 1.0 - dark.x ) * ( 1.0 - dark.y );   // the same darkness however few pixels it falls on
          float grain = noise( vec2( vP.x * 95.0 + id * 40.0, vP.y * 3.0 ) ) * 0.6 + noise( vec2( vP.x * 34.0 + 3.0 * noise( vec2( vP.y * 1.6, id * 9.0 ) ), vP.y * 1.1 + id * 7.0 ) ) * 0.4;
          c *= mix( vec3( 1.12, 1.12, 1.13 ), vec3( 0.80, 0.765, 0.72 ), id ) * ( 0.76 + 0.46 * grain ) * mix( 0.3, 1.0, gap );
          shine = 0.05;
        } else if ( k == ${KIND.jute.toFixed(1)} ) {
          vec2 q = vP.xy - vec2( ${f(RUG[0])}, ${f(RUG[1])} ); float r = length( q ), ring = r / 0.034, a = atan( q.y, q.x ) * floor( ring ) * 1.4;
          c *= ( 0.72 + 0.42 * abs( sin( ring * 3.14159 ) ) ) * ( 0.86 + 0.24 * noise( vec2( a * 3.0, floor( ring ) * 7.0 ) ) );
          if ( r > 0.8 && r < 0.9 ) c = c * 0.25 + vec3( 0.42, 0.38, 0.31 ) * dot( c, vec3( 1.2 ) );
        } else if ( k == ${KIND.linen.toFixed(1)} ) c *= 0.93 + 0.12 * noise( vP.xz * 60.0 ) * noise( vP.yz * 55.0 ) + 0.04 * noise( vP.xz * 7.0 );
        else if ( k == ${KIND.table.toFixed(1)} ) { c *= 0.86 + 0.26 * noise( vec2( vP.x * 9.0, vP.y * 70.0 ) ); shine = 0.04; }
        else if ( k == ${KIND.shade.toFixed(1)} ) { c *= 0.75 + 0.35 * noise( vec2( atan( vP.y - ${f(LAMP[1])}, vP.x - ${f(LAMP[0])} ) * 30.0, vP.z * 90.0 ) ); extra = dusk * vec3( 1.1, 0.68, 0.36 ) * c; }
        if ( vP.z < ${f(FLOOR + 0.05)} ) {
          // the door's light comes in low, so what stands on the floor also shades it a good way this side
          vec2 toward = vP.xy + vec2( -0.10, 0.30 );
          ao = mix( 0.62, 1.0, smoothstep( -0.12, 0.42, off( toward, vec4( ${SOFA.map(f).join(', ')} ) ) ) ) * mix( 0.66, 1.0, smoothstep( -0.16, 0.3, length( toward - vec2( ${f(TABLE[0])}, ${f(TABLE[1])} ) ) - ${f(TABLE[2] * 0.8)} ) );
          ao *= under( off( vP.xy, vec4( ${SOFA.map(f).join(', ')} ) ), 0.28 ) * under( length( vP.xy - vec2( ${f(TABLE[0])}, ${f(TABLE[1])} ) ) - ${f(TABLE[2])}, 0.18 ) * under( length( vP.xy - vec2( ${f(POT[0])}, ${f(POT[1])} ) ) - ${f(POT[2] * 0.8)}, 0.16 );
          ao *= 0.75 + 0.25 * smoothstep( 0.0, 0.3, min( ${f(AHEAD)} - vP.y, min( vP.x - ${f(LEFT)}, ${f(RIGHT)} - vP.x ) ) );
        }
        vec3 l = lit( vP, n ) * ao;
        if ( k == ${KIND.leaf.toFixed(1)} ) l = l * 1.2 + ( 1.0 - dusk ) * vec3( 0.42, 0.60, 0.18 ) * smoothstep( - 0.6, 0.6, vP.z );
        float s = ( 1.0 - dusk ) * ( 1.0 - dusk ) * sunAt( vP ) * max( dot( n, ${v3(SUN.toArray())} ), 0.0 );
        vec3 o = c * ( l + s * glare * vec3( 2.9, 2.55, 2.0 ) ) + extra;
        // the lacquer of the floor and table throws a little of the sky back
        if ( shine > 0.0 ) { vec3 r = reflect( - e, n ); float t = ( ${f(AHEAD)} - vP.y ) / max( r.y, 1e-3 ); vec3 q = vP + r * t;
          float in_ = smoothstep( ${f(DOOR[0] - 0.25)}, ${f(DOOR[0] + 0.25)}, q.x ) * smoothstep( ${f(DOOR[1] + 0.25)}, ${f(DOOR[1] - 0.25)}, q.x ) * smoothstep( ${f(DOOR[2] + 0.4)}, ${f(DOOR[2] - 0.4)}, q.z ) * step( 0.0, r.y );
          o += in_ * ( shine + 0.5 * pow( 1.0 - max( dot( e, n ), 0.0 ), 5.0 ) ) * mix( vec3( 1.3, 1.55, 1.8 ), vec3( 0.3, 0.2, 0.2 ), dusk ); }
        gl_FragColor = vec4( o * gain, length( vEye - vP ) );   // how far off it is, for the blur
      }`,
  });
}

// A room here is painted to be looked at, and a picture squeezes light together: a door that is thirty times as bright as the wall beside
// it is drawn three or four times as bright. Steel that mirrors the picture has no bright side and no dark one, and brushed steel, which
// averages a wide streak of it, comes out one even grey. Nor is there anything small and bright low down, on the arm's side, where the
// flanks of a case look: a real table has a glass, a spoon, a patch of light on it (GLINTS: towards, how wide and tall, how bright). So for metal the brightness is pulled apart again round a middle one (MIDDLE stays as it is).
const APART = 1.5, MIDDLE = 0.65, MOST = 24, CALM = 0.35;      // CALM: how much of its colour goes; a case that stands among skin and wood went beige all over
const GLINTS = [[[0.62, -0.42, -0.36], [0.24, 0.045], 9], [[-0.70, -0.30, -0.30], [0.20, 0.035], 8], [[-0.35, 0.70, -0.42], [0.22, 0.04], 7], [[0.50, 0.62, -0.30], [0.16, 0.03], 7]];
/** A room's shader text for the map that metal mirrors. */
const forSteel = (fragment, apart, middle_) => fragment.replace(/void main\(\)\s*\{/, 'vec4 seen_; void seen() {').replaceAll('gl_FragColor', 'seen_') + `
    ${WEARER}
    void main() {
      seen(); float l = max( dot( seen_.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 ), middle = ${f(middle_)} * gain * mix( 1.0, ${f(DUSK)}, dusk );
      vec3 c = mix( seen_.rgb, vec3( l ), ${f(CALM)} ) * min( pow( l / middle, ${f(apart - 1)} ), ${f(MOST)} * middle / l ), d = normalize( vP - vec3( 0.0, 0.0, 0.02 ) ); float g = 0.0;
      c = mix( c, vec3( 0.055, 0.056, 0.060 ) * middle, 0.92 * wearer( d ) * smoothstep( -0.12, -0.02, d.z ) );
      ${GLINTS.map(([to, [wide, tall], much]) => { const c = new THREE.Vector3(...to).normalize(), r = new THREE.Vector3(c.y, -c.x, 0).normalize(), u = new THREE.Vector3().crossVectors(r, c);
        return `if ( dot( d, ${v3(c.toArray())} ) > 0.0 ) g += ${f(much)} * smoothstep( 1.5, 0.3, length( vec2( dot( d, ${v3(r.toArray())} ) / ${f(wide)}, dot( d, ${v3(u.toArray())} ) / ${f(tall)} ) ) );`; }).join(' ')}
      gl_FragColor = vec4( c + g * middle * vec3( 1.0, 0.96, 0.90 ), seen_.a );
    }`;

// The two shaders three.js blurs a map with are kept for the next one: made anew for each, they held the page up for a twentieth of a second.
const blurs = new WeakMap();      // renderer -> [the one for what is rough, the one for what is roughest]

/** The arm as the steel mirrors it: plain skin under the room's light, darker where the watch covers it. Its geometry is
 *  the arm's own, in millimetres and in the watch's axes. */
function plainArm(state, LIT) {
  return new THREE.ShaderMaterial({
    uniforms: { ...state }, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `uniform mat3 toRoom, turned; varying vec3 vP, vN, vArm; void main() { vArm = ( modelMatrix * vec4( position, 1.0 ) ).xyz * 1000.0; vP = toRoom * vArm / 1000.0; vN = toRoom * ( turned * normal ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: `uniform vec3 skin; varying vec3 vP, vN, vArm; ${LIT}
      void main() { float near = 1.0 - 0.3 * exp( - dot( vArm.xy, vArm.xy ) / 900.0 ); gl_FragColor = vec4( skin * lit( vP, normalize( vN ) ) * near * gain, 1.0 ); }`,
  });
}

/** A room made of one shape and one shader: { scene, group, state, triangles, light(l), bake(renderer, arm, pose), dispose() }. group is turned by the pose (the way
 *  the arm is held); state holds the shader's dusk (0 day to 1) and gain, and the skin's colour as the steel mirrors it. light(l) puts it in one of
 *  the lights of wrist-light.js (null: its own day and dusk). open: { material, LIT }, for a room that has another shader for those; real: its shader sees to the metal itself (STEEL); apart: how far its brightness is pulled apart for metal, and round what. */
export function roomOf(geometry, material, LIT, GLARE, open = null, real = false, apart = [APART, MIDDLE]) {
  const state = { dusk: { value: 0 }, gain: { value: 1 }, glare: { value: 1 }, own: { value: 1 }, toRoom: { value: new THREE.Matrix3() }, turned: { value: new THREE.Matrix3() }, skin: { value: new THREE.Vector3() } };
  const mesh = new THREE.Mesh(geometry, material(state)), scene = new THREE.Scene(), armSkin = plainArm(state, LIT), own = mesh.material, sky = makeShine(), sets = {}; let now = null;      // sets: its shaders for the lights of wrist-light.js, made when first wanted: under its own lamps and windows, and (open) under a sky
  const lit = (make, under) => { const m = make({ ...state, ...sky }); if (!under) { m.userData.plain = m.fragmentShader; m.fragmentShader = lightly(m.fragmentShader); } return m; };
  mesh.frustumCulled = false; scene.add(mesh);
  const steels = new Map();
  /** The same material as metal is to mirror it. */
  const steely = (m) => { if (!steels.has(m)) { const c = m.clone(), was = m.userData.plain || m.fragmentShader, text = real || (now && now.under) ? was : forSteel(was, ...apart); c.uniforms = m.uniforms; c.fragmentShader = m.userData.plain ? lightly(text) : text; c.defines = { ...m.defines, STEEL: '' }; steels.set(m, c); } return steels.get(m); };
  const turn = new THREE.Matrix4();
  return {
    scene, state, sky, triangles: geometry.index.count / 3,
    light(l) {
      if (!l) { mesh.material = own; now = null; return; }
      const under = open && l.open.zen ? open : null, k = under ? 'sky' : 'lamps';      // a light with no sky of its own is made of the room's own day and evening
      now = sets[k] ||= { under, room: lit(under ? under.material : material, under), arm: lit((s) => plainArm(s, under ? under.LIT : LIT), under) };
      mesh.material = now.room; shine(sky, l);
    },
    pose(q) { mesh.quaternion.copy(q); mesh.updateMatrixWorld(true); state.toRoom.value.setFromMatrix4(turn.makeRotationFromQuaternion(q).transpose()); },
    get steel() { return true; },      // metal has a map of its own
    /** The room all round the watch, the arm in it, as a map to light things by. */
    bake(renderer, arm, at, over = null, steel = false, held = null) {      // over: a sleeve, { mesh, plain: its colour }; steel: the map for metal; held: what the hand holds, the same, in the arm's own millimetres
      const stand = new THREE.Mesh(arm.geometry, now ? now.arm : armSkin), pmrem = new THREE.PMREMGenerator(renderer);
      stand.position.copy(arm.position).multiplyScalar(0.001); stand.scale.copy(arm.scale).multiplyScalar(0.001); stand.quaternion.copy(arm.quaternion); state.turned.value.setFromMatrix4(turn.makeRotationFromQuaternion(arm.quaternion)); stand.frustumCulled = false; scene.add(stand);
      const plain = (what) => { const cloth = (s) => plainArm({ ...s, skin: { value: what.plain } }, now && now.under ? now.under.LIT : LIT); return new THREE.Mesh(what.mesh.geometry, now ? lit(cloth, now.under) : cloth(state)); }, sleeve = over && plain(over), thing = held && plain(held);
      if (thing) { thing.position.copy(stand.position); thing.quaternion.copy(stand.quaternion); thing.scale.copy(stand.scale); thing.frustumCulled = false; scene.add(thing); }
      if (sleeve) { sleeve.position.copy(stand.position); sleeve.quaternion.copy(stand.quaternion); sleeve.scale.setScalar(0.001); sleeve.frustumCulled = false; scene.add(sleeve); }
      const wore = new Map(); if (steel) for (const o of [mesh, stand, sleeve, thing]) if (o) { wore.set(o, o.material); o.material = steely(o.material); }
      state.glare.value = GLARE; if (blurs.has(renderer)) [pmrem._ggxMaterial, pmrem._integrationMaterial] = blurs.get(renderer);
      const map = pmrem.fromScene(scene, 0, 0.002, 40, { size: 512, position: new THREE.Vector3(0, 0, at / 1000) });
      state.glare.value = 1; for (const [o, m] of wore) o.material = m;
      if (pmrem._ggxMaterial) { const two = [pmrem._ggxMaterial, pmrem._integrationMaterial]; for (const m of two) m.uniforms.envMap.value = null; blurs.set(renderer, two); pmrem._ggxMaterial = pmrem._integrationMaterial = null; }
      stand.removeFromParent(); pmrem.dispose(); for (const o of [sleeve, thing]) if (o) { o.removeFromParent(); const c = steels.get(o.material); if (c) { c.dispose(); steels.delete(o.material); } o.material.dispose(); }
      return map;
    },
    dispose() { for (const c of steels.values()) c.dispose(); geometry.dispose(); own.dispose(); armSkin.dispose(); for (const k in sets) { sets[k].room.dispose(); sets[k].arm.dispose(); } },
  };
}

/** The beach home. Its white walls and its ceiling are nearly of one brightness, so they are pulled apart further. */
export const makeRoom = () => roomOf(buildMesh(), roomMaterial, LIT, GLARE, null, false, [2.1, 0.62]);
