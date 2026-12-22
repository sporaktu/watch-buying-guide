// The case back of the Portugieser Automatic 42: the polished ring with its four ears and slotted screws, the engraving, the glass's bezel and
// seat, the sapphire, and the dark holder round the movement. Drawn from behind (calibre.js's frame): x to the right, y up, the crown at
// the left, and a height h towards the viewer is +z here. index.js turns it over.
//
// What the pictures show (the maker's back at 8000 px; WA and SJX, real steel):
//   - the ring's outer slope is two surfaces. Under the lettering it is a straight cone; everywhere else a hollow that rises out of a flat land.
//     The two meet in a sharp line at each end of the lettering. The ears are that flat land, drawn out over the lugs' undersides;
//   - each screw stands in a sink that also bites into the hollow;
//   - inside the slope a black hairline, then a gentler polished slope up to the glass;
//   - the glass is wider than the opening: it stands proud with a rounded shoulder, and its polished seat is seen through it.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, lathe, gridGeo, merge, roundPoly, insetPoly } from '../../kit/geo.js';
import { finishMaterial } from '../../kit/finishes.js';
import { D, backGlass } from './dims.js';
import { H } from './calibre.js';
import { neverBlack } from './case.js';

const RAD = Math.PI / 180;
// Heights of the ring. [E] all: no picture gives one; the slopes are fitted to how much the lettering is foreshortened (40 degrees).
const LAND = 0.38;              // the ears' face; the lug's underside reaches 0.26 under an ear, so it clears that by 0.12
const RIM_R = 21.02;            // NOT IN DIMS: [R] the back's outer edge, px 1718 of 1731 at the band (dims has 20.9)
const HOLLOW_R = 21.2, HOLLOW_BEND = 1.13;   // NOT IN DIMS: [R] the hollow leaves the land here; [E] the radius it is hollowed with
const TOP_R = 20.24;            // NOT IN DIMS: [R] the slope's upper end, px 1652; the hairline lies just inside it
const CONE_R = 20.98, CONE_H = 0.30;
const hollow = (r) => (r >= HOLLOW_R ? LAND : LAND + HOLLOW_BEND - Math.sqrt(HOLLOW_BEND ** 2 - (HOLLOW_R - r) ** 2));
const TOP_H = hollow(TOP_R), CONE_K = (TOP_H - CONE_H) / (CONE_R - TOP_R);
const cone = (r) => CONE_H + (CONE_R - r) * CONE_K;
// NOT IN DIMS: [R] where cone and hollow meet, degrees from 3 and 9 o'clock: the line slants, 38.0 at the edge and 36.8 at the top.
const conePhi = (r) => 38.0 - 1.2 * (CONE_R - r) / (CONE_R - TOP_R);

// NOT IN DIMS: [R] circles fitted to the maker's back (81.75 px a mm) and to WA's straight back, set by its four screws. What shows of the movement
// ends at r 19.03 (18.99 and 19.05), not 18.3. The glass reaches r 19.55 and the ring's lip begins just outside it (the dark line between them
// is at 19.64 on both), not 18.9 and 19.35: SJX's gold profile shows glass following the ring at once.
const GLASS_R = 19.55, LIP_R = 19.62, OPEN_R = 19.03;
const LIP_H = 1.29, SEAT_H = 0.93;

// NOT IN DIMS: [R] the sink's edge; the screw's head is D.backScrewR within 0.02.
const SINK_R = 0.96, SINK_IN = 0.9, SINK_H = 0.19, HEAD_H = 0.35, SLOT = 0.085;
const SLOTS = [[1, 1, -14], [-1, 1, -22], [-1, -1, 4], [1, -1, -29.5]];   // [R] each slot's angle on the maker's picture

