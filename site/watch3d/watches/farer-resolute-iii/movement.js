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
// Heights: the maker's own drawings of the calibre and of its rotor give the rotor's section, the whole height (4.45)
// and the air under the glass. The levels under the rotor follow from what it must clear and from the teardown's
// slanted photographs, and are marked as estimates. research/watch3d/farer-resolute-iii.md has them in a table.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, roundPoly, insetPoly, polyArea, merge, rng } from '../../kit/geo.js';
import { arcLetters, polar } from '../../kit/type.js';
import { makeFinishes, plate, crossings, jewel, screw, domed, hairspring, beat, rotorSwing, ringPts, gearOutline } from '../../kit/finishes.js';
import { movementShade } from '../../kit/movement-shade.js';
import { D } from './dims.js';
import { COL } from './finish.js';

// Farer's picture shows the back with the crown on the RIGHT and its lettering unmirrored: it was taken with
// 6 o'clock at the top. This turns the movement about its axis (degrees) to stand true to the crown, so that in a
// back view with 12 o'clock up the balance is in the lower half. The rotor does not turn with it: it hangs.
const BACK_TURN = 180;

// Heights, toward the glass (the world's z is the negative of these). TOP is the rotor's flat face; `under` is how far
// something lies below it.
const TOP = -D.rotorZ, under = h => TOP - h;
const Z_FACE = -D.movementZ;      // the striped bridges' face: 0.64 under (estimate: the hub is 0.58 thick and passes over it)
const Z_RING = -D.ringZ;          // the frosted ring outside them: 1.70 under, 0.12 below the rotor's heavy rim (estimate from it)
const Z_PLATE = under(1.98);      // the main plate, seen beside the balance (estimate: the cock's foot is about 0.3 thick)
const Z_BARREL = under(2.05);     // the barrel's lid, a step below the ring (estimate)
const Z_FLOOR = under(2.95);      // the floor of the balance's well and of the barrel's pit (estimate)
const Z_BODY = under(D.movementH);   // the dial's seat: 4.45 under (maker)
const Z_CLAMP = under(1.95);      // the heads of the two casing screws, down in their bays (maker's casing sheet: seat, clamp and head)
const Z_RIM = under(1.80);        // the balance wheel's face (estimate)
const Z_HOLLOW = under(0.92);     // the hollow milled in the balance cock for the regulator (estimate)
// the rotor's section, all of it from the maker's drawing of the oscillating weight
const PLATE_T = 0.48, HUB_T = 0.58, RIM_T = 1.58, RIM_DROP = 0.905;
const ROTOR_Z1 = TOP - 0.012;     // its face, the frosted patches standing a hair over it

const EDGE = D.movementR - 0.01;  // the plate's edge, just inside the wall back.js builds

// the bridges
const BRIDGE_R = 9.7, GROOVE_R = 10.05;   // the striped bridges' edge at their face, and at the ring: a wide polished bevel, then a wall
const BEVEL = 0.3;                // that bevel (estimate from the teardown photographs)
const STRIPE = 1.97, STRIPE_DEG = -47, STRIPE_AT = [-0.636, -0.593];   // Geneva stripes as measured
const B = [0.3, 7.22];            // the balance staff
const WELL_R = 4.5;               // the well the balance swings in
const W = [-5.46, 1.83];          // the big winding wheel
const BUSH = [9.42, 1.35];        // a dark bush in a round bay of the frosted ring
const CUT = 0.15;                 // the gap between the balance cock and the bridge beside it
// slotted screws: centre, head radius, height of the head's top, slot angle from +X
const SCREWS = [
  [[-8.31, 7.63], 0.66, Z_RING - 0.02, -55],
  [[8.27, 6.30], 0.75, Z_RING - 0.01, 17.5],
  [[11.12, 3.36], 0.72, Z_CLAMP, -37],
  [[11.25, 0.89], 0.75, Z_RING - 0.02, 70.5],
  [[-10.85, 4.7], 0.55, Z_CLAMP - 0.05, 75],
  [[4.88, 6.88], 0.51, Z_FACE - 0.02, -3],
  [[-5.37, 3.62], 0.5, under(1.02), 62],     // under the winding wheel, seen through its openings
  // the three on the half Farer's picture hides: where, from the teardown photographs; how their slots lie, a guess
  [polar(11.3, 127), 0.7, Z_RING - 0.02, 40],
  [polar(11.3, 206.5), 0.7, Z_RING - 0.02, -20],
  [polar(11.3, 254), 0.7, Z_RING - 0.02, 65],
];
// the counterbores five of them sit in
const BORES = [[[-8.31, 7.63], 0.85], [[11.25, 0.89], 0.87], ...[127, 206.5, 254].map(c => [polar(11.3, c), 0.85])];
const PINS = [[[6.1, 2.53], 0.2, Z_FACE - 0.04], [[10.37, 5.2], 0.3, Z_RING + 0.02], [[6.26, 9.65], 0.3, Z_RING + 0.02], [[-2.07, 11.66], 0.25, Z_PLATE + 0.04], [[-11.42, 2.77], 0.38, Z_RING + 0.02]];

// ---- the half Farer's picture hides under the rotor. The jewels, gilt wheels, studs and bushes are measured on an owner's photograph of
// that half, laid on Farer's straight picture by five points known on both (good to about 0.1 mm); what the photograph hides too, and the
// barrel and the rim, are from the teardown photographs, good to about half a millimetre (angles are clock angles, from the top of Farer's picture round to the right)
const BARREL = [1.5, -6.0], BARREL_R = 5.9;   // the mainspring barrel, under the plate; its arbor's jewel is the big one
const CHORD = [145, 191];         // between these the plate's edge runs straight, and the barrel shows beyond it
const LUGS = [143.5, 192.5];      // where the frosted rim stops either side of the barrel
const BAYS = [104, 242];          // round bays let into the rim, each over a threaded hole in the plate below
const RUBIES = [[[1.3, -5.9], 0.73], [[-5.55, -3.76], 0.48], [[-7.08, -2.15], 0.48], [[-7.19, -0.45], 0.46]];   // centre, radius
const GOLDS = [[[3.33, -5.88], 0.6, 80], [[-3.83, -4.18], 0.48, 20], [[-5.59, -2.0], 0.72, 50]];   // gilt wheels down round openings: centre, radius, which way the wheel lies
const SINKS = [[6.93, -3.19], [3.1, -2.2], [3.8, -0.4], [-2.34, -7.18], [-2.65, -2.65]];   // countersunk holes, steel at the bottom
const BUSHES = [[5.05, -4.89], [6.25, -0.35], [-1.91, -4.66]];   // steel bushes round a polished pin
const STUDS = [[-3.62, -6.39], [-3.84, -1.72]];                   // bright pin ends
const OBLONG = { at: [4.85, -2.29], deg: 149 };                // an oblong hole with a pin at its inner end
const TRAIN = [[3.8, -7.8], 1.2];                            // a gilt wheel whose teeth show under the plate's straight edge

