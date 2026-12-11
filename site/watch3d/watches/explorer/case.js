// The Explorer's mid-case, lugs and crown. No crown guards, no pushers, no date: nothing here moves.
//
// The body is two rails, one each side of the watch, closed between the lugs by a flat wall at 12 and at 6. Each rail's
// polished flank is ONE surface from the 12 o'clock lug tip to the 6 o'clock one, swept along dims.js's flankX(), the
// case's edge as seen from above. The flank's section is widest on that line, leans in a little to a sharp top edge,
// and rolls well under to the underside. The brushed top is lugTop() until 1.8 mm short of the tip, where it rolls
// over the lug's end and down to the underside (side-1): the lug has no separate end face, and the flank narrows to
// a point at the tip. Top and underside are cut to the flank's own edge points, so the edges are sharp and closed.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, bevelPlate, merge } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, flankX, underLugTop } from './dims.js';
import { BAND } from './band.js';
import { coronetShapes } from './coronet.js';

// Shapes this file chooses. All are estimates by eye from the photographs named; none is in dims.js.
const ROLL_TOP = 0.25;        // the flank's top edge sits this far inside the outline at 3 o'clock: the bezel (17.7)
                              // then stays just inside the edge (17.75), as on the square-on fronts
const ROLL_BOT = 1.2;         // its bottom edge is this far inside: the flank rolls under (side-1, tq-6, back-2)
const UNDER_SHARE = 0.45;     // the roll-under never takes more than this share of the lug's width
const TIP_BOW = 0.23;         // the lug's end lies this much further back at its outer corner than its inner (front-7)
// Not in dims.js: lugTop() runs straight on to the tip, which would leave a square end 3.4 thick. On side-1 the brushed
// top rolls over the end instead, so over the last END_ROLL of the lug the top falls from lugTop() to the underside.
const END_ROLL = 1.8;         // length of lug over which the top rolls down to the underside
const END_ROUND = 2.4;        // how square that roll is: 2 is a quarter ellipse, more is squarer
const END_ROWS = 30;          // rows of points round the roll
const SHEAR_FROM = 17;        // rows across the lug top turn from square (here) to the bowed line of the end
const STEP = 0.15;            // spacing of the flank's rows along the case, away from the tips
const SECTION_POINTS = 23;    // points up the flank's section
// Not in dims.js: where the flat case wall between the lugs stands (bracelet.js runs its end link 0.2 into it). 14.5 keeps its
// top corner under the bezel's edge at the lug's inner face; the wall is flat, as on a case with the bracelet off.
const WALL_Y = 14.5;
const TOP_IN_R = D.bezelBaseR - 1.1;   // the case top is carried in to here, under the bezel
const UNDER_IN_R = D.backR - 0.2;      // the underside is carried in to here, just inside the back's edge
// Not in dims.js: the spring bar's place. It is hung on the end link's own line, a link's half-thickness under its top,
// so a solid end link buries it and a hollow one shows it where it belongs: BAR_Y along the lug-top curve puts its
// axis at y 17.82, z 1.99. Its sizes in springBars() are estimates.
const BAR_Y = 18.7;
const BAR_R = 0.65;
// Crown (tq-8-crown, front-2, back-2). Measured along its axis from D.crownX0. These and the profile points, the
// emblem's size and its place in crown() are estimates.
const CROWN_FLUTE_DEPTH = 0.3;   // valley floor at r 2.7
const CROWN_VALLEY = 0.2;        // share of a pitch taken by the valley's flat floor
const CROWN_SLOPE = 0.14;        // share taken by each sloping side; the land keeps the rest (0.52)
const CROWN_TUBE_R = 1.9;        // the neck between flank and crown
const CROWN_RELIEF = 0.06;       // how far the coronet and bar stand off the end face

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
  const zu = lugUnder(a);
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
    return sheet(pts, down ? grainAlongX : grainAlongY, down ? underNormal : topNormal);
  };
  const top = strip(topZ, inner(TOP_IN_R), false);
  const under = strip((x, y) => lugUnder(y), inner(UNDER_IN_R), true);

  // The lugs' inner faces: flat, from just inside the wall to the tip, between the underside and the top's roll.
  const faces = [], ya = [], y0 = WALL_Y - 0.1, y1 = D.lugTipY - END_ROLL, n = Math.ceil((y1 - y0) / 0.25);
  for (let k = 0; k < n; k++) ya.push(y0 + (y1 - y0) * (k / n));
  for (const w of rollShares().reverse()) ya.push(y1 + END_ROLL * w);
  for (const sy of [1, -1]) {
    const pts = ya.map((y) => { const zt = topZ(IN_X, y), zu = lugUnder(y); return Array.from({ length: V }, (_, j) => [s * IN_X, sy * y, zu + (zt - zu) * (j / (V - 1))]); });
    faces.push(sheet(pts, (p, out) => { out[0] = p[1] / BRUSH_TILE; out[1] = p[2] / BRUSH_TILE; }, (x, y, z, n3) => { n3[0] = -s; n3[1] = 0; n3[2] = 0; }));
  }
  return { flank, top, under, faces: merge(faces), rows };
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