// NOT IN DIMS: [R] the lettering, on two photographs of steel watches set straight by their four screws: middle r 20.57 (dims has 20.25), 0.78 tall
// along the slope (0.60 seen from straight behind).
const TEXT_R = 20.57, CAP = 0.78;
// NOT IN DIMS: [R] each letter from its left edge to its right, clock degrees seen from behind. The maker's own picture is a drawing with smaller
// letters and no PORTUGIESER: its letters' places are used, spread 1.355 times about the first to fit the real watch.
const spread = (list) => list.map(([ch, a, b]) => [ch, 56.64 + (a - 73.587) * 1.355, 56.64 + (b - 73.587) * 1.355]);
const FAR_SIDE = [
  ...spread([['I', 73.587, 73.867], ['N', 74.22, 75.587], ['T', 75.887, 77.147], ['E', 77.38, 78.553], ['R', 78.853, 80.18], ['N', 80.387, 81.753],
    ['A', 82.0, 83.613], ['T', 83.78, 85.04], ['I', 85.3, 85.587], ['O', 85.887, 87.513], ['N', 87.847, 89.213], ['A', 89.447, 91.053], ['L', 91.3, 92.387],
    ['W', 93.233, 95.52], ['A', 95.647, 97.24], ['T', 97.413, 98.653], ['C', 98.867, 100.267], ['H', 100.533, 101.847],
    ['C', 102.767, 104.18], ['O', 104.38, 105.98], ['.', 106.233, 106.533]]),
  ['P', 102.8, 104.42], ['O', 104.85, 107.05], ['R', 107.45, 109.25], ['T', 109.55, 111.3], ['U', 111.75, 113.55], ['G', 114.0, 116.0], ['I', 116.4, 116.78],
  ['E', 117.25, 118.83], ['S', 119.15, 120.75], ['E', 121.15, 122.73], ['R', 123.15, 124.95],
];
const CROWN_SIDE = [['5', 281.0, 282.55], ['B', 283.85, 285.5], ['A', 285.85, 288.05], ['R', 288.4, 290.2]];
const FISH = [272.45, 278.6], DOT = 269.95, DOT_R = 0.14;

/** Height of the lug's underside (case.js) near an ear, x and y positive: a cubic fitted to the finished case, 0.003 mean, 0.017 at worst. */
function lugFace(x, y) {
  const u = (x - 14) / 3, v = (y - 16.5) / 3;
  return 0.07601 + 0.0365 * u + 0.12657 * v - 0.16871 * u * u - 0.13603 * u * v + 0.04401 * v * v
    - 0.09161 * u ** 3 - 0.13274 * u * u * v + 0.04073 * u * v * v + 0.08254 * v ** 3;
}

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
/** Point at radius r and clock angle deg, as seen from behind. */
const at = (r, deg) => [r * Math.sin(deg * RAD), r * Math.cos(deg * RAD)];

/** Turn a whole sheet to face the way its normals point. */
function fixWinding(g) {
  const P = g.attributes.position, N = g.attributes.normal, ix = g.index.array;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  let sum = 0;
  for (let k = 0; k < ix.length; k += 3) {
    a.fromBufferAttribute(P, ix[k]); b.fromBufferAttribute(P, ix[k + 1]).sub(a); c.fromBufferAttribute(P, ix[k + 2]).sub(a);
    n.fromBufferAttribute(N, ix[k]); sum += b.cross(c).dot(n);
  }
  if (sum < 0) for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; }
  return g;
}

function geo(P, N, U, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return fixWinding(g);
}

/** A sheet from rows of { p, n, uv? }, each row the same length. */
function sheet(rows) {
  const nj = rows[0].length, P = [], N = [], U = [], idx = [];
  for (const row of rows) for (const v of row) { P.push(...v.p); N.push(...v.n); U.push(...(v.uv || [v.p[0] / BRUSH_TILE, v.p[1] / BRUSH_TILE])); }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < nj - 1; j++) { const a = i * nj + j, b = a + nj; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  return geo(P, N, U, idx);
}

/** A flat cap over a polygon. `pillow` tilts its normals outwards from (cx, cy), radians a mm, as polishing rolls a small face off. */
function cap(poly, z, pillow = 0, cx = 0, cy = 0) {
  const P = [], N = [], U = [], idx = [];
  for (const [x, y] of poly) { P.push(x, y, z); N.push(...unit([pillow * (x - cx), pillow * (y - cy), 1])); U.push(x / BRUSH_TILE, y / BRUSH_TILE); }
  for (const f of THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(...p)), [])) idx.push(...f);
  return geo(P, N, U, idx);
}

/** A copy mirrored into another quarter of the back. */
function mirrored(g, sx, sy) {
  const out = g.clone(), P = out.attributes.position, N = out.attributes.normal;
  for (let k = 0; k < P.count; k++) { P.setXY(k, sx * P.getX(k), sy * P.getY(k)); N.setXY(k, sx * N.getX(k), sy * N.getY(k)); }
  return fixWinding(out);
}
const four = (g) => [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => mirrored(g, sx, sy));

// ---------------------------------------------------------------------------------------------------------------
// The ring's slope.