// the rotor
const ROTOR_R = 12.7;             // its rim (maker; on Farer's straight picture it runs out of sight under the back's ring)
const ROTOR_FLAT = ROTOR_R - RIM_DROP / Math.tan(20 * DEG);   // 10.21: the flat plate ends and the rim slopes away at 20 degrees
const RIM_IN = 10.325, STEP_IN = RIM_IN - 0.45;   // the heavy rim's inner wall, and where the plate's underside turns down to it
const HUB_R = 3.97, FILLET_X = 7.1;   // the round middle, and where its hollow shoulders run out into the straight edge
const BOSS_R = 3.4;               // the seat let into the hub, which the bearing is pressed into
const RACE_R = 3.05, CORE_R = 2.31, BALL_R = 2.39;   // the bearing: outer race, the turned middle, the balls' circle
const BALLS = 7, BALL_DEG = -26;
// the bearing's seat in the bridge, seen with the rotor off (teardown photographs, scaled by its three screw holes; how deep: estimate)
const SEAT_R = 1.58, SEAT_TURN = 2.1, SEAT_OUT = 3.3, Z_SEAT = under(0.76);
const SEAT_RUBIES = [[[-2.05, 1.95], 0.34], [[-2.78, -0.93], 0.3]];   // the two jewels in its frosted ring, beside the winding wheel (from two of those photographs, which agree to 0.1)
const ROTOR_SCREW_R = 0.935, ROTOR_SCREW_HEAD = 0.61, ROTOR_SCREW_DEG = 3.5, ROTOR_SLOTS = [76.6, 111, 13.5];
const PATCHES = 7, PATCH_PITCH = 25.25, PATCH_WIDE = 20.5, PATCH_R0 = 8.0, PATCH_R1 = 9.3;   // frosted patches
const ROTOR_HALF = 12.9;          // half-extent of the rotor's painted canvas, mm
// the print: wording as in the pictures, each line's middle radius, capital height and length along its circle
const NAME = { text: 'FARER', r: 5.6, cap: 1.47, fit: 13.07, weight: 300 };
const RIM = { text: '24 TWENTY-FOUR JEWELS SWISS MADE', r: 11.42, cap: 0.77, fit: 31.85, weight: 500 };

const GILT = 0xecbd62;            // the balance and the shock setting: a clear yellow gold in the picture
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

/**
 * The walls round a plate that is wider at its foot. levels: [out along a wide edge, out along any other, height], from
 * the face down; wide(a, b) tells the plate's wide edges. Corners stay closed, whichever edges meet there.
 */
