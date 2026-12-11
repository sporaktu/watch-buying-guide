// The head's steel and glass: mid-case and lugs as one polished body with brushed lug tops, the fixed two-tier bezel,
// the box sapphire with the pale seat and rehaut under its wall, the screw-down crown with its bronze cap, and the
// two spring bars.
//
// The body is two rails, one each side of the watch (the pattern of the GMT's case). Each is built from ONE plan
// outline that runs from the 12 o'clock lug tip to the 6 o'clock lug tip, swept through the flank's bulging section,
// so the polished flank is a single surface with true normals and no seam. The brushed top and the underside are
// height fields cut to that same outline and share its edge points, so the edge between brushed and polished is
// crisp and closed. Between the lugs the round case is a lathe of the same section; at the lug roots it stands above
// the falling lug tops, as the round case does on the watch.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, lugOuterX, glassOuter, glassInner } from './dims.js';

// --- Figures of this file's own ---------------------------------------------------------------------------------
// The crown, measured on Farer's front picture (25.77 px/mm, the crown at the height of the case's widest line).
// dims.js has the barrel from 20.3 to 22.5, the face at 23.0 and 40 teeth; the picture shows the barrel seated
// against the flank, a shorter barrel, and a tooth every 0.27 mm (about 70 round the 6.0 crown; the close-up of the
// white dial agrees). These are used instead, and nothing else reads the crown's figures.
const CROWN_SEAT = 19.42;      // the barrel's inner rim, just clear of the flank
const CROWN_T0 = 19.75;        // the teeth are at full height from here...
const CROWN_T1 = 22.1;         // ...to here, where the outer chamfer cuts them down to
const CROWN_RIM = 22.3;        // the polished rim round the cap
const CROWN_END = 22.8;        // the top of the raised A
const CROWN_TEETH = 70;
// Estimates, by eye from the pictures (none is in dims.js).
const TOOTH_DEPTH = 0.15;      // a tooth 0.27 wide, cut to about 60 degrees
const COLLAR_R = 2.55;         // the thin collar of the case tube that shows between flank and crown
const TUBE_R = 2.1;
const A_RELIEF = 0.16;         // the A stands this far over the cap
const A_BEVEL = 0.045;         // the chamfer round its polished face
const CAP_RISE = CROWN_END - CROWN_RIM - A_RELIEF;   // the bronze cap's dome over the rim
const CAP_POWER = 2.4;         // its shape: flat in the middle, falling fast at the edge
// Farer's side picture shows the A upright with the watch standing, its point towards 12 o'clock. (The crown screws
// down, so on a watch it stops where the thread does.) true: point towards 12 (+Y); false: towards the dial side (+Z).
const A_POINTS_TO_12 = true;
// The A on the cap, in mm about the cap's centre: a pointed outline whose bar is a chevron, the legs open below it.
const A_TOP = 1.8, A_FOOT = -1.15, A_HALF = 1.375, A_STROKE = 0.34;
const A_BAR = { top: 0.07, topEnd: -0.16, under: -0.29, underEnd: -0.65 };

const STEP = 0.18;             // spacing of the outline's points, mm (even, so the flank's normals are true)
const JOIN_Y = 9.5;            // dims.js: the round case runs to here, then the outline leaves for the lug
const TIP_R = 0.5;             // plan radius of the lug tip's outer corner
const TIP_EDGE = 0.2;          // the round that breaks the squared tip's top and bottom edges
const TIP_ZONE = 1.5;          // the flank keeps its bulging section to within this of the tip
const SECTION_MIN = 0.42;      // the flank's section is never scaled below this share of the full one
const TOP_IN = 0.3;            // the brushed tops are carried this far inside the round case's lip
const LIP_UP = 0.02;           // the polished lip stands this much over the brushed top beside it
const LUG_FACE_Y0 = 15.3;      // the lugs' inner faces start here, inside the round wall
const BORE_R = D.backR - 0.2;  // the dark bore that closes the inside of the case
const SEGS = 200;              // round the bezel and the crystal
// The bezel's tiers are rounded over, as the side picture shows them: each a quarter of an ellipse.
const BEZEL = { lowR: 0.34, lowZ: 0.45, upR: 0.36, upZ: 0.5, lip: 0.07 };

const clamp01 = (v) => Math.min(1, Math.max(0, v));

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** Points of a quarter (or any part) of an ellipse about (cr, cz), from angle a0 to a1; without the first. */
function sweep(cr, cz, ar, az, a0, a1, n) {
  const out = [];
  for (let k = 1; k <= n; k++) { const a = a0 + (a1 - a0) * (k / n); out.push([cr + ar * Math.cos(a), cz + az * Math.sin(a)]); }
  return out;
}

