// Rolex GMT-Master II 126720VTNR ("Sprite"):
// - Rotating 24-click bidirectional bezel assembly (`bezelRing`, pressed via `press`):
//     * Crisp machine-milled 60-notch coin-edge Oystersteel outer ring (hard-creased tooth lands & concave
//       cylindrical scallops with vertex-colour AO) + continuous mirror-polished outer ceramic retaining collar
//     * Underside & hidden light-seal lip dropping into caseTop
//     * Inner polished steel retaining lip & inner wall dropping past the crystal gasket
//     * Monobloc two-colour black (18-24-6) & Sprite green (6-12-18) Cerachrom ceramic insert
//       with recessed satin platinum-PVD 24-hour graduations redrawn directly from ref/front.png,
//       split horizontally across the exact middle of 6 and 18
// - Fixed crystal & gasket assembly (never rotates with bezel):
//     * Flat sapphire crystal (`crystal`, `crystalUnderside`, `crystalEdgeBody`)
//     * Crystal-clear 3D convex 9 o'clock Cyclops lens dome (`crystalCyclops`, `crystalCyclopsRim`)
//     * Black crystal gasket (`crystalGasket`)
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, planarUV, merge, rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { PALETTE } from './finish.js';

// Local shape constants.
const RING_SEGS = 240;                    // inner steel retainer & gasket circumferential segments
const INSERT_SEGS = 360;                  // Cerachrom ceramic insert circumferential segments
const CRYSTAL_SEGS = 300;                 // sapphire crystal circumferential segments

const UNDER_R = 16.50;                    // inner radius of bezel underside & hidden light-seal collar
const WALL_FOOT = 8.20;                   // inner retaining wall runs 0.35 mm below D.gasketZ (8.55)
const SCALLOP_MILL_R = 0.96;              // cylindrical cutter radius carving 60 wide concave thumb-shaped hollows
const SCALLOP_Z_BOT = 6.42;               // lower arch apex of thumb hollows (continuous polished bottom rim below)
const SCALLOP_Z_TOP = 8.77;               // upper arch apex of thumb hollows (wavy collar framing Cerachrom insert)

// Cerachrom insert canvas mapping (+-19.0 mm covers r = 18.55 with margin).
const TEX_SIZE = 2048;
const UV_HALF = 19.0;
const NUM_R0 = 15.48;                     // inner radius of bezel numerals (~0.46 mm margin above insert inner 15.02)
const NUM_R1 = 18.20;                     // outer radius of bezel numerals (~0.35 mm margin below insert outer 18.55)
const NUM_H = NUM_R1 - NUM_R0;            // 2.72 mm radial height (~72–74% rendered insert radial width, matching ref/front.png)
const NUM_RMID = (NUM_R0 + NUM_R1) / 2;   // 16.84 mm
const STROKE_H = 0.45;                    // bold Rolex horizontal bar stroke width (~12.7% of insert width)
const STROKE_V = 0.56;                    // bold Rolex vertical stem stroke width (~15.9% of insert; mean ~19.5% of H)
const TRI_R0 = 15.46;                     // 12 o'clock inverted triangle apex radius
const TRI_R1 = 18.16;                     // 12 o'clock inverted triangle outer base radius
const TRI_W = 5.36;                       // 12 o'clock inverted triangle outer base width
const DOT_R = 0.45;                       // odd-hour dot radius (0.90 mm diameter)

// Sapphire optical tuning (additive shells).
const GLASS = { edge: 0.038, face: 1.05, inner: 0.35 };
const CYCLOPS_POWER = 2.95;               // rounded-rectangle Cyclops footprint matching front.png
const CYCLOPS_LIP = 0.065;                // crisp perimeter glass bevel step
const CYCLOPS_NR = 28;
const CYCLOPS_NT = 96;

const CLICK_ANGLE = TAU / D.bezelClicks;  // 15 deg per click

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/**
 * Smooth scalloped 60-notch Oystersteel bezel ring (ref/crown.jpg & ref/front.png):
 * Exact analytical 3D intersection of 60 tilted cylindrical thumb-scoop cutters (R = 0.96 mm) with the
 * smooth turned conical outer bezel skirt. Produces wide concave thumb-shaped hollows (up to 83% of pitch)
 * separated by narrow gleaming polished ridges (17%), arching smoothly to a continuous scalloped upper collar
 * and continuous bottom rim — zero square gear teeth or block protrusions.
 */
