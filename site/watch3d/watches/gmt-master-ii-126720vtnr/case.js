// Rolex GMT-Master II "Sprite", ref. 126720VTNR: left-handed Oystersteel mid-case, lugs, 9 o'clock (-X) integral
// crown guards, spring bars, and 9 o'clock (-X) Triplock screw-down crown (24 flutes, coronet over 3 equal dots).
//
// Construction:
//   - Mid-case & lugs: two rails (clean +X 3 o'clock side, -X 9 o'clock side) swept along caseFlankX() with true
//     curved normals via gridGeo; sharp edges to the brushed lug tops (lugTop(), rolling smoothly over the lug tips
//     over END_ROLL) and brushed undersides (lugUnder()); flat walls between the lugs under the bezel skirt, plus a
//     recessed collar sealing the 0.05 mm air gap under the rotating bezel; satin lug inner faces and spring bars.
//   - Integral crown guards (-X): two symmetric, closed, curved-normal polished shells (gridGeo) projecting from well
//     inside the -X flank out to -D.guardX1, sloping down cleanly from beneath D.bezelZ0 to a sculpted outer nose
//     and sweeping back through a concave shoulder into the flank curve.
//   - Triplock crown (-X): 24 crisp trapezoid flutes with valley AO shading, tube extending into the -X flank,
//     conical scalloped bevel, smooth domed shoulder, satin end face, and raised polished coronet over 3 equal dots
//     facing -X with prongs upright toward +Z (dial).
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, bevelPlate, merge } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, underLugTop } from './dims.js';
import { BAND } from './band.js';
import { coronetShapes } from './coronet.js';

// NOT IN DIMS: front.png (47.95 px/mm, ~1.3-1.5% perspective adjustment at the lug plane where inner lug seam reads
// 9.87 mm vs 10.0 mm) shows GMT-Master II 126720VTNR lugs ~3.0 mm wide at the tip (x = 13.78 at y = 21.5, 14.32 at
// y = 20, 15.70 at y = 16, 17.10 at y = 12), fuller than dims.flankX() (which tapers to 12.11 / 2.11 mm tip).
// Keeps the exact D.caseR = 19.65 mid-case belly at 3 and 9 o'clock (y = 0).
const FLANK_K = 5.2;
const FLANK_SLOPE = 0.345;
function caseFlankX(y) {
  const s = Math.hypot(y, FLANK_K) - FLANK_K;
  return D.caseR - FLANK_SLOPE * s;
}

// Local case-shaping constants (estimates measured from front.png, side.jpg, crown.jpg, back.jpg).
const ROLL_TOP = 0.22;         // flank top edge sits 0.22 inside belly (tx = 19.43 at 3/9, kissing bezelBaseR 19.45)
const ROLL_BOT = 1.15;         // bottom roll-under into brushed underside (side.jpg, back.jpg)
const UNDER_SHARE = 0.42;      // bottom roll-under never exceeds this share of lug width
const TIP_BOW = 0.22;          // lug outer corner sits slightly behind inner corner (front.png)
// NOT IN DIMS: over the final END_ROLL mm, the brushed lug top rolls smoothly over the end down to lugUnder().
const END_ROLL = 1.65;
const END_ROUND = 2.6;
const END_ROWS = 24;
const SHEAR_FROM = 17.0;
const STEP = 0.22;
const SECTION_POINTS = 19;
// NOT IN DIMS: flat wall between the lugs at 12 & 6. Must exceed UNDER_IN_R (15.8) and satisfy
// hypot(IN_X, WALL_Y) <= D.bezelBaseR (19.45 -> max 16.68). 16.20 matches back.jpg's rim outside backR.
const WALL_Y = 16.20;
const TOP_IN_R = 15.0;         // carries brushed case top well under bezel and dial (dialR = 13.95)
const UNDER_IN_R = D.backR - 0.2;
// NOT IN DIMS: hidden bezel-seating flange inside D.bezelBaseR (19.45) sealing the 0.05 mm bezel clearance gap.
const COLLAR_R = 18.85;
const COLLAR_Z0 = 5.60;
const COLLAR_Z1 = D.bezelZ0 + 0.12;
// NOT IN DIMS: spring bar position along the end-link line (matches back.jpg's end-link access slots near y ~ 20).
const BAR_Y = 20.8;
const BAR_R = 0.65;

// Crown guard shaping (measured from front.png, side.jpg, crown.jpg, back.jpg).
// NOT IN DIMS: guard outer sweep runs from the nose shoulder (y = 5.95) through a concave fillet tangentially
// into the mid-case flank by y = 10.8, with a sleeker ~2.8 mm outer nose height and broad polished upper/lower bevels.
const GUARD_BLEND_Y = 10.8;
const GUARD_SHOULDER_Y = 5.95; // end of outer nose plateau before sweeping smoothly back into flank (front.png)
const GUARD_OVERLAP = 1.45;    // buried depth inside the -X mid-case flank (zero seam/daylight)
const GUARD_TOP_ROOT = 6.14;   // max height under bezel skirt (safely below caseTop 6.30 and bezelZ0 6.35)
const GUARD_TOP_NOSE = 4.26;   // outer nose top ridge height (sleek profile on side.jpg & crown.jpg)
const GUARD_BOT_NOSE = 1.46;   // outer nose bottom ridge height, symmetric about crownZ 2.85
const GUARD_INNER_FILLET = 0.18;