/** The hollow's outer edge at `a` degrees from 12 or 6: under an ear it runs on to where the hollow begins, elsewhere it stops at the rim. */
const outerR = (a) => RIM_R + (HOLLOW_R - RIM_R) * smooth((a - 32.5) / 0.7) * (1 - smooth((a - 50.0) / 2.0));

/** How far the rim's edge is rounded: hardly at all under an ear, whose face carries straight on into the hollow. */
const rimW = (ro) => lerp(0.065, 0.004, Math.min(1, Math.max(0, (ro - RIM_R) / (HOLLOW_R - RIM_R))));

/** The upright rim and its rounded edge, below a slope h(r) with the slope dh/dr = -k(r). */
function rimRows(ro, h, k, dir) {
  const w = rimW(ro), r1 = ro - w, n0 = [dir[0], dir[1], 0], n1 = unit([k(r1) * dir[0], k(r1) * dir[1], 1]), top = h(ro);
  const rows = [[-0.06, n0], [top - w, n0]].map(([z, n]) => ({ p: [ro * dir[0], ro * dir[1], z], n }));
  for (let i = 1; i <= 3; i++) {
    const t = i / 3, q0 = (1 - t) ** 2, q1 = 2 * t * (1 - t), q2 = t * t, r = (q0 + q1) * ro + q2 * r1, z = q0 * (top - w) + q1 * top + q2 * h(r1);
    rows.push({ p: [r * dir[0], r * dir[1], z], n: unit([lerp(n0[0], n1[0], t), lerp(n0[1], n1[1], t), lerp(n0[2], n1[2], t)]) });
  }
  return rows;
}
const transpose = (cols) => cols[0].map((_, i) => cols.map((c) => c[i]));

function slope() {
  const steel = [], engraved = [];
  const hollowK = (r) => { const d = Math.max(0, HOLLOW_R - r); return d / Math.sqrt(HOLLOW_BEND ** 2 - d * d); };
  // The hollow, over 12 o'clock and over 6: one sheet each, from the end of one lettering to the start of the other.
  for (const mid of [0, 180]) {
    const rims = [], faces = [], NJ = 132;
    for (let j = 0; j <= NJ; j++) {
      const s = 2 * j / NJ - 1, phiAt = (r) => mid + s * (90 - conePhi(Math.min(r, CONE_R))), ro = outerR(Math.abs(s) * 52);
      rims.push(rimRows(ro, hollow, hollowK, at(1, phiAt(ro))));
      const col = [];
      for (let i = 0; i <= 11; i++) {
        const r = lerp(ro - rimW(ro), TOP_R, i / 11), d = at(1, phiAt(r)), k = hollowK(r);
        col.push({ p: [r * d[0], r * d[1], hollow(r)], n: unit([k * d[0], k * d[1], 1]) });
      }
      faces.push(col);
    }
    steel.push(sheet(transpose(rims)), sheet(transpose(faces)));
  }
  // The cone under each lettering. `row` tells which strip of the canvas it wears.
  [90, 270].forEach((mid, row) => {
    const rims = [], faces = [], NJ = 110;
    for (let j = 0; j <= NJ; j++) {
      const s = 2 * j / NJ - 1, rise = Math.hypot(1, CONE_K);
      rims.push(rimRows(RIM_R, cone, () => CONE_K, at(1, mid + s * 38)));
      const col = [];
      for (let i = 0; i <= 4; i++) {
        const r = lerp(RIM_R - rimW(RIM_R), TOP_R, i / 4), a = s * conePhi(Math.min(r, CONE_R)), d = at(1, mid + a);
        col.push({ p: [r * d[0], r * d[1], cone(r)], n: unit([CONE_K * d[0], CONE_K * d[1], 1]), uv: STRIP.uv(row, a, (r - TEXT_R) * rise) });
      }
      faces.push(col);
    }
    steel.push(sheet(transpose(rims)));
    engraved.push(sheet(transpose(faces)));
    // the small step where cone and hollow cross; seen from either side
    for (const end of [-1, 1]) for (const face of [-1, 1]) {
      const rows = [];
      for (let i = 0; i <= 10; i++) {
        const r = lerp(RIM_R, TOP_R, i / 10), a = mid + end * conePhi(Math.min(r, CONE_R)), d = at(r, a), n = at(face, a + 90);
        rows.push([cone(r), hollow(r)].map((z) => ({ p: [...d, z], n: [...n, 0] })));
      }
      steel.push(sheet(rows));
    }
  });
  // The bead that ends the slope, the land past the hairline, the gentle slope up to the glass, its lip, and the glass's seat.
  const bead = [[TOP_R, TOP_H], [20.222, TOP_H + 0.016], [20.205, TOP_H + 0.014], [20.19, TOP_H - 0.01], [20.19, 0.83]];
  const rise = [];
  for (let k = 0; k <= 5; k++) { const t = k / 5; rise.push([lerp(19.98, LIP_R + 0.03, t), lerp(0.985, LIP_H - 0.01, t) + 0.028 * 4 * t * (1 - t)]); }
  steel.push(lathe([
    bead,
    [[20.135, 0.83], [20.135, 0.93], [20.125, 0.953], [20.1, 0.965], [20.0, 0.972]],
    [[20.0, 0.972], [19.985, 0.968], [19.98, 0.985]],
    rise,
    [[LIP_R + 0.03, LIP_H - 0.01], [LIP_R + 0.015, LIP_H], [LIP_R, LIP_H], [LIP_R - 0.018, LIP_H - 0.012], [LIP_R - 0.025, LIP_H - 0.04]],
    [[LIP_R - 0.025, LIP_H - 0.04], [LIP_R - 0.025, SEAT_H]],
    [[LIP_R - 0.02, SEAT_H], [19.35, SEAT_H - 0.012], [OPEN_R + 0.14, SEAT_H - 0.04]],
    [[OPEN_R + 0.14, SEAT_H - 0.04], [OPEN_R + 0.05, SEAT_H - 0.09], [OPEN_R, SEAT_H - 0.17]],
  ], { segs: 180 }));
  return { steel, engraved };
}