/** Points from a to b, without a. */
function line(a, b, n) {
  const out = [];
  for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * (k / n), a[1] + (b[1] - a[1]) * (k / n)]);
  return out;
}

// --- The flank's section -------------------------------------------------------------------------------------------
// How far the flank stands inside the plan outline at the share v of its height: caseR - caseFootR at the foot,
// nothing at the bulge, caseR - caseLipR at the top. The round case and the lugs use this one curve.
const V_BULGE = D.bulgeZ / D.caseTop;
const IN_FOOT = D.caseR - D.caseFootR, IN_LIP = D.caseR - D.caseLipR;
function inset(v) {
  const u = v < V_BULGE ? (V_BULGE - v) / V_BULGE : (v - V_BULGE) / (1 - V_BULGE);
  return (v < V_BULGE ? IN_FOOT : IN_LIP) * u * u;
}
const flankR = (z) => D.caseR - inset(clamp01(z / D.caseTop));
// The lug's end is not bulged: a flat face, h tall, its top and bottom edges broken by a quarter round.
function tipInset(v, h) {
  const e = Math.min(TIP_EDGE, h / 2), t = Math.min(v, 1 - v) * h;
  return t >= e ? 0 : e - Math.sqrt(Math.max(0, e * e - (e - t) * (e - t)));
}

// --- The plan outline ----------------------------------------------------------------------------------------------
// dims.js draws the lug's outer edge as a spline through measured points; its slope wavers by a few hundredths, which
// polished steel would show as ripples. Here the same curve is fitted (least squares) by one quartic that leaves the
// circle at JOIN_Y with the circle's own slope, and whose slope then only eases, to the tip. `fitMiss` is the most it
// differs from dims.js.
let fitMiss = 0;
const planFit = (() => {
  const y0 = JOIN_Y, x0 = Math.sqrt(D.caseR * D.caseR - y0 * y0), s0 = -y0 / x0, span = D.lugTipY - y0;
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [0, 0, 0];
  for (let y = y0 + 0.25; y <= D.lugTipY + 1e-9; y += 0.25) {
    const t = y - y0, u = t / span, f = [u * u, u * u * u, u * u * u * u], r = lugOuterX(y) - (x0 + s0 * t);
    for (let i = 0; i < 3; i++) { B[i] += f[i] * r; for (let j = 0; j < 3; j++) A[i][j] += f[i] * f[j]; }
  }
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
    + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const d = det(A), c = [0, 1, 2].map(k => det(A.map((row, i) => row.map((v, j) => (j === k ? B[i] : v)))) / d);
  const fit = (y) => { const t = y - y0, u = t / span; return x0 + s0 * t + u * u * (c[0] + u * (c[1] + u * c[2])); };
  for (let y = y0; y <= D.lugTipY + 1e-9; y += 0.1) fitMiss = Math.max(fitMiss, Math.abs(fit(y) - lugOuterX(y)));
  return fit;
})();
function planX(y) {
  const a = Math.abs(y);
  return a <= JOIN_Y ? Math.sqrt(D.caseR * D.caseR - a * a) : planFit(Math.min(a, D.lugTipY));
}

/** Arc of radius r rounding the corner a-v-b: points from the tangent point on v-a to the one on v-b. */
function fillet(a, v, b, r, n) {
  let ax = a[0] - v[0], ay = a[1] - v[1], bx = b[0] - v[0], by = b[1] - v[1];
  const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
  ax /= la; ay /= la; bx /= lb; by /= lb;
  const half = Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by))) / 2;
  const d = r / Math.tan(half), mx = ax + bx, my = ay + by, ml = Math.hypot(mx, my);
  const cx = v[0] + (mx / ml) * (r / Math.sin(half)), cy = v[1] + (my / ml) * (r / Math.sin(half));
  const s0 = Math.atan2(v[1] + ay * d - cy, v[0] + ax * d - cx);
  let da = Math.atan2(v[1] + by * d - cy, v[0] + bx * d - cx) - s0;
  while (da > Math.PI) da -= TAU;
  while (da < -Math.PI) da += TAU;
  const out = [];
  for (let k = 0; k <= n; k++) { const t = s0 + da * (k / n); out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return out;
}