// Triplock crown shaping (measured from front.png, crown.jpg, side.jpg).
const CROWN_FLUTE_DEPTH = 0.36; // valley radius Rv = 3.09 mm
const CROWN_VALLEY = 0.22;      // valley flat floor share of one flute pitch
const CROWN_SLOPE = 0.16;       // each sloping flank share (flat land keeps 0.46)
const CROWN_TUBE_R = 2.05;      // stem/tube neck reaching deep into -X flank
const CROWN_RELIEF = 0.11;      // raised height of coronet + 3 equal Triplock dots
const CROWN_DOT_R = 0.185;      // radius of each of the 3 equal Oystersteel Triplock dots

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth01 = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const IN_X = D.lugGap / 2;

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

// Lug tip plan curve: outer corner at Y_END, inner corner at full D.lugTipY.
const Y_END = D.lugTipY - TIP_BOW;
const TIP_W = caseFlankX(Y_END) - IN_X;
const endAt = (x) => {
  const f = clamp01((Math.abs(x) - IN_X) / TIP_W);
  return D.lugTipY - TIP_BOW * f * f;
};

/** Height of the case/lug top at (x, y): lugTop(), rolling smoothly down to lugUnder() at endAt(x). */
function topZ(x, y) {
  const a = Math.abs(y);
  const w = (a - (endAt(x) - END_ROLL)) / END_ROLL;
  if (w <= 0) return lugTop(a);
  const zu = lugUnder(a);
  return zu + (lugTop(a) - zu) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, w), END_ROUND)), 1 / END_ROUND);
}

/** Shares 1..0 of END_ROLL, bunched where the end roll is steepest. */
function rollShares() {
  const out = [];
  for (let k = 0; k <= END_ROWS; k++) {
    out.push(k === END_ROWS ? 0 : Math.pow(Math.sin((Math.PI / 2) * (1 - k / END_ROWS)), 2 / END_ROUND));
  }
  return out;
}

/** Row y-coordinates for the mid-case flanks, from 12 o'clock outer tip to 6 o'clock outer tip. */
function flankMarks() {
  const y0 = Y_END - END_ROLL;
  const half = rollShares().map(w => y0 + END_ROLL * w);
  const run = [];
  let step = half[half.length - 2] - y0;
  let y = y0;
  while (y > 0) {
    step = Math.min(STEP, step * 1.25);
    y -= step;
    run.push(y);
  }
  const k = y0 / (y0 - run[run.length - 1]);
  for (const v of run) half.push(y0 - (y0 - v) * k);
  half[half.length - 1] = 0;
  return half.concat(half.slice(0, -1).reverse().map(v => -v));
}

// Height fraction where the curved flank belly sits (equal curvature above and below).
const SECTION_F = Math.sqrt(ROLL_BOT) / (Math.sqrt(ROLL_BOT) + Math.sqrt(ROLL_TOP));

// Signed arc length along lugTop(y) so brushed grain does not stretch on the lug slope.
let arcTable = null;
function arcY(y) {
  if (!arcTable) {
    arcTable = [0];
    for (let i = 1; i <= 300; i++) {
      arcTable.push(arcTable[i - 1] + 0.1 * Math.hypot(1, lugSlope(i * 0.1 - 0.05)));
    }
  }
  const a = Math.min(29.99, Math.abs(y)) * 10;
  const i = Math.floor(a);
  return Math.sign(y) * (arcTable[i] + (arcTable[i + 1] - arcTable[i]) * (a - i));
}