function skirt(outline, wide, levels) {
  let area = 0;
  for (let i = 0; i < outline.length; i++) { const a = outline[i], b = outline[(i + 1) % outline.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const L = area < 0 ? outline.slice().reverse() : outline, n = L.length, P = [], N = [], U = [];
  const edge = L.map((a, i) => { const b = L[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], w: wide(a, b) ? 0 : 1 }; });
  const at = (i, lv) => {
    const e = edge[(i + n - 1) % n], f = edge[i % n], p = L[i % n], a = lv[e.w], b = lv[f.w], det = e.n[0] * f.n[1] - e.n[1] * f.n[0];
    if (Math.abs(det) < 0.2) { const m = (a + b) / 2 / Math.max(0.5, 1 + e.n[0] * f.n[0] + e.n[1] * f.n[1]) * 1; return [p[0] + (e.n[0] + f.n[0]) * m, p[1] + (e.n[1] + f.n[1]) * m, lv[2]]; }
    return [p[0] + (a * f.n[1] - b * e.n[1]) / det, p[1] + (b * e.n[0] - a * f.n[0]) / det, lv[2]];
  };
  const lean = (e, o, c, s) => { const d = e.n[0] * o.n[0] + e.n[1] * o.n[1]; let v = e.n; if (d > 0.8) { const l = Math.hypot(e.n[0] + o.n[0], e.n[1] + o.n[1]); v = [(e.n[0] + o.n[0]) / l, (e.n[1] + o.n[1]) / l]; } return [v[0] * c, v[1] * c, s]; };
  for (let k = 0; k + 1 < levels.length; k++) {
    for (let i = 0; i < n; i++) {
      const e = edge[i], out = levels[k + 1][e.w] - levels[k][e.w], down = levels[k][2] - levels[k + 1][2], l = Math.hypot(out, down) || 1;
      const n0 = lean(e, edge[(i + n - 1) % n], down / l, out / l), n1 = lean(e, edge[(i + 1) % n], down / l, out / l);
      const A = at(i, levels[k]), B2 = at(i + 1, levels[k]), C = at(i + 1, levels[k + 1]), E = at(i, levels[k + 1]);
      for (const [v, nn] of [[A, n0], [E, n0], [C, n1], [A, n0], [C, n1], [B2, n1]]) { P.push(...v); N.push(...nn); U.push(v[0], v[1]); }
    }
  }
  return geo(P, N, U);
}
/** The bridges' wide edges: the ones that run along their circle, and the long straight one over the barrel. */
const along = (a, b) => {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = Math.hypot(...m), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return Math.abs((b[0] - a[0]) * m[0] + (b[1] - a[1]) * m[1]) / (r * l) < 0.35 && (l > 3 || r > BRIDGE_R - 0.38);
};
/** A flat face turned over, as the underside of a plate `t` thick. */
const beneath = (g, t) => {
  const p = g.attributes.position, P = [], N = [], U = [];
  for (let i = 0; i < p.count; i += 3) for (const k of [i, i + 2, i + 1]) { P.push(p.getX(k), p.getY(k), p.getZ(k) - t); N.push(0, 0, -1); U.push(p.getX(k), p.getY(k)); }
  return geo(P, N, U);
};

/** A flat face at height z filling an outline, with UVs in millimetres. */
const flat = (outline, z) => plate(outline, { z0: z - 0.02, z1: z, bevel: 0 }).top;

/** A flat disc facing up at height z, with UVs in millimetres. */
const flatDisc = (r, n, z, at = [0, 0]) => flat(ringPts(r, n, at[0], at[1]), z);

/** A flat piece of a ring about `at`, between two radii and two clock angles, facing up at height z. */
function sector(r0, r1, c0, c1, z, at = [0, 0], step = 3) {
  return flat([...arcC(r1, c0, c1, at, step), ...arcC(r0, c1, c0, at, step)], z);
}

/** An outline with another taken out of it, where the two cross at just two places (a notch in its edge). */
function notch(poly, cut) {
  const turn = l => { let a = 0; l.forEach((p, k) => { const q = l[(k + 1) % l.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a < 0 ? l.slice().reverse() : l; };
  const P = turn(poly), C = turn(cut), hits = [];
  P.forEach((a, i) => { const b = P[(i + 1) % P.length]; C.forEach((c, k) => {
    const d = C[(k + 1) % C.length], ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], det = ux * vy - uy * vx; if (Math.abs(det) < 1e-12) return;
    const t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / det, w = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / det;
    if (t >= 0 && t < 1 && w >= 0 && w < 1) hits.push({ i, k, at: [a[0] + t * ux, a[1] + t * uy], into: ux * vy - uy * vx < 0 });
  }); });
  if (hits.length !== 2 || hits[0].into === hits[1].into) return null;
  const go = hits.find(h => h.into), back = hits.find(h => !h.into), out = [back.at];
  for (let i = (back.i + 1) % P.length; ; i = (i + 1) % P.length) { out.push(P[i]); if (i === go.i) break; }
  out.push(go.at);
  for (let k = go.k; k !== back.k; k = (k + C.length - 1) % C.length) out.push(C[k]);
  return tidy(out, 0.005);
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
    // round the balance's middle, and out along the hollow the regulator's arm lies in
    ...arcC(2.4, 150.5, 113, B, 5),
    ...shift([[3.2, -1.14], [4.5, -1.54], [5.02, -1.3], [5.26, -0.7], [5.3, 0.0], [5.2, 0.46], [4.75, 0.76], [3.6, 0.86]], B),
    ...arcC(2.4, 69, 46, B, 5),
  ]);
}

/** The pocket the winding wheel turns in: round, and let out at the top (teardown photographs: with the rotor off the whole wheel is seen). */
function wheelOpening() {
  const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const pts = [];
  for (let i = 0; i < 120; i++) {
    const c = -180 + 3 * i;
    pts.push(add(W, polar(3.05 + 0.2 * step(-17, -8, c) * (1 - step(21, 30, c)), c)));
  }
  return tidy(pts);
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
function lobedPlate(less = 0) {
  const p = tidy([
    ...eased([[12.36, 2.46], [11.5, 2.38], [10.9, 2.3], [10.45, 2.42], [10.07, 2.8], [9.98, 3.4], [10.05, 4.2], [10.47, 4.43], [11.6, 4.78]], 2),
    ...arcC(12.6, 67.6, 78.75).slice(1),
  ]);
  if (polyArea(p) < 0) p.reverse();
  return less ? insetPoly(p, less) : p;
}

/** The bay in the ring that the casing clamp lies in, a little inside the ring's edge so that the ring stays one piece. */
const inside = (pts, by) => tidy(pts.map(p => { const k = Math.min(1, (EDGE - by) / Math.hypot(p[0], p[1])); return [p[0] * k, p[1] * k]; }));
const clampBay = () => inside(lobedPlate(), 0.12);

/** The rotor's plate: the lower half of a disc out to r, and the round hub it hangs from, with a hollow shoulder either side (maker's drawing). */
function rotorOutline(r) {
  const out = [], f = (FILLET_X * FILLET_X - HUB_R * HUB_R) / (2 * HUB_R);   // the shoulders' radius: they touch the hub and the straight edge
  const a = Math.atan2(f, FILLET_X);                                       // where they touch the hub
  for (let i = 0; i <= 120; i++) { const t = Math.PI + Math.PI * i / 120; out.push([r * Math.cos(t), r * Math.sin(t)]); }
  for (let i = 0; i < 12; i++) { const t = -Math.PI / 2 - (Math.PI / 2 - a) * i / 12; out.push([FILLET_X + f * Math.cos(t), f + f * Math.sin(t)]); }
  for (let i = 0; i <= 32; i++) { const t = a + (Math.PI - 2 * a) * i / 32; out.push([HUB_R * Math.cos(t), HUB_R * Math.sin(t)]); }
  for (let i = 11; i >= 0; i--) { const t = -Math.PI / 2 + (Math.PI / 2 - a) * i / 12; out.push([-FILLET_X + f * Math.cos(t), f + f * Math.sin(t)]); }
  return tidy(out, 0.005);
}
/** How far under the rotor's face its underside is at radius r. */
const rotorUnder = r => (r < 3.6 ? HUB_T : r < STEP_IN ? PLATE_T : r < RIM_IN ? PLATE_T + r - STEP_IN : RIM_T);

// ------------------------------------------------------------------------------------------- the painting

/** The rotor's print: the name on its arc and the line round the rim, tops toward the bearing. */
function printRotor(x, ink) {
  x.fillStyle = ink;
  for (const t of [NAME, RIM]) arcLetters(x, t.text, t.r, 180, t.cap, { inward: true, fit: t.fit, weight: t.weight });
}

/** The rotor's print in copper. The heavy rim is the same metal, brushed the same way: only its slope makes it lighter or darker. */
function paintRotor(x) {
  // the letters are cut in and filled: a dark line where the metal stops
  x.save(); x.lineJoin = 'round'; x.lineWidth = 0.07; x.strokeStyle = '#4a3a30';
  const fill = x.fillText; x.fillText = (...a) => x.strokeText(...a);
  printRotor(x, '#4a3a30');
  x.fillText = fill; x.restore();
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

/** The least air between the rotor's underside and whatever it passes over, all the way round, and the radius it is at. In `frame`. */
function clearance(parts, frame) {
  const v = new THREE.Vector3(), inv = new THREE.Matrix4().copy(frame.matrixWorld).invert(), least = { air: Infinity, r: 0, part: '' };
  for (const part of parts) part.traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
      const r = Math.hypot(v.x, v.y);
      if (r < BOSS_R || r > ROTOR_R) continue;                    // the bearing's middle stands inside the rotor
      const air = TOP - rotorUnder(r) - v.z;
      if (air < least.air) Object.assign(least, { air, r, part: o.name });
    }
  });
  return least;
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
  // Geneva stripes: hollow bands, each running from light to dark across, their coarse grain cut nearly straight across them (owners'
  // photographs of the G101; Farer's own picture is lit flat and shows even bands)
  const stripes = F.stripes({ width: STRIPE, angle: STRIPE_DEG * DEG, centre: STRIPE_AT, dish: 0.2, arc: 8, color: 0xdcdbda, roughness: 0.32, relief: 0.03, tone: 0.1 });
  const frostRing = frosted(0xc2c3c5, 0.55, 0.16);   // the ring outside the groove
  const frostPlate = frosted(0xb4b5b7, 0.58, 0.16);  // the lower plate: the same metal, further from the light
  const frostFloor = frosted(0xa9abae, 0.5, 0.1);    // the floor of the balance's well, paler
  const frostPatch = frosted(0xb0b3b9, 0.6, 0.45);   // the patches on the rotor, no lighter than the brushed metal round them
  const matt = frosted(0x8b8985, 0.58, 0.1);         // the disc in the bearing's middle
  const shaded = frosted(0x3a3835, 0.7, 0.1);         // the floor in the shade of the winding wheel's teeth
  const frostDrum = frosted(0x8e9094, 0.5, 0.08);    // the barrel's lid
  // screw heads: satin, not mirror-bright, so a head shows the even pale grey the picture has
  const screwSteel = new THREE.MeshPhysicalMaterial({ color: 0xdcdee2, metalness: 1, roughness: 0.3 });
  const steel = F.brushed({ angle: 20 * DEG, color: 0xe2e3e6, roughness: 0.22 });
  const giltDeep = new THREE.MeshPhysicalMaterial({ color: 0x9a7430, metalness: 1, roughness: 0.4 });   // the setting's sunk floor
  const steelGrain = F.grain({ color: 0xbfc1c5 });
  const wheelGrain = F.grain({ color: 0xb2b4b8, roughness: 0.34 });   // the winding wheels show darker than the bridges
  const gold = new THREE.MeshPhysicalMaterial({ color: GILT, metalness: 1, roughness: 0.2 });
  const gilt = F.grain({ color: 0xf0cd8c, roughness: 0.34 });   // the balance and the train: paler than the setting, in the pictures
  const copper = new THREE.MeshPhysicalMaterial({ color: COL.copper, metalness: 1, roughness: 0.32 });
  const ruby = F.ruby.clone();
  ruby.color.set(0xb01058); ruby.emissive.set(0x700838);   // the cap jewel shows pink in the picture
  const rubyDeep = F.ruby.clone();
  rubyDeep.color.set(0x8a2458); rubyDeep.emissive.set(0x2c0a1c);   // the plate's jewels: a duller purple-pink in the photographs
  // the rotor's map only colours it (the print): the sunray runs on across plate and rim
  const print = painted(paintRotor, ROTOR_HALF, aniso);
  const sunray = F.sunburst({ rays: 1100, color: 0xe6e7e9, roughness: 0.3, map: print, tint: true });
  const sunrayRim = F.sunburst({ rays: 1100, color: 0xe6e7e9, roughness: 0.38, map: print, tint: true });   // the heavy rim, a little duller
  // the print is ink, not metal: where it lies the rotor does not mirror the room, so it keeps its colour in any light
  const ink = painted(x => printRotor(x, '#000000'), ROTOR_HALF, aniso, false);
  sunray.metalnessMap = sunrayRim.metalnessMap = ink;

  // La Joux-Perret's mark cut in the main plate beside the balance, traced on Farer's straight picture (its letters stand with 12 o'clock up)
  const traced = (x, y) => [(980 - x / 8.727 - 1023) / 25.7, (1014 - 780 + y / 8.727) / 25.7];
  const engraved = [
    [[400, 480], [373, 350], [452, 402], [500, 302], [533, 440]],
    [[557, 291], [600, 268], [645, 247], [692, 236], [724, 250], [735, 283], [715, 314], [672, 330]],
    [[628, 264], [644, 318], [648, 350], [638, 382], [610, 402], [570, 410]],
  ].map((l, k) => (k ? eased(l, 1) : l).map(p => traced(...p)));

  // what goes in each of the still meshes
  const still = { stripes: [], frostRing: [], frostPlate: [], frostFloor: [], frostDrum: [], steel: [], grainy: [], wheel: [], screwHead: [], polished: [], gold: [], gilt: [], giltDeep: [], copper: [], ruby: [], rubyDeep: [], matt: [], shaded: [], shadow: [], dark: [] };
  const mats = { stripes, frostRing, frostPlate, frostFloor, frostDrum, steel, grainy: steelGrain, wheel: wheelGrain, screwHead: screwSteel, polished: F.polished, gold, gilt, giltDeep, copper, ruby, rubyDeep, matt, shaded, shadow: F.shadow, dark: M.dark };
  // a bridge's side: the bevel is polished, the wall down into the moat only turned, so it does not flash like a mirror
  const bridgeSide = (outline, foot, top = null) => {
    const levels = [[0, 0, Z_FACE], [0.03, 0.03, Z_FACE - 0.03], [BEVEL, 0.03, Z_FACE - BEVEL], [GROOVE_R - BRIDGE_R, 0.03, foot]];
    const sides = [skirt(outline, along, levels.slice(0, 3)), skirt(outline, along, levels.slice(2))];
    // where something is milled into the face at its edge, the side begins lower
    if (top) for (const g of sides) { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, Math.min(p.getZ(i), top([p.getX(i), p.getY(i)]))); }
    still.polished.push(sides[0]); still.frostDrum.push(sides[1]);
  };
  const put = (part, top) => { still[top].push(part.top); still.polished.push(part.edge); return part; };
  // a screw: its slot's floor is grey in the picture, not black
  const fix = (at, r, z1, deg, z0 = z1 - 0.3, into = still) => { const s = screw(at, r, z0, z1, deg, { slot: SLOT }); into.screwHead.push(s.head); into.frostPlate.push(s.slot); };
  const pin = (at, r, z1) => { const p = plate(hole(at, r, 22), { z0: z1 - 0.3, z1, bevel: 0.05 }); still.polished.push(domed(p.top, at, r, 0.3), p.edge); };

  // ---- the dark body, the lower plate and the floor of the well
  {
    const body = new THREE.CylinderGeometry(EDGE - 0.03, EDGE - 0.03, Z_FLOOR - 0.02 - Z_BODY, 96);
    body.rotateX(Math.PI / 2);
    body.translate(0, 0, (Z_FLOOR - 0.02 + Z_BODY) / 2);
    still.dark.push(body);
    put(plate(ringPts(EDGE, 180), { holes: [hole(B, WELL_R - 0.04, 72), hole(BARREL, BARREL_R + 0.15, 96), clampBay(), inside(rimPocket(), 0.3)], z0: Z_FLOOR, z1: Z_PLATE, bevel: 0.04 }), 'frostPlate');
    for (const line of engraved) { still.shadow.push(flat(ribbon(line, 0.1, 4), Z_PLATE + 0.004)); still.frostDrum.push(flat(ribbon(line, 0.055, 4), Z_PLATE + 0.008)); }
    still.shadow.push(flatDisc(0.06, 10, Z_PLATE + 0.006, [-5.35, 10.6]));
    still.frostFloor.push(flatDisc(WELL_R + 0.1, 64, Z_FLOOR + 0.001, B));
    // the pallets' bridge on the floor of the well, under the balance: a jewel in it and one of its two screws show past the balance's arms
    const C = add(B, [-0.55, -0.35]), step = [...arcC(3.35, 175, 395, C, 6), ...arcC(1.35, 395, 175, C, 10)];
    const at = [-1.03, 4.4], j = jewel(at, 0.36, under(2.43), { segs: 24 });
    put(plate(roundPoly(step, 0.3, 3), { holes: [hole(at, 0.37, 24)], z0: Z_FLOOR, z1: under(2.42), bevel: 0.05 }), 'frostPlate');
    fix([-2.2, 6.5], 0.5, under(2.38), 28);
    still.rubyDeep.push(j.stone); still.polished.push(j.pivot);
  }

  // ---- the barrel in the plate below: its lid and its teeth show beyond the striped plate's straight edge
  {
    const teeth = plate(shift(gearOutline(BARREL_R, 84, 0.3), BARREL), { holes: [hole(BARREL, BARREL_R - 0.6, 72)], z0: Z_FLOOR - 0.01, z1: Z_BARREL - 0.06, bevel: 0 });
    const drum = plate(hole(BARREL, BARREL_R - 0.5, 96), { z0: Z_FLOOR - 0.01, z1: Z_BARREL, bevel: 0.04 });
    const lid = plate(hole(BARREL, BARREL_R - 1.35, 96), { z0: Z_BARREL - 0.05, z1: Z_BARREL + 0.03, bevel: 0.03 });
    still.wheel.push(teeth.top);
    still.frostDrum.push(drum.top, lid.top);
    still.polished.push(teeth.edge, drum.edge, lid.edge);
    const train = plate(shift(gearOutline(TRAIN[1], 32, 0.2), TRAIN[0]), { z0: Z_BARREL + 0.1, z1: Z_BARREL + 0.22, bevel: 0 });
    still.gilt.push(train.top);
    still.gold.push(train.edge);
    // the threaded holes in the plate below, in the rim's bays
    for (const c of BAYS) still.shadow.push(flatDisc(0.4, 20, Z_PLATE + 0.02, polar(11.85, c)));
  }

  // ---- the striped plate and the balance cock
  {
    const openings = [
      ...RUBIES.slice(0, 3).map(([at, r]) => hole(at, r + 0.03, 28)), ...GOLDS.map(([at, r]) => hole(at, r, 28)), ...SINKS.map(at => hole(at, 0.34, 16)),
      ...BUSHES.map(at => hole(at, 0.47, 20)), ...STUDS.map(at => hole(at, 0.3, 16)), block(OBLONG.at, 1.0, 0.56, OBLONG.deg, 0.27),
    ];
    const outline = bridgeOutline(), foot = under(1.66), wheelHole = wheelOpening();
    // the last jewel lies low, in a round bay of its own that opens into the wheel's pocket, and the wheel's teeth pass over it (teardown and owners' photographs)
    const [low, lowR] = RUBIES[3], bay = hole(low, 0.72, 48), Z_BAY = under(1.2);
    // the rotor's seat is milled into the face, out to the balance's well, and runs together with the pocket of the winding wheel
    const edge = [[ringPts(SEAT_OUT, 120)], [wheelHole], [bay]].reduce((l, [cut]) => l && notch(l, cut), outline);
    const seat = [[hole(B, WELL_R, 120)], [wheelHole]].reduce((l, [cut]) => l && notch(l, cut), ringPts(SEAT_OUT + 0.02, 120));
    if (!edge || !seat) warn("the rotor's seat does not meet the bridge's edge as it should");
    const face = plate(edge || outline, { holes: [hole(PINS[0][0], 0.3, 20), ...openings], z0: Z_BAY, z1: Z_FACE, bevel: 0, holeBevel: 0.04 });
    put(face, 'stripes');
    bridgeSide(outline, foot, ([x, y]) => (Math.hypot(x, y) < SEAT_OUT + 0.06 ? Z_SEAT : Z_FACE));
    still.shadow.push(flatDisc(0.32, 20, under(1.0), PINS[0][0]));
    // the rotor's seat, seen when the rotor is off: a frosted ring milled into the stripes, a second turn in it, and the striped middle left
    // standing, with the holes of the bearing's three screws and the centre wheel's jewel
    {
      const at = [0, 1, 2].map(k => polar(ROTOR_SCREW_R, ROTOR_SCREW_DEG + 120 * k));
      put(plate(seat || ringPts(2.6, 72), { holes: [ringPts(SEAT_TURN, 72), ...SEAT_RUBIES.map(([at, r]) => hole(at, r + 0.03, 28))], z0: Z_SEAT - 0.3, z1: Z_SEAT, bevel: 0, holeBevel: 0.03 }), 'frostRing');
      for (const [at, r] of SEAT_RUBIES) { const j = jewel(at, r, Z_SEAT - 0.03, { segs: 24 }); still.rubyDeep.push(j.stone); still.polished.push(j.pivot); }
      put(plate(ringPts(SEAT_TURN + 0.02, 72), { z0: Z_SEAT - 0.3, z1: Z_SEAT - 0.05, bevel: 0 }), 'frostRing');
      put(plate(ringPts(SEAT_R, 64), { holes: [...at.map(p => hole(p, 0.36, 24)), hole([0, 0], 0.31, 24)], z0: Z_SEAT - 0.1, z1: Z_FACE, bevel: 0.03, holeBevel: 0.04 }), 'stripes');
      for (const p of at) still.shadow.push(flatDisc(0.38, 20, Z_SEAT - 0.04, p));
      const j = jewel([0, 0], 0.3, Z_FACE - 0.05, { segs: 24 });
      still.rubyDeep.push(j.stone); still.polished.push(j.pivot);
    }
    // the hollow the winding wheel turns in
    {
      const pocket = wheelHole.map(p => add(W, [(p[0] - W[0]) * 1.02, (p[1] - W[1]) * 1.02])), floor = notch(pocket, bay);
      if (!floor) warn("the low jewel's bay does not open into the winding wheel's pocket");
      put(plate(floor || pocket, { z0: Z_BAY, z1: under(1.12), bevel: 0 }), 'frostRing');
      // round the wheel's teeth the pocket lies in their shade, but for the jewel's bay
      const away = Math.asin(0.75 / 2.86), dir = Math.atan2(low[1] - W[1], low[0] - W[0]), turn = TAU - 2 * away, go = (r, n) => Array.from({ length: n + 1 }, (_, k) => { const a = dir + away + turn * k / n; return [W[0] + r * Math.cos(a), W[1] + r * Math.sin(a)]; });
      still.shaded.push(flat([...go(3.04, 96), ...go(2.5, 96).reverse()], under(1.105)));
      put(plate(hole(low, 0.74, 48), { holes: [hole(low, lowR + 0.03, 28)], z0: Z_BAY - 0.2, z1: Z_BAY, bevel: 0, holeBevel: 0.03 }), 'frostRing');
    }
    // jewels pressed into the plate, the barrel arbor's the biggest, with the arbor's end in it
    RUBIES.forEach(([at, r], k) => {
      const j = jewel(at, r, (k === 3 ? Z_BAY : Z_FACE) - 0.03, { segs: 24 });
      still.rubyDeep.push(j.stone);
      still.polished.push(j.pivot);
      if (!k) { const end = plate(hole(at, 0.33, 20), { z0: Z_FACE - 0.35, z1: Z_FACE - 0.07, bevel: 0.04 }); still.screwHead.push(domed(end.top, at, 0.33, 0.25)); still.polished.push(end.edge); }
    });
    // down three round openings the train's gilt wheels show, their teeth across the dark
    for (const [at, r, deg] of GOLDS) {
      const R = 2.1, o = add(at, [Math.cos(deg * DEG) * (R - 0.3 * r), Math.sin(deg * DEG) * (R - 0.3 * r)]);
      const g = plate(shift(gearOutline(R, 52, 0.17), o), { z0: under(1.2), z1: under(1.08), bevel: 0 });
      still.gilt.push(g.top); still.gold.push(g.edge);
      still.shadow.push(flatDisc(r + 0.05, 24, under(1.6), at));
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
    for (const at of STUDS) { pin(at, 0.25, Z_FACE + 0.02); still.shadow.push(flatDisc(0.32, 16, Z_FACE - 0.3, at)); }
    still.shadow.push(flat(block(OBLONG.at, 1.1, 0.66, OBLONG.deg, 0.3), Z_FACE - 0.45));
    pin(add(OBLONG.at, [0.22 * Math.cos(OBLONG.deg * DEG), 0.22 * Math.sin(OBLONG.deg * DEG)]), 0.2, Z_FACE - 0.05);
  }
  {
    const outline = cockOutline(), face = plate(outline, { z0: Z_FACE - 0.05, z1: Z_FACE, bevel: 0 });
    still.stripes.push(face.top);
    bridgeSide(outline, under(1.7));
  }
  // the hollow in the cock: its floor under the regulator's arm, and the round boss the regulator turns on, which reaches down to the spring
  still.frostFloor.push(flat(shift([[1.6, -1.2], [3.2, -1.24], [4.55, -1.64], [5.12, -1.35], [5.36, -0.7], [5.4, 0.0], [5.3, 0.52], [4.8, 0.86], [3.6, 0.96], [1.6, 0.96]], B), Z_HOLLOW));
  put(plate(hole(B, 2.05, 56), { z0: under(1.36), z1: Z_HOLLOW + 0.01, bevel: 0.04 }), 'frostPlate');

  // ---- the frosted ring and what stands on it
  for (const [outline, right] of [[rimRight(), true], [rimLeft(), false]]) {
    put(plate(outline, { holes: [...BORES.filter(([at]) => (at[0] > 0) === right).map(([at, r]) => hole(at, r, 32)), ...(right ? [clampBay()] : [])], z0: Z_PLATE - 0.03, z1: Z_RING, bevel: 0.05 }), 'frostRing');
  }
  // the bay in the bridge is as low as the ring, and the bush stands up in it
  put(plate(hole(BUSH, 0.9, 32), { z0: Z_PLATE - 0.03, z1: Z_RING - 0.004, bevel: 0.02 }), 'frostRing');
  // the seam between the cock's foot and the bridge runs on across the ring, to the bay of the casing screw
  still.shadow.push(flat(ribbon([[8.95, 4.76], [9.6, 4.62], [10.2, 4.4]], [0.1, 0.11, 0.14]), Z_RING + 0.006));
  // the casing clamp in the bay, a plate under its screw that reaches out into the case; the other screw, on the left, is there without one
  put(plate(lobedPlate(0.12), { z0: under(2.5), z1: Z_CLAMP - 0.1, bevel: 0.05 }), 'frostFloor');
  // the bush in its bay: a dark stone in a steel setting
  still.polished.push(plate(hole(BUSH, 0.5, 24), { holes: [hole(BUSH, 0.3, 20)], z0: Z_RING - 0.1, z1: Z_RING + 0.18, bevel: 0.05 }).edge);
  still.grainy.push(plate(hole(BUSH, 0.46, 24), { holes: [hole(BUSH, 0.3, 20)], z0: Z_RING, z1: Z_RING + 0.18, bevel: 0 }).top);
  still.dark.push(flatDisc(0.32, 20, Z_RING + 0.02, BUSH));
  still.polished.push(flatDisc(0.13, 12, Z_RING + 0.05, BUSH));
  for (const [at, r, z1, deg] of SCREWS) fix(at, r, z1, deg);
  PINS.forEach(([at, r, z1], k) => {
    if (!k) { pin(at, r, z1); return; }                          // the one in the bridge is a polished end, down its hole
    const p = plate(hole(at, r, 24), { z0: z1 - 0.06, z1, bevel: 0.04 });   // the others are turned flush, a dark line round each
    still.grainy.push(p.top); still.polished.push(p.edge); still.shadow.push(flatDisc(r + 0.045, 24, z1 - 0.014, at));
  });
  // the copper-coloured part beside the screw in the rim's pocket, and the floor of the keyless pocket
  {
    const at = [-11.38, 3.96], p = plate(hole(at, 0.33, 20), { z0: under(2.45), z1: Z_CLAMP - 0.05, bevel: 0.05 });
    still.copper.push(domed(p.top, at, 0.33, 0.3), p.edge);
    // its floor is pale and lit on the owners' photographs, with a pin in it, and dark only at the inner end, past a slanting edge
    still.frostFloor.push(flat([[-11.7, 0.07], [-9.72, 0.07], [-9.2, 1.71], [-11.7, 1.71]], Z_PLATE + 0.045));
    pin([-10.35, 1.25], 0.22, Z_PLATE + 0.12);
  }

  // ---- the dark under the gaps: the groove, the cut beside the cock, the pockets, the counterbores
  still.shadow.push(
    flat(ribbon([[3.3, 4.2], [4.16, 4.5], [5.98, 4.78], [8.75, 4.74]], 0.34), under(1.5)),
    flat(roundPoly([[-11.74, 0.03], [-8.93, 0.03], [-8.93, 1.75], [-11.74, 1.75]], 0.3, 4), Z_PLATE + 0.035),
    flat(inside(rimPocket(), 0.02), under(2.45)),
    flat(inside(lobedPlate(-0.05), 0.02), under(2.45)),
    ...BORES.map(([at, r]) => flatDisc(r + 0.02, 28, Z_PLATE + 0.03, at)),
    flatDisc(1.13, 36, under(1.1), W),
  );

  // ---- the regulator and the shock setting, over the balance
  {
    const rel = pts => shift(pts, B), z0 = Z_FACE - 0.24, top = Z_FACE, low = under(1.42);   // the stud and the pins hang down to the spring
    // the ring, split at the left; its face is a little crowned, so it carries more than one tone
    const ring = plate([...arcC(1.75, 276, 624, B, 6), ...arcC(1.29, 624, 276, B, 6)], { z0, z1: top, bevel: 0.04 });
    domed(ring.top, B, 1.75, 0.22);
    put(ring, 'steel');
    // two bars up to the stud holder, and the holder with its polished dimple
    for (const bar of [[[-2.3, 1.63], [-1.35, 1.16]], [[-2.5, 1.08], [-1.6, 0.63]]]) put(plate(ribbon(rel(bar), 0.24), { z0, z1: top - 0.02, bevel: 0.03 }), 'steel');
    const stud = add(B, [-2.51, 1.47]);
    put(plate(block(stud, 0.9, 0.9, -25, 0.2), { z0, z1: top, bevel: 0.05 }), 'steel');
    put(plate(block(add(stud, [0.1, -0.05]), 0.42, 0.42, -25, 0.1), { z0: low, z1: z0 + 0.02, bevel: 0 }), 'steel');
    pin(add(stud, [-0.08, 0.05]), 0.2, top + 0.03);
    // the frame at the lower left and the gold block it carries
    put(plate(roundPoly(rel([[-1.4, -1.17], [-3.05, -1.52], [-3.2, -1.77], [-2.8, -2.47], [-2.5, -2.6], [-1.65, -1.97], [-1.3, -1.52]]), 0.14, 4), { z0, z1: top - 0.02, bevel: 0.03 }), 'steel');
    const gb = add(B, [-2.29, -1.70]);
    put(plate(block(gb, 1.05, 0.66, -10, 0.16), { z0, z1: top + 0.03, bevel: 0.04 }), 'gold');
    put(plate(block(gb, 0.4, 0.3, -10, 0.08), { z0: low, z1: z0 + 0.02, bevel: 0 }), 'gold');
    still.shadow.push(flatDisc(0.09, 12, top + 0.036, add(gb, [0.02, 0.02])));
    // the arm to the right: two prongs braced like a truss, ending either side of a screw
    const bars = [
      [[[1.5, 0.5], [3.0, 0.58], [4.4, 0.55], [4.95, 0.25]], [0.6, 0.36, 0.34, 0.3]],
      [[[1.5, -0.45], [3.2, -0.85], [4.5, -1.25]], [0.6, 0.36, 0.34]],
      [[[2.9, 0.45], [3.75, -0.95]], 0.2],
      [[[2.75, -0.7], [3.95, 0.0]], 0.2],
    ];
    bars.forEach(([pts, w], i) => put(plate(ribbon(rel(pts), w), { z0: z0 + 0.06, z1: top - (i < 2 ? 0.02 : 0.045), bevel: 0.03 }), 'steel'));
    // the shock setting: a gold chaton, its three-lobed spring and the ruby cap jewel
    put(plate(hole(B, 1.29, 48), { holes: [hole(B, 0.72, 32)], z0, z1: top + 0.02, bevel: 0.06 }), 'gold');
    still.giltDeep.push(flatDisc(0.74, 32, top - 0.16, B));
    const lobes = [], LOBE = 0.6;   // which way the first lobe points, radians (as pictured)
    for (let i = 0; i < 72; i++) { const a = TAU * i / 72, r = 0.56 + 0.17 * Math.cos(3 * (a - LOBE)); lobes.push(add(B, [r * Math.cos(a), r * Math.sin(a)])); }
    put(plate(lobes, {
      holes: [hole(B, 0.36, 20), ...[0, 1, 2].map(k => hole(add(B, [0.56 * Math.cos(LOBE + k * TAU / 3), 0.56 * Math.sin(LOBE + k * TAU / 3)]), 0.09, 10))],
      z0: top - 0.1, z1: top + 0.03, bevel: 0.03, holeBevel: 0.015,
    }), 'gold');
    const j = jewel(B, 0.36, top - 0.02);
    still.ruby.push(j.stone);
    still.polished.push(j.pivot);
  }

  // ---- the middle of the rotor's bearing, which its three screws hold to the plate (the plate's three holes are in
  // the teardown photographs, where Farer's picture has the screws): it stays while the rotor turns round it, and comes off with it
  const bearing = new THREE.Group();
  bearing.name = 'rotor bearing, still';
  {
    const part = { grainy: [], matt: [], polished: [], shadow: [], screwHead: [], frostPlate: [] };
    const z0 = Z_FACE, z1 = TOP - 0.06;                           // it stands on the bridge and ends a hair under the rotor's face
    const inner = plate(ringPts(2.8, 64), { holes: [ringPts(CORE_R + 0.13, 64)], z0, z1: z1 - 0.01, bevel: 0.03 });
    const core = plate(ringPts(CORE_R, 64), {
      holes: [0, 1, 2].map(k => hole(polar(ROTOR_SCREW_R, ROTOR_SCREW_DEG + 120 * k), ROTOR_SCREW_HEAD + 0.05, 24)), z0, z1, bevel: 0.05, holeBevel: 0.03,
    });
    part.grainy.push(inner.top); part.matt.push(core.top);
    part.polished.push(inner.edge, core.edge);
    part.shadow.push(flatDisc(RACE_R, 64, TOP - 0.36));
    for (let k = 0; k < BALLS; k++) {
      const at = polar(BALL_R, BALL_DEG + 360 * k / BALLS), ball = new THREE.SphereGeometry(0.075, 10, 8);
      ball.translate(at[0], at[1], z1 - 0.1);
      part.polished.push(ball);
    }
    [0, 1, 2].forEach(k => fix(polar(ROTOR_SCREW_R, ROTOR_SCREW_DEG + 120 * k), ROTOR_SCREW_HEAD, z1 - 0.01, ROTOR_SLOTS[k], TOP - 0.36, part));
    for (const [key, list] of Object.entries(part)) bearing.add(mesh(join(list), mats[key], `bearing-${key}`));
  }
  turned.add(bearing);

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
    const rim = plate(ringPts(4.1, 96), { holes: crossings(0.6, 3.67, 2, 0.55, { phase, steps: 44 }), z0: Z_RIM - 0.24, z1: Z_RIM, bevel: 0.04 });
    balance.add(mesh(rim.top, gilt, 'balance wheel'), mesh(rim.edge, gold, 'balance-edges'));
  }
  const spring = hairspring({ r0: 0.5, r1: 2.3, turns: 12, width: 0.045, height: 0.12, z: 0, segs: 40 });
  spring.position.set(B[0], B[1], under(1.52));
  turned.add(balance, spring);

  // ---- the winding wheel in its opening, and the pinion in its middle
  const winder = new THREE.Group(), pinion = new THREE.Group();
  winder.name = 'winding wheel'; pinion.name = 'winding pinion';
  winder.position.set(W[0], W[1], 0); pinion.position.set(W[0], W[1], 0);
  {
    // 44 teeth, counted on Farer's picture and an owner's; short, on a broad flat rim with five round-ended windows (an owner's macro of the G101)
    const windows = crossings(1.48, 2.14, 5, 0.6, { phase: 53 * DEG, steps: 12 }).map(l => roundPoly(l, 0.28, 5));
    const disc = plate(gearOutline(2.95, 44, 0.33), { holes: [...windows, ringPts(1.15, 40)], z0: Z_FACE - 0.36, z1: Z_FACE - 0.06, bevel: 0, holeBevel: 0.03 });
    winder.add(mesh(disc.top, wheelGrain, 'winding wheel'), mesh(disc.edge, F.polished, 'winding wheel-edges'));
    // the pinion in its middle, with the two curled clicks that lie on it
    const pin9 = plate(gearOutline(0.95, 20, 0.16), { z0: Z_FACE - 0.48, z1: Z_FACE - 0.2, bevel: 0 });
    const clicks = [1, -1].map(k => plate(ribbon([-150, -105, -60, -15, 30, 75, 110].map(c => { const q = polar(0.27, k > 0 ? c : 180 - c); return [q[0] + 0.34 * k, q[1]]; }), 0.2), { z0: Z_FACE - 0.3, z1: Z_FACE - 0.12, bevel: 0.025 }));
    const arbor = plate(ringPts(0.17, 20), { z0: Z_FACE - 0.3, z1: Z_FACE - 0.06, bevel: 0.03 });
    pinion.add(mesh(pin9.top, matt, 'winding pinion'), mesh(join(clicks.map(c => c.top)), screwSteel, 'winding pinion clicks'), mesh(join([pin9.edge, ...clicks.map(c => c.edge), domed(arbor.top, [0, 0], 0.2, 0.3), arbor.edge]), F.polished, 'winding pinion-edges'));
  }
  turned.add(winder, pinion);

  // ---- the rotor
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  {
    // the plate: 0.48 thick, let in round the bearing's seat, a little thicker under the hub
    const reach = ROTOR_FLAT - 0.02, body = plate(rotorOutline(reach), { holes: [ringPts(BOSS_R, 72)], z0: TOP - PLATE_T, z1: ROTOR_Z1, bevel: 0.03, holeBevel: 0.08 });
    const hub = plate(ringPts(3.5, 64), { holes: [ringPts(2.907, 64)], z0: TOP - HUB_T, z1: TOP - 0.295, bevel: 0 });
    // the heavy rim: it slopes away from the plate to its edge, and hangs far below the plate, outside the bridges
    const rim = swept([
      [ROTOR_R, TOP - RIM_T], [ROTOR_R, TOP - RIM_DROP - 0.03], [ROTOR_R - 0.03, TOP - RIM_DROP + 0.005], [ROTOR_FLAT, ROTOR_Z1],
      [ROTOR_FLAT - 0.05, ROTOR_Z1], [STEP_IN, TOP - PLATE_T], [RIM_IN, TOP - PLATE_T - 0.45], [RIM_IN, TOP - RIM_T],
    ], Math.PI, TAU, 120, k => k === 2);
    rotor.add(mesh(body.top, sunray, 'rotor'), mesh(rim.named, sunrayRim, 'rotor-rim'));
    const polished = [body.edge, hub.edge, rim.rest, beneath(body.top, PLATE_T - (TOP - ROTOR_Z1)), beneath(hub.top, HUB_T - 0.295)];
    // the frosted patches
    const patches = [];
    for (let k = 0; k < PATCHES; k++) {
      const c = 180 + (k - (PATCHES - 1) / 2) * PATCH_PITCH;
      patches.push(sector(PATCH_R0, PATCH_R1, c - PATCH_WIDE / 2, c + PATCH_WIDE / 2, TOP, [0, 0], 2.6));
    }
    rotor.add(mesh(join(patches), frostPatch, 'rotor-patches'));
    // the bearing's outer race, toothed inside, which turns with the rotor
    const outer = plate(ringPts(BOSS_R - 0.02, 72), { holes: [gearOutline(2.96, 72, 0.12)], z0: TOP - 0.295, z1: TOP - 0.07, bevel: 0.03, holeBevel: 0 });
    polished.push(outer.edge);
    rotor.add(mesh(outer.top, steelGrain, 'rotor bearing'), mesh(join(polished), F.polished, 'rotor-polished'));
  }
  turned.add(rotor);

  // ---- the shade: under the rotor, down the bridges' walls, in the openings, along the foot of the case back's wall
  const shade = movementShade({ frame: turned, still: [...fixed.children, ...bearing.children, ...winder.children, ...pinion.children], rotor, bare: bearing.children, wall: { r: D.movementR + 0.05, h: -D.backZ - 0.16 }, floor: Z_FLOOR });
  for (const part of [fixed, bearing, balance, spring, winder, pinion, rotor]) part.traverse(o => {
    if (o.isMesh && o.material !== F.shadow && o.material !== M.dark) o.material = shade.on(o.material, { as: o.name.startsWith('rotor-p') && o.name !== 'rotor-patches' ? 'side' : '' });
  });

  // ---- the checks
  group.updateWorldMatrix(true, true);
  const size = measure(group, group);
  // in the group's own frame the glass is toward -z: `low` is the face nearest it
  if (size.reach > D.movementR + 1e-4) warn(`reaches ${size.reach.toFixed(3)} mm from the axis, outside movementR ${D.movementR}`);
  if (size.low < D.rotorZ - 1e-4) warn(`comes down to z ${size.low.toFixed(3)}, lower than rotorZ ${D.rotorZ}`);
  // the rotor goes all the way round: nothing it passes over may stand as high as its underside
  const REST = BACK_TURN * DEG;   // where it hangs, in the movement's frame, when 12 o'clock is up
  rotor.rotation.z = REST;
  const gap = clearance([fixed, bearing, balance, spring, winder, pinion], turned);
  if (gap.air < 0.03) warn(`${gap.part} stands ${gap.air.toFixed(3)} mm under the rotor at radius ${gap.r.toFixed(2)}: it would touch`);
  report.movement = {
    triangles: Math.round(size.triangles), reach: +size.reach.toFixed(3), lowestZ: +size.low.toFixed(3), highestZ: +size.high.toFixed(3),
    bridgeZ: -Z_FACE, rotorR: ROTOR_R, balance: B, backTurn: BACK_TURN, air: +gap.air.toFixed(3), airAt: [+gap.r.toFixed(2), gap.part], spin: SPIN,
  };

  // ---- the motion
  // At rest the heavy half hangs toward 6 o'clock in a back view with 12 up, the print reading upright as in Farer's
  // picture: that is the pose when the time is frozen, and where the swing settles in that view.
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: REST, pull: 30, drag: 1.6, rotor, clear: 27, bare: [bearing] });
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
    shade.update();
  };
  /** Push the rotor (radians a second; about 15 to 22 takes it once round, 24 to 30 twice), to see what it covers. */
  const spin = (v = SPIN) => { if (!frozen) hang.kick(v); };

  const moving = { balance, hairspring: spring, rotor, winder, pinion };
  return { group, tick, spin, moving, shade, mats: { ...mats, frostPatch, sunray, sunrayRim }, dispose: shade.dispose };   // mats: without the shade, for its parts by themselves (apart.js)
}
