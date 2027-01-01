// The wrist view at work: a desk with a keyboard, the edge of a screen, a window with blinds on the left and light panels in the ceiling.
// Like the garden (wrist-garden.js) it has no day and dusk of its own: it stands under whichever light is chosen (wrist-light.js), and what
// is over the desk in the map the steel mirrors, panels, walls and window, is that light's own picture of a room. One mesh and one shader,
// always out of focus. In metres, with the watch at the origin: x to the wearer's right, y ahead, z up.
import * as THREE from '../vendor/three.module.js';
import { rng } from './geo.js';
import { builder, roomOf, v3, VERTEX, NOISE } from './wrist-room.js';
import { OPEN, PLACE, METAL } from './wrist-light.js';

const FLOOR = -0.95, CEILING = 1.6, LEFT = -1.75, RIGHT = 3.2, AHEAD = 3.3, BEHIND = -2.6;
const TOP = -0.215, DESK = [-0.98, 0.98, -0.10, 0.78];                          // the desk's top; x from, to, y from, to
const SCREEN = { at: [0.40, 0.60], half: 0.33, low: TOP + 0.10, high: TOP + 0.47, turn: -0.16 };      // its middle, half its width, its lower and upper edge, and how it is turned
const PANES = [[LEFT, -0.30, 1.75], [LEFT, 1.95, 3.15]], SILL = -0.12, HEAD = 1.32;      // the windows in the wall on the left: y from, to; and one ahead (AT)
const AT = [-1.55, -0.12];                                                     // the window in the wall ahead: x from, to
const KIND = { wall: 1, floor: 2, desk: 3, plain: 4, key: 5, screen: 6, window: 7, mat: 8, leaf: 9, paper: 10, ceiling: 11, metal: 12, glaze: 13, print: 14 };

