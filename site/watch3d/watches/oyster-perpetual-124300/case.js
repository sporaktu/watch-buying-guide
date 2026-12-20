// Rolex Oyster Perpetual 41 (ref. 124300-0005) mid-case, lugs, spring bars, and Twinlock crown.
//
// Two continuous rails (one per side) closed between the lugs by flat brushed walls at 12 & 6.
// Each rail's polished flank is ONE smooth gridGeo surface from 12 o'clock lug tip to 6 o'clock tip,
// swept along dims.js flankX(), staying tall and sleek at the belly with a sharp upper chamfer meeting
// the brushed lug/case top, and rolling gently under to meet the case back edge (crop_side_head.png,
// wornandwound_124300_crown_profile.jpg, ablogtowatch_op_caseback_crown.jpg).
// Lug ends roll smoothly over to the underside with no square vertical end face.
// Crown along +X: 24 sharp triangular/near-V flutes, scalloped outer cone, raised lip, subtle satin
// end face with raised polished 5-point coronet (hollow base aperture) and SINGLE horizontal bar '—'
// oriented upright toward the dial (+Z) when viewed from 3 o'clock (crop_crown.png).
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, insetPoly, polyArea, merge } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, flankX, underLugTop } from './dims.js';
import { BAND } from './band.js';
import { coronetShapes, coronetAperture } from './coronet.js';

// Case flank & lug roll parameters measured/estimated from reference photos.
const ROLL_TOP = 0.09;        // NOT IN DIMS: sleek crisp top chamfer at 3/9 o'clock; topEdgeAt3 = 19.66 >= bezelR (19.65)
const ROLL_BOT = 1.25;        // NOT IN DIMS: smooth roll-under meeting case back edge (crop_side_head.png, ablogtowatch)
const UNDER_SHARE = 0.45;     // NOT IN DIMS: roll-under cap as share of lug width
const TIP_BOW = 0.24;         // NOT IN DIMS: outer corner of lug tip lies slightly behind inner corner (gassan front)
const END_ROLL = 1.85;        // NOT IN DIMS: length over which brushed lug top rolls smoothly over to underside
const END_ROUND = 2.4;        // NOT IN DIMS: roll fullness (2 = quarter ellipse, >2 = slightly squarer)
const END_ROWS = 24;          // NOT IN DIMS: grid rows around the lug end roll
const SHEAR_FROM = 17.8;      // NOT IN DIMS: y where lug top rows begin shearing toward the bowed end line
const STEP = 0.22;            // NOT IN DIMS: flank row spacing along the body (smooth & inside 65k tri budget)
const SECTION_POINTS = 21;    // NOT IN DIMS: vertical points across the flank cross-section

// Flat brushed case wall between the lugs at 12 & 6 (hidden behind solid end link & under bezel foot).
const WALL_Y = 15.6;          // NOT IN DIMS: corner hypot(10.5, 15.6) = 18.80 <= bezelBaseR (19.35)
const TOP_IN_R = D.bezelBaseR - 1.1;   // case top extends well under bezel foot
const UNDER_IN_R = D.backR - 0.2;      // underside overlaps case back outer edge

// Spring bars seated inside the lugs, centered safely inside lugTop(y) and lugUnder(y).
const BAR_Y = 20.6;           // NOT IN DIMS: spring bar y axis inside the lugs
const BAR_R = 0.70;           // NOT IN DIMS: spring bar barrel radius

