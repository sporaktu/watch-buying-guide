// The head's steel and glass: mid-case and lugs as one body with its crown guards, the crown, the flat crystal with
// its date lens, and the seat ring and gasket under the crystal's edge.
//
// The body is two rails, one each side of the watch. Each is built from ONE plan outline that runs from the
// 12 o'clock lug tip to the 6 o'clock lug tip (on the crown side it swells into the two guards), so the polished
// flank is a single surface with true normals and no seam. The brushed top and underside are height fields cut to
// that same outline, and share its edge points, so the edge between brushed and polished is sharp and closed.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, bevelPlate, merge } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, flankX } from './dims.js';
import { coronetShapes } from './coronet.js';

// Shapes this file chooses (estimates, by eye from P2 and P5; none is in dims.js).
const BULGE = 0.45;            // how far the flank bows out at mid-height, on the full-height case
const BULGE_MIN = 0.16;        // ...and at least this much where the body is thin (lug tips)
const STEP = 0.15;             // spacing of the outline's points, mm (even, so the flank's normals are true)
const TIP_R = 1.3;             // radius of the lug tip's outer corner
const TIP_BOW = 0.13;          // the lug's end is this much further back at its inner corner
const GUARD_P = 3.5;           // how long the guard holds its width before its shoulder
const GUARD_FACE_CURVE = 0.045; // the guard's outer face leans in by this times (|y| - guardY)^2
const GUARD_DROP = 0.9;        // the guard's top falls, and its underside rises, by this at its outer end
const GUARD_WALL_X = 19.5;     // the flat of the case behind the crown, between the guards
const GUARD_FILLET = 0.45;     // fillet where a guard's inner face meets that flat
const WALL_R = 19.45;          // the round case wall between the lugs
const TOP_IN_R = 18.2;         // the case top is carried in to here, under the bezel
const LUG_FACE_Y0 = 16.2;      // the lugs' inner faces start here, inside the round wall

const clamp01 = (v) => Math.min(1, Math.max(0, v));

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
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

/**
 * The plan outline of one side of the case, [x, y] with x > 0, from the inner corner of the 12 o'clock lug's end
 * round to y = 0; finely stepped. With `guard` it swells into a crown guard and ends on the flat behind the crown.
 */
function halfOutline(guard) {
  const inX = D.lugGap / 2, tipY = D.lugTipY, fine = 0.02, pts = [];
  const corner = fillet([inX, tipY], [flankX(tipY), tipY], [flankX(tipY - 1), tipY - 1], TIP_R, 48);
  const t1 = corner[0], t2 = corner[corner.length - 1];
  const nEnd = Math.ceil((t1[0] - inX) / fine);
  for (let k = 0; k < nEnd; k++) {
    const t = k / nEnd;
    pts.push([inX + (t1[0] - inX) * t, tipY - TIP_BOW * (1 - t) * (1 - t)]);
  }
  pts.push(...corner);
  // The corner's arc was fitted to a straight flank; ease its small miss into the curve over 2 mm.
  const miss = t2[0] - flankX(t2[1]);
  const plain = (y) => flankX(y) + miss * Math.pow(Math.max(0, 1 - (t2[1] - y) / 2), 2);
  const yEnd = guard ? D.guardFootY : 0;
  for (let y = t2[1] - fine; y > yEnd; y -= fine) pts.push([plain(y), y]);
  if (!guard) { pts.push([flankX(0), 0]); return pts; }

  // The guard: the flank blended into the guard's own outer face, which holds, then shoulders back to the foot.
  const gy = D.guardY, gf = D.guardFootY, rt = gy - D.guardInnerY;
  const face = (y) => D.guardX - GUARD_FACE_CURVE * (y - gy) * (y - gy);
  for (let y = gf; y > gy; y -= fine) {
    const u = (y - gy) / (gf - gy), w = Math.pow(1 - Math.pow(u, GUARD_P), 3);
    pts.push([flankX(y) + (face(y) - flankX(y)) * w, y]);
  }
  // Its rounded end, then its inner face beside the crown.
  for (let k = 0; k <= 60; k++) { const t = (Math.PI / 2) * (k / 60); pts.push([D.guardX - rt + rt * Math.cos(t), gy - rt * Math.sin(t)]); }
  const xw = GUARD_WALL_X, rf = GUARD_FILLET;
  for (let x = D.guardX - rt - fine; x > xw + rf; x -= fine) pts.push([x, D.guardInnerY]);
  // The one real corner, as a small fillet, and the flat of the case behind the crown.
  for (let k = 0; k <= 40; k++) { const t = Math.PI / 2 + (Math.PI / 2) * (k / 40); pts.push([xw + rf + rf * Math.cos(t), D.guardInnerY - rf + rf * Math.sin(t)]); }
  for (let y = D.guardInnerY - rf - fine; y > 0; y -= fine) pts.push([xw, y]);
  pts.push([xw, 0]);
  return pts;
}

