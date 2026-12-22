// The fixed 24-hour bezel: a polished foot and wall, a radially brushed face that falls outward, a polished inner chamfer,
// and the gasket line. The sapphire and the Cyclops are in crystal.js and join this group.
//
// The 24-hour figures are really cut into the face. Their outlines are drawn here in plan (as seen straight from the front,
// which is how they were measured) and wound round the ring as closed loops. ringPieces() then splits the ring into thin
// slices between every two neighbouring corners and sorts each slice into steel and hole, so the face has true openings;
// each opening gets a hairline bevel, a black wall and a black floor.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe, merge, roundPoly, insetPoly, polyArea } from '../../kit/geo.js';
import { D, bezelFaceZ } from './dims.js';
import { makeRoom } from './finish.js';
import { buildCrystal } from './crystal.js';

const SEGS = 288;

// ---- the figures ------------------------------------------------------------------------------------------------------
// NOT IN DIMS: the figures stand between r 17.82 and 19.94, centred on 18.88 (dims: 17.75 to 19.95). Read at 3 and 9 o'clock,
// where the 6.7 degree tilt of the maker's picture does not change a radius.
const FIG_R = 18.88;
const T = D.numeralH / 2;   // half a figure's height: every outline below runs from -T to T, centred on its own box

// Own outlines, traced corner by corner on the maker's front picture: [x, y, corner radius], mm, y up. The first loop is the
// figure, the others are its counters. A wide squared grotesque: flat runs, big outer and small inner corners.
const GLYPHS = {
  0: [[[-1.22, -T, 0.5], [1.22, -T, 0.5], [1.22, T, 0.5], [-1.22, T, 0.5]],
    [[-0.64, -0.62, 0.14], [0.64, -0.62, 0.14], [0.64, 0.61, 0.14], [-0.64, 0.61, 0.14]]],
  1: [[[0.11, -T, 0.03], [0.665, -T, 0.03], [0.665, T, 0.03], [-0.07, T, 0.06], [-0.64, 0.67, 0.04], [-0.64, 0.075, 0.07], [0.11, 0.54, 0.02]]],
  2: [[[-1.22, -T, 0.03], [1.21, -T, 0.04], [1.21, -0.595, 0.05], [-0.67, -0.595, 0.03], [-0.67, -0.345, 0.2], [1.22, -0.13, 0.46],
    [1.22, T, 0.48], [-1.23, T, 0.46], [-1.23, 0.355, 0.03], [-0.67, 0.355, 0.05], [-0.67, 0.67, 0.13], [0.635, 0.67, 0.16],
    [0.635, 0.2, 0.15], [-1.22, 0.005, 0.44]]],
  4: [[[0.34, -T, 0.03], [0.90, -T, 0.05], [0.90, -0.63, 0.02], [1.33, -0.63, 0.05], [1.33, -0.205, 0.05], [0.90, -0.205, 0.02],
    [0.90, T, 0.05], [-0.10, T, 0.05], [-1.33, 0.20, 0.05], [-1.33, -0.63, 0.03], [0.34, -0.63, 0.02]],
  [[-0.76, -0.21, 0.03], [0.34, -0.21, 0.03], [0.34, 0.67, 0.05], [0.24, 0.67, 0.08], [-0.76, 0.015, 0.04]]],
  6: [[[-1.22, -T, 0.5], [1.22, -T, 0.5], [1.22, 0.235, 0.52], [-0.50, 0.235, 0.16], [-0.63, 0.115, 0.03], [-0.63, 0.63, 0.12],
    [0.61, 0.63, 0.14], [0.69, 0.455, 0.05], [1.21, 0.455, 0.05], [1.2, T, 0.6], [-1.22, T, 0.5]],
  [[-0.64, -0.63, 0.15], [0.61, -0.63, 0.15], [0.61, -0.19, 0.17], [-0.64, -0.19, 0.15]]],
  8: [[[-1.25, -T, 0.48], [1.25, -T, 0.48], [1.25, 0.01, 0.38], [0.96, 0.07, 0.01], [1.23, 0.13, 0.34], [1.23, T, 0.48],
    [-1.23, T, 0.48], [-1.23, 0.13, 0.34], [-0.96, 0.07, 0.01], [-1.25, 0.01, 0.38]],
  [[-0.67, -0.62, 0.19], [0.66, -0.62, 0.19], [0.66, -0.17, 0.19], [-0.67, -0.17, 0.19]],
  [[-0.65, 0.24, 0.17], [0.65, 0.24, 0.17], [0.65, 0.64, 0.17], [-0.65, 0.64, 0.17]]],
};