function buildMesh() {
  const { add, quad, box, soft, turned, done } = builder(), rand = rng(9), F = FLOOR, T = TOP;
  const WALL = [0.86, 0.855, 0.83], ALU = [0.50, 0.505, 0.51], INK = [0.030, 0.031, 0.034];
  const across = (x0, x1, z0, z1, y, n, colour, kind) => quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, n, 0], colour, kind), along = (y0, y1, z0, z1, x, n, colour, kind) => quad([x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1], [n, 0, 0], colour, kind);
  // ---- The room
  quad([LEFT, BEHIND, F], [RIGHT, BEHIND, F], [RIGHT, AHEAD, F], [LEFT, AHEAD, F], [0, 0, 1], [0.135, 0.145, 0.160], KIND.floor); quad([LEFT, BEHIND, CEILING], [RIGHT, BEHIND, CEILING], [RIGHT, AHEAD, CEILING], [LEFT, AHEAD, CEILING], [0, 0, -1], [0.8, 0.8, 0.79], KIND.ceiling);
  along(BEHIND, AHEAD, F, CEILING, LEFT, 1, WALL, KIND.wall); along(BEHIND, AHEAD, F, CEILING, RIGHT, -1, WALL, KIND.wall); across(LEFT, RIGHT, F, CEILING, AHEAD, -1, WALL, KIND.wall); across(LEFT, RIGHT, F, CEILING, BEHIND, 1, WALL, KIND.wall);
  const frame = [0.62, 0.62, 0.61];
  for (const [x, y0, y1] of PANES) { along(y0, y1, SILL, HEAD, x + 0.03, 1, [1, 1, 1], KIND.window); box(x, x + 0.11, y0 - 0.05, y1 + 0.05, SILL - 0.04, SILL, frame, KIND.plain); box(x, x + 0.07, y0 - 0.05, y1 + 0.05, HEAD, HEAD + 0.07, frame, KIND.plain); for (const y of [y0, y1]) box(x, x + 0.06, y - 0.025, y + 0.025, SILL, HEAD, frame, KIND.plain); }
  across(AT[0], AT[1], SILL, HEAD, AHEAD - 0.03, -1, [1, 1, 1], KIND.window); box(AT[0] - 0.05, AT[1] + 0.05, AHEAD - 0.11, AHEAD, SILL - 0.04, SILL, frame, KIND.plain); box(AT[0] - 0.05, AT[1] + 0.05, AHEAD - 0.07, AHEAD, HEAD, HEAD + 0.07, frame, KIND.plain);
  for (const x of [AT[0], (AT[0] + AT[1]) / 2, AT[1]]) box(x - 0.022, x + 0.022, AHEAD - 0.06, AHEAD, SILL, HEAD, frame, KIND.plain);
  box(LEFT, RIGHT, AHEAD - 0.015, AHEAD, F, F + 0.09, [0.30, 0.30, 0.31], KIND.plain); box(LEFT, LEFT + 0.015, BEHIND, AHEAD, F, F + 0.09, [0.30, 0.30, 0.31], KIND.plain);

  // ---- The desk, a felt mat on it, and what lies there
  const [x0, x1, y0, y1] = DESK, BIRCH = [0.470, 0.350, 0.225];
  box(x0, x1, y0, y1, T - 0.028, T, BIRCH, KIND.desk); for (const x of [x0 + 0.08, x1 - 0.13]) { box(x, x + 0.05, 0.28, 0.36, F, T - 0.028, [0.42, 0.42, 0.43], KIND.plain); box(x, x + 0.05, y0 + 0.08, y1 - 0.06, F, F + 0.03, [0.42, 0.42, 0.43], KIND.plain); }
  soft([0.06, 0.185, T + 0.0015], [0.46, 0.170, 0.0022], [0.052, 0.058, 0.068], KIND.mat, 0.12);
  { const kx = -0.19, ky = 0.130, w = 0.43, h = 0.128, row = 0.0205;      // the keyboard: a tray, and the keys in rows of their own lengths
    soft([kx + w / 2, ky + h / 2, T + 0.0095], [w / 2 + 0.006, h / 2 + 0.006, 0.0065], ALU, KIND.metal, 0.14);
    const ROWS = [[1, 1, 1, 1, 1.2, 1, 6.2, 1.2, 1, 1], [1.9, ...Array(10).fill(1), 2.4], [1.6, ...Array(11).fill(1), 1.9], [1.4, ...Array(12).fill(1), 1.1], [1, ...Array(12).fill(1), 1.6], Array(15).fill(1)];
    ROWS.forEach((r, j) => { const all = r.reduce((a, b) => a + b, 0), unit = w / all; let x = kx; for (const k of r) { const g = 0.0022; box(x + g, x + k * unit - g, ky + j * row + g, ky + (j + 1) * row - g, T + 0.014, T + 0.0195 + 0.0006 * j, j === 0 && k > 5 ? [0.74, 0.74, 0.73] : [0.78, 0.78, 0.77], KIND.key); x += k * unit; } }); }
  soft([0.345, 0.185, T + 0.015], [0.031, 0.054, 0.0165], [0.70, 0.70, 0.695], KIND.glaze, 0.75);                                           // a mouse
  box(-0.70, -0.51, 0.20, 0.47, T, T + 0.013, [0.075, 0.120, 0.150], KIND.plain); box(-0.695, -0.515, 0.206, 0.464, T + 0.013, T + 0.0145, [0.74, 0.72, 0.67], KIND.paper);      // a notebook, open at a page, and a pen
  turned(-0.33, 0.56, [[0.034, T], [0.040, T + 0.012], [0.041, T + 0.092], [0.037, T + 0.092], [0.035, T + 0.02]], [0.56, 0.170, 0.075], KIND.glaze, 36); turned(-0.33, 0.56, [[0.0372, T + 0.080], [0, T + 0.080]], [0.060, 0.026, 0.012], KIND.glaze, 30);      // a mug of coffee
  { const M = 20, p = [], n = [], idx = []; for (let i = 0; i <= M; i++) { const a = -0.5 * Math.PI + i / M * Math.PI, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j <= 8; j++) { const g = j / 8 * 2 * Math.PI, r = 0.024 + 0.006 * Math.cos(g); p.push([-0.33 - 0.038 - r * c, 0.56 + 0.006 * Math.sin(g), T + 0.048 + r * s]); n.push([-Math.cos(g) * c, Math.sin(g), Math.cos(g) * s]); } if (i) for (let j = 0; j < 8; j++) { const o = (i - 1) * 9 + j; idx.push(o, o + 1, o + 10, o, o + 10, o + 9); } } add(p, n, idx, [0.62, 0.205, 0.095], KIND.plain); }
  { const a = [-0.655, 0.235], b = [-0.545, 0.330], z = T + 0.019, d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), s = [-d[1] / l * 0.0045, d[0] / l * 0.0045]; quad([a[0] - s[0], a[1] - s[1], z], [b[0] - s[0], b[1] - s[1], z], [b[0] + s[0], b[1] + s[1], z], [a[0] + s[0], a[1] + s[1], z], [0, 0, 1], INK, KIND.plain); }

  // ---- The screen, on a foot, turned a little to the wearer; a second desk behind with its own; a chair; a shelf
  const stand = ({ at, half, low, high, turn }) => {
    const c = Math.cos(turn), s = Math.sin(turn), p = (u, v, z) => [at[0] + u * c - v * s, at[1] + u * s + v * c, z], slab = (u0, u1, v0, v1, z0, z1, colour, kind) => {
      const q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], N_ = [[s, -c, 0], [c, s, 0], [-s, c, 0], [-c, -s, 0]];
      for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; quad(p(...a, z0), p(...b, z0), p(...b, z1), p(...a, z1), N_[i], colour, kind); }
      quad(...q.map((a) => p(...a, z1)), [0, 0, 1], colour, kind); quad(...q.map((a) => p(...a, z0)), [0, 0, -1], colour, kind); };
    slab(-half, half, 0, 0.022, low, high, INK, KIND.plain); quad(p(-half + 0.008, -0.001, low + 0.014), p(half - 0.008, -0.001, low + 0.014), p(half - 0.008, -0.001, high - 0.008), p(-half + 0.008, -0.001, high - 0.008), [s, -c, 0], [1, 1, 1], KIND.screen);
    slab(-0.035, 0.035, 0.022, 0.036, at[2] ?? T, low + 0.14, ALU, KIND.metal); slab(-0.115, 0.115, -0.055, 0.115, at[2] ?? T, (at[2] ?? T) + 0.008, ALU, KIND.metal); };
  stand(SCREEN); stand({ at: [1.55, 2.30, F + 0.735], half: 0.30, low: F + 0.86, high: F + 1.20, turn: 0.05 });
  box(0.55, 2.35, 1.95, 2.65, F + 0.705, F + 0.735, BIRCH, KIND.desk); for (const x of [0.62, 2.23]) box(x, x + 0.05, 2.25, 2.33, F, F + 0.705, [0.42, 0.42, 0.43], KIND.plain);
  soft([0.98, 1.62, F + 0.47], [0.24, 0.23, 0.045], [0.085, 0.125, 0.150], KIND.plain, 0.5); soft([0.98, 1.38, F + 0.78], [0.22, 0.035, 0.24], [0.085, 0.125, 0.150], KIND.plain, 0.5); turned(0.98, 1.62, [[0.03, F + 0.06], [0.03, F + 0.43]], [0.3, 0.3, 0.31], KIND.metal, 14); turned(0.98, 1.62, [[0.27, F + 0.03], [0.05, F + 0.09]], [0.05, 0.05, 0.055], KIND.plain, 10);
  for (let j = 0; j < 4; j++) { const z = F + 0.35 + j * 0.42; box(2.45, 3.15, AHEAD - 0.30, AHEAD, z, z + 0.025, BIRCH, KIND.desk); let x = 2.5; while (x < 3.0) { const w = 0.022 + rand() * 0.03, h = 0.20 + rand() * 0.1, hue = rand(); box(x, x + w - 0.003, AHEAD - 0.26, AHEAD - 0.05, z + 0.025, z + 0.025 + h, [[0.10, 0.17, 0.22], [0.42, 0.14, 0.09], [0.60, 0.57, 0.50], [0.055, 0.058, 0.065], [0.45, 0.33, 0.12]][Math.floor(hue * 5)], KIND.plain); x += w; if (rand() < 0.1) x += 0.1; } }
  { const z = F + 0.66, y0_ = AHEAD - 0.42, y1_ = AHEAD - 0.02, OAK = [0.215, 0.120, 0.060];      // a low cabinet along the far wall, what stands on it, and two prints over it
    box(-1.62, 0.02, y0_, y1_, F + 0.10, z, OAK, KIND.desk); box(-1.60, 0.0, y0_ + 0.06, y1_, F, F + 0.10, [0.05, 0.05, 0.052], KIND.plain); for (const x of [-1.21, -0.80, -0.39]) box(x - 0.004, x + 0.004, y0_ - 0.002, y0_, F + 0.11, z - 0.012, [0.020, 0.012, 0.008], KIND.plain);
    let x = -1.50; while (x < -1.02) { const w = 0.026 + rand() * 0.03, h = 0.19 + rand() * 0.10, c = [[0.10, 0.17, 0.22], [0.42, 0.13, 0.08], [0.55, 0.50, 0.40], [0.16, 0.20, 0.14], [0.62, 0.60, 0.56]][Math.floor(rand() * 5)]; box(x, x + w - 0.003, y0_ + 0.10, y0_ + 0.30, z, z + h, c, KIND.plain); x += w; }
    turned(-0.62, AHEAD - 0.22, [[0.05, z], [0.085, z + 0.06], [0.075, z + 0.15], [0.035, z + 0.21], [0.042, z + 0.24]], [0.16, 0.24, 0.27], KIND.glaze, 26); }
  across(0.62, 1.10, 0.42, 1.06, AHEAD - 0.024, -1, [0.80, 0.79, 0.75], KIND.print); across(1.24, 1.72, 0.42, 1.06, AHEAD - 0.024, -1, [0.80, 0.79, 0.75], KIND.print); for (const x of [0.62, 1.24]) { box(x - 0.018, x, AHEAD - 0.03, AHEAD, 0.402, 1.078, [0.045, 0.045, 0.048], KIND.plain); box(x + 0.48, x + 0.498, AHEAD - 0.03, AHEAD, 0.402, 1.078, [0.045, 0.045, 0.048], KIND.plain); box(x, x + 0.48, AHEAD - 0.03, AHEAD, 1.06, 1.078, [0.045, 0.045, 0.048], KIND.plain); box(x, x + 0.48, AHEAD - 0.03, AHEAD, 0.402, 0.42, [0.045, 0.045, 0.048], KIND.plain); }
  // a plant on the sill's side of the desk, and a tall one in the corner
  const P = [], N = [], I = [], blade = (p, d, long, wide, colour) => { const l = Math.hypot(...d), e = d.map((v) => v / l), s = Math.hypot(e[0], e[1]) || 1, a = [-e[1] / s, e[0] / s, 0], o = P.length; for (let k = 0; k <= 5; k++) { const t = k / 5, w = wide * Math.sin(Math.PI * Math.min(0.96, 0.12 + 0.88 * t)) ** 0.7, q = [p[0] + e[0] * long * t, p[1] + e[1] * long * t, p[2] + e[2] * long * t - long * 0.55 * t * t]; for (const m of [-1, 1]) { P.push([q[0] + m * a[0] * w, q[1] + m * a[1] * w, q[2]]); N.push([e[0] * -0.3 + m * a[0] * 0.3, e[1] * -0.3 + m * a[1] * 0.3, 0.9]); } if (k) I.push(o + 2 * k - 2, o + 2 * k - 1, o + 2 * k + 1, o + 2 * k - 2, o + 2 * k + 1, o + 2 * k); } if (P.length > 200) add(P.splice(0), N.splice(0), I.splice(0), colour, KIND.leaf); };
  const flush = (colour) => { if (P.length) add(P.splice(0), N.splice(0), I.splice(0), colour, KIND.leaf); };
  turned(-0.80, 0.62, [[0.050, T], [0.066, T + 0.10], [0.060, T + 0.10], [0, T + 0.085]], [0.70, 0.69, 0.66], KIND.glaze, 28); for (let i = 0; i < 26; i++) { const a = i * 2.4, u = 0.5 + rand() * 1.3; blade([-0.80 + 0.02 * Math.cos(a), 0.62 + 0.02 * Math.sin(a), T + 0.09], [Math.cos(a), Math.sin(a), u], 0.17 + rand() * 0.10, 0.013, [0.09, 0.19, 0.065]); } flush([0.10, 0.21, 0.07]);
  turned(0.22, 2.95, [[0.14, F], [0.18, F + 0.34], [0.165, F + 0.34], [0, F + 0.31]], [0.34, 0.33, 0.32], KIND.glaze, 28); for (let i = 0; i < 44; i++) { const a = i * 2.4, u = 1.0 + rand() * 1.9; blade([0.22, 2.95, F + 0.32 + rand() * 0.35], [Math.cos(a), Math.sin(a), u], 0.55 + rand() * 0.45, 0.042, [0.055, 0.125, 0.045]); } flush([0.065, 0.140, 0.050]);
  return done();
}

