// Rolex GMT-Master II 126720VTNR ("Sprite"):
// - Rotating 24-click bidirectional bezel assembly (`bezelRing`, pressed via `press`):
//     * 60-notch scalloped Oystersteel outer ring with vertex-colour AO + smooth retaining collar
//     * Underside & hidden light-seal lip dropping into caseTop
//     * Inner polished steel retaining lip & inner wall dropping past the crystal gasket
//     * Monobloc two-colour black (18-24-6) & Sprite green (6-12-18) Cerachrom ceramic insert
//       with recessed platinum-PVD 24-hour graduations split horizontally across the middle of 6 and 18
// - Fixed crystal & gasket assembly (never rotates with bezel):
//     * Flat sapphire crystal (`crystal`, `crystalUnderside`, `crystalEdgeBody`)
//     * 3D convex 9 o'clock Cyclops lens dome (`crystalCyclops`, `crystalCyclopsRim`)
//     * Black crystal gasket (`crystalGasket`)
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, planarUV, rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { PALETTE } from './finish.js';

// Local shape constants (bezel cross-section fillets, scallops, Cerachrom graduations, Cyclops dome).
const NOTCH_SEGS = D.bezelNotches * 12;   // 720 segments (12 per scallop) for smooth 60-notch flutes
const RING_SEGS = 240;                    // inner steel retainer & gasket circumferential segments
const INSERT_SEGS = 360;                  // Cerachrom ceramic insert circumferential segments
const CRYSTAL_SEGS = 300;                 // sapphire crystal circumferential segments

const UNDER_R = 16.50;                    // inner radius of bezel underside & hidden light-seal collar
const WALL_FOOT = 8.20;                   // inner retaining wall runs 0.35 mm below D.gasketZ (8.55)
const OUTER_COLLAR_R = 18.92;             // outer steel rim around Cerachrom before scallops begin
const SCALLOP_HALF_W = 0.72;              // fraction of half-pitch carved by each concave scallop (~72% scoop / 28% tooth)
const SCALLOP_DR = D.bezelR - D.bezelNotchR; // 0.45 mm radial scallop depth (20.00 -> 19.55)
const SCALLOP_DZ = 0.34;                  // downward scoop into upper bezel shoulder for crisp 3D dimples

// Cerachrom insert canvas mapping (+-19.0 mm covers r = 18.60 with margin).
const TEX_SIZE = 2048;
const UV_HALF = 19.0;
const NUM_R0 = 15.50;                     // inner radius of bezel numerals (measured on front.png)
const NUM_R1 = 18.15;                     // outer radius of bezel numerals (height 2.65 mm)
const NUM_H = NUM_R1 - NUM_R0;
const NUM_RMID = (NUM_R0 + NUM_R1) / 2;   // 16.825 mm
const NUM_STROKE = 0.46;                  // bold wide Cerachrom block stroke width, mm
const TRI_R0 = 15.45;                     // 12 o'clock inverted triangle apex radius
const TRI_R1 = 18.25;                     // 12 o'clock inverted triangle outer base radius
const TRI_W = 5.45;                       // 12 o'clock inverted triangle outer base width
const DOT_R = 0.43;                       // odd-hour dot radius (0.86 mm diameter)

// Sapphire optical tuning (same additive-shell approach as explorer/bezel.js).
const GLASS = { edge: 0.038, face: 1.05, inner: 0.35 };
const CYCLOPS_POWER = 2.85;               // superellipse exponent: rounded-rectangle Cyclops with C-inf smooth normals
const CYCLOPS_LIP = 0.075;                // crisp perimeter edge step before convex lens dome rises
const CYCLOPS_NR = 28;
const CYCLOPS_NT = 96;

const CLICK_ANGLE = TAU / D.bezelClicks;  // 15 deg per click

function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/**
 * 60-notch scalloped Oystersteel bezel ring + underside light seal + inner retaining lip.
 * Built inside `bezelRing` so the whole steel+Cerachrom bezel rotates cleanly as one unit.
 */
