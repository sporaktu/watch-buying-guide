// The Oyster Perpetual 41's mid-case: polished flanks, brushed lug tops, drilled spring-bar holes, and the fluted Twinlock crown
// with the coronet on its end. Monobloc, no crown guards, nothing moves.
// Structure: two rails (one each side), each polished flank swept along dims.js's flankX() (the plan outline), a brushed top that
// follows lugTop() and rolls over the lug's end, a brushed underside, flat satin inner faces drilled at the bracelet's first pin
// (band.js pin0), closed between the lugs by a flat wall at 12 and 6.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, bevelPlate, merge } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, flankX } from './dims.js';
import { BAND } from './band.js';
import { coronetShapes, coronetHoles } from './emblem.js';

// Shapes this file chooses (estimates by eye from ablogtowatch-side/crown and monochrome-spec-*; none is in dims.js).
const ROLL_TOP = 0.28;        // the flank's top edge sits this far inside the outline: the bezel (r 20.2) stays just inside
const ROLL_BOT = 1.3;         // its bottom edge is this far inside: the flank rolls well under (side view, 3/4 view)
const UNDER_SHARE = 0.45;     // the roll-under never takes more than this share of the lug's width
const TIP_BOW = 0.25;         // the lug's end lies this much further back at its outer corner than its inner
// NOT IN DIMS: lugTop() runs straight on to the tip, which would leave a square end 3.6 thick. In the side picture the brushed
// top rolls over the lug's end, so over the last END_ROLL of lug the top falls from lugTop() to the underside.
const END_ROLL = 2.2;
// The lug's end is blunt, not a point: the top rolls down to END_T (D.lugEndT) above the underside, then a polished end wall
// drops to the underside (side and 3/4 pictures: a thick rounded horn, the bracelet's end link enters it about 2.6-3 thick).
const END_T = D.lugEndT;
const END_ROUND = 2.4;        // 2 is a quarter ellipse, more is squarer
const END_ROWS = 30;
const SHEAR_FROM = 17;
const STEP = 0.15;
const SECTION_POINTS = 23;
// Where the flat case wall between the lugs stands (the bracelet's end link runs into it): D.wallY.
const WALL_Y = D.wallY;
const TOP_IN_R = D.bezelBaseR - 1.1;   // the case top is carried in under the bezel
const UNDER_IN_R = D.backR - 0.2;      // the underside is carried in to just inside the back's edge
// Spring-bar holes: centred on the bracelet's first pin (band.js pin0 = [y z]); radius is an estimate (a 1.2 bar plus shoulder).
const HOLE_R = 0.62;
// Crown. Measured along its axis from D.crownX0; profile points, flute shape and emblem size are estimates from the crown pictures.
// About 30 shallow rounded flutes, 0.2 deep (24 read as a coarse gear): D.crownFlutes, D.crownFluteDepth.
const FLUTES = D.crownFlutes;
const CROWN_FLUTE_DEPTH = D.crownFluteDepth;
const CROWN_VALLEY = 0.04;
const CROWN_SLOPE = 0.46;
const CROWN_TUBE_R = 1.9;      // NOT IN DIMS: the polished neck between flank and crown
const CROWN_RELIEF = 0.1;      // how far the coronet stands off the end face
const CORONET_H = D.coronetH;  // coronet height on the end face (about 0.6 of the face's width)

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth01 = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const IN_X = D.lugGap / 2;

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

// The lug's end in plan: its outer corner at Y_END, its inner corner at the full tip; the top starts to roll at Y_ROLL.
const Y_END = D.lugTipY - TIP_BOW;
const TIP_W = flankX(Y_END) - IN_X;
const endAt = (x) => { const f = clamp01((Math.abs(x) - IN_X) / TIP_W); return D.lugTipY - TIP_BOW * f * f; };

/** Height of the top at (x, y): lugTop(), rolling over the lug's end and down to the underside at endAt(x). */
function topZ(x, y) {
  const a = Math.abs(y), w = (a - (endAt(x) - END_ROLL)) / END_ROLL;
  if (w <= 0) return lugTop(a);
  const zu = lugUnder(a) + END_T;
  return zu + (lugTop(a) - zu) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, w), END_ROUND)), 1 / END_ROUND);
}

