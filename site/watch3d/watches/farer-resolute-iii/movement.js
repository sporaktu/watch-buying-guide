// La Joux-Perret G101 as it shows through the sapphire back, with Farer's rotor: the striped plate inside its dark
// groove, the frosted rim round it with its screws, the balance under its cock with the regulator and the shock
// setting, the winding wheel in its opening, the barrel's teeth beside the plate, and the rotor, a half disc on a
// ball bearing with its ring of frosted patches and its copper print.
//
// Where things are comes from two sources. The half with the balance, and the rotor itself, are from Farer's
// straight-on picture of the back (research/watch3d/farer-resolute-iii.md names it: back-BLUE-variant.png, 990 px =
// 39 mm). The half that picture's rotor hides is from The Naked Watchmaker's photographs of a G100 (this calibre
// with a date) with its rotor off, fitted to the landmarks both show (the bearing, the winding wheel, three screws
// and a pin): those positions are good to about half a millimetre. Every position below is in millimetres from the
// rotor's bearing, x to the right and y up AS FARER'S PICTURE SHOWS THE BACK, so a number can be checked against
// it. The parts are built facing +Z in a group turned half a turn about Y, which makes them read that way from
// behind, and the movement is then turned by BACK_TURN to stand as the watch carries it.
// Heights are not in any picture: all of them are estimates, kept between the two figures dims.js gives (the
// bridges' face at D.movementZ, nothing nearer the glass than D.rotorZ).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, roundPoly, merge, rng } from '../../kit/geo.js';
import { arcLetters, polar } from '../../kit/type.js';
import { makeFinishes, plate, crossings, jewel, screw, domed, hairspring, beat, rotorSwing, ringPts, gearOutline } from '../../kit/finishes.js';
import { D } from './dims.js';
import { COL } from './finish.js';

// Farer's picture shows the back with the crown on the RIGHT and its lettering unmirrored: it was taken with
// 6 o'clock at the top. This turns the movement about its axis (degrees) to stand true to the crown, so that in a
// back view with 12 o'clock up the balance is in the lower half. The rotor does not turn with it: it hangs.
const BACK_TURN = 180;

// heights, toward the glass (the world's z is the negative of these)
const Z_FACE = -D.movementZ;      // the striped bridges' flat face
const Z_TOP = -D.rotorZ;          // nothing stands nearer the glass than this: the rotor's bearing screws do
const Z_BODY = -2.2;              // how far the dark body runs toward the dial (estimate; it only has to be closed)
const Z_FLOOR = -0.45;            // the floor of the balance's well (estimate)
const Z_PLATE = 0.05;             // the darker frosted plate under the bridges (estimate)
const Z_RING = 0.16;              // the frosted ring outside the groove (estimate: it shows lower than the bridges)
const ROTOR_Z0 = Z_TOP - 0.2, ROTOR_Z1 = Z_TOP - 0.08;   // the rotor's plate (estimate)
const WEIGHT_Z0 = Z_FACE;         // the underside of the rotor's heavy rim, which swings over the frosted ring
const Z_BARREL = -0.3;            // the barrel's lid, in the plate below the bridges (estimate)

const EDGE = D.movementR - 0.01;  // the plate's edge, just inside the wall back.js builds

// the bridges
const BRIDGE_R = 9.7, GROOVE_R = 10.05;   // the dark groove between the striped bridges and the frosted ring
const STRIPE = 1.97, STRIPE_DEG = -47, STRIPE_AT = [-0.636, -0.593];   // Geneva stripes as measured
const B = [0.3, 7.22];            // the balance staff
const WELL_R = 4.5;               // the well the balance swings in
const W = [-5.46, 1.83];          // the big winding wheel
const BUSH = [9.42, 1.35];        // a dark bush in a round bay of the frosted ring
const CUT = 0.08;                 // the gap between the balance cock and the bridge beside it
// slotted screws: centre, head radius, height of the head's top, slot angle from +X
const SCREWS = [
  [[-8.31, 7.63], 0.66, Z_RING + 0.02, -55],
  [[8.27, 6.30], 0.75, Z_RING + 0.08, 17.5],
  [[11.12, 3.36], 0.72, Z_RING + 0.125, -37],
  [[11.25, 0.89], 0.75, Z_RING + 0.02, 70.5],
  [[-10.85, 4.7], 0.55, Z_RING - 0.02, 75],
  [[4.88, 6.88], 0.51, Z_FACE + 0.14, -3],
  // the three on the half Farer's picture hides: where, from the teardown photographs; how their slots lie, a guess
  [polar(11.3, 127), 0.7, Z_RING + 0.02, 40],
  [polar(11.3, 206.5), 0.7, Z_RING + 0.02, -20],
  [polar(11.3, 254), 0.7, Z_RING + 0.02, 65],
];
// the counterbores five of them sit in
const BORES = [[[-8.31, 7.63], 0.85], [[11.25, 0.89], 0.87], ...[127, 206.5, 254].map(c => [polar(11.3, c), 0.85])];
const PINS = [[[6.1, 2.53], 0.2, Z_FACE + 0.02], [[10.37, 5.2], 0.3, Z_RING + 0.05], [[6.26, 9.65], 0.3, Z_RING + 0.05], [[-2.07, 11.66], 0.25, Z_PLATE + 0.06], [[-11.42, 2.77], 0.38, Z_RING + 0.05]];

// ---- the half Farer's picture hides under the rotor, from the teardown photographs: all of it estimates, good to
// about half a millimetre (angles are clock angles, from the top of Farer's picture round to the right)
const BARREL = [1.5, -6.0], BARREL_R = 5.9;   // the mainspring barrel, under the plate; its arbor's jewel is the big one
const CHORD = [145, 191];         // between these the plate's edge runs straight, and the barrel shows beyond it
const LUGS = [143.5, 192.5];      // where the frosted rim stops either side of the barrel
const BAYS = [104, 242];          // round bays let into the rim, each over a threaded hole in the plate below
const RUBIES = [[[1.5, -6.0], 0.73], [[-5.15, -4.5], 0.48], [[-6.7, -2.95], 0.48], [[-6.9, -0.95], 0.53]];   // centre, radius
const GOLDS = [[[3.5, -5.8], 0.6, 80], [[-3.5, -4.7], 0.48, 20], [[-5.2, -2.6], 0.74, 50]];   // gilt settings in round openings: centre, radius, how the slot lies
const SINKS = [[6.95, -2.6], [3.1, -2.2], [3.8, -0.4], [-2.1, -7.8], [-2.65, -2.65]];   // countersunk holes, steel at the bottom
const BUSHES = [[5.15, -4.6], [6.25, -0.35], [-1.6, -5.0]];   // steel bushes round a polished pin
const STUDS = [[-3.2, -7.0], [-3.5, -2.1]];                   // bright pin ends
const OBLONG = { at: [5.05, -1.8], deg: 149 };                // an oblong hole with a pin at its inner end
const TRAIN = [[3.8, -7.8], 1.2];                            // a gilt wheel whose teeth show under the plate's straight edge