/** A spring bar across each pair of lugs: a plain rod with a narrower shoulder at each end, into the lug's face. */
function springBars() {
  const [y, z] = underLugTop(BAR_Y, BAND.topGap + BAND.thicknessUp);
  const half = IN_X + 0.3, sh = 1.1, bars = [];
  const run = [[0.42, -half], [0.42, -half + sh], [BAR_R - 0.06, -half + sh], [BAR_R, -half + sh + 0.06]];
  run.push([BAR_R, half - sh - 0.06], [BAR_R - 0.06, half - sh], [0.42, half - sh], [0.42, half]);
  for (const sy of [1, -1]) {
    const g = lathe([run.slice(0, 2), run.slice(1, 3), run.slice(2, 6), run.slice(5, 7), run.slice(6, 8)], { segs: 40 });
    g.rotateY(Math.PI / 2);
    g.translate(0, sy * y, z);
    bars.push(g);
  }
  return { geo: merge(bars), y, z };
}

/** The trapezoid tooth of the crown: 1 on a valley's flat floor, 0 on a land, sloping between. */
function fluteCut(phi) {
  const u = (D.crownFlutes * phi / TAU) % 1, d = Math.abs(((u % 1) + 1) % 1 - 0.5) * 2;
  return 1 - smooth01((d - CROWN_VALLEY) / (2 * CROWN_SLOPE));
}

/**
 * The crown: built along +Z from its inner face, then laid along +X. A short neck from inside the flank, an inner
 * face, the fluted body, a cone the valleys run out into (which is what scallops its edge), and a flat satin end
 * with the raised coronet over one bar, the Twinlock's mark.
 */
function crown(M) {
  const R = D.crownR, L = D.crownX1 - D.crownX0, n = D.crownFlutes, Rv = R - CROWN_FLUTE_DEPTH;
  const zFace = L - CROWN_RELIEF;
  // Outer profile: a chamfer up from the valley radius, the straight body, the cone, a rounded shoulder.
  const run = [];
  for (let i = 0; i <= 8; i++) run.push([Rv + (R - Rv) * (i / 8), 0.32 * (i / 8)]);
  for (let i = 1; i <= 6; i++) run.push([R, 0.32 + (1.6 - 0.32) * (i / 6)]);
  for (let i = 1; i <= 12; i++) run.push([R + (2.32 - R) * (i / 12), 1.6 + (2.02 - 1.6) * (i / 12)]);
  run.push([2.27, 2.1], [2.2, zFace - 0.03], [2.1, zFace]);
  const body = lathe([run], {
    segs: n * 18,
    mod: (r, z, phi) => [Math.min(r, R - CROWN_FLUTE_DEPTH * fluteCut(phi)), z],
    shade: (r, z, phi) => 1 - 0.5 * fluteCut(phi) * clamp01((r - Rv) / 0.15),
  });
  const plain = lathe([
    [[CROWN_TUBE_R, 0], [Rv, 0]],                           // the inner face, facing the case
    [[CROWN_TUBE_R, -1.9], [CROWN_TUBE_R, 0.02]],           // the neck, from inside the flank
  ], { segs: 96 });
  const end = lathe([[[2.1, zFace], [1.4, zFace], [0.7, zFace], [0, zFace]]], { segs: 96 });
  // The emblem, turned a quarter so it stands upright (towards the dial side) when the watch is seen from 3 o'clock.
  const marks = coronetShapes(2.25, 0, 0.42, 16);
  marks.push([[-0.62, -1.3], [0.62, -1.3], [0.62, -1.12], [-0.62, -1.12]]);
  const relief = merge(marks.map(poly => bevelPlate(poly.map(([x, y]) => [-y, x]), zFace - 0.02, L, 0.02)));
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(body, M.polishedAO, 'crown flutes'), part(plain, M.polished, 'crown neck'), part(end, M.satin, 'crown end'),
    part(relief, M.polished, 'crown coronet'));
  g.rotation.y = Math.PI / 2;
  g.position.set(D.crownX0, 0, D.crownZ);
  return g;
}

function triangles(group) {
  let n = 0;
  group.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}