function buildSteelRing(M) {
  const N = D.bezelNotches;               // 60
  const pitch = TAU / N;                  // 6 deg
  const halfPitch = pitch / 2;
  const Rm = SCALLOP_MILL_R;

  // Uncut turned outer bezel profile rCone(z) from z = 6.35 (skirt base) to z = 8.86 (collar top).
  const rCone = (z) => {
    if (z < 6.62) {
      const t = Math.max(0, (z - D.bezelZ0) / (6.62 - D.bezelZ0));
      return 19.45 + 0.55 * Math.sin((Math.PI / 2) * t);
    }
    if (z < 7.15) return D.bezelR; // 20.00 mm outer waist
    const t = Math.min(1, (z - 7.15) / (8.86 - 7.15));
    return D.bezelR - 1.24 * Math.pow(t, 1.15);
  };
  // Tilted cylindrical cutter axis radius Rc(z), carving a smooth thumb-shaped scoop arching up to z = 8.77.
  const millRc = (z) => 20.38 - 0.36 * (z - 7.15);

  // Cosine-bunched height stations across [SCALLOP_Z_BOT .. SCALLOP_Z_TOP] for razor-smooth arched thumb tips.
  const nZ = 22;
  const zRows = [];
  for (let i = 0; i < nZ; i++) {
    const f = 0.5 * (1 - Math.cos((Math.PI * i) / (nZ - 1)));
    const z = SCALLOP_Z_BOT + (SCALLOP_Z_TOP - SCALLOP_Z_BOT) * f;
    const rc = rCone(z);
    const c = millRc(z);
    const depth = Math.max(0, rc - (c - Rm));
    let dphi = 0;
    if (depth > 1e-5) {
      const cosD = (rc * rc + c * c - Rm * Rm) / (2 * rc * c);
      if (cosD < 1) dphi = Math.min(halfPitch * 0.90, Math.acos(Math.max(-1, cosD)));
    }
    zRows.push({ z, rc, c, depth, dphi });
  }

  const geos = [];
  const nHollow = 12; // columns across each smooth concave thumb hollow
  const nRidge = 4;   // columns across each narrow mirror-polished ridge between hollows

  for (let k = 0; k < N; k++) {
    // Scallop hollow centres at 0, 6, 12, ... deg; narrow polished ridges at 3, 9, 15, ... deg.
    const phi0 = k * pitch;
    const phiNext = (k + 1) * pitch;

    // 1. Wide concave thumb-shaped hollow cut by tilted cylindrical mill (exact analytical cylinder surface).
    const hollow = gridGeo(
      nZ,
      nHollow + 1,
      (i, j, out) => {
        const { z, rc, c, dphi } = zRows[i];
        const u = -1 + (2 * j) / nHollow;
        const a = u * Math.max(1e-4, dphi);
        const phi = phi0 + a;
        let r = rc;
        if (dphi > 1e-4 && j > 0 && j < nHollow) {
          const sinA = Math.sin(a), cosA = Math.cos(a);
          const disc = Math.max(0, Rm * Rm - (c * sinA) * (c * sinA));
          r = Math.min(rc, c * cosA - Math.sqrt(disc));
        }
        out[0] = r * Math.cos(phi);
        out[1] = r * Math.sin(phi);
        out[2] = z;
      },
      (i, j, out) => { out[0] = j / nHollow; out[1] = i / (nZ - 1); },
      {
        flip: true,
        color: (i, j, out) => {
          const { depth } = zRows[i];
          const u = -1 + (2 * j) / nHollow;
          const bowl = Math.sqrt(Math.max(0, 1 - u * u));
          // Smooth silky concave bowl AO: deepest inside the hollow (~0.48), gleaming bright at the arched rim (~0.94).
          const dNorm = Math.min(1, depth / 0.58);
          const ao = 0.94 - 0.46 * dNorm * Math.pow(bowl, 0.85);
          out[0] = out[1] = out[2] = ao;
        },
      },
    );
    geos.push(hollow);

    // 2. Smooth uncut conical exterior forming the narrow polished ridges & wavy scalloped upper collar.
    //    Shares exact boundary vertices with hollow at j = 0 and j = nRidge (watertight, sharp machined edge).
    const ridge = gridGeo(
      nZ,
      nRidge + 1,
      (i, j, out) => {
        const { z, rc, dphi } = zRows[i];
        const phiA = phi0 + dphi;
        const phiB = phiNext - dphi;
        const phi = phiA + ((phiB - phiA) * j) / nRidge;
        out[0] = rc * Math.cos(phi);
        out[1] = rc * Math.sin(phi);
        out[2] = z;
      },
      (i, j, out) => { out[0] = j / nRidge; out[1] = i / (nZ - 1); },
      {
        flip: true,
        color: (i, j, out) => {
          const { z } = zRows[i];
          const v = z < 6.62 ? 0.80 + 0.18 * ((z - SCALLOP_Z_BOT) / (6.62 - SCALLOP_Z_BOT)) : 0.98;
          out[0] = out[1] = out[2] = v;
        },
      },
    );
    geos.push(ridge);
  }

  // Continuous polished lower bevel below the thumb hollows (z = 6.35 .. SCALLOP_Z_BOT).
  const lowerLip = lathe([[
    [19.35, D.bezelZ0],
    [19.45, D.bezelZ0],
    [rCone(SCALLOP_Z_BOT), SCALLOP_Z_BOT],
  ]], { segs: RING_SEGS, shade: () => 0.80 });
  geos.push(lowerLip);

  // Continuous smooth mirror-polished outer ceramic retaining collar above the thumb arches (SCALLOP_Z_TOP -> insert).
  const collar = lathe([[
    [rCone(SCALLOP_Z_TOP), SCALLOP_Z_TOP],
    [18.76, 8.86],
    [18.64, 8.89],
    [D.bezelInsertR1, 8.85],
    [D.bezelInsertR1 - 0.02, 8.65],
  ]], {
    segs: RING_SEGS,
    shade: () => 0.98,
  });
  geos.push(collar);

  const notchedGeo = merge(geos);

  // Flat underside facing caseTop + hidden vertical collar dropping 0.15 mm below caseTop to block
  // any light leak through the 0.05 mm bezel clearance slit.
  const underGeo = lathe([
    [[UNDER_R, D.caseTop - 0.15], [UNDER_R, D.bezelZ0]],
    [[UNDER_R, D.bezelZ0], [19.45, D.bezelZ0]],
  ], { segs: 180 });

  // Inner polished steel retaining lip right beside the flat sapphire crystal (r = 14.95..15.08)
  // plus hidden seat under the inner edge of the Cerachrom insert and inner wall running past gasket.
  const innerProfile = [
    [15.32, 9.20],
    [15.08, 9.40],
    [15.03, D.bezelTop + 0.015],
    [14.98, D.bezelTop + 0.015],
    [D.bezelInnerR, D.bezelTop - 0.04],
    [D.bezelInnerR, WALL_FOOT],
  ];
  const innerGeo = lathe([innerProfile], { segs: RING_SEGS });

  return [
    part(notchedGeo, M.polishedAO, 'bezelNotchedRing'),
    part(underGeo, M.polished, 'bezelUnderside'),
    part(innerGeo, M.polished, 'bezelInnerRetainer'),
  ];
}

// =================================================================================================
// Authentic bold Rolex GMT-Master II Cerachrom numeral outlines, calibrated directly from polar-unwarped
// ref/front.png measurements (H = 2.66 mm = 75.4% of 3.53 mm insert; vertical stems 0.58 mm, horizontal
// bars 0.47 mm -> mean 0.525 mm = 19.7% of digit height, 14.9% of insert width).
// Coordinates: u in [-w/2, +w/2] across glyph width, v in [0, h] from inner radius NUM_R0 to NUM_R1.
// =================================================================================================
const DIGIT_WIDTHS = {
  '0': 2.80,
  '1': 1.52,
  '2': 2.86,
  '4': 2.94,
  '6': 2.68,
  '8': 2.70,
};
const DIGIT_GAP = 0.48;