// the rotor
const ROTOR_R = 12.25;            // its rim
const ROTOR_FLAT = 10.42;         // where the flat plate ends and the heavy rim's slope begins
const HUB_R = 3.5, BOSS_R = 3.4;  // the round middle and the raised boss on it
const RACE_R = 3.05, CORE_R = 2.31, BALL_R = 2.39;   // the bearing: outer race, the turned middle, the balls' circle
const BALLS = 7, BALL_DEG = -26;
const ROTOR_SCREW_R = 0.935, ROTOR_SCREW_HEAD = 0.61, ROTOR_SCREW_DEG = 3.5, ROTOR_SLOTS = [76.6, 111, 13.5];
const PATCHES = 7, PATCH_PITCH = 25.25, PATCH_WIDE = 20.5, PATCH_R0 = 8.0, PATCH_R1 = 9.3;   // frosted patches
const ROTOR_HALF = 12.4;          // half-extent of the rotor's painted canvas, mm
// the print: wording as in the pictures, each line's middle radius, capital height and length along its circle
const NAME = { text: 'FARER', r: 5.6, cap: 1.47, fit: 13.07, weight: 300 };
const RIM = { text: '24 TWENTY-FOUR JEWELS SWISS MADE', r: 11.42, cap: 0.77, fit: 31.85, weight: 500 };

const GILT = 0xecbd62;            // the balance and the shock setting: a clear yellow gold in the picture
const RIM_TONE = '#939497';       // the rotor's heavy rim on its painted map (estimate, from the picture's tones)
const SLOT = 0.09;                // half a screw slot's width, as a share of the head's radius
const AMPLITUDE = 2.3;            // the balance swings about 130 degrees either side of rest
const SPIN = 18;                  // a push, radians a second, that takes the rotor once round before it settles
const FROST_TILE = 6;             // mm covered by one tile of the frosting's grain

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const loose = g => (g.index ? g.toNonIndexed() : g);
const join = list => merge(list.map(loose));
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const shift = (pts, at) => pts.map(p => add(p, at));
const geo = (p, n, u) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  return g;
};

/** Points round a circle about `at` from clock angle c0 to c1 (degrees), whichever way that runs. */
function arcC(r, c0, c1, at = [0, 0], step = 2.5) {
  const n = Math.max(1, Math.ceil(Math.abs(c1 - c0) / step)), out = [];
  for (let i = 0; i <= n; i++) out.push(add(at, polar(r, c0 + (c1 - c0) * i / n)));
  return out;
}

/** An outline without the points that fall on top of the one before (where two runs meet). */
function tidy(pts, least = 0.02) {
  const out = [];
  for (const p of pts) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > least) out.push(p); }
  while (out.length > 3 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= least) out.pop();
  return out;
}

/** A run of points with its corners cut twice over, the ends left where they are. */
function eased(pts, times = 2) {
  let p = pts;
  for (let k = 0; k < times; k++) {
    const q = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}

/** What is left of a closed outline on the side of a line where n . p >= d. */
function cutBy(pts, n, d) {
  const out = [], side = p => n[0] * p[0] + n[1] * p[1] - d;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], sa = side(a), sb = side(b);
    if (sa >= 0) out.push(a);
    if ((sa >= 0) !== (sb >= 0)) { const t = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

/** The outline of a bar that follows a run of points, `w` wide (one width, or one for each point), with round ends. */
function ribbon(pts, w, cap = 5) {
  const n = pts.length, left = [], right = [], dir = [];
  const half = i => (Array.isArray(w) ? w[i] : w) / 2;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    dir.push(t);
    left.push([pts[i][0] - t[1] * half(i), pts[i][1] + t[0] * half(i)]);
    right.push([pts[i][0] + t[1] * half(i), pts[i][1] - t[0] * half(i)]);
  }
  const out = [...right];
  const round = (c, t, h) => {
    for (let k = 1; k < cap; k++) {
      const f = Math.PI * k / cap;
      out.push([c[0] + h * (Math.cos(f) * t[1] + Math.sin(f) * t[0]), c[1] + h * (-Math.cos(f) * t[0] + Math.sin(f) * t[1])]);
    }
  };
  round(pts[n - 1], dir[n - 1], half(n - 1));
  out.push(...left.reverse());
  round(pts[0], [-dir[0][0], -dir[0][1]], half(0));
  return out;
}

/** A rectangle w by h centred on `at`, turned by deg, its corners rounded by r. */
function block(at, w, h, deg, r) {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return roundPoly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(p => [at[0] + p[0] * c - p[1] * s, at[1] + p[0] * s + p[1] * c]), r, 4);
}

/** A flat face at height z filling an outline, with UVs in millimetres. */
const flat = (outline, z) => plate(outline, { z0: z - 0.02, z1: z, bevel: 0 }).top;

/** A flat disc facing up at height z, with UVs in millimetres. */
const flatDisc = (r, n, z, at = [0, 0]) => flat(ringPts(r, n, at[0], at[1]), z);

/** A flat piece of a ring about `at`, between two radii and two clock angles, facing up at height z. */
function sector(r0, r1, c0, c1, z, at = [0, 0], step = 3) {
  return flat([...arcC(r1, c0, c1, at, step), ...arcC(r0, c1, c0, at, step)], z);
}

/** A round hole in a plate, as its outline. */
const hole = (at, r, n = 24) => ringPts(r, n, at[0], at[1]);

/**
 * Part of a body of revolution about +Z: the closed section `loop` ([radius, z] points, anticlockwise with the
 * radius to the right) swept from angle a0 to a1 (radians from +X), each face flat across the section, with its
 * two ends closed. `pick` chooses the section's faces (by index of their first point) that go in `named`; the
 * rest, and the ends, go in `rest`.
 */