/** One side's outline above the 9-3 line, [x, y] with x > 0: from the inner corner of the lug's end round to y = 0. */
function halfOutline() {
  const inX = D.lugGap / 2, tipY = D.lugTipY, fine = 0.02, pts = [];
  const corner = fillet([inX, tipY], [planX(tipY), tipY], [planX(tipY - 1), tipY - 1], TIP_R, 40);
  const t1 = corner[0], t2 = corner[corner.length - 1];
  const nEnd = Math.ceil((t1[0] - inX) / fine);
  for (let k = 0; k < nEnd; k++) pts.push([inX + (t1[0] - inX) * (k / nEnd), tipY]);
  pts.push(...corner);
  // The corner's arc was fitted to a straight flank; ease its small miss into the curve over 2 mm.
  const miss = t2[0] - planX(t2[1]);
  const plain = (y) => planX(y) + miss * Math.pow(Math.max(0, 1 - (t2[1] - y) / 2), 2);
  for (let y = t2[1] - fine; y > 0; y -= fine) pts.push([plain(y), y]);
  pts.push([planX(0), 0]);
  return pts;
}

/** The whole side, 12 o'clock tip to 6 o'clock tip, as points an even distance apart. */
function sideOutline() {
  const up = halfOutline();
  const pts = up.concat(up.slice(0, -1).reverse().map(p => [p[0], -p[1]]));
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len[len.length - 1], n = Math.round(total / STEP), out = [];
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const s = total * (i / n);
    while (k < pts.length - 2 && len[k + 1] < s) k++;
    const f = (s - len[k]) / ((len[k + 1] - len[k]) || 1);
    out.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]);
  }
  return out;
}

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