// hour, then each figure with its turn away from the hour's own line, degrees, as read. Each figure stands square on its own
// radius: the two of a pair lean apart by the angle between them. Measured on the maker's front picture.
const NUMERALS = [
  [24, ['2', -4.21], ['4', 4.8]], [2, ['2', 0]], [4, ['4', 0]], [6, ['6', 0]], [8, ['8', 0]],
  [10, ['1', -4.2], ['0', 3.22]], [12, ['1', -4.87], ['2', 2.54]], [14, ['1', -5.14], ['4', 2.25]], [16, ['1', -4.79], ['6', 2.6]],
  [18, ['1', -4.75], ['8', 2.79]], [20, ['2', -4.07], ['0', 4.68]], [22, ['2', -4.37], ['2', 4.64]],
];

/** Every loop cut into the face, in plan, anticlockwise round what is cut away: { hole: [[x, y], ...], outer }. */
export function figureLoops() {
  const loops = [];
  const add = (pts, outer, place) => {
    const p = split(roundPoly(pts, 0.03, 7).map(place), 0.16);
    // the solid of the cut lies to the left of travel: outlines run anticlockwise, counters clockwise
    if ((polyArea(p) > 0) !== outer) p.reverse();
    loops.push(p);
  };
  for (const [hour, ...figs] of NUMERALS) {
    const inward = hour >= 8 && hour <= 16;   // these have their tops toward the centre
    for (const [ch, turn] of figs) {
      const a = (hour * 15 + (inward ? -turn : turn)) * DEG, s = inward ? -1 : 1, sa = Math.sin(a), ca = Math.cos(a);
      GLYPHS[ch].forEach((g, k) => add(g, k === 0, ([x, y]) => { const u = s * x, v = FIG_R + s * y; return [v * sa + u * ca, v * ca - u * sa]; }));
    }
  }
  for (let hour = 1; hour < 24; hour += 2) {
    const a = hour * 15 * DEG, sa = Math.sin(a), ca = Math.cos(a), w = D.triangleW / 2;
    add([[-w, D.triangleR1, 0.04], [0, D.triangleR0, 0.04], [w, D.triangleR1, 0.04]], true, ([u, v]) => [v * sa + u * ca, v * ca - u * sa]);
  }
  return loops;
}

/** Puts points along long edges, so that a straight edge stays straight on the cone. */
function split(poly, max) {
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / max));
    for (let k = 0; k < n; k++) out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
  });
  return out;
}

// ---- cutting the ring ---------------------------------------------------------------------------------------------------
const CUT0 = 80 * DEG;            // where the ring is slit: between the 24 and the first triangle, where nothing is cut
const STEP = TAU / 480, SNAP = 1e-6;

/**
 * The ring r0..r1 with the loops drawn on it, as triangles: `steel` everything outside the loops, `cut` everything inside.
 * Each triangle is six numbers: angle and radius of its three corners. No triangle is wider than STEP, so flat triangles
 * follow the cone, and neighbours share every corner, so nothing shows between them.
 */