function swept(loop, a0, a1, n, pick) {
  const out = { named: [[], [], []], rest: [[], [], []] };
  const at = (p, a) => [p[0] * Math.cos(a), p[0] * Math.sin(a), p[1]];
  const tri = (to, a, b, c, nn) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const facing = (uy * vz - uz * vy) * nn[0] + (uz * vx - ux * vz) * nn[1] + (ux * vy - uy * vx) * nn[2] > 0;
    for (const v of facing ? [a, b, c] : [a, c, b]) { to[0].push(...v); to[1].push(...nn); to[2].push(v[0], v[1]); }
  };
  loop.forEach((p, k) => {
    const q = loop[(k + 1) % loop.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nr = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l, to = pick(k) ? out.named : out.rest;
    for (let i = 0; i < n; i++) {
      const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n;
      const n0 = [nr * Math.cos(t0), nr * Math.sin(t0), nz], n1 = [nr * Math.cos(t1), nr * Math.sin(t1), nz];
      const A = at(p, t0), Bq = at(q, t0), C = at(q, t1), E = at(p, t1);
      // each corner takes the normal of its own angle, so the sweep is smooth round the axis
      const put = (v, nn) => { to[0].push(...v); to[1].push(...nn); to[2].push(v[0], v[1]); };
      const mid = [(n0[0] + n1[0]) / 2, (n0[1] + n1[1]) / 2, nz];
      const ux = Bq[0] - A[0], uy = Bq[1] - A[1], uz = Bq[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      const facing = (uy * vz - uz * vy) * mid[0] + (uz * vx - ux * vz) * mid[1] + (ux * vy - uy * vx) * mid[2] > 0;
      if (facing) { put(A, n0); put(Bq, n0); put(C, n1); put(A, n0); put(C, n1); put(E, n1); }
      else { put(A, n0); put(C, n1); put(Bq, n0); put(A, n0); put(E, n1); put(C, n1); }
    }
  });
  for (const [a, sign] of [[a0, -1], [a1, 1]]) {
    const way = (a1 > a0 ? 1 : -1) * sign, nn = [-Math.sin(a) * way, Math.cos(a) * way, 0];
    for (let k = 1; k < loop.length - 1; k++) tri(out.rest, at(loop[0], a), at(loop[k], a), at(loop[k + 1], a), nn);
  }
  return { named: geo(...out.named), rest: geo(...out.rest) };
}

/** A canvas in millimetres from its centre, +Y up, drawn by the processor (as the other watches' engraving is). */
function mmCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}

/**
 * A white canvas with marks painted on it, as a map for parts whose UVs are millimetres from the centre: a colour
 * map, or (colour false) one read as plain numbers.
 */
function painted(paint, half, aniso, colour = true, size = 2048) {
  const { c, x } = mmCanvas(size, half);
  x.fillStyle = '#ffffff'; x.fillRect(-half, -half, 2 * half, 2 * half);
  paint(x);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  t.repeat.set(1 / (2 * half), 1 / (2 * half));
  t.offset.set(0.5, 0.5);
  return t;
}

/** The grain of a frosted (blasted) face: every grain leans its own way. A normal map that tiles. */
function frostGrain(aniso, size = 256) {
  const rnd = rng(4101), d = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const a = rnd() * TAU, s = Math.sqrt(rnd()) * 0.8;
    d[i * 4] = 127.5 + 127.5 * Math.cos(a) * s;
    d[i * 4 + 1] = 127.5 + 127.5 * Math.sin(a) * s;
    d[i * 4 + 2] = 127.5 + 127.5 * Math.sqrt(1 - s * s);
    d[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / FROST_TILE, 1 / FROST_TILE);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

// ------------------------------------------------------------------------------------------ the outlines

/**
 * The striped plate inside the groove: bitten for the bush and the keyless works, open round the balance, and cut
 * straight where it runs over the barrel.
 */
function bridgeOutline() {
  return tidy([
    ...arcC(BRIDGE_R, 61.3, 76.9),
    ...arcC(0.85, 1.8, -198.1, BUSH, 10),
    ...arcC(BRIDGE_R, 86.8, CHORD[0]),
    polar(BRIDGE_R - 0.35, CHORD[1] - 2), polar(BRIDGE_R - 0.3, CHORD[1] - 0.6),   // a small step back out to the circle
    ...arcC(BRIDGE_R, CHORD[1], 270.3),
    [-9.25, 0.05], [-9.04, 0.14], [-8.95, 0.35], [-8.95, 1.43], [-9.04, 1.64], [-9.25, 1.73],
    ...arcC(BRIDGE_R, 280.27, 336.4),
    // round the balance's well, to the cut the balance cock lies along, and out along it
    ...arcC(WELL_R, 291.8, 130.8, B, 3),
    [4.17, 4.44], [5.98, 4.71],
  ]);
}

/** The balance cock: striped like the bridges, between the groove, the cut and a hollow round the balance's middle. */
function cockOutline() {
  return tidy([
    ...arcC(BRIDGE_R, 17.6, 60.74),
    [5.98, 4.71 + CUT], [4.15, 4.44 + CUT], [2.89, 4.03 + CUT],
    ...eased([[2.89, 4.03 + CUT], [2.4, 4.1], [1.95, 4.38], [1.6, 4.8], [1.48, 5.13]], 1).slice(1, -1),
    ...arcC(2.4, 150.5, 46, B, 5),
  ]);
}

/** The opening the winding wheel shows in: round, let out at the top, cut straight where the bridge runs over the wheel. */
function wheelOpening() {
  const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const pts = [];
  for (let i = 0; i < 120; i++) {
    const c = -180 + 3 * i;
    pts.push(add(W, polar(3.05 + 0.2 * step(-17, -8, c) * (1 - step(21, 30, c)), c)));
  }
  // the straight edge from (-3.2, 2.3) to (-5.8, 0.42), and the one along the bottom
  return tidy(cutBy(cutBy(pts, [-0.586, 0.81], 3.738), [0, 1], 0.15));
}

/** A round bay let into the rim from outside at clock angle c: its points, and half the angle it takes from the rim. */
function bay(c, r = 1.05, at = 12.4) {
  const o = polar(at, c), u = polar(1, c), t = polar(1, c + 90), pts = [];
  for (let a = -160; a <= 160; a += 10) {
    const p = [o[0] + r * (Math.sin(a * DEG) * t[0] - Math.cos(a * DEG) * u[0]), o[1] + r * (Math.sin(a * DEG) * t[1] - Math.cos(a * DEG) * u[1])];
    if (Math.hypot(p[0], p[1]) < EDGE - 0.01) pts.push(p);
  }
  return { pts, half: Math.acos((EDGE * EDGE + at * at - r * r) / (2 * EDGE * at)) / DEG };
}

/** The frosted rim outside the groove, on the right: from the balance round to where the barrel shows. */
function rimRight() {
  const b = bay(BAYS[0]);
  return tidy([
    ...arcC(EDGE, 30, BAYS[0] - b.half), ...b.pts, ...arcC(EDGE, BAYS[0] + b.half, LUGS[0]),
    ...arcC(GROOVE_R, LUGS[0], 24),
    [4.55, 9.55], [6.07, 10.67],
  ]);
}

/** The frosted rim on the left: from the barrel round to the balance, with a pocket in its rim and one in its inner edge. */
function rimLeft() {
  const b = bay(BAYS[1]);
  return tidy([
    ...arcC(EDGE, LUGS[1], BAYS[1] - b.half), ...b.pts, ...arcC(EDGE, BAYS[1] + b.half, 287.5),
    ...eased([[-12.2, 3.85], [-11.6, 3.75], [-11.1, 3.65], [-10.6, 3.85], [-10.1, 4.3], [-9.98, 4.9], [-10.2, 5.5], [-10.75, 5.9], [-11.26, 6.06]]).slice(1, -1),
    ...arcC(EDGE, 298.3, 328.4),
    [-6.5, 10.55], [-5.1, 9.7],
    ...arcC(GROOVE_R, 333.2, 279.92),
    [-11.42, 1.73], [-11.63, 1.64], [-11.72, 1.43], [-11.72, 0.35], [-11.63, 0.14], [-11.42, 0.05],
    ...arcC(GROOVE_R, 270.29, LUGS[1]),
  ]);
}

/** The pocket in the ring's rim, closed along the rim, as the floor seen in it. */
const rimPocket = () => tidy([
  ...eased([[-12.2, 3.85], [-11.6, 3.75], [-11.1, 3.65], [-10.6, 3.85], [-10.1, 4.3], [-9.98, 4.9], [-10.2, 5.5], [-10.75, 5.9], [-11.26, 6.06]]),
  ...arcC(EDGE, 298.3, 287.5).slice(1, -1),
]);

/** The raised plate on the ring at the right, round its screw and out to the rim. */
function lobedPlate() {
  return tidy([
    ...eased([[12.36, 2.46], [11.5, 2.38], [10.9, 2.3], [10.45, 2.42], [10.07, 2.8], [9.98, 3.4], [10.05, 4.2], [10.47, 4.43], [11.6, 4.78]], 2),
    ...arcC(12.6, 67.6, 78.75).slice(1),
  ]);
}

/** The rotor's plate: the lower half of a disc and the round middle it hangs from. */
function rotorOutline() {
  const out = [];
  for (let i = 0; i <= 120; i++) { const t = Math.PI + Math.PI * i / 120; out.push([ROTOR_FLAT * Math.cos(t), ROTOR_FLAT * Math.sin(t)]); }
  for (let i = 0; i <= 40; i++) { const t = Math.PI * i / 40; out.push([HUB_R * Math.cos(t), HUB_R * Math.sin(t)]); }
  return out;
}

// ------------------------------------------------------------------------------------------- the painting

/** The rotor's print: the name on its arc and the line round the rim, tops toward the bearing. */
function printRotor(x, ink) {
  x.fillStyle = ink;
  for (const t of [NAME, RIM]) arcLetters(x, t.text, t.r, 180, t.cap, { inward: true, fit: t.fit, weight: t.weight });
}

/** The rotor's colours: the heavy rim, which the picture shows a tone darker than the plate, and the print in copper. */
function paintRotor(x) {
  x.strokeStyle = RIM_TONE; x.lineWidth = ROTOR_HALF - ROTOR_FLAT + 0.04;
  x.beginPath(); x.arc(0, 0, (ROTOR_HALF + ROTOR_FLAT - 0.04) / 2 + 0.02, 0, TAU); x.stroke();
  printRotor(x, `#${COL.copper.toString(16).padStart(6, '0')}`);
}

// ---------------------------------------------------------------------------------------------- the build

/** How many triangles a group holds, how far from its axis it reaches and how near the glass it comes. */
function measure(group, frame) {
  const v = new THREE.Vector3(), inv = new THREE.Matrix4();
  let triangles = 0, reach = 0, low = Infinity, high = -Infinity;
  frame.updateWorldMatrix(true, true);
  inv.copy(frame.matrixWorld).invert();
  group.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    triangles += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
      reach = Math.max(reach, Math.hypot(v.x, v.y)); low = Math.min(low, v.z); high = Math.max(high, v.z);
    }
  });
  return { triangles, reach, low, high };
}

