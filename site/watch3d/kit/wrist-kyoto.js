// The wrist view's other room: a coffee shop in an old Kyoto townhouse, by day and at dusk. The wearer sits at a pale table
// and looks past it to a raised step, sliding glass doors and a small walled garden. Like the beach home (wrist-room.js, which
// says how a room is drawn and gives this one its tools) it is one mesh and one shader, always out of focus. In metres, with
// the watch at the origin: x to the wearer's right, y ahead, z up.
import * as THREE from '../vendor/three.module.js';
import { rng } from './geo.js';
import { builder, roomOf, v3, VERTEX, NOISE, DUSK } from './wrist-room.js';

const FLOOR = -1.2, CEILING = 1.4, AHEAD = 2.7, LEFT = -3, RIGHT = 1.38, BEHIND = -2.3;
const STEP = [1.96, FLOOR + 0.22];                // the raised step under the doors: where it starts, its top
const GLASS = [-3, 1.13, STEP[1] + 0.15, 0.6], RANMA = [0.67, 0.95];   // the doors' panes: x from, to, z from, to; the lattice over them, z from, to
const TABLE = [-0.98, -0.2, 0.27, 1.5], TOP = FLOOR + 0.57;
const STOVE = [0.36, 2.32], CHAIRS = [[0.82, 1.4, 2.75], [-1.72, 1.2, -0.25]];   // x, y, and which way each faces
const LAMPS = [[-0.74, 1.62, 0.4], [0.82, 1.98, 0.52], [-0.5, -1.25, 0.62]];
const ROOF = [-1.35, 0.15, -2.0, -0.85];          // the skylight, behind the wearer, where no crystal throws it at the eye: x from, to, y from, to
const GROUND = -1.34, WALL = 5.4, BULB = [0.98, 4.35, 0.3];        // the garden: its ground, the wall at its end, the lamp under the eave
/** How much brighter the doors, the skylight and the lamps are in what the steel mirrors: less than in the beach home, for there are more of them. */
const GLARE = 1.8;
/** And the least light anything gives there, above the watch and below it. Old timber is nearly black, and polished steel
 *  that mirrored it as it is would have black sides, which no eye used to a dim room sees. The picture of the room is not touched. */
const LEAST = [0.46, 0.36];

/** The stage's three lamps in this room (wrist.js): the day from the garden, the lamps' warmth from over the shoulder, and
 *  what the earthen wall throws back. And the evening, which keeps DUSK of the light as the beach home's does. */
export const LIGHT = {
  key: { dir: [-0.34, 0.6, 0.72], share: 0.56, color: 0xf2f6f0 },
  rim: { dir: [0.3, -0.42, 0.72], share: 0.5, color: 0xffe4c8 },
  back: { dir: [0.75, 0.1, -0.12], share: 0.3, color: 0xffcf96 },
};
export const EVENING = { env: DUSK, lamp: 0.04, color: 0xffd9b0, strength: 0.2, dir: [-0.36, 0.76, 0.5], core: 0.8, halo: [0.24, 0.035, 0, 0] };

const KIND = { timber: 1, floor: 2, step: 3, plaster: 4, table: 5, plain: 6, paper: 7, sky: 8, roof: 9, glow: 10, glass: 11, leaf: 12, ground: 13, stone: 14, tiles: 15, drink: 16, cedar: 17 };