// Twinlock crown (24 sharp triangular/near-V flutes, raised coronet + single horizontal bar '—').
const CROWN_FLUTE_DEPTH = 0.38;  // NOT IN DIMS: valley floor at r = 2.62 (sharp crisp teeth on crop_crown.png)
const CROWN_VALLEY = 0.08;       // NOT IN DIMS: narrow valley floor share of pitch (near-V groove)
const CROWN_SLOPE = 0.36;        // NOT IN DIMS: steep triangular flank share each side (0.20 sharp ridge)
const CROWN_TUBE_R = 1.95;       // NOT IN DIMS: crown tube neck radius extending into flank
const CROWN_RELIEF = 0.16;       // NOT IN DIMS: proud embossed height of filled coronet & Twinlock bar
const CROWN_FACE_R = 1.98;       // NOT IN DIMS: radius of recessed satin end disc inside outer lip
const CROWN_CORONET_H = 2.35;    // NOT IN DIMS: coronet emblem height on crown face (crop_crown.png)
const CROWN_CORONET_Y = 0.38;    // NOT IN DIMS: vertical center shift toward dial (+Z)
const CROWN_BAR_W = 1.24;        // NOT IN DIMS: width of single Twinlock horizontal capsule bar
const CROWN_BAR_H = 0.26;        // NOT IN DIMS: height of single Twinlock horizontal capsule bar
const CROWN_BAR_Y = -1.08;       // NOT IN DIMS: vertical center of bar toward caseback (-Z)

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

// Bowed plan line of the lug end: outer corner at Y_END, inner corner at full D.lugTipY.
const Y_END = D.lugTipY - TIP_BOW;
const TIP_W = flankX(Y_END) - IN_X;
const endAt = (x) => {
  const f = clamp01((Math.abs(x) - IN_X) / TIP_W);
  return D.lugTipY - TIP_BOW * f * f;
};

/** Height of the top surface at (x, y): lugTop(), rolling smoothly down to lugUnder() at endAt(x). */
function topZ(x, y) {
  const a = Math.abs(y), w = (a - (endAt(x) - END_ROLL)) / END_ROLL;
  if (w <= 0) return lugTop(a);
  const zu = lugUnder(a);
  return zu + (lugTop(a) - zu) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, w), END_ROUND)), 1 / END_ROUND);
}

/** Shares 1..0 of END_ROLL spaced densely near the steep lug nose. */
function rollShares() {
  const out = [];
  for (let k = 0; k <= END_ROWS; k++) {
    out.push(k === END_ROWS ? 0 : Math.pow(Math.sin((Math.PI / 2) * (1 - k / END_ROWS)), 2 / END_ROUND));
  }
  return out;
}

/** Y coordinates of flank rows from 12 o'clock tip to 6 o'clock tip. */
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

// Height share where the flank section is widest (matched curvature above and below belly).
const SECTION_F = Math.sqrt(ROLL_BOT) / (Math.sqrt(ROLL_BOT) + Math.sqrt(ROLL_TOP));

// Arc-length table along lugTop() so brushed Y grain stays unstretched across the lug curve.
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