function gridFrom(rows, uv, flip) {
  return gridGeo(rows.length, rows[0].length, (i, j, out) => { const p = rows[i][j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => uv(rows[i][j], out), { flip });
}

function setNormals(g, fn) {
  const P = g.attributes.position, N = g.attributes.normal, n = [0, 0, 0];
  for (let k = 0; k < P.count; k++) { fn(P.getX(k), P.getY(k), P.getZ(k), n); N.setXYZ(k, n[0], n[1], n[2]); }
  return g;
}

/** One side of the case and its two lugs. s is +1 for the crown side, -1 for the other. Geometries by finish. */
function rail(s) {
  const O = sideOutline(), N = O.length;
  const zT = (x, y) => lugTop(y), zU = (x, y) => lugUnder(y);

  // Each outline point with its outward normal, the scale of the section there, and the edges it shares with the
  // top and the underside: (tx, ty) at height zt, (bx, by) at height zu.
  const rows = O.map((p, i) => {
    const a = O[Math.max(0, i - 1)], b = O[Math.min(N - 1, i + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty);
    let nx = -ty / l, ny = tx / l;
    if (i === 0) { nx = 0; ny = 1; }
    if (i === N - 1) { nx = 0; ny = -1; }
    const sc = Math.min(1, Math.max(SECTION_MIN, (zT(p[0], p[1]) - zU(p[0], p[1])) / D.caseTop));
    // w: 0 along the flank, 1 across the lug's end, turning from one section to the other round the corner.
    // (Only at the lug's end: the outline's normal leans as far where the round case meets the lug.)
    const w0 = Math.abs(p[1]) > D.lugTipY - TIP_ZONE ? clamp01((Math.abs(ny) - 0.35) / 0.6) : 0, w = w0 * w0 * (3 - 2 * w0);
    const bt = IN_LIP * sc * (1 - w) + TIP_EDGE * w, bb = IN_FOOT * sc * (1 - w) + TIP_EDGE * w;
    const tx2 = p[0] - nx * bt, ty2 = p[1] - ny * bt, bx = p[0] - nx * bb, by = p[1] - ny * bb;
    return { x: p[0], y: p[1], nx, ny, sc, w, tx: tx2, ty: ty2, zt: zT(tx2, ty2), bx, by, zu: zU(bx, by) };
  });

  // The flank: the outline swept through the bulging section.
  // Its points are closer together towards the top and the foot, where the lug's end has its rounds.
  const V = 19;
  const flankPt = (i, j) => {
    const r = rows[i], v = 0.5 - 0.5 * Math.cos(Math.PI * j / (V - 1));
    if (j === V - 1) return [s * r.tx, r.ty, r.zt];
    if (j === 0) return [s * r.bx, r.by, r.zu];
    const q = r.sc * inset(v) * (1 - r.w) + tipInset(v, r.zt - r.zu) * r.w;
    return [s * (r.x - r.nx * q), r.y - r.ny * q, r.zu + (r.zt - r.zu) * v];
  };
  const flankRows = rows.map((r, i) => Array.from({ length: V }, (_, j) => flankPt(i, j)));
  const flank = gridGeo(N, V, (i, j, out) => { const p = flankRows[i][j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => { out[0] = i / N; out[1] = j / (V - 1); }, { flip: s > 0 });

  // The top and the underside: from the inner edge (a circle inside the case's lip or over the case back, then the
  // lug's inner face) out to the flank's edge. Grain along the lug.
  const K = 7, tile = BRUSH_TILE;
  const inner = (R) => (y) => Math.max(D.lugGap / 2, Math.sqrt(Math.max(0, R * R - y * y)));
  const strip = (zf, xin, down) => {
    const yIn = down ? rows[0].by : rows[0].ty;
    const sheet = rows.map((r) => {
      const ex = down ? r.bx : r.tx, ey = down ? r.by : r.ty;
      const yc = Math.max(-yIn, Math.min(yIn, ey)), xi = Math.min(xin(yc), ex), row = [];
      for (let k = 0; k < K; k++) {
        const w = k / (K - 1), x = xi + (ex - xi) * w, y = yc + (ey - yc) * w;
        row.push(k === K - 1 ? [s * ex, ey, down ? r.zu : r.zt] : [s * x, y, zf(x, y)]);
      }
      return row;
    });
    const g = gridFrom(sheet, (p, out) => { out[0] = arcY(p[1]) / tile; out[1] = p[0] / tile; }, (s > 0) === down);
    const h = 0.01, sg = down ? -1 : 1;
    return setNormals(g, (x, y, z, n) => {
      const zy = (zf(s * x, y + h) - zf(s * x, y - h)) / (2 * h), l = Math.hypot(zy, 1);
      n[0] = 0; n[1] = -sg * zy / l; n[2] = sg / l;
    });
  };
  const top = strip(zT, inner(D.caseLipR - TOP_IN), false);
  const under = strip(zU, inner(D.backR - 0.4), true);

  // The lugs' inner faces: flat, from inside the round wall to the lug's end, whose section closes them.
  const faces = [];
  for (const sy of [1, -1]) {
    const yEnd = rows[0].ty - 0.02, n = Math.ceil((yEnd - LUG_FACE_Y0) / 0.3), x = D.lugGap / 2, sheet = [];
    for (let k = 0; k <= n; k++) {
      const yc = sy * (LUG_FACE_Y0 + (yEnd - LUG_FACE_Y0) * (k / n)), zt = zT(x, yc), zu = zU(x, yc);
      sheet.push(Array.from({ length: V }, (_, j) => [s * x, yc, zu + (zt - zu) * (j / (V - 1))]));
    }
    sheet.push(flankRows[sy > 0 ? 0 : N - 1]);
    const g = gridFrom(sheet, (p, out) => { out[0] = p[1] / tile; out[1] = p[2] / tile; }, s * sy > 0);
    faces.push(setNormals(g, (px, py, pz, n) => { n[0] = -s; n[1] = 0; n[2] = 0; }));
  }
  return { flank, top, under, faces: merge(faces), rows };
}

/**
 * The round case where the rails are not: its bulging wall between the lugs and through their roots (from where the
 * outline leaves the circle on one side to where it rejoins on the other), and the underside between the lugs.
 */
function between() {
  const z0 = 0.02, n = 16, run = [];
  for (let k = 0; k <= n; k++) { const z = z0 + (D.caseTop - z0) * (k / n); run.push([flankR(z), z]); }
  const join = Math.atan2(JOIN_Y, Math.sqrt(D.caseR * D.caseR - JOIN_Y * JOIN_Y)) - 1 * DEG;
  const walls = [];
  for (const turn of [0, Math.PI]) walls.push(lathe([run], { segs: 120, phi0: join + turn, phiLen: Math.PI - 2 * join }));
  const half = D.lugGap / 2 + 0.2, r0 = D.backR - 0.4, r1 = flankR(z0) + 0.03, nx = 40, nr = 4, floors = [];
  for (const sy of [1, -1]) {
    const sheet = [];
    for (let i = 0; i <= nr; i++) {
      const r = r0 + (r1 - r0) * (i / nr), row = [];
      for (let j = 0; j <= nx; j++) { const x = -half + 2 * half * (j / nx); row.push([x, sy * Math.sqrt(r * r - x * x), z0]); }
      sheet.push(row);
    }
    const g = gridFrom(sheet, (p, out) => { out[0] = p[1] / BRUSH_TILE; out[1] = p[0] / BRUSH_TILE; }, sy < 0);
    floors.push(setNormals(g, (x, y, z, nn) => { nn[0] = 0; nn[1] = 0; nn[2] = -1; }));
  }
  return { wall: merge(walls), floor: merge(floors) };
}

function body(M, report) {
  const right = rail(1), left = rail(-1), mid = between();
  // The mid-case's flat lip under the bezel, with a skirt so that no line of light shows at its edge.
  const lip = lathe([
    [[D.caseLipR + 0.02, D.caseTop - 0.12], [D.caseLipR, D.caseTop + LIP_UP]],
    [[D.caseLipR, D.caseTop + LIP_UP], [D.bezelR0 - 0.4, D.caseTop + LIP_UP]],
  ], { segs: SEGS });
  // The back's screws sit under the lug roots: the underside must reach over them.
  const sx = D.backScrewR * Math.sin(D.backScrewDeg * DEG), sy = D.backScrewR * Math.cos(D.backScrewDeg * DEG);
  let reach = -Infinity;
  for (const r of right.rows) if (Math.abs(r.by - sy) < 0.2) reach = Math.max(reach, r.bx);
  report.caseBody = { outlineFitMiss: +fitMiss.toFixed(3), undersideOverScrew: +(reach - (sx + D.backScrewHeadR)).toFixed(3) };
  if (right.rows.some(r => r.w > 0 && Math.abs(r.y) < D.lugTipY - TIP_ZONE)) report.warnings.push('case: the lug end\'s flat section reaches into the flank');
  if (fitMiss > 0.1) report.warnings.push(`case: the smoothed lug outline is ${fitMiss.toFixed(2)} mm from dims.js at its worst`);
  if (!(reach >= sx + D.backScrewHeadR)) report.warnings.push('case: the lug\'s underside does not reach over a back screw');
  return [
    part(merge([right.flank, left.flank, mid.wall]), M.polished, 'case flanks'),
    part(lip, M.polished, 'case lip'),
    part(merge([right.top, left.top]), M.brushed, 'lug tops'),
    part(merge([right.under, left.under, mid.floor]), M.brushed, 'case underside'),
    part(merge([right.faces, left.faces]), M.satin, 'lug inner faces'),
  ];
}

/** The fixed bezel: two polished tiers, each rounded over, and its inner wall down beside the crystal. */
function bezel(M) {
  const R0 = D.bezelR0, R1 = D.bezelR1, Ri = D.bezelInnerR, zs = D.bezelStepZ, zt = D.bezelTop, B = BEZEL;
  const low = [[R0, D.caseTop - 0.25], [R0, D.caseTop + 0.03], ...line([R0, D.caseTop + 0.03], [R0, zs - B.lowZ], 2),
    ...sweep(R0 - B.lowR, zs - B.lowZ, B.lowR, B.lowZ, 0, Math.PI / 2, 10), [R1 - 0.05, zs]];
  const up = [[R1, zs - 0.05], [R1, zt - B.upZ], ...sweep(R1 - B.upR, zt - B.upZ, B.upR, B.upZ, 0, Math.PI / 2, 10),
    [Ri + B.lip, zt], ...sweep(Ri + B.lip, zt - B.lip, B.lip, B.lip, Math.PI / 2, Math.PI, 6),
    ...line([Ri, zt - B.lip], [Ri, D.seatZ - 0.25], 3)];
  return part(lathe([low, up], { segs: SEGS }), M.polished, 'bezel');
}

// The kit's glass only adds reflections, so against the pale page it cannot be seen. This gives glass a faint body:
// a grey-blue tint, normally blended. `gain` of it shows where the surface turns away from the eye and none where it
// faces it, so the dial is not veiled from the front (the Portugieser's); `floor` of it shows on the upright wall
// whatever the angle, fading over the shoulder to nothing on the dome, so the box's wall reads as a band of glass.
function glassBody(floor, gain) {
  return new THREE.ShaderMaterial({
    name: 'glassBody',
    uniforms: { tint: { value: new THREE.Color(0x76838c) }, floor: { value: floor }, gain: { value: gain } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vUp;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; vUp = normal.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float floor; uniform float gain; varying vec3 vN; varying vec3 vV; varying float vUp;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float wall = 1.0 - clamp(vUp * vUp, 0.0, 1.0);
        gl_FragColor = vec4(tint, floor * wall * wall + gain * f * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

// This watch's sapphire. The kit's glass returns 0.2 of the studio at a glancing angle, which over a white dial under
// a dome reads as a grey veil; here the dome returns `edge`, and the underside `inner` of that. The wall and the
// shoulder, which lie over the seat and not the dial, return `rim`, so the shoulder carries a line of light. `body`
// and `wall` are the strengths of the glass's own tint (see glassBody). Clones, so that the back's window keeps the
// kit's glass (they are made after the stage has set the kit's blending, which a clone keeps).
const GLASS = { edge: 0.065, inner: 0.4, rim: 0.3, body: 0.5, wall: 0.18, innerWall: 0.1, innerEdge: 0.32 };

/**
 * The box sapphire: its outside (upright wall and rounded shoulder; low dome) and its underside with the inner wall
 * down to the seat, as reflecting shells, and the outside again as the glass's faint body.
 */
function crystal(M) {
  const rs = D.glassShoulderR, w = D.glassR - rs;
  const edge = [[D.glassR, D.bezelTop - 0.2], ...line([D.glassR, D.bezelTop - 0.2], [D.glassR, D.glassWallTop], 1)];
  const na = 16, nd = 8;
  // The shoulder is stepped by angle, because at the wall it stands upright; then the dome in to the centre.
  for (let k = 1; k <= na; k++) { const r = rs + w * Math.cos((Math.PI / 2) * (k / na)); edge.push([r, glassOuter(r)]); }
  const dome = [[rs, glassOuter(rs)]];
  for (let k = 1; k < nd; k++) { const r = rs * (1 - k / nd); dome.push([r, glassOuter(r)]); }
  dome.push([0.2, glassOuter(0.2)], [0, glassOuter(0)]);
  const edgeShell = lathe([edge], { segs: SEGS }), domeShell = lathe([dome], { segs: SEGS });
  const shell = lathe([edge.concat(dome.slice(1))], { segs: SEGS });

  // The underside, from the centre out: the dome, the rounded corner, and the upright inner wall down to the seat.
  const ri = D.glassInnerR - 0.6, ni = 12, nc = 10;
  const inner = [[0, glassInner(0)], [0.2, glassInner(0.2)]];
  for (let k = 1; k <= ni; k++) { const r = ri * (k / ni); if (r > 0.2) inner.push([r, glassInner(r)]); }
  for (let k = 1; k <= nc; k++) { const r = ri + 0.6 * Math.sin((Math.PI / 2) * (k / nc)); inner.push([r, glassInner(r)]); }
  inner.push(...line([D.glassInnerR, glassInner(D.glassInnerR)], [D.glassInnerR, D.seatZ + 0.02], 3));
  const under = lathe([inner], { segs: SEGS / 2 });
  // The inner wall again as glass body: from the front it is the fine grey line inside the pale ring.
  const innerWall = lathe([[[D.glassInnerR, glassInner(D.glassInnerR) - 0.02], [D.glassInnerR, D.seatZ + 0.02]]], { segs: SEGS });

  const outside = M.crystal.clone(), rim = M.crystal.clone(), inside = M.crystalInner.clone();
  outside.name = 'crystalOutside'; rim.name = 'crystalRim'; inside.name = 'crystalInside';
  outside.specularIntensity = GLASS.edge;
  rim.specularIntensity = GLASS.rim;
  inside.specularIntensity = GLASS.edge * GLASS.inner;

  const g = new THREE.Group();
  g.name = 'crystal';
  const opt = { cast: false, receive: false };
  const a = part(domeShell, outside, 'crystal', opt);
  const c = part(edgeShell, rim, 'crystal wall', opt);
  const b = part(under, inside, 'crystal underside', opt);
  const e = part(shell, glassBody(GLASS.wall, GLASS.body), 'crystal body', opt);
  const f = part(innerWall, glassBody(GLASS.innerWall, GLASS.innerEdge), 'crystal inner wall', opt);
  a.renderOrder = 20; c.renderOrder = 20; b.renderOrder = 19; e.renderOrder = 18; f.renderOrder = 17;
  g.add(a, c, b, e, f);
  return g;
}

/**
 * Under the crystal's wall: the pale seat ring and the pale upright rehaut down past the dial's edge. And what
 * closes the inside of the case, so that nothing is see-through with the dial or the back left out: a dark floor
 * under the dial, a dark ceiling below it and the bore down to the underside.
 */
function inside(M, F) {
  const zf = D.dialZ - 0.3;
  const seat = lathe([
    [[D.bezelInnerR + 0.25, D.seatZ], [D.glassInnerR, D.seatZ]],
    [[D.glassInnerR, D.seatZ], [D.glassInnerR, zf]],
  ], { segs: SEGS });
  const dark = lathe([
    [[D.glassInnerR, zf], [0.2, zf], [0, zf]],
    [[0, zf - 0.2], [0.2, zf - 0.2], [BORE_R, zf - 0.2]],
    [[BORE_R, zf - 0.2], [BORE_R, 0]],
  ], { segs: 96 });
  return [part(seat, F.seat, 'crystal seat and rehaut', { cast: false }), part(dark, M.dark, 'case inside', { cast: false })];
}

// --- Crown ---------------------------------------------------------------------------------------------------------
// One tooth of the coin edge: 0 on the crest, 1 in the valley; a V with its point and its root slightly eased.
function toothCut(phi) {
  const t = Math.abs(((phi * CROWN_TEETH / TAU) % 1 + 1) % 1 * 2 - 1), v = 1 - t;
  return 0.6 * v + 0.4 * v * v * (3 - 2 * v);
}

const capDome = (r) => CAP_RISE * (1 - Math.pow(Math.min(1, r / D.crownCapR), CAP_POWER));

/** The Farer A as a shape with its counter, in mm about the cap's centre; its edges cut into short steps. */
function aShape() {
  const k = A_HALF / (A_TOP - A_FOOT), foot = A_HALF - A_STROKE * Math.hypot(1, k);   // the inner edge's foot
  const xin = (y) => foot - (y - A_FOOT) * k;                                        // the leg's inner edge
  const yCounter = A_FOOT + foot / k;
  const outer = [[-0.03, A_TOP], [-A_HALF, A_FOOT], [-foot, A_FOOT], [-xin(A_BAR.underEnd), A_BAR.underEnd], [0, A_BAR.under],
    [xin(A_BAR.underEnd), A_BAR.underEnd], [foot, A_FOOT], [A_HALF, A_FOOT], [0.03, A_TOP]];
  const hole = [[0, yCounter - 0.02], [xin(A_BAR.topEnd), A_BAR.topEnd], [0, A_BAR.top], [-xin(A_BAR.topEnd), A_BAR.topEnd]];
  const dense = (poly) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12));
      for (let j = 0; j < n; j++) out.push(new THREE.Vector2(a[0] + (b[0] - a[0]) * (j / n), a[1] + (b[1] - a[1]) * (j / n)));
    }
    return out;
  };
  const shape = new THREE.Shape(dense(outer));
  shape.holes.push(new THREE.Path(dense(hole)));
  return shape;
}

/** The A raised on the cap: a bevelled plate bent to the cap's dome. zBase is the dome's foot along the crown. */
function aRelief(zBase) {
  const bevel = A_BEVEL, sink = 0.05, depth = A_RELIEF + sink - bevel;
  const g = new THREE.ExtrudeGeometry(aShape(), { depth: depth - bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
    bevelOffset: -bevel, bevelSegments: 1, steps: 1, curveSegments: 1 });
  const flat = g.index ? g.toNonIndexed() : g;
  const P = flat.attributes.position, top = [];
  for (let i = 0; i < P.count; i++) {
    top.push(P.getZ(i) > depth - 1e-4);
    P.setZ(i, P.getZ(i) + bevel - sink + zBase + capDome(Math.hypot(P.getX(i), P.getY(i))));
  }
  flat.computeVertexNormals();
  // The top face follows the dome: give it the dome's own normal, so it reflects as one polished face.
  const Nn = flat.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    if (!top[i]) continue;
    const x = P.getX(i), y = P.getY(i), r = Math.hypot(x, y) || 1e-6;
    const slope = -CAP_RISE * CAP_POWER * Math.pow(r / D.crownCapR, CAP_POWER - 1) / D.crownCapR, l = Math.hypot(slope, 1);
    Nn.setXYZ(i, (-slope * x / r) / l, (-slope * y / r) / l, 1 / l);
  }
  return flat;
}

/** Crown: built along +Z from its seat on the flank, then laid along +X with the A upright. */
function crown(M, F, report) {
  const R = D.crownR, capR = D.crownCapR;
  const zT0 = CROWN_T0 - CROWN_SEAT, zT1 = CROWN_T1 - CROWN_SEAT, zRim = CROWN_RIM - CROWN_SEAT;
  // The crests' line: a barrel very slightly fuller in the middle than at its ends.
  const env = (z) => R - 0.1 * Math.pow(Math.abs((z - (zT0 + zT1) / 2) / ((zT1 - zT0) / 2)), 2.2);
  // The blank the teeth are cut in: a rounded inner rim, the barrel, the outer chamfer, the polished rim, and the
  // groove the cap sits in.
  const run = [[TUBE_R + 0.03, 0.26], [TUBE_R + 0.2, 0.07], [TUBE_R + 0.42, 0], [R - 0.3, 0.05], [R - 0.14, 0.17], [env(zT0) + 0.01, zT0]];
  const nb = 6;
  for (let i = 1; i <= nb; i++) { const z = zT0 + (zT1 - zT0) * (i / nb); run.push([env(z) + 0.01, z]); }
  run.push([R - 0.09, zT1 + 0.08], [R - 0.2, zRim - 0.04], [R - 0.26, zRim + 0.01], [R - 0.34, zRim + 0.04],
    [capR + 0.12, zRim + 0.04], [capR + 0.05, zRim + 0.01], [capR + 0.03, zRim - 0.15]);
  const barrel = lathe([run], {
    segs: CROWN_TEETH * 6,
    mod: (r, z, phi) => [Math.min(r, env(z) - TOOTH_DEPTH * toothCut(phi)), z],
    shade: (r, z, phi) => 1 - 0.5 * toothCut(phi) * clamp01((r - (env(z) - TOOTH_DEPTH)) / TOOTH_DEPTH),
  });
  // The case tube and its collar, which shows as a thin ring between the flank and the crown.
  const tube = lathe([
    [[COLLAR_R, -0.7], [COLLAR_R, -0.1], [COLLAR_R - 0.06, -0.04]],
    [[COLLAR_R - 0.06, -0.04], [TUBE_R - 0.05, -0.04]],
    [[TUBE_R, -0.7], [TUBE_R, 0.3]],
  ], { segs: 72 });
  // The bronze cap: a satin dome inside the rim.
  const dome = [[capR, zRim - 0.14], [capR, zRim - 0.02]];
  const nc = 22;
  for (let k = 1; k < nc; k++) { const r = capR * Math.cos((Math.PI / 2) * (k / nc)); if (r > 0.2) dome.push([r, zRim + capDome(r)]); }
  dome.push([0.2, zRim + capDome(0.2)], [0, zRim + capDome(0)]);
  const cap = lathe([dome], { segs: 96 });

  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(barrel, M.polishedAO, 'crown barrel'), part(tube, M.polished, 'crown tube'), part(cap, F.bronze, 'crown cap'),
    part(aRelief(zRim), F.bronzeBright, 'crown A'));
  // The crown's own z lies along the watch's x; its y (the A's point) along the watch's y or z.
  const ax = A_POINTS_TO_12 ? [new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)] : [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax[0], ax[1], new THREE.Vector3(1, 0, 0)));
  g.position.set(CROWN_SEAT, 0, D.crownZ);

  // Air between the barrel's inner rim and the flank behind it, and the crown's reach.
  let air = Infinity;
  const rimR = TUBE_R + 0.42;
  for (let k = 0; k < 72; k++) {
    const a = TAU * k / 72, y = rimR * Math.cos(a), z = D.crownZ + rimR * Math.sin(a), fr = flankR(z);
    air = Math.min(air, CROWN_SEAT - Math.sqrt(Math.max(0, fr * fr - y * y)));
  }
  const end = CROWN_SEAT + zRim + capDome(0) + A_RELIEF;
  report.caseCrown = { rimToFlank: +air.toFixed(3), end: +end.toFixed(3), teeth: CROWN_TEETH };
  if (!(air >= 0.03)) report.warnings.push(`case: the crown's inner rim is ${air.toFixed(2)} mm from the flank`);
  if (Math.abs(end - CROWN_END) > 0.05) report.warnings.push(`case: the crown ends at ${end.toFixed(2)}, not ${CROWN_END}`);
  return g;
}

/** The two spring bars: plain steel rods between the lugs (the strap wraps them; only their ends show). */
function bars(M, report) {
  const half = D.lugGap / 2 + 0.3, out = [];
  for (const sy of [1, -1]) {
    const m = part(lathe([[[D.barR, -half], [D.barR, half]]], { segs: 24 }), M.satin, 'spring bar');
    m.rotation.y = Math.PI / 2;
    m.position.set(0, sy * D.barY, D.barZ);
    out.push(m);
  }
  if (!(D.barZ + D.barR < lugTop(D.barY) - 0.2 && D.barZ - D.barR > lugUnder(D.barY) + 0.2)) {
    report.warnings.push('case: a spring bar is not inside the lug');
  }
  return out;
}

function check(report, group) {
  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.case = { triangles: Math.round(triangles) };
  if (triangles > 150000) report.warnings.push(`case: ${Math.round(triangles)} triangles, over its budget of 150000`);
  if (glassInner(0) - D.capZ < 0.3) report.warnings.push('case: the crystal\'s underside is under 0.3 mm from the hands\' cap');
}

export async function buildCase({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const cr = crown(M, F, report);
  const glass = crystal(M);
  group.add(...body(M, report), bezel(M), ...inside(M, F), cr, ...bars(M, report), glass);
  check(report, group);
  void renderer; void frozen;
  return { group };
}