// ---------------------------------------------------------------------------------------------------------------
// The ears.

// NOT IN DIMS: [R] an ear's outline in the quarter at x > 0, y > 0, mean of the four on the maker's back, 0.05 mm: corners and their radii. It
// ends inside the ring's rim at both sides.
const EAR = (() => {
  const ends = [[16.54, 12.95], [10.5, 18.11]], back = [];
  for (let k = 0; k <= 12; k++) back.push([...at(20.75, lerp(30.4, 51.4, k / 12)), 0]);
  const poly = roundPoly([[...ends[0], 0], [14.522, 17.781, 0.5], [12.476, 19.316, 0.925], [11.23, 17.65, 0.9], [...ends[1], 0], ...back], 0, 14);
  const last = poly.findIndex((p) => Math.hypot(p[0] - ends[1][0], p[1] - ends[1][1]) < 1e-6);
  // even steps along the straight runs too: the rim round the ear follows the lug's curved underside
  const line = [];
  for (let i = 0; i < last; i++) {
    const a = poly[i], b = poly[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3));
    for (let k = 0; k < n; k++) line.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  line.push(poly[last]);
  const normal = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)]; return unit([b[1] - a[1], a[0] - b[0]]); });
  const run = [0]; for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return { line, normal, run, back: poly.slice(last + 1) };
})();

function ear() {
  const { line, normal, run, back } = EAR, w = 0.075, steel = [];
  const off = (i, d) => [line[i][0] + normal[i][0] * d, line[i][1] + normal[i][1] * d];
  steel.push(cap([...line.map((_, i) => off(i, -w)), ...back], LAND, 0.03, 13.6, 17));
  // its rounded edge and its wall, down into the lug
  const edge = line.map((p, i) => {
    const n = normal[i], col = [];
    for (let k = 0; k <= 5; k++) { const a = Math.PI / 2 * k / 5; const q = off(i, -w + w * Math.sin(a)); col.push({ p: [...q, LAND - w * (1 - Math.cos(a))], n: [n[0] * Math.sin(a), n[1] * Math.sin(a), Math.cos(a)] }); }
    col.push({ p: [...p, lugFace(...p) - 0.2], n: [...n, 0] });
    return col;
  });
  steel.push(sheet(transpose(edge)));
  // The ear lies in a recess of the case. The case is whole here, so the recess's edge is a low rounded lip that runs round the ear on the lug.
  const lip = [[0.03, 0.004], [0.1, 0.01], [0.16, 0.036], [0.21, 0.055], [0.26, 0.05], [0.32, 0.026], [0.4, -0.02]], total = run[run.length - 1];
  steel.push(fixWinding(gridGeo(lip.length, line.length, (i, j, out) => {
    const [x, y] = off(j, lip[i][0]), fade = smooth((run[j] - 0.8) / 2.4) * smooth((total - run[j]) / 1.2);
    out[0] = x; out[1] = y; out[2] = lugFace(x, y) + (lip[i][1] + 0.05) * fade - 0.05;
  }, (i, j, out) => { out[0] = j / 9; out[1] = i / 9; })));
  // the black line between ear and lip
  const gap = sheet([-0.02, 0.055].map((d) => line.map((_, i) => { const [x, y] = off(i, d); return { p: [x, y, lugFace(x, y) + 0.022], n: [0, 0, 1] }; })));
  return { steel, gap };
}