/** Sample a cubic Bezier curve from p0..p3 into `out`, skipping first point when `skipFirst`. */
function cubicPts(p0, p1, p2, p3, n, out, skipFirst = false) {
  for (let i = skipFirst ? 1 : 0; i <= n; i++) {
    const t = i / n, m = 1 - t;
    out.push([
      m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0],
      m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
}

/**
 * Trace a bold calligraphic closed stroke ribbon along centerline points `pts` (in mm, (u, v)),
 * with thicker vertical stems `swV` and crisp horizontal bars `swH` matching real Rolex Cerachrom glyphs.
 */
function ribbonPath(ctx, pts, swH, swV, X, Y, { startDir = null, endDir = null } = {}) {
  const n = pts.length;
  const left = [], right = [];
  for (let i = 0; i < n; i++) {
    let tx, ty;
    if (i === 0) {
      if (startDir) [tx, ty] = startDir;
      else { tx = pts[1][0] - pts[0][0]; ty = pts[1][1] - pts[0][1]; }
    } else if (i === n - 1) {
      if (endDir) [tx, ty] = endDir;
      else { tx = pts[n - 1][0] - pts[n - 2][0]; ty = pts[n - 1][1] - pts[n - 2][1]; }
    } else {
      const ax = pts[i][0] - pts[i - 1][0], ay = pts[i][1] - pts[i - 1][1];
      const la = Math.hypot(ax, ay) || 1;
      const bx = pts[i + 1][0] - pts[i][0], by = pts[i + 1][1] - pts[i][1];
      const lb = Math.hypot(bx, by) || 1;
      tx = ax / la + bx / lb;
      ty = ay / la + by / lb;
      if (Math.hypot(tx, ty) < 1e-5) { tx = bx; ty = by; }
    }
    const l = Math.hypot(tx, ty) || 1;
    tx /= l; ty /= l;
    // Unit left normal (unx, uny) = (-ty, tx); calligraphic half-width blends swV (vertical stem) and swH (horizontal bar).
    const unx = -ty, uny = tx;
    const half = 0.5 * Math.hypot(swV * unx, swH * uny);
    let scale = 1;
    if (i > 0 && i < n - 1) {
      const ax = pts[i][0] - pts[i - 1][0], ay = pts[i][1] - pts[i - 1][1];
      const la = Math.hypot(ax, ay) || 1;
      const cosHalf = Math.max(0.55, (ax / la) * tx + (ay / la) * ty);
      scale = 1 / cosHalf;
    }
    const nx = unx * half * scale, ny = uny * half * scale;
    left.push([pts[i][0] + nx, pts[i][1] + ny]);
    right.push([pts[i][0] - nx, pts[i][1] - ny]);
  }
  ctx.moveTo(X(left[0][0]), Y(left[0][1]));
  for (let i = 1; i < n; i++) ctx.lineTo(X(left[i][0]), Y(left[i][1]));
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(X(right[i][0]), Y(right[i][1]));
  ctx.closePath();
}

/** Add a rounded rectangle subpath (clockwise or counter-clockwise) in canvas pixels. */
function rrPath(ctx, x0, y0, x1, y1, r, ccw = false) {
  const rx = Math.min(r, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2);
  if (!ccw) {
    ctx.moveTo(x0 + rx, y0);
    ctx.lineTo(x1 - rx, y0);
    ctx.quadraticCurveTo(x1, y0, x1, y0 + rx);
    ctx.lineTo(x1, y1 - rx);
    ctx.quadraticCurveTo(x1, y1, x1 - rx, y1);
    ctx.lineTo(x0 + rx, y1);
    ctx.quadraticCurveTo(x0, y1, x0, y1 - rx);
    ctx.lineTo(x0, y0 + rx);
    ctx.quadraticCurveTo(x0, y0, x0 + rx, y0);
    ctx.closePath();
  } else {
    ctx.moveTo(x0 + rx, y0);
    ctx.quadraticCurveTo(x0, y0, x0, y0 + rx);
    ctx.lineTo(x0, y1 - rx);
    ctx.quadraticCurveTo(x0, y1, x0 + rx, y1);
    ctx.lineTo(x1 - rx, y1);
    ctx.quadraticCurveTo(x1, y1, x1, y1 - rx);
    ctx.lineTo(x1, y0 + rx);
    ctx.quadraticCurveTo(x1, y0, x1 - rx, y0);
    ctx.closePath();
  }
}

/**
 * Trace one Rolex GMT-Master II Cerachrom digit path in current canvas transform where:
 *   x_px = u * px (u: -w/2 left to +w/2 right)
 *   y_px = -(NUM_R0 + v) * px (v: 0 inner/bottom to NUM_H outer/top)
 * Returns the canvas fill rule ('nonzero' or 'evenodd') required for the traced path.
 */
function traceDigit(ctx, ch, px) {
  const w = DIGIT_WIDTHS[ch];
  const h = NUM_H;
  const hw = w / 2;
  const swH = STROKE_H;
  const swV = STROKE_V;
  const hsH = swH / 2;
  const hsV = swV / 2;
  const X = (u) => u * px;
  const Y = (v) => -(NUM_R0 + v) * px;
  // Normalized centerline helper: nx in [0, 1] -> u in [-hw + hsV, hw - hsV], ny in [0, 1] -> v in [hsH, h - hsH]
  const P = (nx, ny) => [-hw + hsV + nx * (w - swV), hsH + ny * (h - swH)];

  ctx.beginPath();

  if (ch === '0') {
    // Wide bold squared-with-rounded-corners Rolex Cerachrom '0' (ref/front.png: 10, 20).
    rrPath(ctx, X(-hw), Y(h), X(hw), Y(0), 0.72 * px, false);
    rrPath(ctx, X(-hw + swV), Y(h - swH), X(hw - swV), Y(swH), 0.28 * px, true);
    return 'evenodd';
  }

  if (ch === '1') {
    // Bold vertical pillar stem (swV = 0.58 mm) + crisp angled top-left flag (ref/front.png: 10, 12, 14, 16, 18).
    const stemR = hw;
    const stemL = hw - swV;
    ctx.moveTo(X(stemR), Y(0));
    ctx.lineTo(X(stemR), Y(h));
    ctx.lineTo(X(stemL - 0.16), Y(h));
    ctx.lineTo(X(-hw), Y(h - 0.66));
    ctx.lineTo(X(-hw), Y(h - 1.16));
    ctx.lineTo(X(stemL), Y(h - 0.64));
    ctx.lineTo(X(stemL), Y(0));
    ctx.closePath();
    return 'nonzero';
  }

  if (ch === '2') {
    // Authentic bold Rolex Cerachrom '2' (ref/front.png: 2, 12, 20, 22):
    // Open rounded-square upper bowl starting with a short bold left hook, wide flat-crowned top bar curving
    // smoothly around the chunky upper-right shoulder, gently sloping middle cross-stroke into a rounded left
    // knee, short bold vertical drop into a solid square bottom-left corner, and flat horizontal foot.
    const pts = [];
    cubicPts(P(0.02, 0.70), P(0.01, 0.94), P(0.11, 1.00), P(0.30, 1.00), 14, pts, false);
    cubicPts(P(0.30, 1.00), P(0.76, 1.00), P(1.00, 0.97), P(1.00, 0.75), 16, pts, true);
    cubicPts(P(1.00, 0.75), P(1.00, 0.56), P(0.89, 0.50), P(0.56, 0.47), 16, pts, true);
    cubicPts(P(0.56, 0.47), P(0.18, 0.43), P(0.02, 0.37), P(0.02, 0.16), 16, pts, true);
    pts.push(P(0.02, 0.00));
    ribbonPath(ctx, pts, swH, swV, X, Y, { startDir: [0, 1], endDir: [0, -1] });
    // Flat horizontal bottom foot wound clockwise (same as ribbonPath) so 'nonzero' unions solidly!
    const footL = -hw + 0.02 * (w - swV);
    ctx.moveTo(X(footL), Y(swH));
    ctx.lineTo(X(hw), Y(swH));
    ctx.lineTo(X(hw), Y(0));
    ctx.lineTo(X(footL), Y(0));
    ctx.closePath();
    return 'nonzero';
  }

  if (ch === '4') {
    // Bold authentic Rolex Cerachrom '4' (ref/front.png: 4, 14):
    // Chunky right vertical stem (swV), bold extended horizontal crossbar (swH), short vertical left wall
    // rising from the crossbar before angling cleanly up-right to meet the top of the stem.
    const stemR = hw - 0.42;
    const stemL = stemR - swV;
    const barB = 0.54;
    const barT = barB + swH;
    const leftX = -hw;
    const kneeV = 0.50 * h;
    const topJoinL = stemL - 0.22;

    ctx.moveTo(X(stemL), Y(0));
    ctx.lineTo(X(stemR), Y(0));
    ctx.lineTo(X(stemR), Y(barB));
    ctx.lineTo(X(hw), Y(barB));
    ctx.lineTo(X(hw), Y(barT));
    ctx.lineTo(X(stemR), Y(barT));
    ctx.lineTo(X(stemR), Y(h));
    ctx.lineTo(X(topJoinL), Y(h));
    ctx.lineTo(X(leftX), Y(kneeV + 0.12));
    ctx.lineTo(X(leftX), Y(barB));
    ctx.lineTo(X(stemL), Y(barB));
    ctx.closePath();

    // Inner counter: short vertical left rise from crossbar up to inner knee, then angled roof up to stemL
    const inLeft = leftX + swV;
    const inKneeV = kneeV - 0.06;
    ctx.moveTo(X(stemL), Y(barT));
    ctx.lineTo(X(inLeft), Y(barT));
    ctx.lineTo(X(inLeft), Y(inKneeV));
    ctx.lineTo(X(stemL), Y(h - swH * 0.96));
    ctx.closePath();
    return 'evenodd';
  }

  if (ch === '6') {
    // Wide bold rounded Rolex Cerachrom '6' (ref/front.png: 6, 16) with chunky vertical walls (swV).
    const pts = [];
    pts.push(P(0.93, 1.00));
    cubicPts(P(0.93, 1.00), P(0.44, 1.00), P(0.14, 1.00), P(0.02, 0.84), 12, pts, true);
    cubicPts(P(0.02, 0.84), P(0.00, 0.72), P(0.00, 0.28), P(0.02, 0.15), 14, pts, true);
    cubicPts(P(0.02, 0.15), P(0.11, 0.00), P(0.89, 0.00), P(0.98, 0.15), 16, pts, true);
    cubicPts(P(0.98, 0.15), P(1.01, 0.27), P(1.01, 0.45), P(0.93, 0.55), 14, pts, true);
    cubicPts(P(0.93, 0.55), P(0.82, 0.61), P(0.45, 0.61), P(0.02, 0.61), 12, pts, true);
    ribbonPath(ctx, pts, swH, swV, X, Y, { startDir: [-1, 0], endDir: [-1, 0] });
    return 'nonzero';
  }

  if (ch === '8') {
    // Wide bold squared-with-rounded-corners Rolex Cerachrom '8' (ref/front.png: 8, 18).
    const hwTop = hw - 0.10;
    const midY = 0.54 * h;
    const pinch = 0.15;
    const rTop = 0.62 * px;
    const rBot = 0.66 * px;

    ctx.moveTo(X(-hwTop) + rTop, Y(h));
    ctx.lineTo(X(hwTop) - rTop, Y(h));
    ctx.quadraticCurveTo(X(hwTop), Y(h), X(hwTop), Y(h) + rTop);
    ctx.lineTo(X(hwTop), Y(midY + 0.26));
    ctx.quadraticCurveTo(X(hwTop), Y(midY + 0.05), X(hwTop - pinch), Y(midY));
    ctx.quadraticCurveTo(X(hw), Y(midY - 0.05), X(hw), Y(midY - 0.26));
    ctx.lineTo(X(hw), Y(0) - rBot);
    ctx.quadraticCurveTo(X(hw), Y(0), X(hw) - rBot, Y(0));
    ctx.lineTo(X(-hw) + rBot, Y(0));
    ctx.quadraticCurveTo(X(-hw), Y(0), X(-hw), Y(0) - rBot);
    ctx.lineTo(X(-hw), Y(midY - 0.26));
    ctx.quadraticCurveTo(X(-hw), Y(midY - 0.05), X(-hwTop + pinch), Y(midY));
    ctx.quadraticCurveTo(X(-hwTop), Y(midY + 0.05), X(-hwTop), Y(midY + 0.26));
    ctx.lineTo(X(-hwTop), Y(h) + rTop);
    ctx.quadraticCurveTo(X(-hwTop), Y(h), X(-hwTop) + rTop, Y(h));
    ctx.closePath();

    // Inner counters respecting chunky swV vertical sides and bold swH horizontal bars
    rrPath(ctx, X(-hwTop + swV), Y(h - swH), X(hwTop - swV), Y(midY + swH * 0.44), 0.22 * px, true);
    rrPath(ctx, X(-hw + swV), Y(midY - swH * 0.44), X(hw - swV), Y(swH), 0.24 * px, true);
    return 'evenodd';
  }
  return 'nonzero';
}

/** Trace the 12 o'clock inverted triangle with softly rounded corners. */
function traceTriangle(ctx, px) {
  const rOut = TRI_R1 * px;
  const rIn = TRI_R0 * px;
  const hw = (TRI_W / 2) * px;
  const rc = 0.16 * px;

  const pts = [
    [-hw, -rOut],
    [hw, -rOut],
    [0, -rIn],
  ];
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const p = pts[i];
    const a = pts[(i + 2) % 3];
    const b = pts[(i + 1) % 3];
    let ax = a[0] - p[0], ay = a[1] - p[1];
    let bx = b[0] - p[0], by = b[1] - p[1];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    ax /= la; ay /= la; bx /= lb; by /= lb;
    const pA = [p[0] + ax * rc, p[1] + ay * rc];
    const pB = [p[0] + bx * rc, p[1] + by * rc];
    if (i === 0) ctx.moveTo(pA[0], pA[1]);
    else ctx.lineTo(pA[0], pA[1]);
    ctx.quadraticCurveTo(p[0], p[1], pB[0], pB[1]);
  }
  ctx.closePath();
}

/**
 * Draw all 24-hour Cerachrom graduations (12 triangle, 12 odd-hour dots, 11 even-hour numerals)
 * onto `ctx`, calling `paint(ctx)` on each traced shape so colour, bump, and PBR canvases stay
 * pixel-identical.
 */
function drawAllGraduations(ctx, size, paint) {
  const half = size / 2;
  const px = size / (2 * UV_HALF);

  // 0 deg (12 o'clock): inverted triangle
  ctx.save();
  ctx.translate(half, half);
  traceTriangle(ctx, px);
  paint(ctx, 'nonzero');
  ctx.restore();

  // Odd hours: 12 recessed circular dots at 15, 45, ..., 345 deg
  for (let h = 1; h < 24; h += 2) {
    const a = h * 15 * DEG;
    const cx = half + Math.sin(a) * NUM_RMID * px;
    const cy = half - Math.cos(a) * NUM_RMID * px;
    ctx.beginPath();
    ctx.arc(cx, cy, DOT_R * px, 0, TAU);
    ctx.closePath();
    paint(ctx, 'nonzero');
  }

  // Even hours: 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22 at 30, 60, ..., 330 deg
  for (let h = 2; h <= 22; h += 2) {
    const str = String(h);
    const centerDeg = h * 15;
    if (str.length === 1) {
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate(centerDeg * DEG);
      const rule = traceDigit(ctx, str, px);
      paint(ctx, rule);
      ctx.restore();
    } else {
      const w0 = DIGIT_WIDTHS[str[0]];
      const w1 = DIGIT_WIDTHS[str[1]];
      const total = w0 + DIGIT_GAP + w1;
      const off0 = -total / 2 + w0 / 2;
      const off1 = total / 2 - w1 / 2;
      const deg0 = centerDeg + (off0 / NUM_RMID) / DEG;
      const deg1 = centerDeg + (off1 / NUM_RMID) / DEG;
      for (const [ch, deg] of [[str[0], deg0], [str[1], deg1]]) {
        ctx.save();
        ctx.translate(half, half);
        ctx.rotate(deg * DEG);
        const rule = traceDigit(ctx, ch, px);
        paint(ctx, rule);
        ctx.restore();
      }
    }
  }
}

/** Paint the 2048x2048 Cerachrom colour, recessed bump, and packed PBR (R=clearcoat, G=roughness, B=metalness) maps. */
function makeCerachromTextures(renderer) {
  const maxAniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  const mkCanvas = () => {
    const c = document.createElement('canvas');
    c.width = c.height = TEX_SIZE;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    return { c, ctx };
  };

  // Unified silhouette alpha mask of ALL graduations (zero internal seams at stroke joins!).
  const mask = mkCanvas();
  mask.ctx.fillStyle = '#ffffff';
  drawAllGraduations(mask.ctx, TEX_SIZE, (ctx, rule) => {
    ctx.fill(rule);
  });

  // Inverted mask (opaque everywhere OUTSIDE the graduations) for clean inner-bevel emboss shading.
  const invMask = mkCanvas();
  invMask.ctx.fillStyle = '#000000';
  invMask.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  invMask.ctx.globalCompositeOperation = 'destination-out';
  invMask.ctx.drawImage(mask.c, 0, 0);
  invMask.ctx.globalCompositeOperation = 'source-over';

  // 1. Colour map: upper half (y < half -> model y > 0, hours 18..24..6) deep black ceramic;
  //    lower half (y >= half -> model y < 0, hours 6..12..18) rich Sprite green ceramic.
  const col = mkCanvas();
  col.ctx.fillStyle = PALETTE.cerachromBlack;
  col.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE / 2);
  col.ctx.fillStyle = PALETTE.cerachromGreen;
  col.ctx.fillRect(0, TEX_SIZE / 2, TEX_SIZE, TEX_SIZE / 2);

  // Fine sandblasted frosted satin platinum-PVD pattern tile (64x64) — luminous silver-grey, never flat white.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 64;
  const tctx = tile.getContext('2d', { willReadFrequently: true });
  const timg = tctx.createImageData(64, 64);
  const rand = rng(126720);
  const baseR = parseInt(PALETTE.bezelPlatinum.slice(1, 3), 16);
  const baseG = parseInt(PALETTE.bezelPlatinum.slice(3, 5), 16);
  const baseB = parseInt(PALETTE.bezelPlatinum.slice(5, 7), 16);
  for (let i = 0; i < 64 * 64; i++) {
    const jitter = Math.round((rand() - 0.5) * 26);
    timg.data[i * 4] = Math.max(0, Math.min(255, baseR + jitter));
    timg.data[i * 4 + 1] = Math.max(0, Math.min(255, baseG + jitter));
    timg.data[i * 4 + 2] = Math.max(0, Math.min(255, baseB + jitter));
    timg.data[i * 4 + 3] = 255;
  }
  tctx.putImageData(timg, 0, 0);
  const platPattern = col.ctx.createPattern(tile, 'repeat');

  // Build soft matte frosted platinum numeral layer clipped strictly to the unified mask silhouette.
  const plat = mkCanvas();
  plat.ctx.fillStyle = platPattern || PALETTE.bezelPlatinum;
  plat.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  plat.ctx.globalCompositeOperation = 'destination-in';
  plat.ctx.drawImage(mask.c, 0, 0);

  // Soft slightly raised rounded outer edge shading (ref/front.png: matte frosted grey-white interior
  // with a soft pillowed bright top-left rim catch-light and shaded bottom-right bevel, ZERO internal seams):
  plat.ctx.globalCompositeOperation = 'source-atop';
  const invWhite = mkCanvas();
  invWhite.ctx.fillStyle = '#ffffff';
  invWhite.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  invWhite.ctx.globalCompositeOperation = 'destination-out';
  invWhite.ctx.drawImage(mask.c, 0, 0);

  // Bright soft rounded rim catch-light along upper-left edge
  plat.ctx.save();
  plat.ctx.filter = 'blur(2.4px)';
  plat.ctx.globalAlpha = 0.56;
  plat.ctx.drawImage(invWhite.c, 2.0, 2.0);
  // Subtle all-around soft metallic rim glow
  plat.ctx.filter = 'blur(1.8px)';
  plat.ctx.globalAlpha = 0.22;
  plat.ctx.drawImage(invWhite.c, 0, 0);
  // Soft rounded shadow roll-off along bottom-right edge
  plat.ctx.filter = 'blur(2.6px)';
  plat.ctx.globalAlpha = 0.44;
  plat.ctx.drawImage(invMask.c, -2.0, -2.0);
  plat.ctx.restore();

  // Subtle dark hairline ceramic groove immediately outside the rounded numeral perimeter
  const darkRim = mkCanvas();
  darkRim.ctx.fillStyle = '#050708';
  darkRim.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  darkRim.ctx.globalCompositeOperation = 'destination-in';
  darkRim.ctx.drawImage(mask.c, 0, 0);
  col.ctx.save();
  col.ctx.filter = 'blur(1.8px)';
  col.ctx.globalAlpha = 0.72;
  col.ctx.drawImage(darkRim.c, 0, 0);
  col.ctx.restore();
  col.ctx.drawImage(plat.c, 0, 0);

  // 2. Bump map: flush ceramic = mid-grey (#888), crisp perimeter groove (#282828), softly raised
  //    rounded platinum lip (#ececec) settling to a frosted matte plateau (#cccccc).
  const bump = mkCanvas();
  bump.ctx.fillStyle = '#888888';
  bump.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  // Dark trench groove right outside the numeral edge
  const bumpGroove = mkCanvas();
  bumpGroove.ctx.fillStyle = '#242424';
  bumpGroove.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  bumpGroove.ctx.globalCompositeOperation = 'destination-in';
  bumpGroove.ctx.drawImage(mask.c, 0, 0);
  bump.ctx.save();
  bump.ctx.filter = 'blur(2.6px)';
  bump.ctx.globalAlpha = 0.90;
  bump.ctx.drawImage(bumpGroove.c, 0, 0);
  bump.ctx.restore();
  // Slightly raised rounded pillow edge inside the numeral mask
  const bumpBody = mkCanvas();
  bumpBody.ctx.fillStyle = '#d0d0d0';
  bumpBody.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  bumpBody.ctx.globalCompositeOperation = 'destination-in';
  bumpBody.ctx.drawImage(mask.c, 0, 0);
  bumpBody.ctx.globalCompositeOperation = 'source-atop';
  bumpBody.ctx.save();
  bumpBody.ctx.filter = 'blur(2.4px)';
  bumpBody.ctx.globalAlpha = 0.65;
  bumpBody.ctx.drawImage(invWhite.c, 0, 0);
  bumpBody.ctx.restore();
  bump.ctx.drawImage(bumpBody.c, 0, 0);

  // 3. Packed PBR map (Three.js MeshPhysicalMaterial channels):
  //    R = clearcoatMap   (255 = glossy ceramic glaze,  10 = 0.04 matte frosted platinum)
  //    G = roughnessMap   (22  = 0.086 glossy ceramic, 138 = 0.541 soft matte grey-white platinum)
  //    B = metalnessMap   (10  = 0.039 dielectric,      72 = 0.282 luminous matte platinum PVD)
  const pbr = mkCanvas();
  pbr.ctx.fillStyle = 'rgb(255, 22, 10)';
  pbr.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  const pbrPlat = mkCanvas();
  pbrPlat.ctx.fillStyle = 'rgb(10, 138, 72)';
  pbrPlat.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  pbrPlat.ctx.globalCompositeOperation = 'destination-in';
  pbrPlat.ctx.drawImage(mask.c, 0, 0);
  pbr.ctx.drawImage(pbrPlat.c, 0, 0);

  const toTex = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    t.anisotropy = maxAniso;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };

  return {
    colorTex: toTex(col.c, true),
    bumpTex: toTex(bump.c, false),
    pbrTex: toTex(pbr.c, false),
  };
}