/** The table the cup was taken from (wrist-latte.js): x from, to, y from, to, its top; and where its saucer stands on it. */
const NEAR = [-0.17, 0.80, -0.36, 0.40], NEAR_TOP = -0.30, SAUCER = [0.215, 0.085];
const CUP = [[0.0235, 0], [0.0265, 0.004], [0.037, 0.016], [0.044, 0.030], [0.0482, 0.045], [0.0500, 0.058], [0.0472, 0.058], [0.0462, 0.053]];      // half its width, how high
function buildMesh(near = false) {      // near: the table under the hand too, and last of all, so that it can be left out, the cup on its saucer
  const { add, quad, box, soft, turned, done } = builder(), rand = rng(31), F = FLOOR, S = STEP[1];
  const DARK = [0.058, 0.030, 0.019], BROWN = [0.074, 0.034, 0.019], EARTH = [0.66, 0.445, 0.20], BUFF = [0.62, 0.575, 0.50], CREAM = [0.50, 0.47, 0.385];
  // a round bar through some points
  const tube = (pts, r, colour, kind, M = 7) => {
    const P = [], N = [], I = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], tl = Math.hypot(...t) || 1; t.forEach((x, k) => { t[k] = x / tl; });
      const u = Math.abs(t[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1], s = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], sl = Math.hypot(...s); s.forEach((x, k) => { s[k] = x / sl; });
      const w = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], q = typeof r === 'number' ? r : r[0] + (r[1] - r[0]) * i / (pts.length - 1);
      for (let k = 0; k <= M; k++) { const g = k / M * 2 * Math.PI, n = [0, 1, 2].map((j) => s[j] * Math.cos(g) + w[j] * Math.sin(g)); N.push(n); P.push([p[0] + n[0] * q, p[1] + n[1] * q, p[2] + n[2] * q]); }
      if (i) for (let k = 0; k < M; k++) { const o = (i - 1) * (M + 1) + k; I.push(o, o + 1, o + M + 2, o, o + M + 2, o + M + 1); }
    });
    add(P, N, I, colour, kind);
  };
  const flat = (x0, x1, y0, y1, z, up, colour, kind) => quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, up], colour, kind);
  const across = (x0, x1, z0, z1, y, n, colour, kind) => quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, n, 0], colour, kind);
  const along = (y0, y1, z0, z1, x, n, colour, kind) => quad([x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1], [n, 0, 0], colour, kind);

  // ---- The room: boards, the step, earthen walls, paper screens to the street behind, joists
  flat(LEFT, RIGHT, BEHIND, STEP[0] + 0.05, F, 1, [0.080, 0.054, 0.039], KIND.floor);
  flat(LEFT, RIGHT, STEP[0], AHEAD, S, 1, [0.076, 0.050, 0.036], KIND.step);
  across(LEFT, RIGHT, F, S - 0.035, STEP[0] + 0.03, -1, DARK, KIND.timber); box(LEFT, RIGHT, STEP[0], STEP[0] + 0.06, S - 0.04, S + 0.001, BROWN, KIND.timber);
  along(BEHIND, AHEAD, F, CEILING, RIGHT, -1, EARTH, KIND.plaster); along(BEHIND, AHEAD, F, CEILING, LEFT, 1, BUFF, KIND.plaster);
  across(LEFT, RIGHT, F, CEILING, BEHIND, 1, BUFF, KIND.plaster); across(-2.3, 1.1, F + 0.32, 0.62, BEHIND + 0.02, 1, [1, 1, 1], KIND.paper);
  for (const x of [-2.36, -0.66, 1.1]) box(x, x + 0.1, BEHIND, BEHIND + 0.08, F, CEILING, DARK, KIND.timber);
  box(-2.3, 1.1, BEHIND, BEHIND + 0.06, 0.62, 0.72, DARK, KIND.timber);
  flat(LEFT, RIGHT, BEHIND, AHEAD, CEILING, -1, [0.46, 0.36, 0.25], KIND.cedar);
  for (let x = LEFT + 0.24; x < RIGHT; x += 0.5) if (x + 0.1 < ROOF[0] || x > ROOF[1]) box(x, x + 0.1, BEHIND, AHEAD, CEILING - 0.15, CEILING, DARK, KIND.timber);
    else { box(x, x + 0.1, BEHIND, ROOF[2], CEILING - 0.15, CEILING, DARK, KIND.timber); box(x, x + 0.1, ROOF[3], AHEAD, CEILING - 0.15, CEILING, DARK, KIND.timber); }
  flat(ROOF[0], ROOF[1], ROOF[2], ROOF[3], CEILING - 0.01, -1, [1, 1, 1], KIND.roof);
  box(RIGHT - 0.24, RIGHT, AHEAD - 0.14, AHEAD + 0.08, F, CEILING, DARK, KIND.timber);      // the corner post, and a skirting
  box(RIGHT - 0.02, RIGHT, BEHIND, AHEAD, F, F + 0.1, DARK, KIND.timber);
  box(LEFT, LEFT + 0.05, 0.3, 0.48, F, CEILING, DARK, KIND.timber);

  // ---- The doors: five leaves of eight panes, the beam over them, the lattice, and the round beam above
  const [g0, g1, z0, z1] = GLASS, Y = AHEAD, leaf = 0.86, bar = (x0, x1, a, b, d = 0.02, c = BROWN) => box(x0, x1, Y - d, Y + d, a, b, c, KIND.timber);
  for (let x = g1; x > g0; x -= leaf) {
    bar(x - 0.045, x + 0.02, S, z1, 0.03); bar(x - leaf / 2 - 0.012, x - leaf / 2 + 0.012, z0, z1);
  }
  for (let i = 1; i < 4; i++) { const z = z0 + (z1 - z0) * i / 4; bar(g0, g1, z - 0.012, z + 0.012); }
  bar(g0, g1, S, z0, 0.025); bar(g0, RIGHT, z1, RANMA[0], 0.06, DARK); bar(g0, RIGHT, RANMA[1], RANMA[1] + 0.06, 0.05, DARK);
  for (let x = g1; x > g0; x -= 0.145) bar(x - 0.005, x + 0.005, RANMA[0], RANMA[1], 0.008, DARK);
  for (const z of [0.40, 0.55]) bar(g0, g1, RANMA[0] + (RANMA[1] - RANMA[0]) * z - 0.005, RANMA[0] + (RANMA[1] - RANMA[0]) * z + 0.005, 0.01, DARK);
  for (const x of [g1 - 2 * leaf, g1 - 4 * leaf]) bar(x - 0.05, x + 0.05, RANMA[0], CEILING, 0.06, DARK);
  across(LEFT, RIGHT, RANMA[1] + 0.05, CEILING, Y - 0.01, -1, DARK, KIND.timber); tube([[LEFT, Y - 0.12, 1.14], [RIGHT, Y - 0.12, 1.12]], 0.085, DARK, KIND.timber, 14);

  // ---- The table, with two tall drinks on coasters
  const [t0, t1, u0, u1] = TABLE, PALE = [0.40, 0.265, 0.145];
  box(t0, t1, u0, u1, TOP - 0.032, TOP, PALE, KIND.table); box(t0 + 0.06, t1 - 0.06, u0 + 0.06, u1 - 0.06, TOP - 0.1, TOP - 0.03, [0.25, 0.155, 0.082], KIND.table);
  for (const x of [t0 + 0.06, t1 - 0.11]) for (const y of [u0 + 0.06, u1 - 0.11]) box(x, x + 0.05, y, y + 0.05, F, TOP - 0.03, [0.22, 0.13, 0.068], KIND.table);
  const drink = (x, y, full, colour, foam, lean) => {
    box(x - 0.055, x + 0.055, y - 0.055, y + 0.055, TOP, TOP + 0.006, [0.03, 0.27, 0.33], KIND.plain);
    const z = TOP + 0.006, h = 0.155; turned(x, y, [[0.029, z], [0.030, z + 0.012], [0.030 + 0.009 * full, z + h * full], [0, z + h * full]], colour, KIND.drink, 28);
    turned(x, y, [[0.031, z], [0.041, z + h], [0.0385, z + h]], [0.85, 0.9, 0.88], KIND.glass, 28); tube(Array.from({ length: 25 }, (_, i) => [x + 0.04 * Math.cos(i / 12 * Math.PI), y + 0.04 * Math.sin(i / 12 * Math.PI), z + h]), 0.0018, [1.3, 1.35, 1.3], KIND.plain, 5);
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + x * 9; soft([x + 0.016 * Math.cos(a), y + 0.016 * Math.sin(a), z + h * full], [0.012, 0.012, 0.009], foam, KIND.plain, 0.35, a); }
    tube([[x - 0.4 * lean, y, z + 0.02], [x + lean, y + 0.012, z + 0.232]], 0.0036, [0.012, 0.012, 0.013], KIND.plain, 6);
  };
  drink(-0.5, 0.95, 0.72, [0.52, 0.012, 0.026], [0.72, 0.13, 0.14], 0.045); drink(-0.68, 1.22, 0.66, [0.88, 0.66, 0.42], [0.86, 0.70, 0.46], -0.04);

  if (near) {
    const [n0, n1, m0, m1] = NEAR, Z = NEAR_TOP, [sx, sy] = SAUCER, CLAY = [0.80, 0.785, 0.75];
    box(n0, n1, m0, m1, Z - 0.03, Z, [0.50, 0.325, 0.18], KIND.table); for (const x of [n0 + 0.05, n1 - 0.1]) for (const y of [m0 + 0.05, m1 - 0.1]) box(x, x + 0.05, y, y + 0.05, F, Z - 0.03, [0.22, 0.13, 0.068], KIND.table);
    turned(sx, sy, [[0.041, Z], [0.043, Z + 0.004], [0.074, Z + 0.016], [0.0755, Z + 0.018], [0.0735, Z + 0.0185], [0.043, Z + 0.0075], [0.029, Z + 0.007], [0.027, Z + 0.0055], [0, Z + 0.0055]], CLAY, KIND.plain, 56);
    const spoon = (t) => [sx + 0.052 - 0.015 * t, sy - 0.05 + 0.118 * t, Z + 0.0185 + 0.006 * Math.sin(t * 3)]; tube(Array.from({ length: 9 }, (_, i) => spoon(i / 8)), [0.0022, 0.0034], [0.62, 0.61, 0.59], KIND.plain, 8); soft([sx + 0.0535, sy - 0.063, Z + 0.0175], [0.0105, 0.016, 0.0035], [0.62, 0.61, 0.59], KIND.plain, 1);
  }
  // ---- Armchairs: a rail bent round the back on turned spindles, a shaped top to it, a dark seat
  for (const [cx, cy, face] of CHAIRS) {
    const ca = Math.cos(face), sa = Math.sin(face), at = (f, s, z) => [cx + f * ca - s * sa, cy + f * sa + s * ca, F + z];   // f: forward, s: to its left
    const rail = (k, lift = 0) => { const a = (k - 0.5) * Math.PI * 1.02, b = Math.abs(k - 0.5) * 2; return b > 0.62 ? at(-0.05 + (b - 0.62) / 0.38 * 0.32, Math.sign(k - 0.5) * 0.285, 0.655 - 0.02 * b) : at(-0.05 - 0.25 * Math.cos(b / 0.62 * Math.PI / 2), 0.285 * Math.sin(a / Math.abs(a || 1) * b / 0.62 * Math.PI / 2), 0.665 + lift); };
    const wood = [0.16, 0.062, 0.028]; tube(Array.from({ length: 37 }, (_, i) => rail(i / 36)), 0.021, wood, KIND.timber, 8);
    for (let j = 1; j < 5; j++) tube(Array.from({ length: 17 }, (_, i) => { const k = i / 16; return rail(0.24 + 0.52 * k, j * 0.052 * Math.sin(Math.PI * k) ** 0.6); }), 0.03, wood, KIND.timber, 7);   // the crest
    for (let i = 0; i < 13; i++) { const k = 0.05 + 0.9 * i / 12, a = rail(k), b = [cx + (a[0] - cx) * 0.9, cy + (a[1] - cy) * 0.9, F + 0.4]; tube([b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, F + 0.52], a], 0.0095, wood, KIND.timber, 6); }
    const c = at(0.03, 0, 0.385); turned(c[0], c[1], [[0.0, F + 0.34], [0.26, F + 0.345], [0.275, F + 0.375], [0.26, F + 0.4], [0, F + 0.405]], wood, KIND.timber, 28);
    soft([c[0], c[1], F + 0.42], [0.225, 0.225, 0.035], [0.045, 0.05, 0.028], KIND.plain, 0.5);
    for (const [f, s] of [[0.2, 0.19], [0.2, -0.19], [-0.17, 0.17], [-0.17, -0.17]]) tube([at(f, s, 0.35), at(f * 1.2, s * 1.2, 0)], [0.022, 0.014], wood, KIND.timber, 7);
    tube([at(0.22, 0.2, 0.16), at(0.22, -0.2, 0.16)], 0.011, wood, KIND.timber, 6);
  }

  // ---- The round paraffin stove on the step, lit
  const [sx, sy] = STOVE; soft([sx, sy, S + 0.008], [0.235, 0.2, 0.009], [0.55, 0.53, 0.46], KIND.plain, 0.3);
  for (const x of [-1, 1]) for (const y of [-1, 1]) box(sx + x * 0.12 - 0.02, sx + x * 0.12 + 0.02, sy + y * 0.09 - 0.02, sy + y * 0.09 + 0.02, S, S + 0.05, CREAM, KIND.plain);
  soft([sx, sy, S + 0.085], [0.175, 0.15, 0.042], CREAM, KIND.plain, 0.35);
  turned(sx, sy, [[0.125, S + 0.12], [0.125, S + 0.17], [0.112, S + 0.175], [0.108, S + 0.405]], CREAM, KIND.plain, 36);
  turned(sx, sy, [[0.106, S + 0.405], [0.106, S + 0.45]], [1.7, 0.50, 0.06], KIND.glow, 36);
  turned(sx, sy, [[0.118, S + 0.45], [0.122, S + 0.465], [0.112, S + 0.485], [0, S + 0.49]], CREAM, KIND.plain, 36);
  for (const w of [-0.55, 0]) { const a = -Math.PI / 2 + w, c = Math.cos(a), s = Math.sin(a), M = 18, p = [[sx + 0.118 * c, sy + 0.118 * s, S + 0.3]], n = [[c, s, 0]], i_ = [];      // its window
    for (let i = 0; i <= M; i++) { const g = i / M * 2 * Math.PI; p.push([p[0][0] - s * 0.056 * Math.cos(g), p[0][1] + c * 0.056 * Math.cos(g), p[0][2] + 0.044 * Math.sin(g)]); n.push(n[0]); if (i) i_.push(0, i, i + 1); } if (!w) add(p, n, i_, [2.0, 0.62, 0.08], KIND.glow); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * Math.PI, x = sx + 0.142 * Math.cos(a), y = sy + 0.142 * Math.sin(a); tube([[x, y, S + 0.14], [x, y, S + 0.46]], 0.0022, [0.5, 0.48, 0.42], KIND.plain, 4); }
  for (const z of [0.15, 0.3, 0.455]) tube(Array.from({ length: 33 }, (_, i) => [sx + 0.142 * Math.cos(i / 16 * Math.PI), sy + 0.142 * Math.sin(i / 16 * Math.PI), S + z]), 0.0028, [0.5, 0.48, 0.42], KIND.plain, 4);

  // ---- Small hanging lamps, and what the glass shows of them
  for (const [x, y, z] of LAMPS) {
    tube([[x, y, z + 0.1], [x, y, CEILING]], 0.004, [0.02, 0.018, 0.016], KIND.plain, 5); turned(x, y, [[0.088, z - 0.02], [0.066, z + 0.05], [0.022, z + 0.09], [0.016, z + 0.13]], [1.0, 0.60, 0.25], KIND.glow, 24);
    turned(x, y, [[0, z - 0.03], [0.03, z - 0.02], [0.03, z + 0.01], [0, z + 0.03]], [3.4, 2.3, 1.15], KIND.glow, 16);
    if (y > 0) turned(x, 2 * AHEAD - y - 0.2, [[0, z - 0.03], [0.05, z], [0, z + 0.05]], [0.55, 0.33, 0.14], KIND.glow, 12);
  }

  // ---- The garden: gravel and moss, a wall with a tiled top, the eave and lamp of the wing across it
  flat(-4.6, 3.4, AHEAD, WALL, GROUND, 1, [0.17, 0.185, 0.15], KIND.ground);
  across(-4.6, 3.4, GROUND, 0.02, WALL, -1, [0.72, 0.68, 0.53], KIND.plaster); across(-4.6, 3.4, 0.02, 0.5, WALL - 0.02, -1, [0.10, 0.105, 0.105], KIND.timber);
  for (let x = -4.5; x < 3.4; x += 0.92) box(x, x + 0.09, WALL - 0.06, WALL, GROUND, 0.5, [0.13, 0.095, 0.07], KIND.timber);
  quad([-4.6, WALL - 0.24, 0.47], [3.4, WALL - 0.24, 0.47], [3.4, WALL + 0.25, 0.68], [-4.6, WALL + 0.25, 0.68], [0, -0.42, 0.9], [0.30, 0.32, 0.335], KIND.tiles); for (let x = -4.6; x < 3.4; x += 0.235) tube([[x, WALL - 0.25, 0.485], [x, WALL + 0.25, 0.7]], 0.042, [0.32, 0.34, 0.355], KIND.tiles, 7);
  across(-14, 12, -1, 7.5, 8.5, -1, [1, 1, 1], KIND.sky); along(AHEAD, WALL, GROUND, 0.9, -4.3, 1, [0.13, 0.095, 0.07], KIND.timber);
  // the wing: earthen wall, round posts, rafters under a tiled roof that falls towards the garden
  along(3.3, WALL, GROUND, 1.2, 1.72, -1, [0.66, 0.50, 0.27], KIND.plaster); const roof = (x) => 0.42 + (x - 0.02) * 0.36;
  quad([0.02, AHEAD + 0.35, roof(0.02) + 0.05], [2.3, AHEAD + 0.35, roof(2.3) + 0.05], [2.3, WALL + 0.2, roof(2.3) + 0.05], [0.02, WALL + 0.2, roof(0.02) + 0.05], [0.34, 0, -0.94], [0.20, 0.105, 0.052], KIND.timber);
  for (let y = AHEAD + 0.42; y < WALL + 0.1; y += 0.27) tube([[0.0, y, roof(0.0) + 0.01], [2.2, y, roof(2.2) + 0.01]], 0.03, [0.17, 0.085, 0.04], KIND.timber, 4);
  for (let x = 0.12; x < 1.8; x += 0.3) box(x, x + 0.045, AHEAD + 0.35, WALL, roof(x) + 0.03, roof(x) + 0.05, [0.24, 0.13, 0.062], KIND.timber);
  quad([0.44, WALL - 0.03, 0.02], [2.3, WALL - 0.03, 0.02], [2.3, WALL - 0.03, roof(2.3) + 0.05], [0.44, WALL - 0.03, roof(0.44) + 0.05], [0, -1, 0], [0.62, 0.45, 0.23], KIND.plaster); box(0.44, 2.3, WALL - 0.07, WALL - 0.03, 0.34, 0.42, [0.17, 0.10, 0.055], KIND.timber);      // the wall it ends at
  tube([[0.42, AHEAD + 0.3, roof(0.42) - 0.05], [0.42, WALL, roof(0.42) - 0.03]], 0.055, [0.30, 0.18, 0.09], KIND.timber, 9); tube([[0.42, 4.0, GROUND], [0.44, 4.0, 0.55]], [0.062, 0.05], [0.25, 0.155, 0.085], KIND.timber, 10);
  turned(BULB[0], BULB[1], [[0, BULB[2] - 0.06], [0.06, BULB[2]], [0, BULB[2] + 0.07]], [3.6, 2.5, 1.2], KIND.glow, 16);
  // the stone lantern, from the ground: foot, post, table, fire box, a roof with turned-up corners, a bud
  { const x = -1.18, y = 3.98, g = GROUND, st = [0.34, 0.355, 0.345], six = (line) => turned(x, y, line, st, KIND.stone, 6);
    six([[0.26, g], [0.26, g + 0.09], [0.19, g + 0.14]]); turned(x, y, [[0.12, g + 0.12], [0.098, g + 0.34], [0.115, g + 0.36], [0.098, g + 0.39], [0.115, g + 0.6]], st, KIND.stone, 20);
    six([[0.12, g + 0.58], [0.23, g + 0.68], [0.23, g + 0.75], [0, g + 0.75]]); six([[0.135, g + 0.75], [0.135, g + 0.98]]); six([[0.05, g + 0.96], [0.34, g + 0.985], [0.355, g + 1.05], [0.2, g + 1.11], [0.085, g + 1.21], [0, g + 1.21]]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI; soft([x + 0.335 * Math.cos(a), y + 0.335 * Math.sin(a), g + 1.06], [0.045, 0.045, 0.035], st, KIND.stone, 0.8); }
    turned(x, y, [[0.05, g + 1.2], [0.085, g + 1.25], [0.08, g + 1.31], [0.02, g + 1.37], [0, g + 1.39]], st, KIND.stone, 18);
    across(x - 0.05, x + 0.05, g + 0.8, g + 0.92, y - 0.12, -1, [0.9, 0.5, 0.18], KIND.glow); }
  // stepping stones and rocks
  for (const [x, y, r] of [[-0.25, 3.05, 0.2], [-0.02, 3.5, 0.17], [-0.3, 3.92, 0.19], [0.0, 4.4, 0.18], [-2.0, 3.25, 0.24], [0.62, 3.2, 0.15]]) soft([x, y, GROUND + 0.02], [r, r * 0.78, 0.055], [0.31, 0.325, 0.32], KIND.stone, 0.75, 0.04);
  for (const [x, y, r] of [[-0.72, 4.5, 0.2], [-1.75, 4.3, 0.24], [0.3, 4.75, 0.16]]) soft([x, y, GROUND + 0.1], [r, r * 0.8, r * 0.75], [0.25, 0.265, 0.26], KIND.stone, 0.8, 0.2);

  // ---- What grows there. Each leaf is two triangles, bent along its middle by its normals
  const P = [], N = [], I = [];
  const flush = (colour, kind = KIND.leaf) => { if (P.length) add(P.splice(0), N.splice(0), I.splice(0), colour, kind); };
  const blade = (p, d, long, wide, lit) => {         // from p along d
    const l = Math.hypot(d[0], d[1], d[2]) || 1, e = d.map((x) => x / l), s = Math.hypot(e[0], e[1]) || 1, a = [-e[1] / s, e[0] / s, 0], o = P.length, m = p.map((x, i) => x + e[i] * long * 0.45);
    P.push(p, m.map((x, i) => x + a[i] * wide), m.map((x, i) => x - a[i] * wide), p.map((x, i) => x + e[i] * long - (i === 2 ? long * 0.12 : 0)));
    const n = [lit[0], lit[1], lit[2]]; N.push(n, n, n, n); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  };
  // leaves all over a rounded mass, those on top facing up to the light
  const mass = (x, y, z, r, h, count, long, green, share = 5) => {
    for (let b = 0; b < share; b++) {
      for (let i = 0; i < count / share; i++) {
        const a = rand() * 2 * Math.PI, u = rand() * 1.7 - 0.7, q = Math.sqrt(Math.max(0, 1 - u * u)), k = 0.55 + 0.45 * Math.sqrt(rand()), n = [q * Math.cos(a), q * Math.sin(a), u];
        blade([x + n[0] * r * k, y + n[1] * r * k, z + n[2] * h * k], [n[0] + rand() - 0.5, n[1] + rand() - 0.5, n[2] * 0.5 + rand() * 0.7 - 0.45], long * (0.7 + 0.6 * rand()), long * 0.2, [n[0] * 0.5, n[1] * 0.5, 0.35 + 0.65 * Math.max(0, u)]);
      }
      const t = 0.62 + 0.76 * b / (share - 1); flush([green[0] * t * (b === share - 1 ? 1.3 : 1), green[1] * t, green[2] * t]);
    }
  };
  const palm = (x, y, z, d, long, green) => { for (let i = 0; i < 8; i++) { const a = d + (i - 3.5) * 0.52; blade([x, y, z], [Math.cos(a), Math.sin(a), 0.12 - 0.05 * Math.abs(i - 3.5)], long, long * 0.17, [0.1, -0.1, 0.95]); } flush(green); };
  const tuft = (x, y, count, tall, spread, green) => {
    for (let i = 0; i < count; i++) {
      const a = rand() * 2 * Math.PI, h = tall * (0.65 + 0.5 * rand()), s = spread * (0.35 + rand()), w = 0.009 + 0.006 * rand(), c = Math.cos(a), q = Math.sin(a), o = P.length, bx = x + 0.07 * (rand() - 0.5), by = y + 0.07 * (rand() - 0.5);
      for (let k = 0; k <= 4; k++) { const t = k / 4, r = s * t * t, z = GROUND + h * (1.25 * t - 0.33 * t * t * t); for (const e of [-1, 1]) { P.push([bx + c * r + e * w * (1 - 0.85 * t), by + q * r, z]); N.push([c * 0.4, q * 0.4 - 0.2, 0.75]); } if (k) I.push(o + 2 * k - 2, o + 2 * k - 1, o + 2 * k + 1, o + 2 * k - 2, o + 2 * k + 1, o + 2 * k); }
    }
    flush(green);
  };
  const G = GROUND, DEEP = [0.045, 0.105, 0.052], MID = [0.088, 0.185, 0.078], FRESH = [0.165, 0.29, 0.115], BARK = [0.16, 0.125, 0.09];
  mass(-2.45, 4.3, G + 0.6, 0.72, 0.72, 620, 0.12, DEEP); mass(-1.75, 4.75, G + 0.55, 0.6, 0.62, 460, 0.12, MID); mass(-0.55, 4.95, G + 0.36, 0.42, 0.42, 320, 0.1, DEEP);
  mass(-3.3, 3.6, G + 0.7, 0.65, 0.85, 460, 0.14, MID); mass(-1.75, 3.35, G + 0.2, 0.36, 0.26, 240, 0.075, MID); mass(-0.72, 3.5, G + 0.15, 0.3, 0.2, 220, 0.065, FRESH); mass(0.55, 4.6, G + 0.24, 0.34, 0.3, 200, 0.09, MID); mass(0.95, 3.5, G + 0.2, 0.32, 0.26, 200, 0.085, DEEP);
  tuft(-0.42, 4.25, 46, 0.86, 0.34, [0.12, 0.235, 0.12]); tuft(-0.42, 4.25, 26, 0.95, 0.42, [0.24, 0.37, 0.20]); tuft(0.22, 3.75, 34, 0.62, 0.28, [0.14, 0.26, 0.12]); tuft(-2.3, 3.2, 34, 0.7, 0.3, MID); tuft(-1.02, 3.3, 24, 0.42, 0.24, FRESH);
  // small trees: thin leaning stems, with leaves in loose tiers
  const tree = (line, r, tiers, long, green) => { tube(line, [r, r * 0.45], BARK, KIND.timber, 6); for (const [x, y, z, w, n] of tiers) { tube([line[line.length - 2], [x, y, z]], [r * 0.4, 0.004], BARK, KIND.timber, 4); mass(x, y, z, w, w * 0.32, n, long, green, 4); } };
  tree([[-2.0, 4.35, G], [-1.95, 4.3, G + 0.7], [-1.72, 4.2, -0.05], [-1.62, 4.15, 0.5]], 0.032, [[-1.95, 4.1, 0.28, 0.5, 200], [-1.4, 4.2, 0.58, 0.52, 220], [-1.9, 4.4, 0.9, 0.62, 240], [-2.5, 4.2, 0.5, 0.55, 200], [-1.75, 4.3, 0.02, 0.36, 120]], 0.12, FRESH);
  tree([[-0.7, 4.6, G], [-0.62, 4.6, G + 0.55], [-0.34, 4.55, -0.2], [-0.2, 4.5, 0.3]], 0.024, [[-0.42, 4.4, 0.34, 0.38, 140], [-0.08, 4.5, 0.56, 0.36, 130], [-0.75, 4.6, 0.04, 0.32, 110], [-0.62, 4.7, 0.72, 0.36, 120]], 0.11, MID);
  tree([[-3.0, 3.9, G], [-2.95, 3.9, 0], [-2.8, 3.8, 0.6]], 0.036, [[-2.9, 3.7, 0.5, 0.55, 200], [-2.5, 3.6, 0.76, 0.52, 200]], 0.13, DEEP);
  for (const [x, y, z, d] of [[-0.86, 4.1, -0.28, 4.2], [-0.62, 4.05, -0.52, 5.2], [-0.95, 4.0, -0.62, 3.8], [-0.78, 3.95, -0.8, 4.7], [-0.3, 4.3, 0.12, 5.0], [0.86, 4.0, -0.78, 4.4], [1.12, 3.85, -0.62, 4.9], [0.98, 3.7, -0.95, 4.0], [1.3, 3.75, -0.86, 5.0]]) palm(x, y, z, d, 0.2, FRESH);
  tube([[-0.82, 4.15, G], [-0.8, 4.1, -0.55], [-0.84, 4.1, -0.27]], 0.011, BARK, KIND.timber, 5); tube([[1.05, 3.85, G], [1.1, 3.85, -0.62]], 0.012, BARK, KIND.timber, 5);
  if (!near) return done();
  const bare = done().index.count, [cx, cy] = SAUCER, Z = NEAR_TOP + 0.0055, CLAY = [0.80, 0.785, 0.75];
  turned(cx, cy, CUP.map(([r, h]) => [r, Z + h]), CLAY, KIND.plain, 56); const art = (r, x, y, h, colour) => turned(cx + x, cy + y, [[r, Z + h], [0, Z + h]], colour, KIND.plain, 32);
  art(0.046, 0, 0, 0.0530, [0.44, 0.27, 0.12]); art(0.037, 0, 0, 0.0531, [0.55, 0.38, 0.20]); for (const [r, x, y] of [[0.0125, -0.0085, 0.010], [0.0125, 0.0085, 0.010], [0.0125, 0, 0], [0.0075, 0, -0.012]]) art(r, x, y, 0.0532, [0.80, 0.775, 0.69]);
  tube(Array.from({ length: 13 }, (_, i) => { const a = 0.9 + (2 * Math.PI - 1.8) * i / 12; return [cx + (-0.0605 + 0.017 * Math.cos(a)) * 0.8, cy + (-0.0605 + 0.017 * Math.cos(a)) * 0.6, Z + 0.034 + 0.019 * Math.sin(a)]; }), 0.0046, CLAY, KIND.plain, 10);
  const all = done(); all.userData.bare = bare; return all;
}