// ---------------------------------------------------------------------------------------------------------------
// The screws and their sinks.
function screws() {
  const sinks = [], heads = [], floors = [];
  for (const [sx, sy, deg] of SLOTS) {
    const cx = sx * D.backScrewX, cy = sy * D.backScrewY, N = 56;
    const face = (x, y) => hollow(Math.hypot(x, y));
    const ring = (list) => fixWinding(gridGeo(list.length, N, (i, j, out) => {
      const a = TAU * j / N, [rho, drop] = list[i];
      out[0] = cx + rho * Math.cos(a); out[1] = cy + rho * Math.sin(a);
      out[2] = drop === null ? SINK_H - 0.02 : face(cx + (rho + 0.02) * Math.cos(a), cy + (rho + 0.02) * Math.sin(a)) - drop;
    }, (i, j, out) => { out[0] = j / N; out[1] = i / 9; }, { closedJ: true, flip: true }));
    sinks.push(ring([[SINK_R + 0.02, -0.002], [SINK_R - 0.01, 0.004], [SINK_R - 0.035, 0.02], [SINK_IN + 0.006, 0.045], [SINK_IN, 0.075]]), ring([[SINK_IN, 0.075], [SINK_IN, null]]));
    floors.push(lathe([[[SINK_IN + 0.02, SINK_H], [0.5, SINK_H]]], { segs: 40 }).translate(cx, cy, 0));

    // the head: two rounded halves either side of the slot, whose floor is dark
    const parts = [], R = D.backScrewR - 0.02, a0 = Math.asin(SLOT / R), half = [], B = 0.05;
    for (let k = 0; k <= 20; k++) { const a = lerp(a0, Math.PI - a0, k / 20); half.push([R * Math.cos(a), R * Math.sin(a)]); }
    const rows = (pick, nOf) => {
      const out = [half.length && pick.map((i) => ({ p: [...half[i], SINK_H - 0.03], n: [...nOf(half[i]), 0] }))];
      for (let k = 0; k <= 4; k++) {
        const a = Math.PI / 2 * k / 4, ins = insetPoly(half, B * (1 - Math.cos(a)));
        out.push(pick.map((i) => ({ p: [...ins[i], HEAD_H - B * (1 - Math.sin(a))], n: [...nOf(half[i]).map((c) => c * Math.cos(a)), Math.sin(a)] })));
      }
      return sheet(out);
    };
    parts.push(rows(half.map((_, i) => i), (p) => unit(p)), rows([half.length - 1, 0], () => [0, -1]), cap(insetPoly(half, B), HEAD_H, 0.3));
    parts.push(...parts.map((g) => fixWinding(g.clone().rotateZ(Math.PI))));
    floors.push(cap([[-R + 0.02, -SLOT - 0.01], [R - 0.02, -SLOT - 0.01], [R - 0.02, SLOT + 0.01], [-R + 0.02, SLOT + 0.01]], HEAD_H - 0.13).rotateZ(deg * RAD).translate(cx, cy, 0));
    for (const g of parts) heads.push(g.rotateZ(deg * RAD).translate(cx, cy, 0));
  }
  return { sinks, heads, floors };
}

/** Cuts the four sinks out of a steel: whatever lies nearer to a screw's axis than the sink's edge is not drawn. The slope is a curved sheet, and
 *  no grid of its own could follow the round hole. */