/** Build a gridGeo sheet oriented to match normal(x, y, z, out) with those exact normals. */
function sheet(rows, uv, normal) {
  const build = (flip) => gridGeo(
    rows.length,
    rows[0].length,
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
  if (dot < 0) {
    g.dispose();
    g = build(true);
  }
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

/** One side of the case: s = +1 (crown / +X side), s = -1 (-X side). */
function rail(s, marks) {
  const N = marks.length, h = 1e-3;
  const rows = marks.map((y) => {
    const x = flankX(y);
    const dx = (flankX(y + h) - flankX(y - h)) / (2 * h);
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

  // Satin inner lug faces from just inside WALL_Y out to the rolled tip.
  const faces = [], ya = [], y0 = WALL_Y - 0.1, y1 = D.lugTipY - END_ROLL;
  const n = Math.ceil((y1 - y0) / 0.30);
  for (let k = 0; k < n; k++) ya.push(y0 + (y1 - y0) * (k / n));
  for (const w of rollShares().reverse()) ya.push(y1 + END_ROLL * w);
  for (const sy of [1, -1]) {
    const pts = ya.map((y) => {
      const zt = topZ(IN_X, y), zu = lugUnder(y);
      return Array.from({ length: V }, (_, j) => [s * IN_X, sy * y, zu + (zt - zu) * (j / (V - 1))]);
    });
    faces.push(sheet(
      pts,
      (p, out) => { out[0] = p[1] / BRUSH_TILE; out[1] = p[2] / BRUSH_TILE; },
      (x, y, z, n3) => { n3[0] = -s; n3[1] = 0; n3[2] = 0; },
    ));
  }
  return { flank, top, under, faces: merge(faces), rows };
}

/** Flat brushed case walls, tops, and undersides closing the body between the lugs at 12 & 6. */
function between() {
  const walls = [], tops = [], floors = [], nx = 24;
  const xs = Array.from({ length: nx + 1 }, (_, j) => -IN_X + 2 * IN_X * (j / nx));
  for (const sy of [1, -1]) {
    const zTop = lugTop(WALL_Y);
    walls.push(sheet(
      [0, 0.5, 1].map(t => xs.map(x => [x, sy * WALL_Y, zTop * t])),
      (p, out) => { out[0] = p[0] / BRUSH_TILE; out[1] = p[2] / BRUSH_TILE; },
      (x, y, z, n) => { n[0] = 0; n[1] = sy; n[2] = 0; },
    ));
    const y0 = 13.0;
    tops.push(sheet(
      [0, 0.25, 0.5, 0.75, 1].map(t => xs.map(x => {
        const y = sy * (y0 + (WALL_Y - y0) * t);
        return [x, y, lugTop(y)];
      })),
      grainAlongY,
      topNormal,
    ));
    floors.push(sheet(
      [0, 0.5, 1].map(t => xs.map(x => {
        const yi = Math.sqrt(Math.max(0, UNDER_IN_R * UNDER_IN_R - x * x));
        return [x, sy * (yi + (WALL_Y - yi) * t), 0];
      })),
      grainAlongX,
      (x, y, z, n) => { n[0] = 0; n[1] = 0; n[2] = -1; },
    ));
  }
  return { wall: merge(walls), top: merge(tops), floor: merge(floors) };
}

/** Spring bars inside each pair of lugs with stepped shoulders entering the lug inner faces. */
function springBars() {
  const [y, z] = underLugTop(BAR_Y, BAND.topGap + BAND.thicknessUp);
  const half = IN_X + 0.3, sh = 1.1, bars = [];
  const run = [
    [0.42, -half], [0.42, -half + sh],
    [BAR_R - 0.06, -half + sh], [BAR_R, -half + sh + 0.06],
    [BAR_R, half - sh - 0.06], [BAR_R - 0.06, half - sh],
    [0.42, half - sh], [0.42, half],
  ];
  for (const sy of [1, -1]) {
    const g = lathe([
      run.slice(0, 2), run.slice(1, 3), run.slice(2, 6), run.slice(5, 7), run.slice(6, 8),
    ], { segs: 36 });
    g.rotateY(Math.PI / 2);
    g.translate(0, sy * y, z);
    bars.push(g);
  }
  return { geo: merge(bars), y, z };
}

/** Sharp triangular/near-V tooth profile for the 24 Twinlock flutes: 1 at valley floor, 0 at sharp ridge. */
function fluteCut(phi) {
  const u = (D.crownFlutes * phi / TAU) % 1;
  const d = Math.abs(((u % 1) + 1) % 1 - 0.5) * 2;
  return 1 - smooth01((d - CROWN_VALLEY) / (2 * CROWN_SLOPE));
}

/** Rounded capsule (pill) polygon centered at (cx, cy) of width w and height h. */
function pillPoly(cx, cy, w, h, segs = 10) {
  const r = h / 2, hx = w / 2 - r, pts = [];
  for (let i = 0; i <= segs; i++) {
    const a = -Math.PI / 2 + Math.PI * (i / segs);
    pts.push([cx + hx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI / 2 + Math.PI * (i / segs);
    pts.push([cx - hx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

/** Build an embossed extruded polygon with optional hollow aperture matching clasp.js / dial.js. */
function extrudedPolyWithHole(outer, hole, z0, z1, bevel = 0.016, bThick = 0.032, bSegs = 2) {
  const shape = new THREE.Shape(outer.map(([x, y]) => new THREE.Vector2(x, y)));
  if (hole && hole.length) {
    shape.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y)).reverse()));
  }
  const depth = Math.max(0.01, z1 - z0 - bThick);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0 || bThick > 0,
    bevelThickness: bThick,
    bevelSize: bevel,
    bevelSegments: bSegs,
    curveSegments: 8,
  });
  g.translate(0, 0, z0);
  // Ensure compatible non-indexed attributes for merge()
  const nonIdx = g.index ? g.toNonIndexed() : g;
  if (!nonIdx.attributes.normal) nonIdx.computeVertexNormals();
  return nonIdx;
}

const ensureCCW = (poly) => (polyArea(poly) >= 0 ? poly : poly.slice().reverse());

/**
 * Twinlock crown along +X (D.crownX0 to D.crownX1 at z = D.crownZ).
 * Oriented so when viewed from 3 o'clock (dial +Z up, caseback -Z down),
 * the 5-point coronet stands upright toward the dial above the SINGLE horizontal bar '—'.
 */
function crown(M) {
  const R = D.crownR, L = D.crownX1 - D.crownX0, n = D.crownFlutes, Rv = R - CROWN_FLUTE_DEPTH;
  const zFace = L - CROWN_RELIEF;

  // Profile along local +Z (becomes world +X): inner chamfer, straight fluted body, scalloped cone, outer lip.
  const run = [];
  for (let i = 0; i <= 5; i++) run.push([Rv + (R - Rv) * (i / 5), 0.28 * (i / 5)]);
  for (let i = 1; i <= 5; i++) run.push([R, 0.28 + (1.62 - 0.28) * (i / 5)]);
  for (let i = 1; i <= 8; i++) run.push([R + (2.36 - R) * (i / 8), 1.62 + (2.12 - 1.62) * (i / 8)]);
  run.push([2.32, 2.26], [2.22, 2.40], [2.06, 2.48], [CROWN_FACE_R + 0.06, zFace + 0.02], [CROWN_FACE_R, zFace]);

  const body = lathe([run], {
    segs: n * 16,
    mod: (r, z, phi) => [Math.min(r, R - CROWN_FLUTE_DEPTH * fluteCut(phi)), z],
    shade: (r, z, phi) => 1 - 0.55 * fluteCut(phi) * clamp01((r - Rv) / 0.16),
  });

  // Neck entering the mid-case flank + inner flat shoulder facing the case.
  const plain = lathe([
    [[CROWN_TUBE_R, 0], [Rv, 0]],
    [[CROWN_TUBE_R, -2.0], [CROWN_TUBE_R, 0.02]],
  ], { segs: 80 });

  // Flat satin end face inside the polished lip with planar UVs (avoids concentric swirl rings).
  const end = lathe([[
    [CROWN_FACE_R, zFace],
    [CROWN_FACE_R * 0.66, zFace],
    [CROWN_FACE_R * 0.33, zFace],
    [0, zFace],
  ]], { segs: 80 });
  const ep = end.attributes.position, euv = end.attributes.uv;
  for (let i = 0; i < ep.count; i++) euv.setXY(i, ep.getX(i) / BRUSH_TILE, ep.getY(i) / BRUSH_TILE);

  // Same filled five-point coronet outline & w/h ratio (3.34/3.55 = 0.94) as dial.js and clasp.js,
  // emboldened with ensureCCW + insetPoly so the prongs & oval band read solid and filled (not wire sticks),
  // hollow oval aperture with subtle dark recess (no detached lower jewel on crop_crown.png),
  // and one clean horizontal Twinlock capsule bar '—'.
  // Map coronet (cx, cy) -> local (-cy, cx) so after rotation.y = +PI/2:
  //   +cy (prongs/balls) maps to local -X -> world +Z (UP, toward dial)
  //   -cy (oval base/bar) maps to local +X -> world -Z (DOWN, toward caseback)
  const toLocal = (poly) => poly.map(([x, y]) => [-y, x]);
  const ch = CROWN_CORONET_H, cw = ch * (3.34 / 3.55);
  const raw = coronetShapes(ch, 0, 0, 14);
  let rx0 = Infinity, rx1 = -Infinity;
  for (const poly of raw) for (const p of poly) { rx0 = Math.min(rx0, p[0]); rx1 = Math.max(rx1, p[0]); }
  const sk = cw / (rx1 - rx0);
  const shift = (poly) => poly.map(([px, py]) => [px * sk, py + CROWN_CORONET_Y]);
  const apRaw = ensureCCW(shift(coronetAperture(ch, 0, 0, 14)));
  let acx = 0, acy = 0;
  for (const p of apRaw) { acx += p[0]; acy += p[1]; }
  acx /= apRaw.length; acy /= apRaw.length;
  const aperture = apRaw.map(([px, py]) => [acx + (px - acx) * 0.80, acy + (py - acy) * 0.78]);

  const reliefParts = [], darkParts = [];
  for (let i = 0; i < 5; i++) {
    const prong = insetPoly(ensureCCW(shift(raw[2 * i])), -0.042);
    reliefParts.push(extrudedPolyWithHole(toLocal(prong), null, zFace + 0.015, L, 0.018, 0.036, 2));
    darkParts.push(extrudedPolyWithHole(toLocal(insetPoly(prong, -0.014)), null, zFace - 0.005, zFace + 0.032, 0, 0.006, 1));
    const ball = raw[2 * i + 1];
    let bx = 0, by = 0;
    for (const p of ball) { bx += p[0]; by += p[1]; }
    bx /= ball.length; by /= ball.length;
    const br = Math.hypot(ball[0][0] - bx, ball[0][1] - by) * Math.sqrt(sk) + 0.030;
    const sg = new THREE.SphereGeometry(br, 12, 8);
    sg.scale(1, 1, 0.70);
    sg.translate(-(by + CROWN_CORONET_Y), bx * sk, zFace + CROWN_RELIEF * 0.56);
    reliefParts.push(sg.index ? sg.toNonIndexed() : sg);
  }
  const band = insetPoly(ensureCCW(shift(raw[10])), -0.045);
  reliefParts.push(extrudedPolyWithHole(toLocal(band), toLocal(aperture), zFace + 0.015, L, 0.020, 0.038, 2));
  darkParts.push(extrudedPolyWithHole(toLocal(insetPoly(band, -0.014)), toLocal(aperture), zFace - 0.005, zFace + 0.032, 0, 0.006, 1));
  const eye = apRaw.map(([px, py]) => [acx + (px - acx) * 0.76, acy + (py - acy) * 0.74]);
  darkParts.push(extrudedPolyWithHole(toLocal(eye), null, zFace - 0.005, zFace + 0.028, 0, 0.005, 1));

  // Single Twinlock horizontal capsule bar '—' (clean rounded pill, subtle bevel, no boxy bracket flare).
  const barPoly = ensureCCW(pillPoly(0, CROWN_BAR_Y, CROWN_BAR_W, CROWN_BAR_H, 10));
  reliefParts.push(extrudedPolyWithHole(toLocal(barPoly), null, zFace + 0.015, L - 0.01, 0.012, 0.032, 2));
  darkParts.push(extrudedPolyWithHole(toLocal(insetPoly(barPoly, -0.014)), null, zFace - 0.005, zFace + 0.032, 0, 0.006, 1));

  // Clone M.polished slightly brighter for the embossed relief so filled prongs pop clearly off the satin crown end.
  const coronetMat = M.polished.clone();
  coronetMat.name = 'crownCoronetSteel';
  coronetMat.color.set(0xf0f2f5);
  coronetMat.roughness = 0.08;
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0x26282c, metalness: 0.2, roughness: 0.88 });
  skirtMat.envMapIntensity = 0.25;

  const g = new THREE.Group();
  g.name = 'crown';
  g.add(
    part(body, M.polishedAO, 'crown flutes'),
    part(plain, M.polished, 'crown neck'),
    part(end, M.satin, 'crown end'),
    part(merge(darkParts), skirtMat, 'crown coronet shadow'),
    part(merge(reliefParts), coronetMat, 'crown coronet'),
  );
  g.rotation.y = Math.PI / 2;
  g.position.set(D.crownX0, 0, D.crownZ);
  return g;
}

function triangles(group) {
  let n = 0;
  group.traverse((o) => {
    if (o.isMesh) {
      n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    }
  });
  return Math.round(n);
}

export function buildCase({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const marks = flankMarks();
  const right = rail(1, marks);
  const left = rail(-1, marks);
  const mid = between();
  const bars = springBars();

  group.add(
    part(merge([right.flank, left.flank]), M.polished, 'case flanks'),
    part(merge([right.top, left.top, mid.top]), M.brushed, 'case and lug tops'),
    part(merge([right.under, left.under, mid.floor]), M.brushed, 'case underside'),
    part(merge([right.faces, left.faces]), M.satin, 'lug inner faces'),
    part(mid.wall, M.brushed, 'case wall between the lugs'),
    part(bars.geo, M.satin, 'spring bars'),
    crown(M),
  );

  // Built-geometry verification figures & self-checks.
  const r3 = (v) => +v.toFixed(3);
  const rows = right.rows;
  const mid3 = rows[(rows.length - 1) / 2];
  const near = (y) => rows.reduce((b, r) => (Math.abs(r.y - y) < Math.abs(b.y - y) ? r : b));
  const lug = rows.filter(r => Math.abs(r.y) > WALL_Y);
  const yStart = D.lugTipY - END_ROLL;

  const figures = {
    across9to3: r3(2 * Math.max(...rows.map(r => r.x))),
    lugTipToLugTip: r3(2 * endAt(IN_X)),
    acrossAt19: r3(2 * near(19.0).x),
    acrossAt21: r3(2 * near(21.0).x),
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
    crown: {
      flutes: D.crownFlutes,
      r: D.crownR,
      valleyR: r3(D.crownR - CROWN_FLUTE_DEPTH),
      clearOfBezel: r3(D.crownX0 - D.bezelR),
      neckR: CROWN_TUBE_R,
    },
    flankRows: rows.length,
    triangles: triangles(group),
  };

  report.case = figures;
  const warn = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
  warn(Math.abs(figures.across9to3 - 2 * D.caseR) <= 0.05, `case is ${figures.across9to3} across, not ${2 * D.caseR}`);
  warn(Math.abs(figures.lugTipToLugTip - 2 * D.lugTipY) <= 0.05, `lugs are ${figures.lugTipToLugTip} tip to tip`);
  warn(Math.min(...rows.map(r => Math.min(r.bx, r.tx) - IN_X)) >= -1e-6, 'flank edge crosses lug inner face');
  warn(figures.lugUnderWidthMin >= 0.6, `lug underside is only ${figures.lugUnderWidthMin} wide`);
  warn(figures.topEdgeAt3 >= D.bezelR, `bezel overhangs case top edge at 3 o'clock (${figures.topEdgeAt3} < ${D.bezelR})`);
  warn(TOP_IN_R <= D.bezelBaseR - 1, 'case top stops short of bezel foot');
  warn(UNDER_IN_R <= D.backR, 'underside stops short of case back');
  warn(Math.hypot(IN_X, WALL_Y) <= D.bezelBaseR, 'wall between lugs shows outside bezel');
  warn(figures.lugThicknessWhereTheTopRolls >= 1.5, `lug is only ${figures.lugThicknessWhereTheTopRolls} thick where top rolls`);
  warn(D.crownX0 - D.bezelR >= 0.2, 'crown reaches bezel');
  warn(bars.z - BAR_R > lugUnder(bars.y) + 0.3 && bars.z + BAR_R < lugTop(bars.y) - 0.3, 'spring bar is not inside lug');
  warn(figures.triangles <= 65000, `triangle count ${figures.triangles} exceeds 65000 budget`);

  void renderer; void frozen;
  return { group };
}