function buildSteelRing(M) {
  // Cross-section [r, z] anticlockwise (r right, z up) from lower inner underside edge, up the outer
  // notched skirt, across the thin polished steel collar (18.92..18.60), and tucked down 0.20 mm under
  // the outer rim of the Cerachrom insert so zero gap can ever appear.
  const outerProfile = [
    [19.30, D.bezelZ0],
    [19.45, D.bezelZ0],
    [19.65, 6.38],
    [19.86, 6.46],
    [19.96, 6.62],
    [19.99, 6.88],
    [20.00, 7.22],
    [20.00, 7.58],
    [19.99, 7.92],
    [19.94, 8.18],
    [19.84, 8.40],
    [19.68, 8.58],
    [19.48, 8.72],
    [19.26, 8.82],
    [19.06, 8.87],
    [18.92, 8.90],
    [18.76, 8.91],
    [18.63, 8.89],
    [18.58, 8.83],
    [18.56, 8.65],
  ];

  // Valley shape across one 6-degree pitch: valleys sit at 0, 6, 12, ... deg (matching front.png),
  // bright rounded polished tooth ridges sit at 3, 9, 15, ... deg.
  const scallopDepth = (phi) => {
    const u = ((phi * D.bezelNotches / TAU) % 1 + 1) % 1;
    const d = Math.min(u, 1 - u) * 2; // 0 at valley centre, 1 at tooth peak
    if (d >= SCALLOP_HALF_W) return 0;
    const c = 0.5 + 0.5 * Math.cos(Math.PI * (d / SCALLOP_HALF_W));
    return Math.pow(c, 0.68);
  };

  // Vertical/radial envelope along the outer skirt: zero on the thin bottom bevel and on the
  // continuous polished steel bezel collar around the Cerachrom insert; 1 across the notched flank.
  const skirtEnv = (r, z) => {
    const bot = smoothstep(6.39, 6.58, z);
    const top = smoothstep(OUTER_COLLAR_R, 19.46, r);
    return bot * top;
  };

  const upperEnv = (r, z) => {
    const zIn = smoothstep(7.40, 8.28, z);
    const rOut = smoothstep(OUTER_COLLAR_R, 19.28, r);
    return zIn * rOut;
  };

  const notchedGeo = lathe([outerProfile], {
    segs: NOTCH_SEGS,
    mod(r, z, phi) {
      const n = scallopDepth(phi);
      if (n <= 0) return [r, z];
      const e = skirtEnv(r, z);
      const u = upperEnv(r, z);
      return [r - SCALLOP_DR * e * n, z - SCALLOP_DZ * u * n];
    },
    shade(r, z, phi) {
      const n = scallopDepth(phi);
      const e = skirtEnv(r, z);
      const underShadow = 0.72 + 0.28 * smoothstep(6.35, 6.62, z);
      const scoopAO = 1.0 - 0.58 * e * Math.pow(n, 1.15);
      return underShadow * scoopAO;
    },
  });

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
// Custom Rolex GMT-Master II Cerachrom block numeral outlines (drawn in local mm: u in [-w/2, w/2],
// v in [0, h] with v = 0 at inner radius NUM_R0 and v = h at outer radius NUM_R1).
// =================================================================================================
const DIGIT_WIDTHS = {
  '0': 2.40,
  '1': 1.22,
  '2': 2.40,
  '4': 2.50,
  '6': 2.40,
  '8': 2.45,
};
const DIGIT_GAP = 0.48;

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
 * Trace one bold Rolex Cerachrom digit path in current canvas transform where:
 *   x_px = u * px (u: -w/2 left to +w/2 right)
 *   y_px = -(NUM_R0 + v) * px (v: 0 inner/bottom to NUM_H outer/top)
 */
function traceDigit(ctx, ch, px) {
  const w = DIGIT_WIDTHS[ch];
  const h = NUM_H;
  const hw = w / 2;
  const sw = NUM_STROKE;
  // Convert local (u, v) mm to canvas (x, y) px. Note y decreases as v increases (outward is -Y).
  const X = (u) => u * px;
  const Y = (v) => -(NUM_R0 + v) * px;

  ctx.beginPath();

  if (ch === '0') {
    rrPath(ctx, X(-hw), Y(h), X(hw), Y(0), 0.62 * px, false);
    rrPath(ctx, X(-hw + sw), Y(h - sw), X(hw - sw), Y(sw), 0.24 * px, true);
    return;
  }

  if (ch === '1') {
    // Crisp straight vertical stem on right + angled Rolex top-left flag/beak, no bottom serif.
    const stemL = hw - 0.50;
    const stemR = hw;
    ctx.moveTo(X(stemR), Y(0));
    ctx.lineTo(X(stemR), Y(h));
    ctx.lineTo(X(stemL - 0.16), Y(h));
    ctx.lineTo(X(-hw), Y(h - 0.58));
    ctx.lineTo(X(-hw), Y(h - 1.00));
    ctx.lineTo(X(stemL), Y(h - 0.62));
    ctx.lineTo(X(stemL), Y(0));
    ctx.closePath();
    return;
  }

  if (ch === '2') {
    // Wide squared Rolex '2': flat top bar with rounded right shoulder, bold straight diagonal
    // stepping down to bottom-left corner, and bold flat bottom bar.
    const rTop = 0.56 * px;
    const rTopIn = 0.18 * px;
    const midY = 0.56 * h;
    ctx.moveTo(X(-hw), Y(0));
    ctx.lineTo(X(hw), Y(0));
    ctx.lineTo(X(hw), Y(sw));
    ctx.lineTo(X(-hw + 0.76), Y(sw));
    // Inner diagonal up-right to inside of right shoulder (bold full stroke width)
    ctx.lineTo(X(hw - sw), Y(midY + 0.04));
    ctx.lineTo(X(hw - sw), Y(h - sw) + rTopIn);
    ctx.quadraticCurveTo(X(hw - sw), Y(h - sw), X(hw - sw) - rTopIn, Y(h - sw));
    ctx.lineTo(X(-hw + sw) + rTopIn, Y(h - sw));
    ctx.quadraticCurveTo(X(-hw + sw), Y(h - sw), X(-hw + sw), Y(h - sw) + rTopIn);
    ctx.lineTo(X(-hw + sw), Y(h - 0.64));
    ctx.lineTo(X(-hw), Y(h - 0.64));
    ctx.lineTo(X(-hw), Y(h) + rTop);
    ctx.quadraticCurveTo(X(-hw), Y(h), X(-hw) + rTop, Y(h));
    ctx.lineTo(X(hw) - rTop, Y(h));
    ctx.quadraticCurveTo(X(hw), Y(h), X(hw), Y(h) + rTop);
    ctx.lineTo(X(hw), Y(midY));
    ctx.quadraticCurveTo(X(hw), Y(midY - 0.34), X(hw - 0.36), Y(midY - 0.56));
    ctx.lineTo(X(-hw + 0.08), Y(0.64));
    ctx.quadraticCurveTo(X(-hw), Y(0.52), X(-hw), Y(0.36));
    ctx.closePath();
    return;
  }

  if (ch === '4') {
    // Closed bold Rolex '4' with flat horizontal top cap over stem+diagonal and extended crossbar.
    const stemL = 0.36;
    const stemR = 0.84;
    const barB = 0.56;
    const barT = 1.02;
    const diagTopL = 0.16;
    ctx.moveTo(X(stemL), Y(0));
    ctx.lineTo(X(stemR), Y(0));
    ctx.lineTo(X(stemR), Y(barB));
    ctx.lineTo(X(hw), Y(barB));
    ctx.lineTo(X(hw), Y(barT));
    ctx.lineTo(X(stemR), Y(barT));
    ctx.lineTo(X(stemR), Y(h));
    ctx.lineTo(X(diagTopL), Y(h));
    ctx.lineTo(X(-hw), Y(barT));
    ctx.lineTo(X(-hw), Y(barB));
    ctx.lineTo(X(stemL), Y(barB));
    ctx.closePath();

    // Inner triangular counter (CCW for evenodd)
    ctx.moveTo(X(stemL), Y(barT));
    ctx.lineTo(X(-hw + 0.60), Y(barT));
    ctx.lineTo(X(stemL), Y(h - 0.50));
    ctx.closePath();
    return;
  }

  if (ch === '6') {
    // Wide squared Rolex '6': flat top bar opening cleanly on right, straight spine, wide rounded bowl.
    const rOut = 0.58 * px;
    const rIn = 0.22 * px;
    const midT = 0.57 * h;
    const topEnd = hw - 0.08;
    ctx.moveTo(X(topEnd), Y(h));
    ctx.lineTo(X(-hw) + rOut, Y(h));
    ctx.quadraticCurveTo(X(-hw), Y(h), X(-hw), Y(h) + rOut);
    ctx.lineTo(X(-hw), Y(0) - rOut);
    ctx.quadraticCurveTo(X(-hw), Y(0), X(-hw) + rOut, Y(0));
    ctx.lineTo(X(hw) - rOut, Y(0));
    ctx.quadraticCurveTo(X(hw), Y(0), X(hw), Y(0) - rOut);
    ctx.lineTo(X(hw), Y(midT) + 0.48 * px);
    ctx.quadraticCurveTo(X(hw), Y(midT), X(hw) - 0.48 * px, Y(midT));
    ctx.lineTo(X(-hw + sw), Y(midT));
    ctx.lineTo(X(-hw + sw), Y(h - sw) + rIn);
    ctx.quadraticCurveTo(X(-hw + sw), Y(h - sw), X(-hw + sw) + rIn, Y(h - sw));
    ctx.lineTo(X(topEnd), Y(h - sw));
    ctx.closePath();

    // Lower bowl counter
    rrPath(ctx, X(-hw + sw), Y(midT - sw), X(hw - sw), Y(sw), 0.20 * px, true);
    return;
  }

  if (ch === '8') {
    // Wide squared Rolex '8' with slight waist pinch and upper loop slightly narrower than lower loop.
    const hwTop = hw - 0.08;
    const midY = 0.52 * h;
    const pinch = 0.14;
    const rTop = 0.52 * px;
    const rBot = 0.56 * px;

    ctx.moveTo(X(-hwTop) + rTop, Y(h));
    ctx.lineTo(X(hwTop) - rTop, Y(h));
    ctx.quadraticCurveTo(X(hwTop), Y(h), X(hwTop), Y(h) + rTop);
    ctx.lineTo(X(hwTop), Y(midY + 0.30));
    ctx.quadraticCurveTo(X(hwTop), Y(midY + 0.08), X(hwTop - pinch), Y(midY));
    ctx.quadraticCurveTo(X(hw), Y(midY - 0.08), X(hw), Y(midY - 0.30));
    ctx.lineTo(X(hw), Y(0) - rBot);
    ctx.quadraticCurveTo(X(hw), Y(0), X(hw) - rBot, Y(0));
    ctx.lineTo(X(-hw) + rBot, Y(0));
    ctx.quadraticCurveTo(X(-hw), Y(0), X(-hw), Y(0) - rBot);
    ctx.lineTo(X(-hw), Y(midY - 0.30));
    ctx.quadraticCurveTo(X(-hw), Y(midY - 0.08), X(-hwTop + pinch), Y(midY));
    ctx.quadraticCurveTo(X(-hwTop), Y(midY + 0.08), X(-hwTop), Y(midY + 0.30));
    ctx.lineTo(X(-hwTop), Y(h) + rTop);
    ctx.quadraticCurveTo(X(-hwTop), Y(h), X(-hwTop) + rTop, Y(h));
    ctx.closePath();

    // Upper & lower inner counters
    rrPath(ctx, X(-hwTop + sw), Y(h - sw), X(hwTop - sw), Y(midY + sw * 0.46), 0.20 * px, true);
    rrPath(ctx, X(-hw + sw), Y(midY - sw * 0.46), X(hw - sw), Y(sw), 0.22 * px, true);
    return;
  }
}

/** Trace the bold 12 o'clock inverted triangle with softly rounded corners. */
function traceTriangle(ctx, px) {
  const rOut = TRI_R1 * px;
  const rIn = TRI_R0 * px;
  const hw = (TRI_W / 2) * px;
  const rc = 0.16 * px;

  // Vertices in canvas coords (12 o'clock is -Y): top-left, top-right, bottom apex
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
  paint(ctx);
  ctx.restore();

  // Odd hours: 12 recessed circular dots at 15, 45, ..., 345 deg
  for (let h = 1; h < 24; h += 2) {
    const a = h * 15 * DEG;
    const cx = half + Math.sin(a) * NUM_RMID * px;
    const cy = half - Math.cos(a) * NUM_RMID * px;
    ctx.beginPath();
    ctx.arc(cx, cy, DOT_R * px, 0, TAU);
    ctx.closePath();
    paint(ctx);
  }

  // Even hours: 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22 at 30, 60, ..., 330 deg
  // Oriented radially with tops outward and reading clockwise (6 at 3 o'clock, 18 at 9 o'clock).
  for (let h = 2; h <= 22; h += 2) {
    const str = String(h);
    const centerDeg = h * 15;
    if (str.length === 1) {
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate(centerDeg * DEG);
      traceDigit(ctx, str, px);
      paint(ctx);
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
        traceDigit(ctx, ch, px);
        paint(ctx);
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

  const px = TEX_SIZE / (2 * UV_HALF);

  // 1. Colour map: upper half (y < half -> model y > 0, hours 18..24..6) deep black ceramic;
  //    lower half (y >= half -> model y < 0, hours 6..12..18) rich Sprite green ceramic.
  const col = mkCanvas();
  col.ctx.fillStyle = PALETTE.cerachromBlack;
  col.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE / 2);
  col.ctx.fillStyle = PALETTE.cerachromGreen;
  col.ctx.fillRect(0, TEX_SIZE / 2, TEX_SIZE, TEX_SIZE / 2);

  // Subtle deterministic sandblasted platinum pattern tile (64x64) for authentic PVD macro texture.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 64;
  const tctx = tile.getContext('2d', { willReadFrequently: true });
  const timg = tctx.createImageData(64, 64);
  const rand = rng(126720);
  const baseR = parseInt(PALETTE.bezelPlatinum.slice(1, 3), 16);
  const baseG = parseInt(PALETTE.bezelPlatinum.slice(3, 5), 16);
  const baseB = parseInt(PALETTE.bezelPlatinum.slice(5, 7), 16);
  for (let i = 0; i < 64 * 64; i++) {
    const jitter = Math.round((rand() - 0.5) * 18);
    timg.data[i * 4] = Math.max(0, Math.min(255, baseR + jitter));
    timg.data[i * 4 + 1] = Math.max(0, Math.min(255, baseG + jitter));
    timg.data[i * 4 + 2] = Math.max(0, Math.min(255, baseB + jitter));
    timg.data[i * 4 + 3] = 255;
  }
  tctx.putImageData(timg, 0, 0);
  const platPattern = col.ctx.createPattern(tile, 'repeat');

  // Subtle recessed dark perimeter bevel around every moulded graduation so depth reads even face-on,
  // then crisp sandblasted platinum-PVD fill inside.
  drawAllGraduations(col.ctx, TEX_SIZE, (ctx) => {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.085 * px;
    ctx.strokeStyle = 'rgba(14, 18, 20, 0.78)';
    ctx.stroke();
    ctx.fillStyle = platPattern || PALETTE.bezelPlatinum;
    ctx.fill('evenodd');
    ctx.restore();
  });

  // 2. Bump map: flush ceramic surface = white (255), recessed platinum engravings = dark (24)
  //    with a clean narrow sloped wall (~0.09 mm) that catches real studio light on the recesses.
  const bump = mkCanvas();
  bump.ctx.fillStyle = '#ffffff';
  bump.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  drawAllGraduations(bump.ctx, TEX_SIZE, (ctx) => {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.10 * px;
    ctx.strokeStyle = '#909090';
    ctx.stroke();
    ctx.fillStyle = '#181818';
    ctx.fill('evenodd');
    ctx.restore();
  });

  // 3. Packed PBR map (Three.js MeshPhysicalMaterial channels):
  //    R = clearcoatMap   (255 = 1.00 gloss ceramic glaze, 28 = 0.11 exposed matte platinum)
  //    G = roughnessMap   (22  = 0.086 glossy ceramic,     96 = 0.376 satin-blasted platinum)
  //    B = metalnessMap   (12  = 0.047 dielectric ceramic, 98 = 0.384 metallic platinum PVD)
  const pbr = mkCanvas();
  pbr.ctx.fillStyle = 'rgb(255, 22, 12)';
  pbr.ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  drawAllGraduations(pbr.ctx, TEX_SIZE, (ctx) => {
    ctx.fillStyle = 'rgb(28, 96, 98)';
    ctx.fill('evenodd');
  });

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
  const r0 = D.bezelInsertR0;   // 15.00
  const r1 = D.bezelInsertR1;   // 18.60
  const z0 = D.bezelOuterZ;     // 8.85 (at outer edge r1)
  const z1 = D.bezelTop;        // 9.45 (at inner edge r0)
  const slope = (z1 - z0) / (r1 - r0);

  // Subtle micro-chamfers at outer & inner rims plus short buried vertical walls so the ceramic
  // seats tightly into the steel ring with zero gaps.
  const insertProfile = [
    [r1, z0 - 0.14],
    [r1, z0 - 0.04],
    [r1 - 0.06, z0 + 0.01],
    [r1 - 0.12, z0 + 0.12 * slope],
    [17.50, z0 + (r1 - 17.50) * slope],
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
  // black ceramic half reads deep jet black under the studio rather than washing out to medium grey.
  const mat = new THREE.MeshPhysicalMaterial({
    name: 'cerachromBlackGreen',
    color: 0xffffff,
    map: colorTex,
    bumpMap: bumpTex,
    bumpScale: 0.22,
    roughness: 1.0,
    roughnessMap: pbrTex,
    metalness: 1.0,
    metalnessMap: pbrTex,
    clearcoat: 0.45,
    clearcoatMap: pbrTex,
    clearcoatRoughness: 0.08,
    specularIntensity: 0.55,
    envMapIntensity: 0.68,
    reflectivity: 0.6,
  });

  return part(geo, mat, 'bezelCerachromInsert');
}

// =================================================================================================
// Fixed flat sapphire crystal, 9 o'clock 3D convex Cyclops lens dome, and black crystal gasket.
// All crystal/Cyclops mesh names start with 'crystal' (required by flat-stills.mjs).
// =================================================================================================

/** Subtle cool sapphire edge-body shader (same approach as explorer/bezel.js). */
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
 * 3D convex Cyclops lens dome sitting directly on top of the flat crystal at 9 o'clock (x = -9.65).
 * Uses a C-infinity smooth superellipse footprint (7.0 x 5.6 mm) and gridGeo for genuine curved
 * optical lens normals without obscuring the crisp date numerals underneath.
 */
function buildCyclops(M) {
  const cx = D.cyclopsX;            // -9.65
  const hw = D.cyclopsW / 2;        // 3.50
  const hh = D.cyclopsH / 2;        // 2.80
  const baseZ = D.glassTop;         // 10.00
  const rise = D.cyclopsRise;       // 0.65 (apex at 10.65)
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

  // Smooth optical dome height profile as a function of normalized radial parameter rho in [0, 1]:
  // spherical-cap convex dome over [0..0.93] + crisp rounded perimeter edge step [0.93..1.0].
  const domeZ = (rho) => {
    const rim = 0.93;
    if (rho <= rim) {
      const u = rho / rim;
      return baseZ + CYCLOPS_LIP + (rise - CYCLOPS_LIP) * Math.pow(1 - u * u, 0.85);
    }
    const v = (rho - rim) / (1 - rim);
    const edgeDrop = Math.cos(v * Math.PI * 0.5);
    return baseZ + 0.005 + (CYCLOPS_LIP - 0.005) * edgeDrop;
  };

  // Distribute radial rings densely near the curved perimeter bevel so rim reflections are razor-smooth.
  const rhos = [];
  for (let i = 0; i < CYCLOPS_NR; i++) {
    const t = i / (CYCLOPS_NR - 1);
    rhos.push(Math.sin(t * Math.PI * 0.5)); // denser near rho = 1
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

  // Dedicated additive sapphire material for the convex Cyclops bubble: stronger specular catch
  // than the flat crystal so the convex dome sparkles realistically while keeping the date crisp.
  const cyclopsMat = M.crystal.clone();
  cyclopsMat.name = 'crystalCyclopsMat';
  cyclopsMat.specularIntensity = 0.16;
  cyclopsMat.specularColor = new THREE.Color(0.88, 0.94, 1.0);
  cyclopsMat.roughness = 0.008;

  const domeMesh = part(domeGeo, cyclopsMat, 'crystalCyclops', { cast: false, receive: false });
  domeMesh.renderOrder = 21;

  // Delicate refractive perimeter rim strip strictly outside the date window (rho = 0.86..1.00,
  // i.e. |dx| >= 3.01, |dy| >= 2.41 vs date window +-2.30 x +-1.78) with smoothly feathered inner
  // alpha (vUv.y = 0..1) so there is zero hairline inner step while the optical edge reads clearly.
  const rimRows = 8;
  const rimGeo = gridGeo(rimRows, CYCLOPS_NT, (i, j, out) => {
    const rho = 0.86 + 0.14 * (i / (rimRows - 1));
    const theta = TAU * j / CYCLOPS_NT;
    const [px, py] = perimeter(theta);
    out[0] = cx + rho * px;
    out[1] = rho * py;
    out[2] = domeZ(rho) - 0.008;
  }, (i, j, out) => {
    out[0] = j / CYCLOPS_NT;
    out[1] = i / (rimRows - 1);
  }, { closedJ: true, flip: false });

  const rimMat = new THREE.ShaderMaterial({
    name: 'crystalCyclopsRimMat',
    uniforms: {
      tint: { value: new THREE.Color(0xa6b6c2) },
      floor: { value: 0.09 },
      gain: { value: 0.44 },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vEdge;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalMatrix * normal;
        vV = -mv.xyz;
        vEdge = smoothstep(0.0, 0.55, uv.y);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 tint; uniform float floor; uniform float gain;
      varying vec3 vN; varying vec3 vV; varying float vEdge;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, vEdge * (floor + gain * f * f));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const rimMesh = part(rimGeo, rimMat, 'crystalCyclopsRim', { cast: false, receive: false });
  rimMesh.renderOrder = 20;

  return [domeMesh, rimMesh];
}

function buildCrystal(M) {
  const R = D.glassR;
  const c = D.glassChamfer;
  const T = D.glassTop;

  const shellGeo = lathe([
    [[R, D.glassUnder], [R, T - c]],
    [[R, T - c], [R - c, T]],
    [[R - c, T], [R - c - 0.25, T], [0.25, T], [0, T]],
  ], { segs: CRYSTAL_SEGS });

  const underGeo = lathe([
    [[0, D.glassUnder], [0.25, D.glassUnder], [R - 0.25, D.glassUnder], [R - 0.05, D.glassUnder]],
  ], { segs: 180 });

  const edgeGeo = lathe([
    [[R - 0.03, D.bezelTop - 0.18], [R - 0.03, T - c - 0.01]],
    [[R - 0.03, T - c - 0.01], [R - c - 0.01, T - 0.03]],
  ], { segs: CRYSTAL_SEGS });

  const g = new THREE.Group();
  g.name = 'crystal';

  const topShell = part(shellGeo, M.crystal, 'crystal', { cast: false, receive: false });
  const underside = part(underGeo, M.crystalInner, 'crystalUnderside', { cast: false, receive: false });
  const edgeBody = part(edgeGeo, glassBody(0.18, 0.28, 0x76838c, 'crystalEdgeBodyMat'), 'crystalEdgeBody', { cast: false, receive: false });
  topShell.renderOrder = 20;
  underside.renderOrder = 19;
  edgeBody.renderOrder = 18;

  const [cyclopsDome, cyclopsRim] = buildCyclops(M);
  g.add(topShell, underside, edgeBody, cyclopsDome, cyclopsRim);
  return g;
}

/** Black crystal gasket ring between top of rehaut and bezel inner wall. */
function buildGasket(M) {
  const r0 = D.rehautR - 0.03;
  const ring = lathe([
    [[r0, D.rehautZ - 0.02], [r0, D.gasketZ]],
    [[r0, D.gasketZ], [D.bezelInnerR + 0.10, D.gasketZ]],
  ], { segs: RING_SEGS });

  // Flip winding & normals so inner lip faces axis and top faces +Z.
  const idx = ring.index.array;
  for (let i = 0; i < idx.length; i += 3) {
    const tmp = idx[i + 1];
    idx[i + 1] = idx[i + 2];
    idx[i + 2] = tmp;
  }
  const N = ring.attributes.normal;
  for (let i = 0; i < N.count; i++) {
    N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
  }

  return part(ring, M.gasket, 'crystalGasket', { cast: false });
}

export function buildBezel({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';

  tuneGlass(M);

  // 1. Rotating bezel sub-group (60-notch steel ring + Cerachrom black/green insert)
  const bezelRing = new THREE.Group();
  bezelRing.name = 'bezelRing';
  bezelRing.add(...buildSteelRing(M), buildCerachromInsert(renderer));

  // 2. Fixed crystal, 9 o'clock Cyclops dome, and black gasket (do NOT rotate when bezel clicks)
  const crystal = buildCrystal(M);
  const gasket = buildGasket(M);

  group.add(bezelRing, crystal, gasket);

  // Interactive 24-click bidirectional bezel state (15 deg clockwise per click).
  let clicks = 0;
  let targetAngle = 0;
  let currentAngle = 0;

  const bezelReport = {
    triangles: 0,
    notches: D.bezelNotches,
    clicks: 0,
    clickDegrees: 360 / D.bezelClicks,
    cerachromSplit: 'black upper (18-24-6), green lower (6-12-18) across middle of 6 and 18',
    crystalProud: Math.round((D.glassTop - D.bezelTop) * 1e3) / 1e3,
    cyclopsApex: Math.round((D.glassTop + D.cyclopsRise) * 1e3) / 1e3,
    glass: GLASS,
  };

  if (report) {
    let triangles = 0;
    group.traverse((o) => {
      if (o.isMesh && o.geometry) {
        triangles += o.geometry.index
          ? o.geometry.index.count / 3
          : o.geometry.attributes.position.count / 3;
      }
    });
    bezelReport.triangles = triangles;
    report.bezel = bezelReport;

    if (D.gasketZ - WALL_FOOT < 0.15) {
      report.warnings.push('bezel: inner retaining wall does not extend below gasket');
    }
    if (triangles > 120000) {
      report.warnings.push(`bezel: triangle count ${triangles} exceeds 120000 budget`);
    }
  }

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

  const tick = (_date, dt) => {
    if (frozen) {
      bezelRing.rotation.z = targetAngle;
      return;
    }
    if (currentAngle !== targetAngle) {
      const k = 1 - Math.exp(-Math.min(Math.max(dt || 0, 0), 0.1) * 18);
      currentAngle += (targetAngle - currentAngle) * k;
      if (Math.abs(targetAngle - currentAngle) < 1e-4) currentAngle = targetAngle;
      bezelRing.rotation.z = currentAngle;
    }
  };

  return { group, tick, press };
}