/** Monobloc sloped two-colour Cerachrom ceramic insert seated flush inside the rotating steel ring. */
function buildCerachromInsert(renderer) {
  const r0 = D.bezelInsertR0;   // 15.02
  const r1 = D.bezelInsertR1;   // 18.55
  const z0 = D.bezelOuterZ;     // 8.85 (at outer edge r1)
  const z1 = D.bezelTop;        // 9.45 (at inner edge r0)
  const slope = (z1 - z0) / (r1 - r0);

  const insertProfile = [
    [r1, z0 - 0.14],
    [r1, z0 - 0.04],
    [r1 - 0.06, z0 + 0.01],
    [r1 - 0.12, z0 + 0.12 * slope],
    [17.45, z0 + (r1 - 17.45) * slope],
    [16.20, z0 + (r1 - 16.20) * slope],
    [r0 + 0.10, z1 - 0.10 * slope],
    [r0 + 0.04, z1 - 0.01],
    [r0, z1 - 0.05],
    [r0, z1 - 0.16],
  ];

  const geo = lathe([insertProfile], { segs: INSERT_SEGS });
  planarUV(geo, UV_HALF, 0, 0);

  const { colorTex, bumpTex, pbrTex } = makeCerachromTextures(renderer);

  // Bezel does NOT glow at night — intentionally no userData.lume tag.
  // Clearcoat & envMapIntensity are tempered (like dial.js's specularIntensity 0.55) so the sloped
  // black ceramic half reads deep jet black while the recessed platinum numerals read satin grey-white.
  const mat = new THREE.MeshPhysicalMaterial({
    name: 'cerachromBlackGreen',
    color: 0xffffff,
    map: colorTex,
    bumpMap: bumpTex,
    bumpScale: 0.34,
    roughness: 1.0,
    roughnessMap: pbrTex,
    metalness: 1.0,
    metalnessMap: pbrTex,
    clearcoat: 0.45,
    clearcoatMap: pbrTex,
    clearcoatRoughness: 0.08,
    specularIntensity: 0.55,
    envMapIntensity: 0.72,
    reflectivity: 0.6,
  });

  return part(geo, mat, 'bezelCerachromInsert');
}