/** Shares 1..0 of END_ROLL, spaced evenly round the roll (close together where the surface is steep). */
function rollShares() {
  const out = [];
  for (let k = 0; k <= END_ROWS; k++) out.push(k === END_ROWS ? 0 : Math.pow(Math.sin((Math.PI / 2) * (1 - k / END_ROWS)), 2 / END_ROUND));
  return out;
}

/** The y of each row of the flank, from the 12 o'clock tip's outer corner to the 6 o'clock one. */
function flankMarks() {
  const y0 = Y_END - END_ROLL, half = rollShares().map(w => y0 + END_ROLL * w), run = [];
  let step = half[half.length - 2] - y0, y = y0;
  while (y > 0) { step = Math.min(STEP, step * 1.25); y -= step; run.push(y); }
  const k = y0 / (y0 - run[run.length - 1]);          // fit the run so its last row is exactly y = 0
  for (const v of run) half.push(y0 - (y0 - v) * k);
  half[half.length - 1] = 0;
  return half.concat(half.slice(0, -1).reverse().map(v => -v));
}

// Where in its height the section is widest: set so its curvature is the same above and below that line.
const SECTION_F = Math.sqrt(ROLL_BOT) / (Math.sqrt(ROLL_BOT) + Math.sqrt(ROLL_TOP));

// Length along the lug-top curve from the centre, signed like y: the brushed grain's U, so it is not stretched.
let arcTable = null;
function arcY(y) {
  if (!arcTable) {
    arcTable = [0];
    for (let i = 1; i <= 300; i++) arcTable.push(arcTable[i - 1] + 0.1 * Math.hypot(1, lugSlope(i * 0.1 - 0.05)));
  }
  const a = Math.min(29.99, Math.abs(y)) * 10, i = Math.floor(a);
  return Math.sign(y) * (arcTable[i] + (arcTable[i + 1] - arcTable[i]) * (a - i));
}

/**
 * A surface from rows of points, facing the way `normal(x, y, z, out)` says, with exactly those normals.
 * uv(point, out) gives the texture coordinate: U along the grain, in mm / BRUSH_TILE.
 */