/** The whole side, 12 o'clock tip to 6 o'clock tip, as points an even distance apart. */
function sideOutline(guard) {
  const up = halfOutline(guard);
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

// How far out on a crown guard a point of the crown side lies: 0 on the plain case, 1 at the guard's outer end.
const GUARD_REACH = (D.guardX - 0.3) - (flankX(D.guardY) - BULGE);
function guardLift(x, y) {
  const e = (x - (flankX(y) - BULGE)) / GUARD_REACH;
  return e <= 0 ? 0 : Math.pow(e, 1.8);
}

const bulgeFor = (h) => Math.min(BULGE, Math.max(BULGE_MIN, h * (BULGE / D.caseTop)));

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

/**
 * One side of the case. s is +1 for the crown side, -1 for the other. Returns its geometries by finish, and the
 * outline rows (for the crown's clearance check).
 */
function rail(s, guard) {
  const O = sideOutline(guard), N = O.length;
  const lift = guard ? guardLift : () => 0;
  const zT = (x, y) => lugTop(y) - GUARD_DROP * lift(x, y);
  const zU = (x, y) => lugUnder(y) + GUARD_DROP * lift(x, y);

  // Each outline point with its outward normal, how much the flank bows there, and the edge it shares with the
  // top and underside: (ex, ey) in plan, at heights zt and zu.
  const rows = O.map((p, i) => {
    const a = O[Math.max(0, i - 1)], b = O[Math.min(N - 1, i + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty);
    let nx = -ty / l, ny = tx / l;
    if (i === 0) { nx = 0; ny = 1; }
    if (i === N - 1) { nx = 0; ny = -1; }
    // Between the guards (their inner faces and the flat behind the crown) the bow is held at the guard end's own,
    // so the edge there never doubles back on itself.
    let bl = bulgeFor(D.caseTop - 2 * GUARD_DROP);
    if (!(guard && Math.abs(p[1]) <= D.guardInnerY + 1e-6)) {
      for (let k = 0; k < 4; k++) { const ex = p[0] - nx * bl, ey = p[1] - ny * bl; bl = bulgeFor(zT(ex, ey) - zU(ex, ey)); }
    }
    const ex = p[0] - nx * bl, ey = p[1] - ny * bl;
    return { x: p[0], y: p[1], nx, ny, bl, ex, ey, zt: zT(ex, ey), zu: zU(ex, ey) };
  });

  // The flank: the outline swept through a section that bows out at mid-height and is inset at its two edges.
  const V = 17;
  const flankPt = (i, j) => {
    const r = rows[i], v = j / (V - 1), q = j === 0 || j === V - 1 ? r.bl : (2 * v - 1) * (2 * v - 1) * r.bl;
    if (j === V - 1) return [s * r.ex, r.ey, r.zt];
    if (j === 0) return [s * r.ex, r.ey, r.zu];
    return [s * (r.x - r.nx * q), r.y - r.ny * q, r.zu + (r.zt - r.zu) * v];
  };
  const flankRows = rows.map((r, i) => Array.from({ length: V }, (_, j) => flankPt(i, j)));
  const flank = gridGeo(N, V, (i, j, out) => { const p = flankRows[i][j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => { out[0] = i / N; out[1] = j / (V - 1); }, { flip: s > 0 });

  // The top and the underside: from the inner edge (a circle under the bezel or over the case back, then the lug's
  // inner face) out to the flank's edge. Grain along Y.
  const yIn = rows[0].ey, K = 9, tile = BRUSH_TILE;
  const inner = (R) => (y) => Math.max(D.lugGap / 2, Math.sqrt(Math.max(0, R * R - y * y)));
  const strip = (zf, xin, down) => {
    const sheet = rows.map((r) => {
      const yc = Math.max(-yIn, Math.min(yIn, r.ey)), xi = xin(yc), row = [];
      for (let k = 0; k < K; k++) {
        const w = k / (K - 1), x = xi + (r.ex - xi) * w, y = yc + (r.ey - yc) * w;
        row.push(k === K - 1 ? [s * r.ex, r.ey, down ? r.zu : r.zt] : [s * x, y, zf(x, y)]);
      }
      return row;
    });
    const g = gridFrom(sheet, (p, out) => { out[0] = arcY(p[1]) / tile; out[1] = p[0] / tile; }, (s > 0) === down);
    const h = 0.01, sg = down ? -1 : 1;
    return setNormals(g, (x, y, z, n) => {
      const X = s * x, zx = (zf(X + h, y) - zf(X - h, y)) / (2 * h), zy = (zf(X, y + h) - zf(X, y - h)) / (2 * h);
      const l = Math.hypot(zx, zy, 1);
      n[0] = -sg * s * zx / l; n[1] = -sg * zy / l; n[2] = sg / l;
    });
  };
  const top = strip(zT, inner(TOP_IN_R), false);
  const under = strip(zU, inner(D.backR - 0.4), true);

  // The lugs' inner faces: flat, from inside the round wall to the lug's end, whose bowed section closes them.
  const faces = [];
  for (const sy of [1, -1]) {
    const idx = [];
    for (let i = 0; i < N; i++) if (sy * rows[i].ey >= LUG_FACE_Y0) idx.push(i);
    if (sy > 0) idx.reverse();
    const sheet = idx.map((i) => {
      const yc = Math.max(-yIn, Math.min(yIn, rows[i].ey)), x = D.lugGap / 2, zt = zT(x, yc), zu = zU(x, yc);
      return Array.from({ length: V }, (_, j) => [s * x, yc, zu + (zt - zu) * (j / (V - 1))]);
    });
    sheet.push(flankRows[sy > 0 ? 0 : N - 1]);
    const g = gridFrom(sheet, (p, out) => { out[0] = p[1] / tile; out[1] = p[2] / tile; }, s * sy > 0);
    faces.push(setNormals(g, (x, y, z, n) => { n[0] = -s; n[1] = 0; n[2] = 0; }));
  }
  return { flank, top, under, faces: merge(faces), rows };
}

/** The round wall that closes the body between the lugs, its top under the bezel, and the underside there. */
function between() {
  const z0 = 0.02, z1 = D.caseTop + 0.02, walls = [], floors = [];
  for (const phi0 of [45 * DEG, 225 * DEG]) {
    walls.push(lathe([
      [[WALL_R, z0], [WALL_R, z1]],
      [[WALL_R, z1], [TOP_IN_R, z1]],
    ], { segs: 60, phi0, phiLen: 90 * DEG }));
  }
  const half = D.lugGap / 2 + 0.2, r0 = D.backR - 0.4, nx = 40, nr = 4;
  for (const sy of [1, -1]) {
    const sheet = [];
    for (let i = 0; i <= nr; i++) {
      const r = r0 + (WALL_R - r0) * (i / nr), row = [];
      for (let j = 0; j <= nx; j++) { const x = -half + 2 * half * (j / nx); row.push([x, sy * Math.sqrt(r * r - x * x), z0]); }
      sheet.push(row);
    }
    const g = gridFrom(sheet, (p, out) => { out[0] = p[1] / BRUSH_TILE; out[1] = p[0] / BRUSH_TILE; }, sy < 0);
    floors.push(setNormals(g, (x, y, z, n) => { n[0] = 0; n[1] = 0; n[2] = -1; }));
  }
  return { wall: merge(walls), floor: merge(floors) };
}

function body(M, report) {
  const right = rail(1, true), left = rail(-1, false), mid = between();
  // Air round the crown, from this outline: the nearest any part of a guard comes to the crown's flutes.
  let air = Infinity;
  for (const r of right.rows) if (r.x > D.crownX0 - 0.05 && Math.abs(r.y) < D.guardY) air = Math.min(air, Math.abs(r.y) - D.crownR);
  report.caseAir = { crownToGuard: +air.toFixed(3), crownToTeeth: +(D.crownX0 - D.toothR).toFixed(3) };
  if (!(air >= 0.15)) report.warnings.push(`case: only ${air.toFixed(2)} mm of air between the crown and its guards`);
  if (D.crownZ + D.crownR > D.toothZ0 && D.crownX0 - D.toothR < 0.15) report.warnings.push('case: the crown reaches the bezel\'s teeth');
  return [
    part(merge([right.flank, left.flank]), M.polished, 'case flanks'),
    part(merge([right.top, left.top]), M.brushed, 'case and lug tops'),
    part(merge([right.under, left.under, mid.floor]), M.brushed, 'case underside'),
    part(merge([right.faces, left.faces]), M.satin, 'lug inner faces'),
    part(mid.wall, M.brushed, 'case wall between the lugs'),
  ];
}

/** Crown: built along +Z from its inner face, then laid along +X. */
function crown(M) {
  const R = D.crownR, L = D.crownX1 - D.crownX0, n = D.crownFlutes, depth = 0.36;
  const run = [[R - 0.5, 0], [R - 0.16, 0.12], [R, 0.42]];
  const zEnd = L - 0.9;
  for (let i = 1; i <= 14; i++) run.push([R, 0.42 + (zEnd - 0.42) * (i / 14)]);
  run.push([R - 0.08, L - 0.62], [R - 0.3, L - 0.32], [R - 0.62, L - 0.12]);
  const cut = (phi) => { const u = clamp01((Math.abs(Math.sin(n * phi / 2)) - 0.2) / 0.8); return u * u * (3 - 2 * u); };
  const fade = (z) => clamp01(Math.min((z - 0.08) / 0.35, (L - 0.5 - z) / 0.55));
  const fluted = lathe([run], {
    segs: n * 14,
    mod: (r, z, phi) => [r - depth * cut(phi) * fade(z), z],
    shade: (r, z, phi) => 1 - 0.6 * cut(phi) * fade(z),
  });
  const ends = lathe([
    [[1.7, 0], [R - 0.5, 0]],
    [[1.8, -1.1], [1.8, 0.05]],
  ], { segs: 72 });
  const cap = lathe([[[R - 0.62, L - 0.12], [R - 0.9, L - 0.07], [1.2, L - 0.03], [0, L - 0.02]]], { segs: 96 });
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(fluted, M.polishedAO, 'crown flutes'), part(ends, M.polished, 'crown tube'), part(cap, M.satin, 'crown end'));
  g.rotation.y = Math.PI / 2;
  g.position.set(D.crownX0, 0, D.crownZ);
  return g;
}

/** Flat sapphire with a chamfered edge, as reflecting shells. */
function crystal(M) {
  const R = D.glassR, c = D.glassChamfer, T = D.glassTop;
  const shell = lathe([
    [[R, D.glassUnder], [R, T - c]],
    [[R, T - c], [R - c, T]],
    [[R - c, T], [R - c - 0.2, T], [0.2, T], [0, T]],
  ], { segs: 200 });
  const under = lathe([[[0, D.glassUnder], [0.2, D.glassUnder], [R - 0.25, D.glassUnder], [R - 0.05, D.glassUnder]]], { segs: 160 });
  const g = new THREE.Group();
  g.name = 'crystal';
  const a = part(shell, M.crystal, 'crystal', { cast: false, receive: false });
  const b = part(under, M.crystalInner, 'crystal underside', { cast: false, receive: false });
  a.renderOrder = 20; b.renderOrder = 19;
  g.add(a, b);
  return g;
}

/** The polished seat the crystal's edge rests on, and the black gasket inside it. */
function seat(M) {
  const ring = lathe([
    [[D.bezelInnerR + 0.2, D.seatZ + 0.03], [D.seatR0, D.seatZ - 0.01]],
    [[D.seatR0, D.seatZ - 0.01], [D.seatR0, D.gasketZ - 0.02]],
  ], { segs: 200 });
  const gasket = lathe([
    [[D.seatR0 + 0.05, D.gasketZ], [14.5, D.gasketZ]],
    [[14.5, D.gasketZ], [14.5, D.gasketZ - 0.2]],
  ], { segs: 200 });
  return [part(ring, M.polished, 'crystal seat'), part(gasket, M.gasket, 'crystal gasket', { cast: false })];
}

export function buildCase({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'head';
  const cr = crown(M);
  const glass = crystal(M);
  group.add(...body(M, report), cr, glass, ...seat(M));
  void renderer; void frozen; void bevelPlate; void coronetShapes;
  return { group, crown: cr, crystal: glass };
}