// =================================================================================================
// Fixed flat sapphire crystal, crystal-clear 9 o'clock 3D convex Cyclops lens, and black gasket.
// All crystal/Cyclops mesh names start with 'crystal' (required by flat-stills.mjs).
// =================================================================================================

function glassBody(floor, gain, tintHex = 0x76838c, name = 'glassBody') {
  return new THREE.ShaderMaterial({
    name,
    uniforms: {
      tint: { value: new THREE.Color(tintHex) },
      floor: { value: floor },
      gain: { value: gain },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float floor; uniform float gain; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, floor + gain * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

function tuneGlass(M) {
  for (const [glass, k] of [[M.crystal, 1], [M.crystalInner, GLASS.inner]]) {
    glass.specularIntensity = GLASS.edge * k;
    if (glass.specularColor) {
      glass.specularColor.setRGB(0.72 * GLASS.face, 0.84 * GLASS.face, 1.0 * GLASS.face);
    }
  }
}

/**
 * Crystal-clear 3D convex Cyclops lens dome at 9 o'clock (x = -9.25).
 * Pure additive sapphire dome + razor-thin additive specular edge bevel strictly on the outer
 * perimeter (rho = 0.955..1.00) so head-on it shows ZERO dark patch or grey halo over the dial,
 * reading as a clear optical glass lens filled cleanly by the crisp date.
 */
function buildCyclops(M) {
  const cx = D.cyclopsX;            // -9.25
  const hw = D.cyclopsW / 2;        // 3.00
  const hh = D.cyclopsH / 2;        // 2.375
  const baseZ = D.glassTop;         // 10.00
  const rise = D.cyclopsRise;       // 0.62 (apex at 10.62)
  const exp = 2 / CYCLOPS_POWER;

  const perimeter = (theta) => {
    const ct = Math.cos(theta), st = Math.sin(theta);
    const sx = ct < 0 ? -1 : 1;
    const sy = st < 0 ? -1 : 1;
    return [
      sx * hw * Math.pow(Math.abs(ct), exp),
      sy * hh * Math.pow(Math.abs(st), exp),
    ];
  };

  const domeZ = (rho) => {
    const rim = 0.94;
    if (rho <= rim) {
      const u = rho / rim;
      return baseZ + CYCLOPS_LIP + (rise - CYCLOPS_LIP) * Math.pow(1 - u * u, 0.85);
    }
    const v = (rho - rim) / (1 - rim);
    return baseZ + 0.005 + (CYCLOPS_LIP - 0.005) * Math.cos(v * Math.PI * 0.5);
  };

  const rhos = [];
  for (let i = 0; i < CYCLOPS_NR; i++) {
    rhos.push(Math.sin((i / (CYCLOPS_NR - 1)) * Math.PI * 0.5));
  }

  const domeGeo = gridGeo(CYCLOPS_NR, CYCLOPS_NT, (i, j, out) => {
    const rho = rhos[i];
    const theta = TAU * j / CYCLOPS_NT;
    const [px, py] = perimeter(theta);
    out[0] = cx + rho * px;
    out[1] = rho * py;
    out[2] = domeZ(rho);
  }, (i, j, out) => {
    out[0] = j / CYCLOPS_NT;
    out[1] = rhos[i];
  }, { closedJ: true, flip: false });

  const cyclopsMat = M.crystal.clone();
  cyclopsMat.name = 'crystalCyclopsMat';
  cyclopsMat.specularIntensity = 0.14;
  cyclopsMat.specularColor = new THREE.Color(0.86, 0.93, 1.0);
  cyclopsMat.roughness = 0.006;

  const domeMesh = part(domeGeo, cyclopsMat, 'crystalCyclops', { cast: false, receive: false });
  domeMesh.renderOrder = 21;

  // Razor-thin (~0.13 mm) pure-additive glass edge catch at rho = 0.955..1.00 — completely clear
  // face-on (no grey fog or dark halo on the dial), catching a delicate sapphire rim glint at the edge.
  const rimRows = 6;
  const rimGeo = gridGeo(rimRows, CYCLOPS_NT, (i, j, out) => {
    const rho = 0.955 + 0.045 * (i / (rimRows - 1));
    const theta = TAU * j / CYCLOPS_NT;
    const [px, py] = perimeter(theta);
    out[0] = cx + rho * px;
    out[1] = rho * py;
    out[2] = domeZ(rho) - 0.004;
  }, (i, j, out) => {
    out[0] = j / CYCLOPS_NT;
    out[1] = i / (rimRows - 1);
  }, { closedJ: true, flip: false });

  const rimMat = new THREE.ShaderMaterial({
    name: 'crystalCyclopsRimMat',
    uniforms: {
      tint: { value: new THREE.Color(0xc8d8e6) },
      gain: { value: 0.34 },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vEdge;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalMatrix * normal;
        vV = -mv.xyz;
        vEdge = smoothstep(0.0, 0.45, uv.y) * smoothstep(1.0, 0.72, uv.y);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 tint; uniform float gain;
      varying vec3 vN; varying vec3 vV; varying float vEdge;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float a = vEdge * gain * (0.35 + 0.65 * f * f);
        gl_FragColor = vec4(tint * a, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const rimMesh = part(rimGeo, rimMat, 'crystalCyclopsRim', { cast: false, receive: false });
  rimMesh.renderOrder = 22;

  return [domeMesh, rimMesh];
}

/** Flat sapphire crystal (0.55 mm proud of bezelTop) + fixed 9 o'clock Cyclops dome. */
function buildCrystal(M) {
  const R = D.glassR, c = D.glassChamfer, T = D.glassTop;
  const shell = lathe([
    [[R, D.glassUnder], [R, T - c]],
    [[R, T - c], [R - c, T]],
    [[R - c, T], [R - c - 0.25, T], [0.25, T], [0, T]],
  ], { segs: CRYSTAL_SEGS });

  const under = lathe([
    [[0, D.glassUnder], [0.25, D.glassUnder], [R - 0.25, D.glassUnder], [R - 0.05, D.glassUnder]],
  ], { segs: 180 });

  const edge = lathe([
    [[R - 0.03, D.bezelTop - 0.15], [R - 0.03, T - c - 0.01]],
    [[R - 0.03, T - c - 0.01], [R - c - 0.01, T - 0.03]],
  ], { segs: CRYSTAL_SEGS });

  const g = new THREE.Group();
  g.name = 'crystal';
  const outerMesh = part(shell, M.crystal, 'crystal', { cast: false, receive: false });
  const innerMesh = part(under, M.crystalInner, 'crystalUnderside', { cast: false, receive: false });
  const edgeMesh = part(edge, glassBody(0.2, 0.3), 'crystalEdgeBody', { cast: false, receive: false });
  outerMesh.renderOrder = 20;
  innerMesh.renderOrder = 19;
  edgeMesh.renderOrder = 18;

  const cyclopsMeshes = buildCyclops(M);
  g.add(outerMesh, innerMesh, edgeMesh, ...cyclopsMeshes);
  return g;
}

/** Black gasket ring under the crystal's outer rim between rehautR and bezelInnerR. */
function buildGasket(M) {
  const r0 = D.rehautR - 0.03;
  const ring = lathe([
    [[r0, D.rehautZ - 0.02], [r0, D.gasketZ]],
    [[r0, D.gasketZ], [D.bezelInnerR + 0.10, D.gasketZ]],
  ], { segs: RING_SEGS });

  const idx = ring.index.array;
  for (let i = 0; i < idx.length; i += 3) {
    const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t;
  }
  const N = ring.attributes.normal;
  for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));

  return part(ring, M.gasket, 'crystalGasket', { cast: false, receive: true });
}

export function buildBezel({ M, finish, renderer, frozen = false, report }) {
  void finish;
  const group = new THREE.Group();
  group.name = 'bezel';

  tuneGlass(M);

  // Rotating sub-group: 60-notch steel bezel ring + inner retainer + black-and-green Cerachrom insert.
  const bezelRing = new THREE.Group();
  bezelRing.name = 'bezelRing';
  const steelMeshes = buildSteelRing(M);
  const insertMesh = buildCerachromInsert(renderer);
  bezelRing.add(...steelMeshes, insertMesh);

  // Fixed parts: flat sapphire crystal, 9 o'clock Cyclops lens dome, and black crystal gasket.
  const crystalGroup = buildCrystal(M);
  const gasketMesh = buildGasket(M);

  group.add(bezelRing, crystalGroup, gasketMesh);

  let clicks = 0;
  let targetAngle = 0;
  let currentAngle = 0;

  const bezelReport = {
    triangles: 0,
    notches: D.bezelNotches,
    clicks: 0,
    clickDegrees: 360 / D.bezelClicks,
    cerachromSplit: 'black upper (18-24-6), green lower (6-12-18), split across middle of 6 and 18',
    crystalProud: Math.round((D.glassTop - D.bezelTop) * 1e3) / 1e3,
    cyclopsApex: Math.round((D.glassTop + D.cyclopsRise) * 1e3) / 1e3,
    glass: GLASS,
  };

  const press = [
    {
      object: bezelRing,
      down() {
        clicks += 1;
        targetAngle = -clicks * CLICK_ANGLE;
        bezelReport.clicks = clicks;
        if (frozen) {
          currentAngle = targetAngle;
          bezelRing.rotation.z = currentAngle;
        }
      },
    },
  ];

  const tick = (date, dt) => {
    void date;
    if (frozen) return;
    const diff = targetAngle - currentAngle;
    if (Math.abs(diff) > 1e-4) {
      const k = 1 - Math.exp(-Math.min(0.05, Math.max(0, dt || 0)) * 18);
      currentAngle += diff * k;
      if (Math.abs(targetAngle - currentAngle) < 1e-4) currentAngle = targetAngle;
      bezelRing.rotation.z = currentAngle;
    }
  };

  const dispose = () => {
    const mat = insertMesh.material;
    if (mat) {
      if (mat.map) mat.map.dispose();
      if (mat.bumpMap) mat.bumpMap.dispose();
      if (mat.roughnessMap) mat.roughnessMap.dispose();
    }
  };

  if (report) {
    let triangles = 0;
    group.traverse((o) => {
      if (o.isMesh && o.geometry) {
        const g = o.geometry;
        triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
      }
    });
    bezelReport.triangles = Math.round(triangles);
    report.bezel = bezelReport;

    if (D.gasketZ - WALL_FOOT < 0.15) {
      report.warnings.push('bezel: inner retaining wall does not run at least 0.15 mm below gasket');
    }
    if (D.bezelInsertR0 >= D.bezelInsertR1) {
      report.warnings.push('bezel: Cerachrom insert radii are invalid');
    }
    if (D.bezelNotches !== 60 || D.bezelClicks !== 24) {
      report.warnings.push(`bezel: expected 60 notches and 24 clicks, got ${D.bezelNotches} and ${D.bezelClicks}`);
    }
    if (bezelReport.triangles > 120000) {
      report.warnings.push(`bezel: triangle count ${bezelReport.triangles} exceeds 120,000 budget`);
    }
  }

  return { group, tick, press, dispose, crystal: crystalGroup };
}