export function buildCase({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const marks = flankMarks();
  const right = rail(1, marks), left = rail(-1, marks), mid = between(), bars = springBars();
  group.add(
    part(merge([right.flank, left.flank]), M.polished, 'case flanks'),
    part(merge([right.top, left.top, mid.top]), M.brushed, 'case and lug tops'),
    part(merge([right.under, left.under, mid.floor]), M.brushed, 'case underside'),
    part(merge([right.faces, left.faces]), M.satin, 'lug inner faces'),
    part(mid.wall, M.brushed, 'case wall between the lugs'),
    part(bars.geo, M.satin, 'spring bars'),
    crown(M),
  );

  // Figures taken off the built rows, not off dims.js.
  const r3 = (v) => +v.toFixed(3);
  const rows = right.rows, mid3 = rows[(rows.length - 1) / 2];
  const near = (y) => rows.reduce((b, r) => (Math.abs(r.y - y) < Math.abs(b.y - y) ? r : b));
  const lug = rows.filter(r => Math.abs(r.y) > WALL_Y);
  const yStart = D.lugTipY - END_ROLL;
  const figures = {
    across9to3: r3(2 * Math.max(...rows.map(r => r.x))),                // 36.0
    lugTipToLugTip: r3(2 * endAt(IN_X)),                                 // 43.0
    acrossAt19_4: r3(2 * near(19.4).x),                                  // measured 24.2 on the photograph
    acrossAt20_9: r3(2 * near(20.9).x),                                  // measured 23.0
    lugWidthAtTip: r3(rows[0].x - IN_X),
    lugTopWidthAt20: r3(near(20).tx - IN_X),
    lugUnderWidthMin: r3(Math.min(...lug.map(r => r.bx - IN_X))),
    lugThicknessWhereTheTopRolls: r3(topZ(IN_X, yStart) - lugUnder(yStart)),   // 1.8 short of the tip
    lugThickness1FromTip: r3(topZ(IN_X, D.lugTipY - 1) - lugUnder(D.lugTipY - 1)),
    lugTipThicknessDims: r3(lugTop(D.lugTipY) - lugUnder(D.lugTipY)),    // what dims.js gives a square end
    endRoll: END_ROLL,
    topEdgeAt3: r3(mid3.tx),                                             // the bezel (17.7) must stay inside it
    underEdgeAt3: r3(mid3.bx),
    sectionWidestAt: r3(SECTION_F),                                      // share of the height, from the underside
    wallY: WALL_Y,
    topInnerR: r3(TOP_IN_R),
    underInnerR: r3(UNDER_IN_R),
    springBar: { y: r3(bars.y), z: r3(bars.z), r: BAR_R },
    crown: { flutes: D.crownFlutes, r: D.crownR, valleyR: r3(D.crownR - CROWN_FLUTE_DEPTH), clearOfBezel: r3(D.crownX0 - D.bezelR), neckR: CROWN_TUBE_R },
    flankRows: rows.length,
    triangles: triangles(group),
  };
  report.case = figures;
  const warn = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
  warn(Math.abs(figures.across9to3 - 2 * D.caseR) <= 0.05, `the case is ${figures.across9to3} across, not ${2 * D.caseR}`);
  warn(Math.abs(figures.lugTipToLugTip - 2 * D.lugTipY) <= 0.05, `the lugs are ${figures.lugTipToLugTip} tip to tip`);
  warn(Math.abs(figures.acrossAt19_4 - 24.2) <= 0.25 && Math.abs(figures.acrossAt20_9 - 23.0) <= 0.25, 'the outline at the lugs is off the measured widths');
  warn(Math.min(...rows.map(r => Math.min(r.bx, r.tx) - IN_X)) >= -1e-6, 'an edge of the flank crosses the lug\'s inner face');
  warn(figures.lugUnderWidthMin >= 0.6, `the lug's underside is only ${figures.lugUnderWidthMin} wide`);
  warn(figures.topEdgeAt3 >= D.bezelR, `the bezel overhangs the case's top edge at 3 o'clock (${figures.topEdgeAt3})`);
  warn(TOP_IN_R <= D.bezelBaseR - 1, 'the case top stops short of the bezel');
  warn(UNDER_IN_R <= D.backR, 'the underside stops short of the case back');
  warn(Math.hypot(IN_X, WALL_Y) <= D.bezelBaseR, 'the wall between the lugs shows outside the bezel');
  warn(figures.lugThicknessWhereTheTopRolls >= 1.5, `the lug is only ${figures.lugThicknessWhereTheTopRolls} thick where its top starts to roll`);
  warn(D.crownX0 - D.bezelR >= 0.2, 'the crown reaches the bezel');
  warn(bars.z - BAR_R > lugUnder(bars.y) + 0.3 && bars.z + BAR_R < lugTop(bars.y) - 0.3, 'the spring bar is not inside the lug');
  void renderer; void frozen;
  return { group };
}