function withSinks(m) {
  const first = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    first(s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSink;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSink = abs( position.xy );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSink;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif ( distance( vSink, vec2( ${D.backScrewX.toFixed(3)}, ${D.backScrewY.toFixed(3)} ) ) < ${SINK_R.toFixed(3)} ) discard;`);
  };
  m.customProgramCacheKey = () => `${key} with sinks`;
  return m;
}

// ---------------------------------------------------------------------------------------------------------------
// The engraving: one canvas, two strips. A strip is the cone laid flat: clock angle runs to the right, outwards is up.
const STRIP = {
  w: 4096, h: 160, half: 38.2,      // pixels, pixels, degrees either side of the middle
  get k() { return this.w / (2 * this.half * RAD * TEXT_R); },   // pixels a mm: 149
  uv(row, a, out) { return [0.5 + a / (2 * this.half), 1 - ((row + 0.5) * this.h - out * this.k) / (2 * this.h)]; },
};

// The letters are cut with one round tool (WA's and SJX's photographs), so each is a few lines of one width with round ends, not a font's
// shape. A glyph is drawn in a box of its own and stretched to the box measured on the watch.
const TOOL = 0.105;             // [R] the cut's width, 13 to 15 px of 140 a mm
const arc = (cx, cy, rx, ry, a, b) => { const n = Math.ceil(Math.abs(b - a) / 8); return Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * RAD; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; }); };
const GLYPH = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.14, 0.28], [0.86, 0.28]]],
  B: [[[0, 0.52], [0, 1], [0.5, 1], ...arc(0.5, 0.76, 0.42, 0.24, 80, -90), [0, 0.52], [0, 0], [0.5, 0], ...arc(0.5, 0.26, 0.5, 0.26, -80, 90)]],
  C: [arc(0.5, 0.5, 0.5, 0.5, 48, 312)],
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.51], [0.92, 0.51]]],
  G: [[...arc(0.5, 0.5, 0.5, 0.5, 45, 360), [0.56, 0.5]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.51], [1, 0.51]]],
  I: [[[0, 0], [0, 1]]],
  L: [[[0, 1], [0, 0], [1, 0]]],
  N: [[[0, 0], [0, 1], [1, 0], [1, 1]]],
  O: [arc(0.5, 0.5, 0.5, 0.5, 0, 360)],
  P: [[[0, 0], [0, 1], [0.5, 1], ...arc(0.5, 0.73, 0.5, 0.27, 80, -90), [0, 0.46]]],
  R: [[[0, 0], [0, 1], [0.5, 1], ...arc(0.5, 0.735, 0.46, 0.265, 80, -90), [0, 0.47]], [[0.48, 0.47], [1, 0]]],
  S: [[...arc(0.5, 0.75, 0.43, 0.25, 28, 262), ...arc(0.5, 0.255, 0.5, 0.255, 82, -152)]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  U: [[[0, 1], [0, 0.4], ...arc(0.5, 0.4, 0.5, 0.4, 188, 352), [1, 0.4], [1, 1]]],
  W: [[[0, 1], [0.26, 0], [0.5, 0.96], [0.74, 0], [1, 1]]],
  5: [[[0.9, 1], [0.16, 1], [0.07, 0.55], ...arc(0.44, 0.33, 0.56, 0.33, 122, -145)]],
};

function paint(x, ink) {
  const k = STRIP.k, along = (a) => a * RAD * TEXT_R;
  const row = (n, mid, draw) => { x.setTransform(k, 0, 0, -k, STRIP.w / 2, (n + 0.5) * STRIP.h); draw((a) => along(a - mid)); };
  x.fillStyle = x.strokeStyle = ink;
  const glyph = ([ch, a0, a1], to) => {
    const wide = to(a1) - to(a0), mid = (to(a0) + to(a1)) / 2;
    x.lineWidth = TOOL; x.lineCap = x.lineJoin = 'round'; x.beginPath();
    if (ch === '.') { x.arc(mid, -CAP / 2 + wide / 2, wide / 2, 0, TAU); x.fill(); return; }
    const xs = GLYPH[ch].flat().map((p) => p[0]), x0 = Math.min(...xs), span = Math.max(...xs) - x0;
    const put = (p) => [span ? mid + ((p[0] - x0) / span - 0.5) * (wide - TOOL) : mid, (p[1] - 0.5) * (CAP - TOOL)];
    for (const line of GLYPH[ch]) line.forEach((p, i) => (i ? x.lineTo(...put(p)) : x.moveTo(...put(p))));
    x.stroke();
  };
  row(0, 90, (to) => FAR_SIDE.forEach((g) => glyph(g, to)));
  row(1, 270, (to) => {
    CROWN_SIDE.forEach((g) => glyph(g, to));
    x.beginPath(); x.arc(to(DOT), 0, DOT_R, 0, TAU); x.fill();
    // the fish: two bows that cross, and a tail closed by a flat curve
    const w = 0.11, x0 = to(FISH[0]) + w * 0.7, L = to(FISH[1]) - w / 2 - x0, q = CAP / 2 - w / 2;
    x.lineWidth = w; x.lineJoin = 'miter'; x.lineCap = 'round';
    x.beginPath();
    x.moveTo(x0 + 0.945 * L, -q);
    x.lineTo(x0 + 0.73 * L, 0);
    x.bezierCurveTo(x0 + 0.5 * L, 1.18 * q, x0 + 0.22 * L, 1.42 * q, x0, 0);
    x.bezierCurveTo(x0 + 0.22 * L, -1.42 * q, x0 + 0.5 * L, -1.18 * q, x0 + 0.73 * L, 0);
    x.lineTo(x0 + 0.945 * L, q);
    x.quadraticCurveTo(x0 + 1.055 * L, 0, x0 + 0.945 * L, -q);
    x.closePath(); x.stroke();
  });
  x.setTransform(1, 0, 0, 1, 0, 0);
}

/** The slope's polished steel with the lettering cut into it: sunk, matt and dark. */
function engravedSteel(M) {
  const c = document.createElement('canvas'); c.width = STRIP.w; c.height = 2 * STRIP.h;
  const x = c.getContext('2d', { willReadFrequently: true });
  // red: height, green: roughness, blue: 1 on bare steel
  x.fillStyle = 'rgb(255,14,255)'; x.fillRect(0, 0, c.width, c.height); x.filter = 'blur(1.2px)'; paint(x, 'rgb(0,122,0)'); x.filter = 'none';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = M.maxAniso || 8;
  const m = neverBlack(M.polished, FLOOR), first = m.onBeforeCompile;
  m.bumpMap = m.roughnessMap = t; m.bumpScale = 0.045; m.roughness = 1;
  // The dark goes on last: neverBlack would lift a dark colour to the same grey as the steel round it.
  m.onBeforeCompile = (s, r) => {
    first(s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight *= mix( ${INK.toFixed(2)}, 1.0, texture2D( roughnessMap, vRoughnessMapUv ).b );
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'portugieser back engraving';
  return m;
}
const INK = 0.12;    // how much light the filled letters give back: matt, they gather the whole bright studio
const FLOOR = 0.1;   // the darkest a polished face of this file may mirror

// ---------------------------------------------------------------------------------------------------------------
// The sapphire, and the holder round the movement.
function glass(M) {
  const dome = [[GLASS_R, 1.15], [GLASS_R, 1.45]], under = [], R = D.backGlassR, edge = -backGlass(R);
  for (let k = 1; k <= 7; k++) { const a = Math.PI / 2 * (1 - k / 7); dome.push([R + (GLASS_R - R) * Math.sin(a), 1.45 + (edge - 1.45) * Math.cos(a)]); }
  const shoulder = dome.map((p) => [p[0] - 0.012, p[1] - 0.012]);
  for (let k = 1; k <= 8; k++) { const r = R * (1 - k / 8); dome.push([r, -backGlass(r)]); }
  for (let k = 0; k <= 8; k++) { const r = 19.4 * k / 8; under.push([r, -backGlass(r) - D.backGlassThick]); }
  // As on the front: at a glancing angle the added light would wash the movement out, so it is taken back there.
  const clear = (from, strength) => {
    const m = from.clone(); m.specularIntensity = strength;
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
        outgoingLight *= mix( 0.25, 1.0, smoothstep( 0.1, 0.55, abs( dot( normalize( normal ), normalize( vViewPosition ) ) ) ) );
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'portugieser back glass';
    return m;
  };
  // The glass's own body at its rounded edge: a pale veil, seen from the side and all but gone from straight behind.
  const veil = new THREE.ShaderMaterial({
    name: 'back glass edge', uniforms: { tint: { value: new THREE.Color(0x9fb0bb) } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, 0.04 + 0.42 * f * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  const list = [
    part(lathe([under], { segs: 96 }), clear(M.crystalInner, 0.05), 'crystal back underside', false),
    part(lathe([shoulder], { segs: 128 }), veil, 'crystal back edge', false),
    part(lathe([dome], { segs: 128 }), clear(M.crystal, 0.09), 'crystal back', false),
  ];
  list.forEach((m, k) => { m.renderOrder = 14 + k; });
  return list;
}

// The movement's holder. The plate lies 4 mm under the glass and its edge at r 18.55, so from straight behind a gap of 1.2 mm would open round
// it. On the watch perlaged metal runs out to a thin dark line at the opening: a flange close under the rotor does that here.
// [E] its height and section; [R] the dark line, 0.1 to 0.2 wide on WA's photograph.
const FLANGE_H = -0.5, FLANGE_IN = 18.12, FLANGE_OUT = 18.98, FLANGE_LIP = 0.1;
function holder() {
  const h = FLANGE_H, i = FLANGE_IN, o = FLANGE_OUT, wall = 18.62;
  return part(lathe([
    [[OPEN_R + 0.01, FLANGE_LIP], [o + 0.02, FLANGE_LIP], [o, FLANGE_LIP - 0.02]],
    [[o, FLANGE_LIP - 0.02], [o, h]],
    [[o, h], [i + 0.09, h]],
    [[i + 0.09, h], [i + 0.026, h - 0.026], [i, h - 0.09]],
    [[i, h - 0.09], [i, h - 0.4]],
    [[i, h - 0.4], [wall, h - 0.4]],
    [[wall, h - 0.4], [wall, H.plate - 0.02]],
  // the calibre's own perlage (works.js), so that plate and flange read as one
  ], { segs: 128 }), finishMaterial('perlage', { color: 0x9a9895, measures: [1.12, 1.2, 0.018, 0.5], relief: 0.05, tone: 0.3, roughness: 0.44, anisotropy: 0.34, glare: 0.2 }), 'back movement holder');
}

function part(geometry, material, name, shadow = true) {
  const m = new THREE.Mesh(geometry, material);
  m.name = name; m.castShadow = m.receiveShadow = shadow;
  return m;
}

export async function buildBack({ M, report }) {
  const group = new THREE.Group();
  group.name = 'back';
  const warn = (text) => report.warnings.push(`back: ${text}`);

  const ring = slope(), e = ear(), s = screws();
  group.add(part(merge([...ring.steel, ...e.steel.flatMap(four)]), withSinks(neverBlack(M.polished, FLOOR)), 'back ring and ears'));
  group.add(part(merge(ring.engraved), engravedSteel(M), 'back engraving'));
  group.add(part(merge([...s.sinks, ...s.heads]), neverBlack(M.polished, FLOOR), 'back screws'));

  group.add(holder());
  // Dark: the wall behind the holder, from the glass's seat down to the plate, so that no light comes through; the hairlines; the sinks' floors.
  const dark = M.gasket.clone(); dark.color.setHex(0x1a1b1e);
  group.add(part(merge([
    lathe([
      [[OPEN_R, SEAT_H - 0.15], [OPEN_R, H.plate - 0.07]],
      [[OPEN_R + 0.01, H.plate - 0.07], [18.3, H.plate - 0.07]].reverse(),
      [[20.21, 0.86], [20.11, 0.86]],
      [[21.085, 0.03], [20.9, 0.03]],
    ], { segs: 160 }),
    ...four(e.gap), ...s.floors,
  ].map((g) => fixWinding(g))), dark, 'back wall and hairlines', false));
  dark.side = THREE.DoubleSide;
  group.add(...glass(M));

  // Checks of this file's own.
  const line = EAR.line, low = Math.min(...line.map(([x, y]) => LAND - lugFace(x, y)));
  if (low < 0.08) warn(`an ear stands only ${low.toFixed(2)} over the lug`);
  for (const list of [FAR_SIDE, CROWN_SIDE]) for (let i = 1; i < list.length; i++) if (list[i][1] <= list[i - 1][2]) warn(`${list[i - 1][0]} and ${list[i][0]} of the engraving touch`);
  if (FAR_SIDE[FAR_SIDE.length - 1][2] > 90 + 36.8 || FAR_SIDE[0][1] < 90 - 36.8) warn('the engraving runs off its cone');
  if (CAP / 2 + 0.03 > (TEXT_R - TOP_R) * Math.hypot(1, CONE_K)) warn('the lettering reaches the hairline');
  if (FLANGE_OUT < 18.88 + 0.08 || FLANGE_H > -0.28 - 0.15) warn('the holder comes too near the rotor');   // its ledge: r 18.88, lowest h -0.28
  if (-backGlass(GLASS_R) - D.backGlassThick < SEAT_H + 0.015) warn('the glass lies in its seat');
  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
  if (triangles > 45000) warn(`${Math.round(triangles)} triangles, over the 45000 allowed`);
  return { group };
}