const f = (x) => x.toFixed(4), is = (k) => `k == ${k.toFixed(1)}`, sum = (list, word) => list.map(word).join('\n');
// How anything indoors is lit: by the doors, greener low down where the garden is and paler above, by the skylight, by the
// lamps and the stove, and by what brown wood and earthen walls pass round.
const LIT = `
  uniform float dusk; uniform float gain; uniform float glare;
  vec3 lit( vec3 p, vec3 n ) {
    vec3 e = vec3( 0.0 );
    for ( int i = 0; i < 8; i ++ ) {
      bool high = i % 2 == 1;
      vec3 w = vec3( mix( ${f(GLASS[0])}, ${f(GLASS[1])}, ( float( i / 2 ) + 0.5 ) / 4.0 ), ${f(AHEAD)}, high ? 0.42 : -0.4 ) - p;
      float d2 = max( dot( w, w ), 0.1 ); w *= inversesqrt( d2 );
      vec3 sky = mix( high ? vec3( 2.75, 3.15, 2.95 ) : vec3( 1.15, 1.62, 1.12 ), high ? vec3( 0.09, 0.125, 0.23 ) : vec3( 0.03, 0.04, 0.055 ), dusk );
      e += sky * max( dot( n, w ), 0.0 ) * max( w.y, 0.0 ) / d2 * ${f((GLASS[1] - GLASS[0]) * (RANMA[1] - GLASS[2]) / 8 / Math.PI)};
    }
    vec3 w = ${v3([(ROOF[0] + ROOF[1]) / 2, (ROOF[2] + ROOF[3]) / 2, CEILING])} - p; float d2 = max( dot( w, w ), 0.3 ); w *= inversesqrt( d2 );
    e += mix( vec3( 3.1, 3.4, 3.5 ), vec3( 0.07, 0.09, 0.17 ), dusk ) * max( dot( n, w ), 0.0 ) * max( w.z, 0.0 ) / d2 * ${f((ROOF[1] - ROOF[0]) * (ROOF[3] - ROOF[2]) / Math.PI)};
    e += mix( vec3( 0.24, 0.205, 0.155 ), vec3( 0.058, 0.044, 0.031 ), dusk ) * ( 1.0 - 0.25 * n.z );
    e += max( - n.z, 0.0 ) * mix( vec3( 0.95, 0.90, 0.80 ), vec3( 0.045, 0.034, 0.022 ), dusk );      // off the table and the boards, up to the ceiling
    #ifndef STEEL
    if ( glare > 1.0 ) e += mix( 0.2, 0.01, dusk );      // and for the arm in what the steel mirrors (LEAST)
    #endif
    vec3 l; float lamp = mix( 0.36, 0.46, dusk );
    ${sum(LAMPS, (p) => `l = ${v3(p)} - p; d2 = dot( l, l ) + 0.03; e += lamp * vec3( 1.0, 0.71, 0.45 ) * ( 0.3 + 0.7 * max( dot( n, l * inversesqrt( d2 ) ), 0.0 ) ) / d2;`)}
    l = ${v3([STOVE[0], STOVE[1] - 0.3, STEP[1] + 0.34])} - p; d2 = dot( l, l ) + 0.12; e += vec3( 0.105, 0.042, 0.010 ) * ( 0.25 + 0.75 * max( dot( n, l * inversesqrt( d2 ) ), 0.0 ) ) / d2;
    return e;
  }`;