const f = (x) => x.toFixed(4), is = (k) => `k == ${k.toFixed(1)}`, turn = SCREEN.turn;
const material = (state) => new THREE.ShaderMaterial({
  uniforms: state, side: THREE.DoubleSide, toneMapped: false, vertexShader: VERTEX,
  fragmentShader: `varying vec3 vP, vN, vC, vEye; varying float vK; uniform float gain, glare; ${OPEN} ${PLACE} ${METAL}
      ${NOISE}
      void main() {
        vec3 n = normalize( vN ), e = normalize( vEye - vP ), c = vC, d = normalize( vP ); float k = floor( vK + 0.5 ), far = length( vEye - vP );
        if ( dot( n, e ) < 0.0 && k != ${KIND.leaf.toFixed(1)} ) n = - n;
        bool map = glare > 1.0; vec3 o;
        if ( map && ( ${is(KIND.wall)} || ${is(KIND.ceiling)} || ${is(KIND.window)} ) && d.z > -0.04 ) o = openAt( d );      // over the desk the steel mirrors the light's own room
        else if ( ${is(KIND.ceiling)} ) o = openAt( d );
        else if ( ${is(KIND.window)} ) {      // what is outside, between the slats of a blind; the slats themselves take light from both sides
          bool side = abs( n.x ) > 0.5; vec2 v = side ? vP.yz : vP.xz; vec3 w = - e; float up = w.z / max( length( w.xy ), 0.1 );
          vec2 q = vec2( side ? w.y / max( - w.x, 0.05 ) : w.x / max( w.y, 0.05 ), up ) * 6.0, b = floor( vec2( q.x, 0.0 ) );      // roofs, and the sky over them
          float roof = -0.4 + 1.4 * hash( b + 3.0 ); vec2 cell = floor( q * vec2( 5.0, 7.0 ) );
          vec3 out_ = beyond * mix( vec3( 0.42, 0.40, 0.385 ) * ( 0.75 + 0.5 * hash( b ) ), vec3( 1.0 ), smoothstep( roof - 0.05, roof + 0.05, q.y ) );
          if ( q.y < roof ) out_ += step( 0.74, hash( cell + 7.0 ) ) * vec3( 0.60, 0.42, 0.20 ) * smoothstep( 0.6, 0.1, dot( beyond, vec3( 0.333 ) ) ) * step( 0.002, beyond.g );      // and at night some of their windows
          float drop = side ? ( v.x > 1.9 ? 0.16 : 0.34 ) : 0.40, s = fract( ( v.y - drop ) / 0.098 ), px = min( fwidth( v.y ) / 0.098, 0.4 );      // each blind hangs its own way down, on a rail
          float slat = smoothstep( 0.40 - px, 0.40 + px, s ) * smoothstep( 1.0, 1.0 - px, s ), here = smoothstep( drop - 0.004, drop + 0.004, v.y ), rail = smoothstep( 0.022, 0.018, abs( v.y - drop ) );
          vec3 pale = vec3( 0.70, 0.695, 0.68 ) * ( openOn( n ) + 0.20 * beyond * ( 0.6 + 0.8 * s ) );
          o = mix( out_, pale, max( slat * here, rail ) );
        } else if ( ${is(KIND.screen)} ) {      // a page of writing in a pale window, a darker column beside it
          vec2 v = vec2( ( vP.x - ${f(SCREEN.at[0])} ) * ${f(Math.cos(turn))} + ( vP.y - ${f(SCREEN.at[1])} ) * ${f(Math.sin(turn))}, vP.z - ${f(SCREEN.low)} ) / vec2( ${f(SCREEN.half)}, ${f(SCREEN.high - SCREEN.low)} );
          float y = 1.0 - v.y, line = floor( y * 38.0 ), body = step( 0.36, fract( y * 38.0 ) );
          vec3 page = vec3( 0.90, 0.905, 0.91 );
          if ( v.x < -0.60 ) {      // the list at its side, one of it chosen
            page = vec3( 0.040, 0.052, 0.075 ); float row = floor( y * 15.0 ); vec2 q = vec2( ( v.x + 0.95 ) / 0.30, fract( y * 15.0 ) );
            if ( row == 4.0 ) page = vec3( 0.055, 0.135, 0.235 ); page = mix( page, vec3( 0.36, 0.40, 0.47 ), step( 1.5, row ) * step( row, 11.5 ) * step( 0.0, q.x ) * step( q.x, 0.35 + 0.55 * hash( vec2( row, 3.0 ) ) ) * smoothstep( 0.20, 0.10, abs( q.y - 0.5 ) ) );
          } else if ( y < 0.075 ) page = mix( vec3( 0.80, 0.81, 0.825 ), vec3( 0.66, 0.67, 0.69 ), step( abs( v.x - 0.15 ), 0.32 ) * smoothstep( 0.022, 0.016, abs( y - 0.038 ) ) );
          else {
            float left = v.x + 0.52, w = 1.42; vec3 ink = vec3( 0.20, 0.215, 0.245 );
            if ( y > 0.115 && y < 0.165 ) page = mix( page, vec3( 0.07, 0.08, 0.10 ), step( 0.0, left ) * step( left, 0.86 ) * step( 0.12, fract( left * 6.1 ) + 0.1 ) );
            else if ( y > 0.215 && y < 0.56 && left > 0.0 && left < 0.88 ) {      // a chart: bars, and a line over them
              vec2 q = vec2( left / 0.88, ( 0.56 - y ) / 0.345 ); float b = floor( q.x * 14.0 ), high = 0.22 + 0.5 * q.x * hash( vec2( b, 9.0 ) ) + 0.18 * hash( vec2( b, 4.0 ) );
              page = mix( vec3( 0.95 ), vec3( 0.84, 0.85, 0.86 ), step( 0.965, fract( q.y * 5.0 ) ) ); page = mix( page, mix( vec3( 0.12, 0.34, 0.56 ), vec3( 0.80, 0.36, 0.12 ), step( 10.5, b ) ), step( q.y, high ) * step( 0.22, fract( q.x * 14.0 ) ) );
            } else if ( y > 0.215 && left > 0.94 && left < w ) page = mix( page, ink, 0.75 * body * step( left - 0.94, 0.22 + 0.25 * hash( vec2( line, 6.0 ) ) ) * step( 0.18, hash( vec2( line, 2.0 ) ) ) );
            else if ( y > 0.60 && y < 0.95 && left > 0.0 && left < 0.88 ) page = mix( page, ink, 0.75 * body * step( left, 0.60 + 0.28 * hash( vec2( line, 5.0 ) ) ) * step( 0.16, hash( vec2( line, 1.0 ) ) ) );
          }
          if ( vP.y > 1.5 ) page = vec3( 0.55, 0.62, 0.70 );
          o = page * lamps * ( 0.72 + 0.28 * max( dot( n, e ), 0.0 ) ) + 0.012 + 0.03 * openOn( n );
        } else {
          float ao = 1.0;
          if ( ${is(KIND.desk)} ) {      // boards, each with its own figure
            vec2 q = abs( n.y ) > 0.5 ? vP.xz : vP.xy; float board = floor( q.y / 0.147 + 40.0 ), bend = noise( vec2( q.x * 1.6 + board * 7.0, q.y * 9.0 ) );
            c *= 0.80 + 0.13 * hash( vec2( board, 2.0 ) ) + 0.20 * noise( vec2( q.x * 4.0 + board * 3.0, q.y * 90.0 + bend * 5.0 ) ) + 0.12 * noise( vec2( q.x * 26.0, q.y * 420.0 ) );
            c *= mix( vec3( 1.0 ), vec3( 0.80, 0.70, 0.60 ), smoothstep( 0.62, 0.95, sin( ( q.y * 14.0 + bend * 1.7 + board ) * 6.2832 ) * 0.5 + 0.5 ) * 0.5 ); c *= 1.0 - 0.30 * smoothstep( 0.0016, 0.0004, min( fract( q.y / 0.147 + 40.0 ), 1.0 - fract( q.y / 0.147 + 40.0 ) ) * 0.147 );
          }
          else if ( ${is(KIND.print)} ) { vec2 q = vec2( fract( ( vP.x - 0.62 ) / 0.62 ) * 0.62 / 0.48, ( vP.z - 0.42 ) / 0.64 ); float second = step( 1.2, vP.x ); vec2 m = abs( q - 0.5 );      // two prints: a sun over hills, and the hills alone
            if ( m.x < 0.36 && m.y < 0.38 ) { float hill = 0.36 + 0.09 * sin( q.x * 7.0 + second * 2.0 ) + 0.04 * sin( q.x * 17.0 ), low = 0.24 + 0.05 * sin( q.x * 11.0 + 1.0 + second ); c = mix( vec3( 0.66, 0.56, 0.42 ), vec3( 0.40, 0.52, 0.56 ), second ); if ( length( ( q - vec2( 0.60, 0.66 ) ) * vec2( 0.75, 1.0 ) ) < 0.10 ) c = vec3( 0.62, 0.20, 0.08 ); if ( q.y < hill ) c = vec3( 0.16, 0.25, 0.27 ); if ( q.y < low ) c = vec3( 0.07, 0.12, 0.13 ); } }
          else if ( ${is(KIND.mat)} ) c *= 0.80 + 0.40 * noise( vP.xy * 190.0 );
          else if ( ${is(KIND.floor)} ) c *= ( 0.80 + 0.40 * noise( vP.xy * 70.0 ) ) * mix( 0.93, 1.07, step( 0.5, fract( ( floor( vP.x / 0.5 ) + floor( vP.y / 0.5 ) ) * 0.5 ) ) );      // carpet, in squares
          else if ( ${is(KIND.paper)} ) c = mix( c, vec3( 0.40, 0.41, 0.46 ), smoothstep( 0.55, 0.65, fract( vP.y * 52.0 ) ) * smoothstep( 1.0, 0.9, fract( vP.y * 52.0 ) ) * step( - 0.675, vP.x ) * step( vP.x, -0.575 + 0.035 * hash( vec2( floor( vP.y * 52.0 ), 2.0 ) ) ) * step( 0.29, vP.y ) * step( vP.y, 0.44 ) );
          else if ( ${is(KIND.leaf)} ) { float foot = vP.y > 2.0 ? ( vP.z - ${f(FLOOR + 0.35)} ) / 0.75 : ( vP.z - ${f(TOP + 0.08)} ) / 0.17; ao = 0.42 + 0.52 * smoothstep( 0.0, 1.0, foot ); c *= 0.8 + 0.5 * noise( vP.xz * 30.0 ); }
          else if ( ${is(KIND.glaze)} ) ao = 0.62 + 0.38 * smoothstep( -0.9, 0.5, n.z );
          if ( vP.y < 0.80 && vP.z < ${f(TOP + 0.004)} && n.z > 0.5 && vP.z > ${f(TOP - 0.01)} ) {      // soft shade round what lies on the desk
            ao *= under( off( vP.xy, vec4( -0.197, 0.247, 0.123, 0.265 ) ), 0.018 ) * under( length( vP.xy - vec2( -0.33, 0.56 ) ) - 0.036, 0.05 ) * under( off( vP.xy, vec4( -0.70, -0.51, 0.20, 0.47 ) ), 0.02 ) * under( length( vP.xy - vec2( -0.80, 0.62 ) ) - 0.05, 0.08 ) * under( length( ( vP.xy - vec2( 0.345, 0.185 ) ) * vec2( 1.6, 1.0 ) ) - 0.05, 0.02 );
            ao *= under( off( vP.xy, vec4( 0.285, 0.515, 0.545, 0.715 ) ), 0.05 );
          } else if ( vP.z < ${f(FLOOR + 0.02)} ) ao *= under( off( vP.xy, vec4( ${DESK.map(f).join(', ')} ) ), 0.5 ) * under( off( vP.xy, vec4( 0.55, 2.35, 1.95, 2.65 ) ), 0.35 ) * under( length( vP.xy - vec2( 0.98, 1.62 ) ) - 0.2, 0.2 );
          // what the arm over the desk keeps from it of the light from all round
          if ( vP.y < 0.80 ) { vec3 t = toRoom * vec3( 1.0, 0.0, 0.0 ), w = vP + vec3( 0.0, 0.0, 0.01 ); float u = dot( w, t ); w -= u * t; ao *= 1.0 - 0.42 * smoothstep( 0.30, 0.03, length( w ) ) * smoothstep( 0.26, 0.04, u ) * max( n.z, 0.25 ); }
          float a = held( vP + n * 0.002 );
          if ( src > 2.5 ) { vec3 q = 0.72 * sunWay - vP; float d2 = dot( q, q ); a *= 0.52 / ( 0.05 + d2 ) * smoothstep( -0.05, 0.25, 0.75 * sunWay.z - vP.z ); }      // a lamp on the desk: its light falls off
          else if ( src == 2.0 ) a *= mix( 1.0, 0.35, smoothstep( -0.6, 1.8, vP.x ) );      // and a window's, less fast
          vec3 l = openOn( n ) * ao * mix( 1.0, src > 2.5 ? 0.35 : src == 1.0 ? 1.12 : 0.85, smoothstep( 0.9, 2.6, vP.y ) ) + sunOn * max( dot( n, sunWay ), 0.0 ) * a;
          if ( src == 2.0 ) l += lamp * 0.07 * smoothstep( 0.4, 2.2, vP.y ) * ao;      // a white room gives a window's light back from every wall
          { vec3 w = ${v3([SCREEN.at[0], SCREEN.at[1] - 0.02, (SCREEN.low + SCREEN.high) / 2])} - vP; float d2 = dot( w, w ) + 0.03; w *= inversesqrt( d2 ); l += lamps * ao * vec3( 0.052, 0.056, 0.064 ) * max( dot( n, w ), 0.0 ) * max( w.y, 0.0 ) / d2; }      // the screen's own light on the desk
          o = c * l;
          float to = pow( 1.0 - max( dot( n, e ), 0.0 ), 5.0 );      // a little of the room in the lacquer, the keys and the metal
          vec3 r = reflect( - e, n );
          if ( ${is(KIND.desk)} || ${is(KIND.key)} || ${is(KIND.metal)} ) o += ( 0.028 + 0.35 * to ) * ( hor + 0.5 * zen ) * ao + ( src == 2.0 ? 0.10 : 0.0 ) * to * lamp * smoothstep( 0.2, 0.8, - r.x );
          if ( ! map && ( ${is(KIND.glaze)} || ${is(KIND.desk)} ) ) {      // what is over the desk, sharp in a glaze and drawn out in the oil on the wood
            vec3 q = r; bool wood = ${is(KIND.desk)}; vec3 up = openAt( q ); if ( wood ) { up *= 0.34; for ( int i = 0; i < 4; i ++ ) { float t = i < 2 ? float( i ) - 2.0 : float( i ) - 1.0; up += 0.165 * openAt( normalize( r + vec3( 0.02 * t, 0.10 * t, 0.0 ) ) ); } }
            o += min( up, vec3( 9.0 ) ) * ( wood ? 0.022 + 0.30 * to : 0.040 + 0.55 * to ) * ( wood ? ao : 1.0 );
          }
          if ( map ) o = mix( o, vec3( dot( o, vec3( 0.2126, 0.7152, 0.0722 ) ) ), 0.4 );
        }
        if ( map ) {
          if ( d.z < -0.04 ) o = mix( o, ground * vec3( 0.32, 0.34, 0.38 ), wearer( d ) * 0.7 );
          #ifdef STEEL
            o = metal( o );
          #endif
        }
        gl_FragColor = vec4( o * gain, far );
      }`,
});

/** The office, as makeRoom() of wrist-room.js gives the beach home. It is always under one of the lights, so it has one shader. */
export const makeOffice = () => Object.assign(roomOf(buildMesh(), material, `uniform float gain; ${OPEN} vec3 lit( vec3 p, vec3 n ) { return openOn( n ); }`, 2, { material, LIT: `uniform float gain; ${OPEN} vec3 lit( vec3 p, vec3 n ) { return openOn( n ); }` }, true), { fine: 4 });