function ringPieces(loops, r0, r1) {
  const snap = (a) => Math.round(a / SNAP) * SNAP, edges = [], stops = new Map();
  const stop = (a) => { if (!stops.has(a)) stops.set(a, [r0, r1]); return stops.get(a); };
  const last = snap(CUT0 - TAU);
  for (let k = 0; k <= 480; k++) stop(k === 480 ? last : snap(CUT0 - k * STEP));
  for (const loop of loops) {
    const pol = loop.map(([x, y]) => { let a = Math.atan2(y, x); while (a > CUT0) a -= TAU; while (a < CUT0 - TAU) a += TAU; return [snap(a), Math.hypot(x, y)]; });
    pol.forEach((p, i) => {
      const q = pol[(i + 1) % pol.length];
      stop(p[0]).push(p[1]);
      if (p[0] !== q[0]) edges.push(p[0] < q[0] ? [p[0], p[1], q[0], q[1]] : [q[0], q[1], p[0], p[1]]);
    });
  }
  const at = [...stops.keys()].sort((a, b) => a - b), steel = [], cut = [];
  edges.sort((a, b) => a[0] - b[0]);
  const rAt = (e, a) => (a === e[0] ? e[1] : a === e[2] ? e[3] : e[1] + (e[3] - e[1]) * (a - e[0]) / (e[2] - e[0]));
  // first every crossing of every line, then the pieces between two lines
  const slices = [];
  let live = [], next = 0;
  for (let i = 0; i + 1 < at.length; i++) {
    const a = at[i], b = at[i + 1];
    while (next < edges.length && edges[next][0] <= a) live.push(edges[next++]);
    live = live.filter(e => e[2] >= b);
    const x = live.map(e => [rAt(e, a), rAt(e, b)]).sort((p, q) => (p[0] + p[1]) - (q[0] + q[1]));
    for (const [ra, rb] of x) { stops.get(a).push(ra); stops.get(b).push(rb); }
    slices.push(x);
  }
  for (const rs of stops.values()) { rs.sort((p, q) => p - q); let n = 0; for (const r of rs) if (!n || r - rs[n - 1] > 1e-9) rs[n++] = r; rs.length = n; }
  const chain = (rs, lo, hi) => [lo, ...rs.filter(r => r > lo + 1e-9 && r < hi - 1e-9), hi];
  slices.forEach((x, i) => {
    const a = at[i], b = at[i + 1], line = [[r0, r0], ...x, [r1, r1]];
    for (let k = 0; k + 1 < line.length; k++) {
      const out = k % 2 ? cut : steel, A = chain(stops.get(a), line[k][0], line[k + 1][0]), B = chain(stops.get(b), line[k][1], line[k + 1][1]);
      let p = 0, q = 0;
      const tri = (...t) => { if (Math.abs((t[2] - t[0]) * (t[5] - t[1]) - (t[4] - t[0]) * (t[3] - t[1])) > 1e-12) out.push(t); };
      while (p + 1 < A.length || q + 1 < B.length) {
        if (q + 1 >= B.length || (p + 1 < A.length && A[p + 1] <= B[q + 1])) { tri(a, A[p], b, B[q], a, A[p + 1]); p++; }
        else { tri(a, A[p], b, B[q], b, B[q + 1]); q++; }
      }
    }
  });
  return { steel, cut };
}

const SLOPE = (D.bezelFaceZ0 - D.bezelFaceZ1) / (D.bezelFaceR1 - D.bezelFaceR0);
const NR = SLOPE / Math.hypot(SLOPE, 1), NZ = 1 / Math.hypot(SLOPE, 1);   // the face's normal: outward and up
const TILES = Math.round(TAU * FIG_R / BRUSH_TILE);

/** Triangles of ringPieces laid on the brushed cone, `down` below it. U runs along the grain, that is along the radius. */
function onCone(tris, down) {
  const P = [], N = [], U = [], idx = [], seen = new Map();
  const corner = (a, r) => {
    const key = `${Math.round(a * 1e7)},${Math.round(r * 1e6)}`;
    if (seen.has(key)) return seen.get(key);
    const c = Math.cos(a), s = Math.sin(a), v = TILES * a / TAU, k = P.length / 3, rr = r - NR * down;
    P.push(rr * c, rr * s, bezelFaceZ(r) - NZ * down); N.push(NR * c, NR * s, NZ);
    U.push(r / BRUSH_TILE + v * 3 / TILES, v);   // the grain's pattern starts elsewhere on every repeat round the ring
    seen.set(key, k);
    return k;
  };
  for (const [a0, ra, a1, rb, a2, rc] of tris) {
    const x = (a1 - a0) * (rc - ra) - (a2 - a0) * (rb - ra), i = corner(a0, ra), j = corner(a1, rb), k = corner(a2, rc);
    if (x < 0) idx.push(i, j, k); else idx.push(i, k, j);
  }
  return geometry(P, N, U, idx);
}