// near: with the table under the hand, which keeps some of the window's light from it: the arm as a bar from the elbow to the cup, and the cup
const surface = (near) => (state) => new THREE.ShaderMaterial({
  uniforms: state, side: THREE.DoubleSide, toneMapped: false, vertexShader: VERTEX,
  fragmentShader: `varying vec3 vP, vN, vC, vEye; varying float vK; ${LIT}
      ${NOISE}
      // the garden is lit from above, less near the ground and hardly at all under the eave, where its own lamp hangs; and at
      // dusk a little by the room
      vec3 yard( vec3 p, vec3 n ) {
        float open = mix( 0.42, 1.0, smoothstep( ${f(GROUND)}, 0.5, p.z ) ) * mix( 1.0, 0.24, smoothstep( -0.1, 0.55, p.x ) * smoothstep( ${f(AHEAD + 0.1)}, ${f(AHEAD + 0.5)}, p.y ) * step( p.z, 0.45 + 0.4 * p.x ) );
        vec3 e = mix( mix( vec3( 0.62, 0.78, 0.58 ), vec3( 2.05, 2.45, 2.3 ), 0.5 + 0.5 * n.z ), mix( vec3( 0.020, 0.030, 0.052 ), vec3( 0.052, 0.082, 0.165 ), 0.5 + 0.5 * n.z ), dusk ) * open;
        vec3 l = ${v3(BULB)} - p; float d2 = dot( l, l ) + 0.04; e += vec3( 0.52, 0.33, 0.15 ) * ( 0.3 + 0.7 * max( dot( n, l * inversesqrt( d2 ) ), 0.0 ) ) / d2;
        return e + dusk * vec3( 0.115, 0.075, 0.038 ) * max( - n.y * 0.7 + 0.4, 0.0 ) / ( 0.5 + ( p.y - ${f(AHEAD)} ) * ( p.y - ${f(AHEAD)} ) );
      }
      // boards along v, w wide and s long: what they do to the wood's colour
      vec3 boards( vec2 v, float w, float s ) {
        float row = floor( v.x / w ), y = v.y + hash( vec2( row, 3.0 ) ) * s, id = hash( vec2( row, floor( y / s ) ) );
        vec2 px = fwidth( v ) + 1e-5, edge = vec2( abs( fract( v.x / w + 0.5 ) - 0.5 ) * w, abs( fract( y / s + 0.5 ) - 0.5 ) * s );
        vec2 dark = ( 1.0 - smoothstep( vec2( 0.0 ), 0.005 + px, edge ) ) * 0.005 / ( 0.005 + px );
        float grain = noise( vec2( v.x * 90.0 + id * 40.0, v.y * 3.0 ) ) * 0.55 + noise( vec2( v.x * 30.0 + 3.0 * noise( vec2( v.y * 1.6, id * 9.0 ) ), v.y * 1.1 + id * 7.0 ) ) * 0.45;
        return mix( vec3( 1.25, 1.2, 1.15 ), vec3( 0.72, 0.70, 0.69 ), id ) * ( 0.6 + 0.8 * grain ) * mix( 0.25, 1.0, ( 1.0 - dark.x ) * ( 1.0 - dark.y ) );
      }
      void main() {
        vec3 n = normalize( vN ), e = normalize( vEye - vP ), c = vC, extra = vec3( 0.0 ); float k = floor( vK + 0.5 ), shine = 0.0, far = length( vEye - vP );
        if ( dot( n, e ) < 0.0 && k != ${KIND.leaf.toFixed(1)} ) n = - n;
        if ( ${is(KIND.sky)} ) { gl_FragColor = vec4( mix( mix( vec3( 1.55, 1.85, 1.95 ), vec3( 1.25, 1.7, 2.1 ), smoothstep( 0.8, 4.0, vP.z ) ), mix( vec3( 0.055, 0.100, 0.185 ), vec3( 0.026, 0.052, 0.118 ), smoothstep( 0.6, 3.0, vP.z ) ), dusk ) * gain * glare, 20.0 ); return; }
        if ( ${is(KIND.roof)} ) { gl_FragColor = vec4( mix( vec3( 2.4, 2.65, 2.75 ), vec3( 0.07, 0.09, 0.17 ), dusk ) * gain * glare, far ); return; }
        if ( ${is(KIND.glow)} ) { gl_FragColor = vec4( c * mix( 0.85, 1.0, dusk ) * mix( 1.0, glare, 0.6 ) * gain, far ); return; }
        if ( ${is(KIND.paper)} ) {     // paper screens with the street's day behind them
          vec2 g = abs( fract( vec2( vP.x / 0.215, vP.z / 0.3 ) ) - 0.5 ); float bars = max( smoothstep( 0.455, 0.475, g.x ), smoothstep( 0.465, 0.482, g.y ) );
          gl_FragColor = vec4( mix( mix( vec3( 1.5, 1.42, 1.2 ), vec3( 0.12, 0.08, 0.042 ), dusk ), c * 0.03, bars ) * mix( 1.0, glare, 0.5 ) * gain, far ); return;
        }
        if ( ${is(KIND.glass)} && mod( floor( gl_FragCoord.x ) + 2.0 * floor( gl_FragCoord.y ), 4.0 ) > 0.5 ) discard;   // one point in four: out of focus, that is a clear glass
        bool outside = vP.y > ${f(AHEAD + 0.07)}; float ao = 1.0;
        if ( ${is(KIND.timber)} ) { vec3 a = abs( n ); vec2 v = a.z > 0.7 ? vP.xy : a.x > 0.7 ? vP.yz : vP.xz; c *= 0.72 + 0.6 * noise( v * vec2( 60.0, 5.0 ) ) * noise( v * vec2( 7.0, 30.0 ) + 4.0 ) + 0.12 * noise( v * 4.0 ); if ( ! outside ) shine = 0.012; }
        else if ( ${is(KIND.floor)} ) { c *= boards( vP.xy, 0.155, 2.6 ); shine = 0.07; }
        else if ( ${is(KIND.step)} ) { c *= boards( vP.yx, 0.165, 2.9 ); shine = 0.085; }
        else if ( ${is(KIND.cedar)} ) c *= boards( vP.yx, 0.24, 3.1 ) * mix( 1.0, glare, 0.3 );      // the steel mirrors it, as it does the doors
        else if ( ${is(KIND.table)} ) { c *= 0.80 + 0.34 * noise( vec2( vP.x * 75.0, vP.y * 5.0 ) ) * ( 0.5 + noise( vP.xy * vec2( 22.0, 1.7 ) ) ); shine = 0.022; }
        else if ( ${is(KIND.plaster)} ) {     // earth, trowelled by hand, with straw in it
          vec2 v = abs( n.x ) > 0.5 ? vP.yz : vP.xz; float straw = 0.0;
          for ( int i = 0; i < 2; i ++ ) { vec2 q = v * 26.0 + float( i ) * 7.3, id = floor( q ); float a = hash( id ) * 6.2832; vec2 o = fract( q ) - 0.5; o = vec2( o.x * cos( a ) + o.y * sin( a ), o.y * cos( a ) - o.x * sin( a ) ); straw += step( 0.45, hash( id + 9.0 ) ) * smoothstep( 0.075, 0.03, abs( o.y ) ) * smoothstep( 0.42, 0.3, abs( o.x ) ); }
          c *= 0.80 + 0.26 * noise( v * 3.1 ) + 0.16 * noise( v * 19.0 ); c = mix( c, c * 1.4 + 0.02, straw * 0.55 );
        } else if ( ${is(KIND.ground)} ) {
          float moss = smoothstep( 0.42, 0.62, noise( vP.xy * 1.9 + 2.0 ) + 0.18 * noise( vP.xy * 9.0 ) ), g = noise( vP.xy * 38.0 ); c = mix( c * vec3( 0.95, 1.02, 1.12 ) * ( 0.55 + 0.9 * g ), vec3( 0.075, 0.125, 0.045 ) * ( 0.7 + 0.6 * g ), moss );
        } else if ( ${is(KIND.stone)} ) c = mix( c * ( 0.68 + 0.55 * noise( vP.xz * 24.0 + vP.y * 9.0 ) ), vec3( 0.10, 0.16, 0.06 ), 0.45 * smoothstep( 0.5, 0.8, noise( vP.xz * 7.0 + vP.y * 5.0 ) ) * max( n.z, 0.25 ) );
        else if ( ${is(KIND.tiles)} ) c *= 0.75 + 0.4 * noise( vP.xy * vec2( 5.0, 14.0 ) );
        else if ( ${is(KIND.drink)} ) { shine = 0.05; extra = c * ( 1.0 - dusk ) * 0.55; }      // the day comes through it
        if ( ! outside ) {
          if ( vP.z < ${f(FLOOR + 0.03)} ) {
            ao = under( off( vP.xy + vec2( 0.0, 0.12 ), vec4( ${TABLE.map(f).join(', ')} ) ), 0.42 );
            ${sum(CHAIRS, ([x, y]) => `ao *= under( length( vP.xy + vec2( 0.0, 0.08 ) - vec2( ${f(x)}, ${f(y)} ) ) - 0.2, 0.3 );`)}
            ao *= mix( 0.45, 1.0, smoothstep( 0.0, 0.5, ${f(STEP[0])} - vP.y ) );
          } else if ( ${is(KIND.step)} ) ao = under( length( vP.xy - vec2( ${f(STOVE[0])}, ${f(STOVE[1])} ) ) - 0.17, 0.12 );
          ao *= 0.7 + 0.3 * smoothstep( 0.0, 0.35, min( ${f(RIGHT)} - vP.x + step( 0.5, abs( n.x ) ), min( ${f(CEILING)} - vP.z + step( 0.5, abs( n.z ) ), vP.z - ${f(FLOOR)} + step( 0.5, abs( n.z ) ) ) ) );
        }
${near ? `        if ( vP.z > ${f(NEAR_TOP - 0.001)} && vP.z < ${f(NEAR_TOP + 0.022)} && n.z > 0.2 && ! outside ) {
          vec2 q = vP.xy - vec2( 0.085, -0.115 ), a = vec2( -0.52, -0.23 ), b = vec2( ${SAUCER.map((v) => f(v * 0.9)).join(', ')} ); float t = clamp( dot( q - a, b - a ) / dot( b - a, b - a ), 0.0, 1.0 );
          ao *= 1.0 - 0.42 * smoothstep( 0.15, 0.0, length( q - mix( a, b, t ) ) ) - 0.20 * smoothstep( 0.13, 0.02, length( q - b ) );
          if ( ${is(KIND.table)} ) ao *= 1.0 - 0.6 * smoothstep( 0.022, 0.0, length( vP.xy - vec2( ${SAUCER.map(f).join(', ')} ) ) - 0.062 );      // and the saucer on it
        }
` : ''}        vec3 o = c * ( outside ? yard( vP, n ) : lit( vP, n ) * ao );
        if ( ${is(KIND.leaf)} ) { vec3 s = yard( vP, vec3( 0.0, 0.0, 1.0 ) ); o = c * ( 0.75 * yard( vP, n ) + s * vec3( 0.42, 0.52, 0.36 ) * smoothstep( ${f(GROUND - 0.2)}, 0.2, vP.z ) ); }
        // what old polished boards throw back: the doors, drawn long, and the lamps as streaks
        if ( shine > 0.0 && ! outside ) {
          vec3 r = reflect( - e, n ); float fr = shine + ( 0.75 - shine ) * pow( 1.0 - max( dot( e, n ), 0.0 ), 5.0 ), t = ( ${f(AHEAD)} - vP.y ) / max( r.y, 1e-3 ); vec3 q = vP + r * t; float s = 0.06 + 0.05 * t;
          float in_ = smoothstep( ${f(GLASS[2])} - s, ${f(GLASS[2])} + s, q.z ) * smoothstep( ${f(RANMA[1])} + s, ${f(RANMA[1])} - s, q.z ) * smoothstep( ${f(GLASS[1])} + s, ${f(GLASS[1])} - s, q.x ) * step( 0.0, r.y );
          float stile = abs( fract( ( ${f(GLASS[1])} - q.x ) / 0.86 + 0.5 ) - 0.5 ) * 0.86; in_ *= mix( 0.55, 1.0, smoothstep( 0.0, 0.07 + s, stile ) );
          o += ao * fr * in_ * mix( mix( vec3( 0.75, 1.02, 0.72 ), vec3( 1.9, 2.25, 2.2 ), smoothstep( -0.35, 0.65, q.z ) ), mix( vec3( 0.03, 0.036, 0.034 ), vec3( 0.055, 0.075, 0.095 ), smoothstep( -0.35, 0.65, q.z ) ), dusk );
          vec3 a = normalize( r * vec3( 1.0, 0.45, 0.45 ) ); float lamps = 0.0;
          ${sum(LAMPS, (p) => `lamps += pow( max( dot( a, normalize( ( ${v3(p)} - vP ) * vec3( 1.0, 0.45, 0.45 ) ) ), 0.0 ), 420.0 );`)}
          o += ao * fr * lamps * vec3( 3.2, 2.0, 0.95 ) * mix( 0.6, 1.0, dusk );
        }
        o += extra;
        if ( glare > 1.0 ) {      // for the steel: calmer in colour, and never black
          float l = dot( o, vec3( 0.2126, 0.7152, 0.0722 ) ); o = mix( o, vec3( l ), mix( 0.45, 0.6, dusk ) );
          #ifndef STEEL
          o += max( mix( ${f(LEAST[1])}, ${f(LEAST[0])}, smoothstep( -0.6, 0.1, vP.z ) ) * mix( 1.0, 0.05, dusk ) - l, 0.0 ) * vec3( 1.0, 0.985, 0.95 );
          #endif
        }
        gl_FragColor = vec4( o * gain, far );
      }`,
});

/** The coffee shop, as makeRoom() of wrist-room.js gives the beach home. */
export const makeKyoto = () => roomOf(buildMesh(), surface(false), LIT, GLARE);
/** The same with a small table under the hand, and on it the saucer of the cup it holds. taken(yes): whether the cup is in the hand, or stands there. */
export const makeTable = () => { const g = buildMesh(true), room = roomOf(g, surface(true), LIT, GLARE); room.taken = (yes) => g.setDrawRange(0, yes ? g.userData.bare : Infinity); return room; };