function sheet(rows, uv, normal) {
  const build = (flip) => gridGeo(rows.length, rows[0].length,
    (i, j, out) => { const p = rows[i][j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => uv(rows[i][j], out), { flip });
  let g = build(false);
  const P = g.attributes.position, N = g.attributes.normal, n = [0, 0, 0];
  let dot = 0;
  for (let k = 0; k < P.count; k++) { normal(P.getX(k), P.getY(k), P.getZ(k), n); dot += n[0] * N.getX(k) + n[1] * N.getY(k) + n[2] * N.getZ(k); }
  if (dot < 0) { g.dispose(); g = build(true); }
  const N2 = g.attributes.normal, P2 = g.attributes.position;
  for (let k = 0; k < P2.count; k++) { normal(P2.getX(k), P2.getY(k), P2.getZ(k), n); N2.setXYZ(k, n[0], n[1], n[2]); }
  return g;
}

// Normals of the two height fields.
const topNormal = (x, y, z, n) => {
  const h = 1e-4, zx = (topZ(x + h, y) - topZ(x - h, y)) / (2 * h), zy = (topZ(x, y + h) - topZ(x, y - h)) / (2 * h), l = Math.hypot(zx, zy, 1);
  n[0] = -zx / l; n[1] = -zy / l; n[2] = 1 / l;
};
const underNormal = (x, y, z, n) => {
  const h = 0.01, zy = (lugUnder(y + h) - lugUnder(y - h)) / (2 * h), l = Math.hypot(zy, 1);
  n[0] = 0; n[1] = zy / l; n[2] = -1 / l;
};
const grainAlongY = (p, out) => { out[0] = arcY(p[1]) / BRUSH_TILE; out[1] = p[0] / BRUSH_TILE; };   // 12 to 6
const grainAlongX = (p, out) => { out[0] = p[0] / BRUSH_TILE; out[1] = p[1] / BRUSH_TILE; };         // 9 to 3

/** One side of the case; s is +1 for the crown side, -1 for the other. Returns its geometries by finish, and its rows. */
function rail(s, marks) {
  const N = marks.length, h = 1e-3;
  // Each row: the outline point, its outward normal in plan, and the two edges the flank shares with the top and
  // the underside. The section shrinks with the body's height, so at the tips, where the top has rolled down to the
  // underside, the flank closes to a point.
  const rows = marks.map((y) => {
    const x = flankX(y), dx = (flankX(y + h) - flankX(y - h)) / (2 * h), l = Math.hypot(1, dx), nx = 1 / l, ny = -dx / l;
    const sc = Math.max(0, (topZ(x, y) - lugUnder(y)) / D.caseTop);
    const bt = ROLL_TOP * sc, bb = Math.min(ROLL_BOT * sc, UNDER_SHARE * (x - IN_X));
    const tx = x - nx * bt, ty = y - ny * bt, bx = x - nx * bb, by = y - ny * bb;
    const zu = lugUnder(by);
    return { x, y, nx, ny, bt, bb, tx, ty, zt: Math.max(zu, topZ(tx, ty)), bx, by, zu };
  });

  const V = SECTION_POINTS, F = SECTION_F;
  const flankRows = rows.map((r) => Array.from({ length: V }, (_, j) => {
    if (j === V - 1) return [s * r.tx, r.ty, r.zt];
    if (j === 0) return [s * r.bx, r.by, r.zu];
    const v = j / (V - 1);
    const q = v < F ? r.bb * ((F - v) / F) * ((F - v) / F) : r.bt * ((v - F) / (1 - F)) * ((v - F) / (1 - F));
    return [s * (r.x - r.nx * q), r.y - r.ny * q, r.zu + (r.zt - r.zu) * v];
  }));
  const flank = gridGeo(N, V, (i, j, out) => { const p = flankRows[i][j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => { out[0] = i / N; out[1] = j / (V - 1); }, { flip: s > 0 });

  // The top and the underside: from an inner edge (a circle under the bezel or over the case back, then the lug's
  // inner face) out to the flank's edge. Along the lug the rows turn to lie along the bowed line of the lug's end,
  // so the last row of each is that line itself, where top and underside meet.
  const K = 7;
  const inner = (R) => (y) => Math.max(IN_X, Math.sqrt(Math.max(0, R * R - y * y)));
  const strip = (zf, xin, down) => {
    const pts = rows.map((r) => {
      const ex = down ? r.bx : r.tx, ey = down ? r.by : r.ty, a = Math.abs(ey), sy = Math.sign(ey) || 1;
      const lead = TIP_BOW * clamp01((a - SHEAR_FROM) / (Y_END - END_ROLL - SHEAR_FROM));
      const xi = xin(a), row = [];
      for (let k = 0; k < K; k++) {
        const w = k / (K - 1), x = xi + (ex - xi) * w, y = sy * (a + lead * (1 - w * w));
        row.push(k === K - 1 ? [s * ex, ey, down ? r.zu : r.zt] : [s * x, y, zf(x, y)]);
      }
      return row;
    });
    return { g: sheet(pts, down ? grainAlongX : grainAlongY, down ? underNormal : topNormal), pts };
  };
  const topS = strip(topZ, inner(TOP_IN_R), false), underS = strip((x, y) => lugUnder(y), inner(UNDER_IN_R), true);
  const top = topS.g, under = underS.g;
  // The blunt end of each lug: a polished wall joining the top's last row to the underside's, round the bowed tip line.
  const ends = [0, rows.length - 1].map((i) => {
    const t = topS.pts[i], u = underS.pts[i], sy = Math.sign(t[0][1]) || 1, M5 = 6;
    const wall = Array.from({ length: M5 }, (_, m) => t.map((p, k) => { const q = u[k], f = m / (M5 - 1); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]; }));
    return sheet(wall, (p, out) => { out[0] = p[0] / BRUSH_TILE; out[1] = p[2] / BRUSH_TILE; }, (x, y, z, n3) => { n3[0] = 0; n3[1] = sy; n3[2] = 0; });
  });

  // The lugs' inner faces: flat, from just inside the wall to the tip, between the underside and the top's roll.
  const faces = [], ya = [], y0 = WALL_Y - 0.1, y1 = D.lugTipY - END_ROLL, n = Math.ceil((y1 - y0) / 0.25);
  for (let k = 0; k < n; k++) ya.push(y0 + (y1 - y0) * (k / n));
  for (const w of rollShares().reverse()) ya.push(y1 + END_ROLL * w);
  for (const sy of [1, -1]) {
    const pts = ya.map((y) => { const zt = topZ(IN_X, y), zu = lugUnder(y); return Array.from({ length: V }, (_, j) => [s * IN_X, sy * y, zu + (zt - zu) * (j / (V - 1))]); });
    faces.push(sheet(pts, (p, out) => { out[0] = p[1] / BRUSH_TILE; out[1] = p[2] / BRUSH_TILE; }, (x, y, z, n3) => { n3[0] = -s; n3[1] = 0; n3[2] = 0; }));
  }
  return { flank, top, under, ends: merge(ends), faces: merge(faces), rows };
}

/** What closes the body between the lugs at 12 and at 6: the flat wall, the case top and the underside there. */
function between() {
  const walls = [], tops = [], floors = [], nx = 24;
  const xs = Array.from({ length: nx + 1 }, (_, j) => -IN_X + 2 * IN_X * (j / nx));
  for (const sy of [1, -1]) {
    const zTop = lugTop(WALL_Y);
    walls.push(sheet([0, 0.5, 1].map(t => xs.map(x => [x, sy * WALL_Y, zTop * t])),
      (p, out) => { out[0] = p[0] / BRUSH_TILE; out[1] = p[2] / BRUSH_TILE; }, (x, y, z, n) => { n[0] = 0; n[1] = sy; n[2] = 0; }));
    // The case top from well under the bezel out to the wall.
    const y0 = 12;
    tops.push(sheet([0, 0.25, 0.5, 0.75, 1].map(t => xs.map(x => { const y = sy * (y0 + (WALL_Y - y0) * t); return [x, y, lugTop(y)]; })),
      grainAlongY, topNormal));
    // The underside from the back's edge out to the wall.
    floors.push(sheet([0, 0.5, 1].map(t => xs.map(x => { const yi = Math.sqrt(UNDER_IN_R * UNDER_IN_R - x * x); return [x, sy * (yi + (WALL_Y - yi) * t), 0]; })),
      grainAlongX, (x, y, z, n) => { n[0] = 0; n[1] = 0; n[2] = -1; }));
  }
  return { wall: merge(walls), top: merge(tops), floor: merge(floors) };
}

/** The trapezoid tooth of the crown: 1 on a valley's flat floor, 0 on a land, sloping between. */
function fluteCut(phi) {
  const u = (FLUTES * phi / TAU) % 1, d = Math.abs(((u % 1) + 1) % 1 - 0.5) * 2;
  return 1 - smooth01((d - CROWN_VALLEY) / (2 * CROWN_SLOPE));
}

/** Dark drilled holes in the inner face of each lug, at the first pin, with a polished chamfer ring round each. */
function holes() {
  const [py, pz] = BAND.pin0, dark = [], rims = [];
  for (const s of [1, -1]) for (const sy of [1, -1]) {
    const x = s * (D.lugGap / 2 - 0.015);
    const disc = new THREE.CircleGeometry(HOLE_R, 32), ring = new THREE.RingGeometry(HOLE_R, HOLE_R + 0.16, 32);
    for (const g of [disc, ring]) { g.rotateY(-s * Math.PI / 2); g.translate(x, sy * py, pz); }
    ring.translate(-s * 0.005, 0, 0);
    dark.push(disc); rims.push(ring);
  }
  return { dark: merge(dark), rim: merge(rims) };
}

/** The crown: built along +Z from its inner face, then laid along +X: neck, fluted body, rounded shoulder, flat end with the coronet. */
function crown(M) {
  const R = D.crownR, L = D.crownX1 - D.crownX0, n = FLUTES, Rv = R - CROWN_FLUTE_DEPTH;
  const zFace = L - CROWN_RELIEF;
  const run = [];
  for (let i = 0; i <= 8; i++) run.push([Rv + (R - Rv) * (i / 8), 0.3 * (i / 8)]);
  for (let i = 1; i <= 6; i++) run.push([R, 0.3 + (1.55 - 0.3) * (i / 6)]);
  for (let i = 1; i <= 12; i++) run.push([R + (2.4 - R) * (i / 12), 1.55 + (1.98 - 1.55) * (i / 12)]);
  run.push([2.34, 2.1], [2.26, zFace - 0.04], [2.12, zFace]);
  const body = lathe([run], {
    segs: n * 18,
    mod: (r, z, phi) => [Math.min(r, R - CROWN_FLUTE_DEPTH * fluteCut(phi)), z],
    shade: (r, z, phi) => 1 - 0.5 * fluteCut(phi) * clamp01((r - Rv) / 0.15),
  });
  const plain = lathe([
    [[CROWN_TUBE_R, 0], [Rv, 0]],
    [[CROWN_TUBE_R, -1.9], [CROWN_TUBE_R, 0.02]],
  ], { segs: 96 });
  const end = lathe([[[2.12, zFace], [1.4, zFace], [0.7, zFace], [0, zFace]]], { segs: 96 });
  // Coronet turned a quarter so it stands upright (dial side up) when seen from 3 o'clock; the bowl's hole shows dark.
  const turn = (poly) => poly.map(([x, y]) => [-y, x]);
  const relief = merge(coronetShapes(CORONET_H, 0, 0.0, 16).map(poly => bevelPlate(turn(poly), zFace - 0.02, L, 0.035)));
  const shrink = (poly) => { const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cy = poly.reduce((a, p) => a + p[1], 0) / poly.length; return poly.map(([x, y]) => [cx + (x - cx) * 0.5, cy + (y - cy) * 0.5]); };
  const pit = merge(coronetHoles(CORONET_H, 0, 0.0, 20).map(shrink).map(poly => bevelPlate(turn(poly), zFace - 0.02, L + 0.005, 0)));
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(body, M.polishedAO, 'crown flutes'), part(plain, M.polished, 'crown neck'), part(end, M.satin, 'crown end'),
    part(relief, M.polished, 'crown coronet'), part(pit, M.dark, 'crown coronet hole'));
  g.rotation.y = Math.PI / 2;
  g.position.set(D.crownX0, 0, D.crownZ);
  return g;
}

function triangles(group) {
  let n = 0;
  group.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}

export function buildCase({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const marks = flankMarks();
  const right = rail(1, marks), left = rail(-1, marks), mid = between(), hl = holes();
  group.add(
    part(merge([right.flank, left.flank, right.ends, left.ends]), F.flank, 'case flanks'),
    part(merge([right.top, left.top, mid.top]), M.brushed, 'case and lug tops'),
    part(merge([right.under, left.under, mid.floor]), M.brushed, 'case underside'),
    part(merge([right.faces, left.faces]), M.satin, 'lug inner faces'),
    part(mid.wall, M.brushed, 'case wall between the lugs'),
    part(hl.dark, M.dark, 'spring-bar holes'),
    part(hl.rim, M.polished, 'spring-bar hole rims'),
    crown(M),
  );
  const rows = right.rows;
  const warn = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
  warn(Math.abs(2 * Math.max(...rows.map(r => r.x)) - 2 * D.caseR) <= 0.05, 'the case is not 41 across');
  warn(Math.min(...rows.map(r => Math.min(r.bx, r.tx) - D.lugGap / 2)) >= -1e-6, 'an edge of the flank crosses the lug inner face');
  warn(rows[(rows.length - 1) / 2].tx >= D.bezelR, 'the bezel overhangs the case top edge at 3 o\'clock');
  warn(D.crownX0 - D.bezelR >= 0.2, 'the crown reaches the bezel');
  report.case = { triangles: triangles(group) };
  return { group };
}