/** The tallest thing under the rotor's plate and under its heavy rim (the bearing's middle apart), in `frame`. */
function clearance(parts, frame) {
  const v = new THREE.Vector3(), inv = new THREE.Matrix4().copy(frame.matrixWorld).invert();
  let plateZ = -Infinity, rimZ = -Infinity;
  for (const part of parts) part.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
      const r = Math.hypot(v.x, v.y);
      if (r < HUB_R) continue;
      if (r < ROTOR_FLAT - 0.06) plateZ = Math.max(plateZ, v.z); else if (r < ROTOR_R + 0.05) rimZ = Math.max(rimZ, v.z);
    }
  });
  return { plateZ, rimZ };
}

export async function buildMovement({ M, renderer, frozen, report }) {
  const warn = line => report.warnings.push(`movement: ${line}`);
  await Promise.all([NAME.weight, RIM.weight].map(w => document.fonts.load(`${w} 40px Jost`).catch(() => null)));
  if (!document.fonts.check(`${RIM.weight} 40px Jost`)) warn('Jost is not loaded, the rotor\'s print fell back to another face');

  const F = makeFinishes(M);
  const aniso = M.maxAniso || renderer.capabilities.getMaxAnisotropy();
  const group = new THREE.Group();
  group.name = 'G101';
  // everything is built as the picture shows it and turned to face the back
  const mv = new THREE.Group();
  mv.name = 'movement, as seen from behind';
  mv.rotation.set(0, Math.PI, 0);
  const turned = new THREE.Group();
  turned.rotation.z = -BACK_TURN * DEG;
  mv.add(turned);
  group.add(mv);

  // ---- the materials
  const grain = frostGrain(aniso);
  const frosted = (color, roughness, lean) => new THREE.MeshPhysicalMaterial({
    color, metalness: 1, roughness, normalMap: grain, normalScale: new THREE.Vector2(lean, lean),
  });
  // Geneva stripes, shallow and cut nearly straight across: the picture shows bright even bands, their grain running
  // across them, with thin lines between
  const stripes = F.stripes({ width: STRIPE, angle: STRIPE_DEG * DEG, centre: STRIPE_AT, dish: 0.006, arc: 8, color: 0xeeeff1, roughness: 0.36 });
  const frostRing = frosted(0x9fa1a5, 0.55, 0.12);   // the ring outside the groove
  const frostPlate = frosted(0x7c7e82, 0.6, 0.12);   // the lower plate, darker
  const frostFloor = frosted(0xa9abae, 0.5, 0.1);    // the floor of the balance's well, paler
  const frostPatch = frosted(0xf2f2f3, 0.6, 0.45);   // the patches on the rotor
  const frostDrum = frosted(0x8e9094, 0.5, 0.08);    // the barrel's lid
  // screw heads: satin, not mirror-bright, so a head shows the even pale grey the picture has
  const screwSteel = new THREE.MeshPhysicalMaterial({ color: 0xdcdee2, metalness: 1, roughness: 0.3 });
  const steel = F.brushed({ angle: 20 * DEG, color: 0xe2e3e6, roughness: 0.22 });
  const giltDeep = new THREE.MeshPhysicalMaterial({ color: 0x9a7430, metalness: 1, roughness: 0.4 });   // the setting's sunk floor
  const steelGrain = F.grain({ color: 0xbfc1c5 });
  const wheelGrain = F.grain({ color: 0xb2b4b8, roughness: 0.34 });   // the winding wheels show darker than the bridges
  const gold = new THREE.MeshPhysicalMaterial({ color: GILT, metalness: 1, roughness: 0.2 });
  const gilt = F.grain({ color: GILT, roughness: 0.34 });
  const copper = new THREE.MeshPhysicalMaterial({ color: COL.copper, metalness: 1, roughness: 0.32 });
  const ruby = F.ruby.clone();
  ruby.color.set(0xb01058); ruby.emissive.set(0x700838);   // the cap jewel shows pink in the picture
  const rubyDeep = F.ruby.clone();
  rubyDeep.color.set(0x8a2458); rubyDeep.emissive.set(0x2c0a1c);   // the plate's jewels: a duller purple-pink in the photographs
  // the rotor's map only colours it (the print, and the heavy rim's darker tone): the sunray runs on across both
  const print = painted(paintRotor, ROTOR_HALF, aniso);
  const sunray = F.sunburst({ rays: 1100, color: 0xe6e7e9, roughness: 0.3, map: print, tint: true });
  const sunrayRim = F.sunburst({ rays: 1100, color: 0xe6e7e9, roughness: 0.5, map: print, tint: true });   // the heavy rim, duller
  // the print is ink, not metal: where it lies the rotor does not mirror the room, so it keeps its colour in any light
  const ink = painted(x => printRotor(x, '#000000'), ROTOR_HALF, aniso, false);
  sunray.metalnessMap = sunrayRim.metalnessMap = ink;

  // what goes in each of the still meshes
  const still = { stripes: [], frostRing: [], frostPlate: [], frostFloor: [], frostDrum: [], steel: [], grainy: [], wheel: [], screwHead: [], polished: [], gold: [], gilt: [], giltDeep: [], copper: [], ruby: [], rubyDeep: [], shadow: [], dark: [] };
  const mats = { stripes, frostRing, frostPlate, frostFloor, frostDrum, steel, grainy: steelGrain, wheel: wheelGrain, screwHead: screwSteel, polished: F.polished, gold, gilt, giltDeep, copper, ruby, rubyDeep, shadow: F.shadow, dark: M.dark };
  const put = (part, top) => { still[top].push(part.top); still.polished.push(part.edge); return part; };
  // a screw: its slot's floor is grey in the picture, not black
  const fix = (at, r, z1, deg, z0 = z1 - 0.3) => { const s = screw(at, r, z0, z1, deg, { slot: SLOT }); still.screwHead.push(s.head); still.frostPlate.push(s.slot); };
  const pin = (at, r, z1) => { const p = plate(hole(at, r, 22), { z0: z1 - 0.3, z1, bevel: 0.05 }); still.polished.push(domed(p.top, at, r, 0.3), p.edge); };

  // ---- the dark body, the lower plate and the floor of the well
  {
    const body = new THREE.CylinderGeometry(EDGE - 0.03, EDGE - 0.03, Z_FLOOR - 0.02 - Z_BODY, 96);
    body.rotateX(Math.PI / 2);
    body.translate(0, 0, (Z_FLOOR - 0.02 + Z_BODY) / 2);
    still.dark.push(body);
    put(plate(ringPts(EDGE, 180), { holes: [hole(B, WELL_R - 0.04, 72), hole(BARREL, BARREL_R + 0.15, 96)], z0: Z_FLOOR, z1: Z_PLATE, bevel: 0.04 }), 'frostPlate');
    still.frostFloor.push(flatDisc(WELL_R + 0.1, 64, Z_FLOOR + 0.001, B));
    // a dark bush on the floor, inside the balance's rim
    const at = [-1.03, 4.4];
    still.polished.push(plate(hole(at, 0.34, 20), { holes: [hole(at, 0.24, 16)], z0: Z_FLOOR - 0.1, z1: Z_FLOOR + 0.06, bevel: 0.03 }).edge);
    still.shadow.push(flatDisc(0.33, 20, Z_FLOOR + 0.04, at));
  }

  // ---- the barrel in the plate below: its lid and its teeth show beyond the striped plate's straight edge
  {
    const teeth = plate(shift(gearOutline(BARREL_R, 84, 0.3), BARREL), { holes: [hole(BARREL, BARREL_R - 0.6, 72)], z0: Z_FLOOR - 0.01, z1: Z_BARREL - 0.06, bevel: 0 });
    const drum = plate(hole(BARREL, BARREL_R - 0.5, 96), { z0: Z_FLOOR - 0.01, z1: Z_BARREL, bevel: 0.04 });
    const lid = plate(hole(BARREL, BARREL_R - 1.35, 96), { z0: Z_BARREL - 0.05, z1: Z_BARREL + 0.03, bevel: 0.03 });
    still.wheel.push(teeth.top);
    still.frostDrum.push(drum.top, lid.top);
    still.polished.push(teeth.edge, drum.edge, lid.edge);
    const train = plate(shift(gearOutline(TRAIN[1], 32, 0.2), TRAIN[0]), { z0: Z_BARREL, z1: Z_BARREL + 0.1, bevel: 0 });
    still.gilt.push(train.top);
    still.gold.push(train.edge);
    // the threaded holes in the plate below, in the rim's bays
    for (const c of BAYS) still.shadow.push(flatDisc(0.4, 20, Z_PLATE + 0.02, polar(11.85, c)));
  }

  // ---- the striped plate and the balance cock
  {
    const openings = [
      ...RUBIES.map(([at, r]) => hole(at, r + 0.03, 28)), ...GOLDS.map(([at, r]) => hole(at, r, 28)), ...SINKS.map(at => hole(at, 0.34, 16)),
      ...BUSHES.map(at => hole(at, 0.47, 20)), ...STUDS.map(at => hole(at, 0.3, 16)), block(OBLONG.at, 1.0, 0.56, OBLONG.deg, 0.27),
    ];
    put(plate(bridgeOutline(), { holes: [wheelOpening(), hole(PINS[0][0], 0.3, 20), ...openings], z0: -0.15, z1: Z_FACE, bevel: 0.06, holeBevel: 0.04 }), 'stripes');
    still.shadow.push(flatDisc(0.32, 20, Z_PLATE + 0.04, PINS[0][0]));
    // the wide dark bevel along the straight edge, as the groove is round the rest
    const p0 = polar(BRIDGE_R, CHORD[0]), p1 = polar(BRIDGE_R - 0.35, CHORD[1] - 2), l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const out = [(p1[1] - p0[1]) / l, -(p1[0] - p0[0]) / l].map(v => v * Math.sign((p1[1] - p0[1]) * p0[0] - (p1[0] - p0[0]) * p0[1]));
    const strip = plate([-0.03, 0.32].flatMap((d, k) => (k ? [p1, p0] : [p0, p1]).map(q => [q[0] + out[0] * d, q[1] + out[1] * d])), { z0: -0.15, z1: Z_FACE - 0.2, bevel: 0 });
    still.shadow.push(strip.top, strip.edge);
    // jewels pressed into the plate, the barrel arbor's the biggest, with the arbor's end in it
    RUBIES.forEach(([at, r], k) => {
      const j = jewel(at, r, Z_FACE - 0.03, { segs: 24 });
      still.rubyDeep.push(j.stone);
      still.polished.push(j.pivot);
      if (!k) { const end = plate(hole(at, 0.33, 20), { z0: Z_FACE - 0.35, z1: Z_FACE - 0.07, bevel: 0.04 }); still.screwHead.push(domed(end.top, at, 0.33, 0.25)); still.polished.push(end.edge); }
    });
    // gilt settings sunk in round openings, each with its S-shaped slot
    for (const [at, r, deg] of GOLDS) {
      const z = Z_FACE - 0.12, c = Math.cos(deg * DEG), sn = Math.sin(deg * DEG), run = [];
      for (let i = 0; i <= 12; i++) { const t = i / 6 - 1, x = 0.55 * r * t, y = 0.26 * r * Math.sin(Math.PI * t); run.push([at[0] + x * c - y * sn, at[1] + x * sn + y * c]); }
      still.gilt.push(flatDisc(r + 0.05, 28, z, at));
      still.shadow.push(flat(ribbon(run, 0.13 * r, 3), z + 0.02));
    }
    // countersunk holes with steel at the bottom
    for (const at of SINKS) {
      const cone = plate(hole(at, 0.36, 16), { holes: [hole(at, 0.13, 12)], z0: Z_FACE - 0.3, z1: Z_FACE - 0.04, bevel: 0, holeBevel: 0.17 });
      still.polished.push(cone.top, cone.edge);
      still.screwHead.push(flatDisc(0.15, 12, Z_FACE - 0.24, at));
    }
    // steel bushes round a polished pin, bright pin ends, and the oblong hole with its pin
    for (const at of BUSHES) {
      const bush = plate(hole(at, 0.5, 20), { holes: [hole(at, 0.2, 12)], z0: Z_FACE - 0.3, z1: Z_FACE - 0.03, bevel: 0.04, holeBevel: 0.03 });
      still.grainy.push(bush.top);
      still.polished.push(bush.edge);
      pin(at, 0.2, Z_FACE - 0.01);
    }
    for (const at of STUDS) { pin(at, 0.25, Z_FACE + 0.02); still.shadow.push(flatDisc(0.32, 16, Z_PLATE + 0.04, at)); }
    still.shadow.push(flat(block(OBLONG.at, 1.1, 0.66, OBLONG.deg, 0.3), Z_PLATE + 0.04));
    pin(add(OBLONG.at, [0.22 * Math.cos(OBLONG.deg * DEG), 0.22 * Math.sin(OBLONG.deg * DEG)]), 0.2, Z_FACE - 0.05);
  }
  put(plate(cockOutline(), { z0: -0.05, z1: Z_FACE, bevel: 0.06 }), 'stripes');
  // the cock's neck and the round boss the regulator turns on
  put(plate([...arcC(2.6, 62, 122, B, 5), ...arcC(1.6, 122, 62, B, 5)], { z0: 0.12, z1: Z_FACE - 0.02, bevel: 0.03 }), 'stripes');
  put(plate(hole(B, 2.0, 56), { z0: 0.12, z1: Z_FACE - 0.03, bevel: 0.04 }), 'frostPlate');

  // ---- the frosted ring and what stands on it
  for (const [outline, right] of [[rimRight(), true], [rimLeft(), false]]) {
    put(plate(outline, { holes: BORES.filter(([at]) => (at[0] > 0) === right).map(([at, r]) => hole(at, r, 32)), z0: -0.2, z1: Z_RING, bevel: 0.05 }), 'frostRing');
  }
  put(plate(hole([8.27, 6.30], 0.95, 36), { z0: -0.2, z1: Z_RING + 0.02, bevel: 0.04 }), 'frostRing');
  put(plate(hole(BUSH, 0.72, 32), { holes: [hole(BUSH, 0.5, 24)], z0: -0.2, z1: Z_RING + 0.02, bevel: 0.04 }), 'frostRing');
  put(plate(lobedPlate(), { z0: -0.1, z1: Z_RING + 0.08, bevel: 0.05 }), 'frostRing');
  put(plate(ribbon([[10.3, 4.38], [9.5, 4.6], [8.85, 4.72]], [0.26, 0.17, 0.1]), { z0: -0.1, z1: Z_RING + 0.06, bevel: 0.02 }), 'steel');
  // the bush in its bay: a dark stone in a steel setting
  still.polished.push(plate(hole(BUSH, 0.5, 24), { holes: [hole(BUSH, 0.4, 20)], z0: -0.1, z1: Z_RING + 0.05, bevel: 0.04 }).edge);
  still.dark.push(flatDisc(0.42, 24, Z_RING, BUSH));
  still.polished.push(flatDisc(0.13, 12, Z_RING + 0.02, BUSH));
  for (const [at, r, z1, deg] of SCREWS) fix(at, r, z1, deg);
  for (const [at, r, z1] of PINS) pin(at, r, z1);
  // the copper-coloured part beside the screw in the rim's pocket, and the polished half-round in the keyless pocket
  {
    const at = [-11.38, 3.96], p = plate(hole(at, 0.33, 20), { z0: -0.1, z1: Z_RING - 0.03, bevel: 0.05 });
    still.copper.push(domed(p.top, at, 0.33, 0.3), p.edge);
    const half = plate(arcC(0.9, 90, 270, [-10.75, 1.55], 6), { z0: -0.1, z1: Z_RING - 0.04, bevel: 0.08 });
    still.polished.push(domed(half.top, [-10.75, 1.55], 0.9, 0.35), half.edge);
  }

  // ---- the dark under the gaps: the groove, the cut beside the cock, the pockets, the counterbores
  still.shadow.push(
    sector(BRIDGE_R - 0.1, GROOVE_R + 0.1, 24.5, LUGS[0] + 0.2, Z_PLATE + 0.02),
    sector(BRIDGE_R - 0.1, GROOVE_R + 0.1, LUGS[1] - 0.2, 332.6, Z_PLATE + 0.02),
    flat(ribbon([[3.62, 4.3], [4.16, 4.48], [5.98, 4.75], [8.5, 4.7], [9.2, 4.66]], 0.3), Z_PLATE + 0.025),
    flatDisc(0.9, 28, Z_PLATE + 0.03, BUSH),
    flat(roundPoly([[-11.74, 0.03], [-8.93, 0.03], [-8.93, 1.75], [-11.74, 1.75]], 0.3, 4), Z_PLATE + 0.035),
    flat(rimPocket(), Z_PLATE + 0.03),
    ...BORES.map(([at, r]) => flatDisc(r + 0.02, 28, Z_PLATE + 0.03, at)),
    flatDisc(1.13, 36, Z_PLATE + 0.02, W),
    sector(2.46, 3.3, 0, 360, Z_PLATE + 0.02, W, 6),   // under the winding wheel's teeth
  );

  // ---- the regulator and the shock setting, over the balance
  {
    const rel = pts => shift(pts, B), z0 = 0.2, top = Z_FACE + 0.1;
    // the ring, split at the left; its face is a little crowned, so it carries more than one tone
    const ring = plate([...arcC(1.75, 276, 624, B, 6), ...arcC(1.29, 624, 276, B, 6)], { z0, z1: top, bevel: 0.04 });
    domed(ring.top, B, 1.75, 0.22);
    put(ring, 'steel');
    // two bars up to the stud holder, and the holder with its polished dimple
    for (const bar of [[[-2.3, 1.63], [-1.35, 1.16]], [[-2.5, 1.08], [-1.6, 0.63]]]) put(plate(ribbon(rel(bar), 0.24), { z0, z1: top - 0.02, bevel: 0.03 }), 'steel');
    const stud = add(B, [-2.51, 1.47]);
    put(plate(block(stud, 0.9, 0.9, -25, 0.2), { z0, z1: top, bevel: 0.05 }), 'steel');
    pin(add(stud, [-0.08, 0.05]), 0.2, top + 0.03);
    // the frame at the lower left and the gold block it carries
    put(plate(roundPoly(rel([[-1.4, -1.17], [-3.05, -1.52], [-3.2, -1.77], [-2.8, -2.47], [-2.5, -2.6], [-1.65, -1.97], [-1.3, -1.52]]), 0.14, 4), { z0, z1: top - 0.02, bevel: 0.03 }), 'steel');
    const gb = add(B, [-2.29, -1.70]);
    put(plate(block(gb, 1.05, 0.66, -10, 0.16), { z0, z1: top + 0.04, bevel: 0.04 }), 'gold');
    still.shadow.push(flatDisc(0.09, 12, top + 0.06, add(gb, [0.02, 0.02])));
    // the arm to the right: two prongs braced like a truss, ending either side of a screw
    const bars = [
      [[[1.5, 0.5], [3.0, 0.58], [4.4, 0.55], [4.95, 0.25]], [0.6, 0.36, 0.34, 0.3]],
      [[[1.5, -0.45], [3.2, -0.85], [4.5, -1.25]], [0.6, 0.36, 0.34]],
      [[[2.9, 0.45], [3.75, -0.95]], 0.2],
      [[[2.75, -0.7], [3.95, 0.0]], 0.2],
    ];
    bars.forEach(([pts, w], i) => put(plate(ribbon(rel(pts), w), { z0: 0.26, z1: top - (i < 2 ? 0.02 : 0.045), bevel: 0.03 }), 'steel'));
    // the shock setting: a gold chaton, its three-lobed spring and the ruby cap jewel
    put(plate(hole(B, 1.29, 48), { holes: [hole(B, 0.72, 32)], z0, z1: top + 0.02, bevel: 0.06 }), 'gold');
    still.giltDeep.push(flatDisc(0.74, 32, top - 0.04, B));
    const lobes = [], LOBE = 0.6;   // which way the first lobe points, radians (as pictured)
    for (let i = 0; i < 72; i++) { const a = TAU * i / 72, r = 0.56 + 0.17 * Math.cos(3 * (a - LOBE)); lobes.push(add(B, [r * Math.cos(a), r * Math.sin(a)])); }
    put(plate(lobes, {
      holes: [hole(B, 0.36, 20), ...[0, 1, 2].map(k => hole(add(B, [0.56 * Math.cos(LOBE + k * TAU / 3), 0.56 * Math.sin(LOBE + k * TAU / 3)]), 0.09, 10))],
      z0: top - 0.1, z1: top + 0.03, bevel: 0.03, holeBevel: 0.015,
    }), 'gold');
    const j = jewel(B, 0.36, top + 0.05);
    still.ruby.push(j.stone);
    still.polished.push(j.pivot);
  }

  // ---- the middle of the rotor's bearing, which its three screws hold to the plate (the plate's three holes are in
  // the teardown photographs, where Farer's picture has the screws): it stays while the rotor turns round it
  {
    const inner = plate(ringPts(2.78, 64), { holes: [ringPts(CORE_R + 0.16, 64)], z0: ROTOR_Z0, z1: ROTOR_Z1 + 0.05, bevel: 0.03 });
    const core = plate(ringPts(CORE_R, 64), {
      holes: [0, 1, 2].map(k => hole(polar(ROTOR_SCREW_R, ROTOR_SCREW_DEG + 120 * k), ROTOR_SCREW_HEAD + 0.06, 24)), z0: ROTOR_Z0, z1: ROTOR_Z1 + 0.06, bevel: 0.05, holeBevel: 0.03,
    });
    still.grainy.push(inner.top, core.top);
    still.polished.push(inner.edge, core.edge);
    still.shadow.push(flatDisc(RACE_R, 64, ROTOR_Z0 + 0.06));
    for (let k = 0; k < BALLS; k++) {
      const at = polar(BALL_R, BALL_DEG + 360 * k / BALLS), ball = new THREE.SphereGeometry(0.075, 10, 8);
      ball.translate(at[0], at[1], ROTOR_Z1 - 0.03);
      still.polished.push(ball);
    }
    [0, 1, 2].forEach(k => fix(polar(ROTOR_SCREW_R, ROTOR_SCREW_DEG + 120 * k), ROTOR_SCREW_HEAD, Z_TOP, ROTOR_SLOTS[k], ROTOR_Z0));
  }

  // ---- the still meshes
  const fixed = new THREE.Group();
  fixed.name = 'plates and bridges';
  for (const [key, list] of Object.entries(still)) if (list.length) fixed.add(mesh(join(list), mats[key], `movement-${key}`));
  turned.add(fixed);

  // ---- the balance and its spring
  const balance = new THREE.Group();
  balance.name = 'balance';
  balance.position.set(B[0], B[1], 0);
  {
    const phase = 138 * DEG;      // the arms lie at clock -48 and 132 degrees in the picture
    const rim = plate(ringPts(4.1, 96), { holes: crossings(0.6, 3.67, 2, 0.55, { phase, steps: 44 }), z0: -0.28, z1: -0.08, bevel: 0.04 });
    balance.add(mesh(rim.top, gilt, 'balance wheel'), mesh(rim.edge, gold, 'balance-edges'));
  }
  const spring = hairspring({ r0: 0.5, r1: 2.3, turns: 12, width: 0.045, height: 0.1, z: 0, segs: 40 });
  spring.position.set(B[0], B[1], 0);
  turned.add(balance, spring);

  // ---- the winding wheel in its opening, and the pinion in its middle
  const winder = new THREE.Group(), pinion = new THREE.Group();
  winder.name = 'winding wheel'; pinion.name = 'winding pinion';
  winder.position.set(W[0], W[1], 0); pinion.position.set(W[0], W[1], 0);
  {
    const teeth = plate(gearOutline(2.9, 64, 0.42), { holes: [ringPts(2.2, 48)], z0: 0.08, z1: 0.2, bevel: 0 });
    const body = plate(ringPts(2.46, 72), {
      holes: [...crossings(1.55, 2.0, 5, 0.42, { phase: 53 * DEG, steps: 12 }), ringPts(1.13, 40)], z0: 0.08, z1: 0.26, bevel: 0.035,
    });
    winder.add(mesh(join([teeth.top, body.top]), wheelGrain, 'winding wheel'), mesh(join([teeth.edge, body.edge]), F.polished, 'winding wheel-edges'));
    const pin9 = plate(gearOutline(0.9, 18, 0.18), { holes: [0, 1, 2].map(k => hole(polar(0.42, 60 + 120 * k), 0.1, 10)), z0: 0.02, z1: 0.22, bevel: 0 });
    const arbor = plate(ringPts(0.2, 16), { z0: 0.02, z1: 0.25, bevel: 0.03 });
    pinion.add(mesh(pin9.top, wheelGrain, 'winding pinion'), mesh(join([pin9.edge, domed(arbor.top, [0, 0], 0.2, 0.3), arbor.edge]), F.polished, 'winding pinion-edges'));
  }
  turned.add(winder, pinion);

  // ---- the rotor
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  {
    const body = plate(rotorOutline(), { holes: [ringPts(RACE_R - 0.05, 72)], z0: ROTOR_Z0, z1: ROTOR_Z1, bevel: 0.05 });
    const boss = plate(ringPts(BOSS_R, 96), { holes: [ringPts(RACE_R, 72)], z0: ROTOR_Z0, z1: ROTOR_Z1 + 0.04, bevel: 0.05 });
    // the heavy rim: it slopes away from the plate to a thin edge, and hangs below the plate behind it
    const rim = swept([
      [ROTOR_FLAT - 0.06, WEIGHT_Z0], [ROTOR_R, WEIGHT_Z0], [ROTOR_R, ROTOR_Z1 - 0.18], [ROTOR_R - 0.06, ROTOR_Z1 - 0.14], [ROTOR_FLAT - 0.06, ROTOR_Z1 - 0.04],
    ], Math.PI, TAU, 120, k => k === 3);
    rotor.add(mesh(join([body.top, boss.top]), sunray, 'rotor'), mesh(rim.named, sunrayRim, 'rotor-rim'));
    const polished = [body.edge, boss.edge, rim.rest];
    // the frosted patches
    const patches = [];
    for (let k = 0; k < PATCHES; k++) {
      const c = 180 + (k - (PATCHES - 1) / 2) * PATCH_PITCH;
      patches.push(sector(PATCH_R0, PATCH_R1, c - PATCH_WIDE / 2, c + PATCH_WIDE / 2, ROTOR_Z1 + 0.02, [0, 0], 2.6));
    }
    rotor.add(mesh(join(patches), frostPatch, 'rotor-patches'));
    // the bearing's outer race, toothed inside, which turns with the rotor
    const outer = plate(ringPts(RACE_R + 0.02, 72), { holes: [gearOutline(2.94, 40, 0.16)], z0: ROTOR_Z0, z1: ROTOR_Z1 + 0.02, bevel: 0.03, holeBevel: 0 });
    polished.push(outer.edge);
    rotor.add(mesh(outer.top, steelGrain, 'rotor bearing'), mesh(join(polished), F.polished, 'rotor-polished'));
  }
  turned.add(rotor);

  // ---- the checks
  group.updateWorldMatrix(true, true);
  const size = measure(group, group);
  // in the group's own frame the glass is toward -z: `low` is the face nearest it
  if (size.reach > D.movementR + 1e-4) warn(`reaches ${size.reach.toFixed(3)} mm from the axis, outside movementR ${D.movementR}`);
  if (size.low < D.rotorZ - 1e-4) warn(`comes down to z ${size.low.toFixed(3)}, lower than rotorZ ${D.rotorZ}`);
  // the rotor goes all the way round: nothing it passes over may stand as high as its underside
  const REST = BACK_TURN * DEG;   // where it hangs, in the movement's frame, when 12 o'clock is up
  rotor.rotation.z = REST;
  const gap = clearance([fixed, balance, spring, winder, pinion], turned);
  if (gap.plateZ > ROTOR_Z0 - 0.02) warn(`something under the rotor stands ${gap.plateZ.toFixed(3)} high, and its plate passes at ${ROTOR_Z0.toFixed(3)}`);
  if (gap.rimZ > WEIGHT_Z0 - 0.01) warn(`something under the rotor's rim stands ${gap.rimZ.toFixed(3)} high, and the rim passes at ${WEIGHT_Z0.toFixed(3)}`);
  report.movement = {
    triangles: Math.round(size.triangles), reach: +size.reach.toFixed(3), lowestZ: +size.low.toFixed(3), highestZ: +size.high.toFixed(3),
    bridgeZ: -Z_FACE, rotorR: ROTOR_R, balance: B, backTurn: BACK_TURN, underRotor: +gap.plateZ.toFixed(3), underRim: +gap.rimZ.toFixed(3), spin: SPIN,
  };

  // ---- the motion
  // At rest the heavy half hangs toward 6 o'clock in a back view with 12 up, the print reading upright as in Farer's
  // picture: that is the pose when the time is frozen, and where the swing settles in that view.
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: REST, pull: 30, drag: 1.6 });
  const tick = (date, dt, camera) => {
    // the escapement keeps the clock's time; with the time frozen the balance stands as the picture has it
    const swing = frozen ? 0 : AMPLITUDE * beat(date, 4).swing;
    balance.rotation.z = swing;
    spring.userData.wind(swing);
    // the rotor hangs toward whatever is down on the screen, and turns the winding wheel as it goes
    const a = hang.step(dt, camera, turned, frozen);
    rotor.rotation.z = a;
    winder.rotation.z = -1.4 * (a - REST);
    pinion.rotation.z = 4.5 * (a - REST);
  };
  /** Push the rotor (radians a second; about 15 to 22 takes it once round, 24 to 30 twice), to see what it covers. */
  const spin = (v = SPIN) => { if (!frozen) hang.kick(v); };

  const moving = { balance, hairspring: spring, rotor, winder, pinion };
  return { group, tick, spin, moving };
}