/** Surface from a 2D array of points, auto-oriented to `normal(x, y, z, out)` and given exact normals. */
function sheet(rows, uv, normal) {
  const build = (flip) => gridGeo(
    rows.length, rows[0].length,
    (i, j, out) => { const p = rows[i][j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => uv(rows[i][j], out),
    { flip },
  );
  let g = build(false);
  const P = g.attributes.position, N = g.attributes.normal, n = [0, 0, 0];
  let dot = 0;
  for (let k = 0; k < P.count; k++) {
    normal(P.getX(k), P.getY(k), P.getZ(k), n);
    dot += n[0] * N.getX(k) + n[1] * N.getY(k) + n[2] * N.getZ(k);
  }
  if (dot < 0) { g.dispose(); g = build(true); }
  const N2 = g.attributes.normal, P2 = g.attributes.position;
  for (let k = 0; k < P2.count; k++) {
    normal(P2.getX(k), P2.getY(k), P2.getZ(k), n);
    N2.setXYZ(k, n[0], n[1], n[2]);
  }
  return g;
}

const topNormal = (x, y, z, n) => {
  const h = 1e-4;
  const zx = (topZ(x + h, y) - topZ(x - h, y)) / (2 * h);
  const zy = (topZ(x, y + h) - topZ(x, y - h)) / (2 * h);
  const l = Math.hypot(zx, zy, 1);
  n[0] = -zx / l; n[1] = -zy / l; n[2] = 1 / l;
};
const underNormal = (x, y, z, n) => {
  const h = 0.01;
  const zy = (lugUnder(y + h) - lugUnder(y - h)) / (2 * h);
  const l = Math.hypot(zy, 1);
  n[0] = 0; n[1] = zy / l; n[2] = -1 / l;
};
const grainAlongY = (p, out) => { out[0] = arcY(p[1]) / BRUSH_TILE; out[1] = p[0] / BRUSH_TILE; };
const grainAlongX = (p, out) => { out[0] = p[0] / BRUSH_TILE; out[1] = p[1] / BRUSH_TILE; };

/** One side rail of the mid-case; s = +1 for 3 o'clock (clean), s = -1 for 9 o'clock (crown side). */
function rail(s, marks) {
  const N = marks.length, h = 1e-3;
  const rows = marks.map((y) => {
    const x = caseFlankX(y);
    const dx = (caseFlankX(y + h) - caseFlankX(y - h)) / (2 * h);
    const l = Math.hypot(1, dx), nx = 1 / l, ny = -dx / l;
    const sc = Math.max(0, (topZ(x, y) - lugUnder(y)) / D.caseTop);
    const bt = ROLL_TOP * sc;
    const bb = Math.min(ROLL_BOT * sc, UNDER_SHARE * (x - IN_X));
    const tx = x - nx * bt, ty = y - ny * bt;
    const bx = x - nx * bb, by = y - ny * bb;
    const zu = lugUnder(by);
    return { x, y, nx, ny, bt, bb, tx, ty, zt: Math.max(zu, topZ(tx, ty)), bx, by, zu };
  });

  const V = SECTION_POINTS, F = SECTION_F;
  const flankRows = rows.map((r) => Array.from({ length: V }, (_, j) => {
    if (j === V - 1) return [s * r.tx, r.ty, r.zt];
    if (j === 0) return [s * r.bx, r.by, r.zu];
    const v = j / (V - 1);
    const q = v < F
      ? r.bb * ((F - v) / F) * ((F - v) / F)
      : r.bt * ((v - F) / (1 - F)) * ((v - F) / (1 - F));
    return [s * (r.x - r.nx * q), r.y - r.ny * q, r.zu + (r.zt - r.zu) * v];
  }));
  const flank = gridGeo(
    N, V,
    (i, j, out) => { const p = flankRows[i][j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => { out[0] = i / N; out[1] = j / (V - 1); },
    { flip: s > 0 },
  );

  // Brushed top and underside strips extending from the inner circle / lug inner face to the flank edges.
  const K = 7;
  const inner = (R) => (y) => Math.max(IN_X, Math.sqrt(Math.max(0, R * R - y * y)));
  const strip = (zf, xin, down) => {
    const pts = rows.map((r) => {
      const ex = down ? r.bx : r.tx, ey = down ? r.by : r.ty;
      const a = Math.abs(ey), sy = Math.sign(ey) || 1;
      const lead = TIP_BOW * clamp01((a - SHEAR_FROM) / (Y_END - END_ROLL - SHEAR_FROM));
      const xi = xin(a), row = [];
      for (let k = 0; k < K; k++) {
        const w = k / (K - 1);
        const x = xi + (ex - xi) * w;
        const y = sy * (a + lead * (1 - w * w));
        row.push(k === K - 1 ? [s * ex, ey, down ? r.zu : r.zt] : [s * x, y, zf(x, y)]);
      }
      return row;
    });
    return sheet(pts, down ? grainAlongX : grainAlongY, down ? underNormal : topNormal);
  };
  const top = strip(topZ, inner(TOP_IN_R), false);
  const under = strip((x, y) => lugUnder(y), inner(UNDER_IN_R), true);

  // Satin inner faces of the two lugs on this rail.
  const faces = [], ya = [], y0 = WALL_Y - 0.15, y1 = D.lugTipY - END_ROLL;
  const nSeg = Math.ceil((y1 - y0) / 0.35);
  for (let k = 0; k < nSeg; k++) ya.push(y0 + (y1 - y0) * (k / nSeg));
  for (const w of rollShares().reverse()) ya.push(y1 + END_ROLL * w);
  const Vface = 11;
  for (const sy of [1, -1]) {
    const pts = ya.map((y) => {
      const zt = topZ(IN_X, y), zu = lugUnder(y);
      return Array.from({ length: Vface }, (_, j) => [s * IN_X, sy * y, zu + (zt - zu) * (j / (Vface - 1))]);
    });
    faces.push(sheet(
      pts,
      (p, out) => { out[0] = p[1] / BRUSH_TILE; out[1] = p[2] / BRUSH_TILE; },
      (x, y, z, n3) => { n3[0] = -s; n3[1] = 0; n3[2] = 0; },
    ));
  }
  return { flank, top, under, faces: merge(faces), rows };
}

/** Closures between the lugs at 12 and 6 (flat wall, top, underside) plus recessed bezel-seating collar. */
function between() {
  const walls = [], tops = [], floors = [], nx = 22;
  const xs = Array.from({ length: nx + 1 }, (_, j) => -IN_X + 2 * IN_X * (j / nx));
  for (const sy of [1, -1]) {
    const zTop = lugTop(WALL_Y);
    walls.push(sheet(
      [0, 0.5, 1].map(t => xs.map(x => [x, sy * WALL_Y, zTop * t])),
      (p, out) => { out[0] = p[0] / BRUSH_TILE; out[1] = p[2] / BRUSH_TILE; },
      (x, y, z, n) => { n[0] = 0; n[1] = sy; n[2] = 0; },
    ));
    const y0 = 10.5;
    tops.push(sheet(
      [0, 0.25, 0.5, 0.75, 1].map(t => xs.map(x => { const y = sy * (y0 + (WALL_Y - y0) * t); return [x, y, lugTop(y)]; })),
      grainAlongY, topNormal,
    ));
    floors.push(sheet(
      [0, 0.5, 1].map(t => xs.map(x => {
        const yi = Math.sqrt(UNDER_IN_R * UNDER_IN_R - x * x);
        return [x, sy * (yi + (WALL_Y - yi) * t), 0];
      })),
      grainAlongX,
      (x, y, z, n) => { n[0] = 0; n[1] = 0; n[2] = -1; },
    ));
  }
  // Cylindrical flange tucked cleanly inside bezelBaseR (19.45) to block daylight through the 0.05 mm bezel gap.
  const collar = lathe([
    [[COLLAR_R, COLLAR_Z0], [COLLAR_R, COLLAR_Z1]],
    [[COLLAR_R, COLLAR_Z1], [TOP_IN_R, COLLAR_Z1]],
  ], { segs: 96 });
  return { wall: merge(walls), top: merge(tops), floor: merge(floors), collar };
}

/** Spring bars between each pair of lugs, seated along the end-link line. */
function springBars() {
  const [y, z] = underLugTop(BAR_Y, BAND.topGap + BAND.thicknessUp);
  const half = IN_X + 0.3, sh = 1.1, bars = [];
  const run = [
    [0.42, -half], [0.42, -half + sh], [BAR_R - 0.06, -half + sh], [BAR_R, -half + sh + 0.06],
    [BAR_R, half - sh - 0.06], [BAR_R - 0.06, half - sh], [0.42, half - sh], [0.42, half],
  ];
  for (const sy of [1, -1]) {
    const g = lathe([run.slice(0, 2), run.slice(1, 3), run.slice(2, 6), run.slice(5, 7), run.slice(6, 8)], { segs: 36 });
    g.rotateY(Math.PI / 2);
    g.translate(0, sy * y, z);
    bars.push(g);
  }
  return { geo: merge(bars), y, z };
}

/**
 * Outer plan reach (positive |x| on the -X side) of a 9 o'clock integral crown guard as a function of |y|.
 * Clean outer plateau at D.guardX1 (22.10) over |y| = 4.0..5.95, then a rounded shoulder and tangential concave
 * sweep settling smoothly inside caseFlankX(y) at GUARD_BLEND_Y (matching front.png and side.jpg).
 */
function guardReach(ay) {
  const fx = caseFlankX(ay);
  if (ay <= GUARD_SHOULDER_Y) {
    const tIn = smooth01((ay - D.guardInnerY) / 0.40);
    return D.guardX1 - 0.10 * (1 - tIn);
  }
  // Excess protrusion over the mid-case flank decays with a smooth concave-tangential curve (zero slope at u = 1).
  const u = clamp01((ay - GUARD_SHOULDER_Y) / (GUARD_BLEND_Y - GUARD_SHOULDER_Y));
  const peakProj = D.guardX1 - caseFlankX(GUARD_SHOULDER_Y);
  // Smooth rounded shoulder (u < 0.16) transitioning into a sleek concave decay (1 - u)^2.35 down to -0.08 mm inside flank.
  const shoulder = 1 - smooth01(u / 0.22);
  const tail = Math.pow(1 - u, 2.35);
  const w = tail * (1 - 0.18 * (1 - shoulder) * u);
  const proj = peakProj * w - 0.08 * smooth01((u - 0.72) / 0.28);
  return fx + proj;
}

/**
 * Closed (x, z) cross-section loop for a 9 o'clock crown guard at distance `ay` from y = 0.
 * Returns `NJ` points `[x_abs, z]` (x_abs > 0; placed at x = -x_abs), ordered anticlockwise in (x_abs, z):
 *   buried inner root -> bottom underside -> bottom roll-under -> sleek convex outer nose -> broad gleaming upper
 *   bevel climbing under the rotating bezel -> buried inner root.
 * As the guard tapers back toward caseFlankX(ay) (tOut -> 0), the section morphs smoothly into the mid-case flank
 * profile so reflections blend seamlessly with zero visible shelf or step.
 */
function guardSection(ay, NJ) {
  const fx = caseFlankX(ay);
  const xRoot = fx - GUARD_OVERLAP;
  const xOut = Math.max(xRoot + 0.6, guardReach(ay));
  const proj = Math.max(0, xOut - fx);
  const tOut = clamp01(proj / (D.guardX1 - caseFlankX(5.0)));

  // Morph smoothly from the sculpted sleek guard nose (tOut = 1) into the mid-case flank profile (tOut = 0).
  const zTopRoot = GUARD_TOP_ROOT;
  const zTopNose = GUARD_TOP_NOSE + (6.08 - GUARD_TOP_NOSE) * Math.pow(1 - tOut, 0.85);
  const zBotRoot = 0.05;
  const zBotOuter = 0.06 + 0.16 * tOut;
  const zBotNose = GUARD_BOT_NOSE - (GUARD_BOT_NOSE - 0.35) * Math.pow(1 - tOut, 0.85);
  const zMid = D.crownZ + (D.caseTop * SECTION_F - D.crownZ) * (1 - tOut);

  const pts = [];
  const pushArc = (x0, z0, x1, z1, cx, cz, n, skipFirst = false) => {
    for (let k = skipFirst ? 1 : 0; k <= n; k++) {
      const t = k / n, mt = 1 - t;
      pts.push([
        mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
        mt * mt * z0 + 2 * mt * t * cz + t * t * z1,
      ]);
    }
  };
  // At tOut = 1: broad sweeping upper bevel from xOut (22.10) inward to xTopCrest (~19.1).
  // At tOut = 0: matches the mid-case flank's tight ROLL_TOP (0.22) and ROLL_BOT (1.15).
  const xShoulderBot = xOut - (1.05 * (1 - tOut) + 1.05 * tOut);
  const xShoulderTop = xOut - (0.24 * (1 - tOut) + 0.58 * tOut);
  const xTopCrest = Math.min(xShoulderTop - 0.08, fx - 0.24);

  // 1. Buried bottom to underside outer shoulder (matches back.jpg's flat guard underside)
  pushArc(xRoot, zBotRoot, xShoulderBot, zBotOuter, 0.5 * (xRoot + xShoulderBot), zBotRoot, 5, false);
  // 2. Smooth lower bevel / roll-under climbing onto the lower nose ridge
  pushArc(xShoulderBot, zBotOuter, xOut - 0.03, zBotNose + 0.22, xOut - 0.18 * tOut - 0.06, zBotOuter + 0.16, 7, true);
  // 3. Sleek convex vertical outer nose face centered on crownZ (catches crisp 3-tone side reflections)
  pushArc(xOut - 0.03, zBotNose + 0.22, xOut - 0.04, zTopNose - 0.22, xOut + 0.12 * tOut + 0.04 * (1 - tOut), zMid, 8, true);
  // 4. Crisp rounded upper nose ridge turning onto the broad gleaming upper bevel (front-guards.png, crown.jpg)
  pushArc(xOut - 0.04, zTopNose - 0.22, xShoulderTop, zTopNose + 0.34 * tOut + 0.04, xOut - 0.04, zTopNose + 0.16 * tOut + 0.03, 7, true);
  // 5. Broad mirror-polished upper bevel sweeping gracefully up to just under the rotating bezel skirt
  pushArc(
    xShoulderTop, zTopNose + 0.34 * tOut + 0.04,
    xTopCrest, zTopRoot - 0.04,
    0.5 * (xShoulderTop + xTopCrest), 0.5 * (zTopNose + 0.34 * tOut + zTopRoot) + 0.08 * tOut,
    7, true,
  );
  // 6. Tucked flat top into mid-case root (safely below D.caseTop = 6.30 and D.bezelZ0 = 6.35)
  pushArc(xTopCrest, zTopRoot - 0.04, xRoot, zTopRoot - 0.14, 0.5 * (xTopCrest + xRoot), zTopRoot - 0.06, 3, true);
  // 7. Buried inner closing wall inside the mid-case
  pushArc(xRoot, zTopRoot - 0.14, xRoot, zBotRoot, xRoot - 0.15, zMid, 4, true);
  pts.pop();

  // Resample uniformly by arc length to exact NJ points so adjacent y-rows align cleanly.
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1], b = pts[i % pts.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[pts.length];
  const out = [];
  let seg = 0;
  for (let j = 0; j < NJ; j++) {
    const target = (total * j) / NJ;
    while (seg < pts.length - 1 && cum[seg + 1] < target) seg++;
    const segLen = cum[seg + 1] - cum[seg] || 1;
    const f = (target - cum[seg]) / segLen;
    const a = pts[seg], b = pts[(seg + 1) % pts.length];
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return out;
}

/**
 * One integral crown guard on the 9 o'clock (-X) flank; sy = +1 (upper, toward 12) or -1 (lower, toward 6).
 * Built as a single closed, smooth, curved-normal gridGeo shell (no flat caps) overlapping deeply into the mid-case.
 */
function buildCrownGuard(sy) {
  const NJ = 40;
  const rows = [];

  const baseSec = guardSection(D.guardInnerY, NJ);
  const cx0 = baseSec.reduce((s, p) => s + p[0], 0) / NJ;
  const cz0 = baseSec.reduce((s, p) => s + p[1], 0) / NJ;

  // 1. Crisp, subtly bowed inner crown-facing wall at |y| = D.guardInnerY (curved normals, machined Rolex crispness).
  const nCap = 5;
  for (let k = 0; k < nCap; k++) {
    const r = (k + 0.04) / nCap;
    const shrink = 0.02 + 0.90 * Math.sin((Math.PI / 2) * r);
    const bulge = 0.025 * (1 - r * r);
    const y = sy * (D.guardInnerY - bulge);
    rows.push(baseSec.map(([xa, z]) => [-(cx0 + (xa - cx0) * shrink), y, cz0 + (z - cz0) * shrink]));
  }

  // 2. Crisp 0.18 mm rounded bevel turning from the inner crown-facing wall onto the guard body.
  const nFillet = 6;
  for (let k = 1; k <= nFillet; k++) {
    const a = (Math.PI / 2) * (k / nFillet);
    const ay = D.guardInnerY + GUARD_INNER_FILLET * (1 - Math.cos(a));
    const sec = guardSection(ay, NJ);
    const cx = sec.reduce((s, p) => s + p[0], 0) / NJ;
    const cz = sec.reduce((s, p) => s + p[1], 0) / NJ;
    const scale = 0.92 + 0.08 * Math.sin(a);
    rows.push(sec.map(([xa, z]) => [-(cx + (xa - cx) * scale), sy * ay, cz + (z - cz) * scale]));
  }

  // 3. Main body sweeping from the inner bevel across the nose plateau and concave shoulder smoothly into the flank.
  const yStart = D.guardInnerY + GUARD_INNER_FILLET;
  const nBody = 40;
  for (let k = 1; k <= nBody; k++) {
    const t = k / nBody;
    const ay = yStart + (GUARD_BLEND_Y - yStart) * t;
    const sec = guardSection(ay, NJ);
    rows.push(sec.map(([xa, z]) => [-xa, sy * ay, z]));
  }

  // 4. Close the outer buried end inside the mid-case flank so the mesh is watertight.
  const endSec = guardSection(GUARD_BLEND_Y, NJ);
  const cx1 = endSec.reduce((s, p) => s + p[0], 0) / NJ;
  const cz1 = endSec.reduce((s, p) => s + p[1], 0) / NJ;
  for (const s of [0.6, 0.04]) {
    rows.push(endSec.map(([xa, z]) => [-(cx1 + (xa - cx1) * s), sy * (GUARD_BLEND_Y + 0.08), cz1 + (z - cz1) * s]));
  }

  const build = (flip) => gridGeo(
    rows.length, NJ,
    (i, j, out) => { const p = rows[i][j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => { out[0] = i / (rows.length - 1); out[1] = j / NJ; },
    { closedJ: true, flip },
  );

  // Auto-orient outward by checking (P - centroid) . N so both +Y and -Y guards are guaranteed outward-facing.
  let g = build(false);
  const P = g.attributes.position, N = g.attributes.normal;
  let mx = 0, my = 0, mz = 0;
  for (let k = 0; k < P.count; k++) { mx += P.getX(k); my += P.getY(k); mz += P.getZ(k); }
  mx /= P.count; my /= P.count; mz /= P.count;
  let dot = 0;
  for (let k = 0; k < P.count; k++) {
    dot += (P.getX(k) - mx) * N.getX(k) + (P.getY(k) - my) * N.getY(k) + (P.getZ(k) - mz) * N.getZ(k);
  }
  if (dot < 0) { g.dispose(); g = build(true); }
  return g;
}

/** Trapezoid tooth of the 24-flute Triplock crown: 1 on valley floor, 0 on land, smooth slope between. */
function fluteCut(phi) {
  const u = (D.crownFlutes * phi / TAU) % 1;
  const d = Math.abs(((u % 1) + 1) % 1 - 0.5) * 2;
  return 1 - smooth01((d - CROWN_VALLEY) / (2 * CROWN_SLOPE));
}

/** Circle polygon in 2D (anticlockwise) for each of the 3 equal Triplock dots. */
function dotPoly(cx, cy, r, n = 16) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

/**
 * 9 o'clock (-X) Triplock screw-down crown:
 * Built along local +Z from inner face (z = 0) to outer tip (z = L), then rotated by rotation.y = -Math.PI / 2
 * so local +Z points along world -X, local +X points along world +Z (dial), and local +Y points along world +Y.
 * Mapping 2D emblem (u = right, v = up) -> local (v, -u) has determinant +1 (non-mirrored) and stands upright
 * toward +Z (dial) when viewing the 9 o'clock crown from -X!
 */
function crown(M) {
  const R = D.crownR;
  const L = D.crownX1 - D.crownX0; // 3.95 mm
  const n = D.crownFlutes;         // 24
  const Rv = R - CROWN_FLUTE_DEPTH;
  const zFace = L - CROWN_RELIEF;

  // Outer profile: inner chamfer -> straight 24-flute body -> conical scalloped bevel -> smooth Triplock dome collar.
  const run = [];
  for (let i = 0; i <= 7; i++) run.push([Rv + (R - Rv) * (i / 7), 0.36 * (i / 7)]);
  for (let i = 1; i <= 6; i++) run.push([R, 0.36 + (2.46 - 0.36) * (i / 6)]);
  for (let i = 1; i <= 10; i++) run.push([R + (2.68 - R) * (i / 10), 2.46 + (3.10 - 2.46) * (i / 10)]);
  // Smooth rounded shoulder from (r=2.68, z=3.10) to end-face rim (r=2.16, z=zFace) matching front-guards.png & crown.jpg.
  const rEdge = 2.16;
  for (let i = 1; i <= 9; i++) {
    const a = (Math.PI / 2) * (i / 9);
    const r = rEdge + (2.68 - rEdge) * Math.cos(a);
    const z = 3.10 + (zFace - 3.10) * Math.sin(a);
    run.push([r, z]);
  }

  const body = lathe([run], {
    segs: n * 14,
    mod: (r, z, phi) => [Math.min(r, R - CROWN_FLUTE_DEPTH * fluteCut(phi)), z],
    shade: (r, z, phi) => 1 - 0.55 * fluteCut(phi) * clamp01((r - Rv) / 0.16),
  });

  const plain = lathe([
    [[CROWN_TUBE_R, 0], [Rv, 0]],                    // inner back face of crown body
    [[CROWN_TUBE_R, -2.3], [CROWN_TUBE_R, 0.04]],    // crown tube extending deep inside -X mid-case flank
  ], { segs: 72 });

  const end = lathe([[[rEdge, zFace], [1.45, zFace], [0.75, zFace], [0, zFace]]], { segs: 72 });

  // End-face relief: raised Rolex coronet over THREE EQUAL Triplock dots curved gently along the bottom rim (crown.jpg).
  const marks = coronetShapes(2.25, 0, 0.36, 14);
  marks.push(
    dotPoly(-0.66, -1.04, CROWN_DOT_R, 14),
    dotPoly(0.00, -1.24, CROWN_DOT_R, 14),
    dotPoly(0.66, -1.04, CROWN_DOT_R, 14),
  );
  // (u, v) -> local (x = v, y = -u): under rotation.y = -PI/2, local +X -> world +Z (dial up), det = +1 (not mirrored).
  const relief = merge(marks.map(poly => bevelPlate(poly.map(([u, v]) => [v, -u]), zFace - 0.02, L, 0.028)));

  const g = new THREE.Group();
  g.name = 'crown';
  g.add(
    part(body, M.polishedAO, 'crown flutes'),
    part(plain, M.polished, 'crown neck'),
    part(end, M.satin, 'crown end'),
    part(relief, M.polished, 'crown coronet and triplock dots'),
  );
  g.rotation.y = -Math.PI / 2;
  g.position.set(D.crownSide * D.crownX0, 0, D.crownZ);
  return g;
}

function triangles(group) {
  let n = 0;
  group.traverse((o) => {
    if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  return Math.round(n);
}

export function buildCase({ M, finish, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'case';

  const marks = flankMarks();
  const right = rail(1, marks);
  const left = rail(-1, marks);
  const mid = between();
  const bars = springBars();
  const guards = merge([buildCrownGuard(1), buildCrownGuard(-1)]);

  group.add(
    part(merge([right.flank, left.flank]), M.polished, 'case flanks'),
    part(guards, M.polished, 'crown guards'),
    part(merge([right.top, left.top, mid.top]), M.brushed, 'case and lug tops'),
    part(merge([right.under, left.under, mid.floor]), M.brushed, 'case underside'),
    part(merge([right.faces, left.faces]), M.satin, 'lug inner faces'),
    part(mid.wall, M.brushed, 'case wall between the lugs'),
    part(mid.collar, M.satin, 'bezel seating collar'),
    part(bars.geo, M.satin, 'spring bars'),
    crown(M),
  );

  // Measure real built geometry for report.case and geometric checks.
  const r3 = (v) => +v.toFixed(3);
  const rows = right.rows;
  const mid3 = rows[(rows.length - 1) / 2];
  const near = (y) => rows.reduce((b, r) => (Math.abs(r.y - y) < Math.abs(b.y - y) ? r : b));
  const lug = rows.filter(r => Math.abs(r.y) > WALL_Y);
  const yStart = D.lugTipY - END_ROLL;

  // Measure built crown guards bounding box to verify placement, bezel clearance and flank overlap.
  guards.computeBoundingBox();
  const gBox = guards.boundingBox;

  const figures = {
    across9to3: r3(2 * Math.max(...rows.map(r => r.x))),
    lugTipToLugTip: r3(2 * endAt(IN_X)),
    acrossAt12: r3(2 * near(12).x),
    acrossAt16: r3(2 * near(16).x),
    acrossAt20: r3(2 * near(20).x),
    lugWidthAtTip: r3(rows[0].x - IN_X),
    lugTopWidthAt20: r3(near(20).tx - IN_X),
    lugUnderWidthMin: r3(Math.min(...lug.map(r => r.bx - IN_X))),
    lugThicknessWhereTheTopRolls: r3(topZ(IN_X, yStart) - lugUnder(yStart)),
    lugTipThicknessDims: r3(lugTop(D.lugTipY) - lugUnder(D.lugTipY)),
    endRoll: END_ROLL,
    topEdgeAt3: r3(mid3.tx),
    underEdgeAt3: r3(mid3.bx),
    sectionWidestAt: r3(SECTION_F),
    wallY: WALL_Y,
    topInnerR: r3(TOP_IN_R),
    underInnerR: r3(UNDER_IN_R),
    springBar: { y: r3(bars.y), z: r3(bars.z), r: BAR_R },
    crownGuards: {
      side: D.crownSide,
      minX: r3(gBox.min.x),
      maxX: r3(gBox.max.x),
      maxZ: r3(gBox.max.z),
      minZ: r3(gBox.min.z),
      innerY: D.guardInnerY,
      outerBlendY: GUARD_BLEND_Y,
    },
    crown: {
      side: D.crownSide,
      flutes: D.crownFlutes,
      r: D.crownR,
      valleyR: r3(D.crownR - CROWN_FLUTE_DEPTH),
      x0: r3(D.crownSide * D.crownX0),
      x1: r3(D.crownSide * D.crownX1),
      z: D.crownZ,
      neckR: CROWN_TUBE_R,
      triplockDots: 3,
    },
    flankRows: rows.length,
    triangles: triangles(group),
  };

  if (report) {
    report.case = figures;
    const warn = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
    warn(Math.abs(figures.across9to3 - 2 * D.caseR) <= 0.05, `case is ${figures.across9to3} across, not ${2 * D.caseR}`);
    warn(Math.abs(figures.lugTipToLugTip - 2 * D.lugTipY) <= 0.05, `lugs are ${figures.lugTipToLugTip} tip to tip`);
    warn(Math.min(...rows.map(r => Math.min(r.bx, r.tx) - IN_X)) >= -1e-6, 'flank edge crosses lug inner face');
    warn(figures.lugUnderWidthMin >= 0.8, `lug underside is only ${figures.lugUnderWidthMin} wide`);
    warn(TOP_IN_R <= D.bezelBaseR - 1, 'case top stops short of bezel');
    warn(UNDER_IN_R <= D.backR, 'case underside stops short of case back');
    warn(WALL_Y > UNDER_IN_R + 0.2 && Math.hypot(IN_X, WALL_Y) <= D.bezelBaseR, 'wall between lugs is out of bounds');
    warn(figures.lugThicknessWhereTheTopRolls >= 1.5, `lug is only ${figures.lugThicknessWhereTheTopRolls} thick at end roll`);
    warn(D.crownSide === -1 && figures.crown.x1 < -D.guardX1 - 1.0, '9 o\'clock crown does not project past guards on -X');
    warn(gBox.max.z < D.bezelZ0 - 0.15, `crown guards reach z = ${figures.crownGuards.maxZ}, too close to bezelZ0 (${D.bezelZ0})`);
    warn(gBox.min.x <= -D.guardX1 + 0.15 && gBox.min.x >= -D.guardX1 - 0.25, `crown guard outer reach is ${figures.crownGuards.minX}, expected ~-${D.guardX1}`);
    warn(gBox.max.x > -caseFlankX(D.guardOuterY) + 0.3, 'crown guards do not overlap into -X flank by at least 0.3 mm');
    warn(bars.z - BAR_R > lugUnder(bars.y) + 0.3 && bars.z + BAR_R < lugTop(bars.y) - 0.3, 'spring bar is not inside lug');
    warn(figures.triangles <= 90000, `case triangle count ${figures.triangles} exceeds 90,000 budget`);
  }

  void finish; void renderer; void frozen;
  return { group };
}