function geometry(P, N, U, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}

/** A strip between two loops with the same corners, d0 and d1 below the cone, facing the middle of the cut. */
function band(loopA, d0, loopB, d1) {
  const P = [], N = [], U = [], idx = [], n = loopA.length;
  const lift = ([x, y], d) => { const r = Math.hypot(x, y), k = 1 - NR * d / r; return [x * k, y * k, bezelFaceZ(r) - NZ * d]; };
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3(), face = [];
  const A = loopA.map(p => lift(p, d0)), B = loopB.map(p => lift(p, d1));
  for (let i = 0; i < n; i++) {
    const a = A[i], b = A[(i + 1) % n], c = B[i], d = B[(i + 1) % n];
    e1.set(b[0] + d[0] - a[0] - c[0], b[1] + d[1] - a[1] - c[1], b[2] + d[2] - a[2] - c[2]);
    e2.set(a[0] + b[0] - c[0] - d[0], a[1] + b[1] - c[1] - d[1], a[2] + b[2] - c[2] - d[2]);
    face.push(nn.crossVectors(e2, e1).normalize().clone());
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, f = face[i], k = P.length / 3;
    // smooth round a corner's arc, creased where two edges meet at an angle
    const near = (g) => (f.dot(g) > 0.8 ? f.clone().add(g).normalize() : f);
    const n0 = near(face[(i + n - 1) % n]), n1 = near(face[j]);
    P.push(...A[i], ...A[j], ...B[i], ...B[j]);
    for (const q of [n0, n1, n0, n1]) N.push(q.x, q.y, q.z);
    U.push(0, 0, 0.02, 0, 0, 0.02, 0.02, 0.02);
    idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  return geometry(P, N, U, idx);
}

// ---- the polished rings ---------------------------------------------------------------------------------------------------
/** A section line [r, z, corner radius] with its corners rounded, flat between them: one run for lathe(). */
function rounded(pts) {
  const out = [pts[0].slice(0, 2)];
  for (let i = 1; i + 1 < pts.length; i++) {
    const [px, py, rad] = pts[i], a = pts[i - 1], b = pts[i + 1];
    const la = Math.hypot(a[0] - px, a[1] - py), lb = Math.hypot(b[0] - px, b[1] - py);
    const u = [(a[0] - px) / la, (a[1] - py) / la], v = [(b[0] - px) / lb, (b[1] - py) / lb];
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2, d = Math.min(rad / Math.tan(half), la * 0.45, lb * 0.45);
    const m = Math.hypot(u[0] + v[0], u[1] + v[1]), R = d * Math.tan(half), h = R / Math.sin(half);
    const cx = px + (u[0] + v[0]) / m * h, cy = py + (u[1] + v[1]) / m * h;
    const s = Math.atan2(py + u[1] * d - cy, px + u[0] * d - cx);
    let da = Math.atan2(py + v[1] * d - cy, px + v[0] * d - cx) - s;
    da -= TAU * Math.round(da / TAU);
    out.push([px + u[0] * (d + 0.004), py + u[1] * (d + 0.004)]);   // holds the flat's own normal up to the corner
    for (let k = 0; k <= 5; k++) out.push([cx + R * Math.cos(s + da * k / 5), cy + R * Math.sin(s + da * k / 5)]);
    out.push([px + v[0] * (d + 0.004), py + v[1] * (d + 0.004)]);
  }
  out.push(pts[pts.length - 1].slice(0, 2));
  return out;
}

// ---- the finishes ---------------------------------------------------------------------------------------------------------
/**
 * What the brushed face mirrors. A STATED TRICK: the kit's studio has a cool side and a warm side, which turned the radial
 * brushing blue on one half and cream on the other; the maker's picture shows a neutral grey. This room is grey with soft
 * white boxes. Square on they fall between 9 and 12 and near 4 o'clock, where the maker's face is bright; the others come
 * into play as the watch turns.
 */
const BOXES = [   // direction, cosine where it starts and where it is full, strength
  [-0.72, 0.36, 0.60, 0.68, 0.96, 1.15], [0.74, -0.27, 0.61, 0.80, 0.98, 0.95],
  [0.62, 0.66, -0.42, 0.62, 0.94, 0.80], [-0.72, -0.55, -0.42, 0.66, 0.95, 0.80], [0.20, -0.95, -0.10, 0.80, 0.97, 0.55],
];
const soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const boxAt = (x, y, z, a, b, c, from, to) => soft(from, to, (x * a + y * b + z * c) / Math.hypot(a, b, c));
const faceLight = (x, y, z) => BOXES.reduce((v, [a, b, c, from, to, k]) => v + k * boxAt(x, y, z, a, b, c, from, to), 0.29);

/**
 * What the polished rings beside it mirror, for the same reason and with crisp edges. Read off the maker's picture ring by
 * ring: the inner chamfer (it mirrors what lies in front of the watch) is pale all round and brightest from 4 to 6 o'clock;
 * the outer one (it mirrors the horizon) is dark but for the side from 9 to 12 and a short piece near 5.
 */
function ringLight(x, y, z) {
  const front = 0.38 + 0.2 * (1 - soft(0.72, 0.82, z)) + 0.5 * boxAt(x, y, z, 0.55, -0.55, 0.63, 0.80, 0.86) + 0.12 * boxAt(x, y, z, -0.5, 0.6, 0.6, 0.72, 0.8);
  const side = 0.07 + 0.6 * boxAt(x, y, z, -0.85, 0.52, 0, 0.62, 0.72) + 0.5 * boxAt(x, y, z, 0.7, -0.7, 0, 0.93, 0.96)
    + 0.22 * boxAt(x, y, z, 0, 1, 0, 0.9, 0.95) + 0.12 * boxAt(x, y, z, 0, -1, 0, 0.88, 0.94);
  const v = side + (front - side) * soft(0.14, 0.22, z);
  return v + (0.42 - v) * soft(0.15, 0.4, -z);   // from below comes the white of the dial, for the walls that face inward
}

/**
 * Takes the studio's tint out of a material's reflections, turns the lamps' own glint down to `lamps`, and with `most` keeps
 * the rest below that brightness: a white softbox mirrored in the sapphire then stays a faint veil and never hides print.
 */
function neutral(material, lamps = 1, most = 1000) {
  material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      float seen = dot(reflectedLight.indirectSpecular, vec3(0.2126, 0.7152, 0.0722));
      reflectedLight.indirectSpecular = vec3(seen / (1.0 + seen / ${most.toFixed(3)}));
      reflectedLight.directSpecular = vec3(${lamps.toFixed(3)} * dot(reflectedLight.directSpecular, vec3(0.2126, 0.7152, 0.0722)));`);
  };
  material.customProgramCacheKey = () => `explorer-ii-226570-bezel-${lamps}-${most}`;
  return material;
}

// NOT IN DIMS: the step. In the flank picture it is one band in two tones between a dark line and the seam, 0.46 high, its
// upper third brighter than the rest: so its upper part leans in. No picture shows it in section: that it stands 0.12
// inside the wall, and the lean, are estimates.
const FOOT_R = D.bezelR - 0.12, FOOT_TOP = D.bezelStepZ - 0.045, FOOT_BEND = D.bezelZ0 + 0.28;
const WALL_Z = D.bezelEdgeZ - 0.12;   // where the wall's mirror hands over to the studio's, below the rounded edge
const SUNK = D.engraveDepth;
// NOT IN DIMS: the hairline bevel round every figure, a thin bright line about one pixel (0.02) wide in the maker's picture.
const EDGE = 0.02;
// NOT IN DIMS, estimates: how deep the gasket lies below the bezel's inner edge, and the seat under it, 0.03 inside.
const GASKET_Z = D.bezelInnerZ - 0.08, SEAT_R = D.bezelInnerR - 0.03;

export async function buildBezel({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const put = (geo, mat, name, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = cast; m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // the gasket: in the maker's picture a grey hairline round the sapphire, darkest near 12, not a black ring
  const gasket = M.gasket.clone();
  gasket.color.set(0x85878a);
  const loops = figureLoops(), inner = loops.map(p => insetPoly(p, EDGE));
  const room = makeRoom(renderer, faceLight);
  const face = neutral(M.brushed.clone(), 0.15);
  Object.assign(face, { name: 'bezel face', envMap: room.texture, envMapIntensity: 1.3 });
  face.color.set(0xdedede);
  const mirror = makeRoom(renderer, ringLight);
  const steel = neutral(F.bezel.clone(), 0.5), flank = neutral(F.side.clone(), 0.5);
  Object.assign(steel, { envMap: mirror.texture, envMapIntensity: 1.15 });
  const black = neutral(F.fill.clone(), 0.3);
  Object.assign(black, { envMap: room.texture, envMapIntensity: 0.7 });
  put(onCone(ringPieces(loops, D.bezelFaceR0, D.bezelFaceR1).steel, 0), face, 'bezel face');
  put(merge([onCone(ringPieces(inner, D.bezelFaceR0, D.bezelFaceR1).cut, SUNK), ...inner.map(p => band(p, EDGE, p, SUNK)),
    // a black ground under the whole ring, so that no hairline between a floor and its wall can show light
    lathe([[17.4, 18.7, 20.1].reverse().map(x => [x, bezelFaceZ(x) - SUNK - 0.04])], { segs: SEGS }),
    // and the two dark lines outside: the seam on the case and the undercut below the wall
    lathe([[[FOOT_R - 0.12, D.caseTop - 0.04], [FOOT_R - 0.12, D.bezelZ0 + 0.02]], [[FOOT_R - 0.16, FOOT_TOP - 0.03], [FOOT_R - 0.12, D.bezelStepZ + 0.01]]], { segs: SEGS }),
  ]), black, 'bezel figures', false);
  put(merge(loops.map((p, i) => band(p, 0, inner[i], EDGE))), steel, 'bezel figure edges', false);

  // the step, then the wall standing out over it, whose crisp lower edge is the dark line's upper side
  put(lathe([
    rounded([[19.6, D.bezelZ0], [FOOT_R, D.bezelZ0, 0.03], [FOOT_R, FOOT_BEND, 0.03], [FOOT_R - 0.07, FOOT_TOP]]),
    rounded([[FOOT_R - 0.3, D.bezelStepZ], [D.bezelR, D.bezelStepZ, 0.02], [D.bezelR, WALL_Z]]),
  ], { segs: SEGS }), flank, 'bezel wall and step');
  put(lathe([
    rounded([[D.bezelR, WALL_Z], [D.bezelR, D.bezelEdgeZ, 0.07], [D.bezelFaceR1, D.bezelFaceZ1]]),
    rounded([[D.bezelFaceR0, D.bezelFaceZ0], [D.bezelPeakR, D.bezelPeakZ, 0.12], [D.bezelInnerR, D.bezelInnerZ, 0.05], [D.bezelInnerR, GASKET_Z - 0.1]]),
    // below the gasket: the bright seat seen through the edge of the sapphire
    [[SEAT_R, GASKET_Z - 0.08], [SEAT_R, D.rehautZ - 0.1]],
  ], { segs: SEGS }), steel, 'bezel rings');
  put(lathe([
    [[D.bezelInnerR + 0.02, GASKET_Z], [D.glassR - 0.05, GASKET_Z]],
    [[D.glassR - 0.05, GASKET_Z], [D.glassR - 0.05, GASKET_Z - 0.09]],
  ], { segs: SEGS }), gasket, 'bezel gasket', false);

  const glass = buildCrystal({ M, neutral });
  group.add(glass.group);

  let triangles = 0, calls = 0;
  group.traverse((o) => { if (o.isMesh) { calls++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  if (report) report.bezel = { triangles, calls };
  void frozen;
  return { group, dispose: () => { room.dispose(); mirror.dispose(); } };
}
