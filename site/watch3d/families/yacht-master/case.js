// The head's steel and glass: mid-case and lugs as one body with its crown guards, the crown, the flat crystal with
// its date lens, and the seat ring and gasket under the crystal's edge.
//
// The body is two rails, one each side of the watch. Each is built from ONE plan outline that runs from the
// 12 o'clock lug tip to the 6 o'clock lug tip (on the crown side it swells into the two guards), so the polished
// flank is a single surface with true normals and no seam. This case is polished all over, so the top is not a flat
// sheet: it is one height field, crowned across each lug and rolled off towards the flank, and the flank's section
// ends in a small radius that runs tangent into it. Flank, radius and top share their edge points and normals, so
// the whole upper body is one continuous mirror.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, bevelPlate, merge } from '../../kit/geo.js';
import { coronetShapes } from './coronet.js';

/** The part made for a size (size.js). */
export default (size) => {
  const { own, D, lugTop, lugUnder, flankX } = size;

  // Shapes this file chooses (estimates, by eye from the photographs; none is in dims.js).
  // The flank's section is widest below mid-height and leans in towards the bezel. Its edges are inset from the
  // outline by these on the full-height case; thinner parts keep the same slopes, so the bands run on to the lug tips.
  const BULGE_TOP = own('case', 'BULGE_TOP', 0.42);        // inset of the flank's top edge (the corner the soft radius rounds) [R: the band beside the polished top is 0.58 wide]
  const BULGE_BOT = own('case', 'BULGE_BOT', 0.37);        // inset of its bottom edge
  const SECTION_MIN = 0.36;      // the section is never scaled below this share of the full one
  const EDGE_T = 0.34;           // the soft radius between flank and top takes this much of each, on the full section
  const TOP_EDGE_IN = 0.6;       // the top's roll and the lug's crown are measured to a line this far inside flankX
  const ROLL = 0.12;             // the top falls by this towards the flank...
  const ROLL_W = own('case', 'ROLL_W', 2.6);            // ...over this width, so the shoulder beside the bezel is never flat
  const CROWN_GROW = 0.25;       // the lug's crown grows with the lug's fall (none under the bezel): 1 - exp(-fall / this)
  // A brushed case (titanium) has a flat chamfer in a finer satin where a polished one has the soft radius: narrow under the bezel, wide at the lug's tip
  // [R, Rolex's front and side view of the 226627].
  const CHAMFER = own('case', 'CHAMFER', { by: 0.2, tip: 0.62, from: 11, guard: 0.16 });
  const LIFT_IN = 0.3;           // the guards' tops begin to fall this far inside the plain flank's outline
  const STEP = 0.12;             // spacing of the outline's points, mm (even, so the flank's normals are true)
  const TIP_R = own('case', 'TIP_R', 0.4);             // radius of the lug tip's outer corner [R, fronts of the steel 40]
  const TIP_BOW = own('case', 'TIP_BOW', 0);          // the lug's end is this much further back at its inner corner
  const TIP_SLANT = own('case', 'TIP_SLANT', 0.22);          // the lug's end runs straight, its outer corner this much further back than its inner one
  const GUARD_P = own('case', 'GUARD_P', 3.5);           // how long the guard holds its width before its shoulder
  const GUARD_FACE_CURVE = own('case', 'GUARD_FACE_CURVE', 0.045); // the guard's outer face leans in by this times (|y| - guardY)^2
  const GUARD_DROP = own('case', 'GUARD_DROP', 0.8);        // the guard's top falls, and its underside rises, by this at its outer end
  const GUARD_WALL_X = own('case', 'GUARD_WALL_X', 19.4);     // the flat of the case behind the crown, between the guards
  const GUARD_FILLET = own('case', 'GUARD_FILLET', 0.45);     // fillet where a guard's inner face meets that flat
  const WALL_R = own('case', 'WALL_R', 19.35);          // the round case wall between the lugs
  const TOP_IN_R = own('case', 'TOP_IN_R', 18.2);         // the case top is carried in to here, under the bezel
  const LUG_FACE_Y0 = own('case', 'LUG_FACE_Y0', 16.2);      // the lugs' inner faces start here, inside the round wall

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const IN_X = D.lugGap / 2;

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
    const inX = IN_X, tipY = D.lugTipY, fine = 0.02, pts = [];
    const corner = fillet([inX, tipY], [flankX(tipY - TIP_SLANT), tipY - TIP_SLANT], [flankX(tipY - TIP_SLANT - 1), tipY - TIP_SLANT - 1], TIP_R, 48);
    const t1 = corner[0], t2 = corner[corner.length - 1];
    const nEnd = Math.ceil((t1[0] - inX) / fine);
    for (let k = 0; k < nEnd; k++) {
      const t = k / nEnd;
      pts.push([inX + (t1[0] - inX) * t, tipY + (t1[1] - tipY) * t - TIP_BOW * (1 - t) * (1 - t)]);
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
  const GUARD_REACH = (D.guardX - 0.3) - (flankX(D.guardY) - LIFT_IN);
  function guardLift(x, y) {
    const e = (x - (flankX(y) - LIFT_IN)) / GUARD_REACH;
    return e <= 0 ? 0 : Math.pow(e, 2);
  }

  /**
   * The polished top as one height field over the plan (x > 0), without the guards' fall. Along the lug's inner edge
   * (x = 10) it is lugTop(y) exactly, where the end link meets it. Across a lug it is crowned by D.lugCrown, less where
   * the lug has not yet fallen clear of the bezel, so it never rises above the case top. Towards the flank it rolls
   * off, on the lugs and on the shoulders beside the bezel alike. No clamp or corner anywhere a mirror could show.
   */
  function topField(x, y) {
    const e = flankX(y) - TOP_EDGE_IN, w = (x - IN_X) / (e - IN_X);
    const crown = D.lugCrown * (1 - Math.exp(-(D.caseTop - lugTop(y)) / CROWN_GROW));
    const u = 1 - (e - x) / ROLL_W, roll = u <= 0 ? 0 : 2 * u * u * u / (1 + u * u);
    return lugTop(y) + crown * 4 * w * (1 - w) - ROLL * roll;
  }

  // Where in its height the section is widest (so its curvature is the same above and below).
  const SECTION_F = Math.sqrt(BULGE_BOT) / (Math.sqrt(BULGE_BOT) + Math.sqrt(BULGE_TOP));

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
   * One side of the case. s is +1 for the crown side, -1 for the other. Returns its geometries by finish, the outline
   * rows (for the crown's clearance check) and its own checks.
   */
  function rail(s, guard, bevel = false) {
    const O = sideOutline(guard), N = O.length;
    const lift = guard ? guardLift : () => 0;
    const zT = (x, y) => topField(x, y) - GUARD_DROP * lift(x, y);
    const zU = (x, y) => lugUnder(y) + GUARD_DROP * lift(x, y);
    // The top's normal from its own height field, for a point of this rail (x already mirrored by s).
    const topNormal = (x, y, n, sg = 1) => {
      const h = 0.01, X = s * x, zx = (zT(X + h, y) - zT(X - h, y)) / (2 * h), zy = (zT(X, y + h) - zT(X, y - h)) / (2 * h);
      const l = Math.hypot(zx, zy, 1);
      n[0] = -sg * s * zx / l; n[1] = -sg * zy / l; n[2] = sg / l;
    };

    const scAt = (x, y) => Math.min(1, Math.max(SECTION_MIN, (zT(x, y) - zU(x, y)) / D.caseTop));
    const scHeld = scAt(D.guardX - (D.guardY - D.guardInnerY), D.guardInnerY);

    // Each outline point with its outward normal, how much the flank bows there, the corner its section would have
    // with the top (c), the point of the top where the soft radius ends (e), and its bottom edge (b).
    const rows = O.map((p, i) => {
      const a = O[Math.max(0, i - 1)], b = O[Math.min(N - 1, i + 1)];
      const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty);
      let nx = -ty / l, ny = tx / l;
      if (i === 0) { nx = 0; ny = 1; }
      if (i === N - 1) { nx = 0; ny = -1; }
      // Between the guards (their inner faces and the flat behind the crown) the section is held at the one the
      // guard's end finishes with, so its edges run straight in beside the crown and never double back.
      const held = guard && Math.abs(p[1]) <= D.guardInnerY + 1e-6;
      const sc = held ? scHeld : scAt(p[0], p[1]);
      const wide = CHAMFER.by + (CHAMFER.tip - CHAMFER.by) * Math.min(1, Math.max(0, (Math.abs(p[1]) - CHAMFER.from) / (D.lugTipY - 1.5 - CHAMFER.from)));
      const bt = BULGE_TOP * sc, bb = BULGE_BOT * sc, et = !bevel ? EDGE_T * sc : held ? CHAMFER.guard : wide;
      const cx = p[0] - nx * bt, cy = p[1] - ny * bt, ex = p[0] - nx * (bt + et), ey = p[1] - ny * (bt + et);
      const bx = p[0] - nx * bb, by = p[1] - ny * bb;
      return { x: p[0], y: p[1], nx, ny, bt, bb, et, cx, cy, zc: zT(cx, cy), ex, ey, ze: zT(ex, ey), bx, by, zu: zU(bx, by) };
    });

    // The flank: the outline swept through a section that is widest at SECTION_F of its height and inset at its
    // edges; its last NF rows are the soft radius, a curve tangent to the section below and to the top above.
    const V = 25, NF = 9, F = SECTION_F, cols = V + NF;
    const flankPt = (i, j) => {
      const r = rows[i];
      if (j === 0) return [s * r.bx, r.by, r.zu];
      const h = r.zc - r.zu, va = Math.max(0.6, 1 - r.et / h);
      const at = (v) => {
        const q = v < F ? r.bb * ((F - v) / F) * ((F - v) / F) : r.bt * ((v - F) / (1 - F)) * ((v - F) / (1 - F));
        return [r.x - r.nx * q, r.y - r.ny * q, r.zu + h * v];
      };
      if (j < V) { const p = at(va * j / (V - 1)); return [s * p[0], p[1], p[2]]; }
      if (j === cols - 1) return [s * r.ex, r.ey, r.ze];
      const A = at(va), t = (j - (V - 1)) / NF;
      if (bevel) return [s * (A[0] + (r.ex - A[0]) * t), A[1] + (r.ey - A[1]) * t, A[2] + (r.ze - A[2]) * t];
      const k0 = (1 - t) * (1 - t), k1 = 2 * t * (1 - t), k2 = t * t;
      return [s * (k0 * A[0] + k1 * r.cx + k2 * r.ex), k0 * A[1] + k1 * r.cy + k2 * r.ey, k0 * A[2] + k1 * r.zc + k2 * r.ze];
    };
    const flankRows = rows.map((r, i) => Array.from({ length: cols }, (_, j) => flankPt(i, j)));
    const sheet = (j0, j1) => { // brushed: the grain runs along the case
      let run = 0; const along = rows.map((r, i) => { if (i) run += Math.hypot(r.x - rows[i - 1].x, r.y - rows[i - 1].y); return run; });
      return gridGeo(N, j1 - j0 + 1, (i, j, out) => { const p = flankRows[i][j0 + j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
        (i, j, out) => { out[0] = along[i] / BRUSH_TILE; out[1] = flankRows[i][j0 + j][2] / BRUSH_TILE; }, { flip: s > 0 });
    };
    const chamfer = bevel ? sheet(V - 1, cols - 1) : null;
    const flank = bevel ? sheet(0, V - 1) : gridGeo(N, cols, (i, j, out) => { const p = flankRows[i][j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
      (i, j, out) => { out[0] = i / N; out[1] = j / (cols - 1); }, { flip: s > 0 });
    // Its last row is the top's own edge: give it the top's normal there, so the two meet as one surface.
    if (!bevel) { const P = flank.attributes.position, Nn = flank.attributes.normal, n = [0, 0, 0];
      for (let i = 0; i < N; i++) { const k = i * cols + cols - 1; topNormal(P.getX(k), P.getY(k), n); Nn.setXYZ(k, n[0], n[1], n[2]); } }

    // The top and the underside: from the inner edge (a circle under the bezel or over the case back, then the lug's
    // inner face) out to the flank's edge.
    const tile = BRUSH_TILE;
    const inner = (R) => (y) => Math.max(IN_X, Math.sqrt(Math.max(0, R * R - y * y)));
    const strip = (zf, xin, down, K) => {
      const yIn = down ? rows[0].by : rows[0].ey;
      const sheet = rows.map((r) => {
        const ex = down ? r.bx : r.ex, ey = down ? r.by : r.ey;
        const yc = Math.max(-yIn, Math.min(yIn, ey)), xi = xin(yc), row = [];
        for (let k = 0; k < K; k++) {
          const w = k / (K - 1), x = xi + (ex - xi) * w, y = yc + (ey - yc) * w;
          row.push(k === K - 1 ? [s * ex, ey, down ? r.zu : r.ze] : [s * x, y, zf(x, y)]);
        }
        return row;
      });
      const g = gridFrom(sheet, (p, out) => { out[0] = p[1] / tile; out[1] = p[0] / tile; }, (s > 0) === down);
      if (!down) return setNormals(g, (x, y, z, n) => topNormal(x, y, n));
      const h = 0.01;
      return setNormals(g, (x, y, z, n) => {
        const X = s * x, zx = (zf(X + h, y) - zf(X - h, y)) / (2 * h), zy = (zf(X, y + h) - zf(X, y - h)) / (2 * h);
        const l = Math.hypot(zx, zy, 1);
        n[0] = s * zx / l; n[1] = zy / l; n[2] = -1 / l;
      });
    };
    const top = strip(zT, inner(TOP_IN_R), false, 15);
    const under = strip(zU, inner(D.backR - 0.4), true, 9);

    // The lugs' inner faces: flat, from inside the round wall to the lug's end, whose bowed section closes them.
    const faces = [];
    for (const sy of [1, -1]) {
      const yEnd = rows[0].ey - 0.02, n = Math.ceil((yEnd - LUG_FACE_Y0) / 0.3), x = IN_X, sheet = [];
      for (let k = 0; k <= n; k++) {
        const yc = sy * (LUG_FACE_Y0 + (yEnd - LUG_FACE_Y0) * (k / n)), zt = zT(x, yc), zu = zU(x, yc);
        sheet.push(Array.from({ length: cols }, (_, j) => [s * x, yc, zu + (zt - zu) * (j / (cols - 1))]));
      }
      sheet.push(flankRows[sy > 0 ? 0 : N - 1]);
      const g = gridFrom(sheet, (p, out) => { out[0] = p[1] / tile; out[1] = p[2] / tile; }, s * sy > 0);
      faces.push(setNormals(g, (x, y, z, n) => { n[0] = -s; n[1] = 0; n[2] = 0; }));
    }

    // Checks. The top must stay under the bezel wherever the bezel lies over it; the top's edge must run the same
    // way as the outline everywhere (where it doubled back the surface would fold, and show as a black wedge).
    let underBezel = -Infinity, folds = 0;
    const P = top.attributes.position;
    for (let k = 0; k < P.count; k++) if (Math.hypot(P.getX(k), P.getY(k)) <= D.gripR + 0.2) underBezel = Math.max(underBezel, P.getZ(k));
    for (let i = 1; i < N; i++) {
      const a = rows[i - 1], b = rows[i], d = (b.ex - a.ex) * (b.x - a.x) + (b.ey - a.ey) * (b.y - a.y);
      if (d < 0) folds++;
    }
    return { flank, chamfer, top, under, faces: merge(faces), rows, underBezel, folds };
  }

  /** The round wall that closes the body between the lugs, its top under the bezel, and the underside there. */
  function between() {
    const z0 = 0.02, z1 = D.caseTop - 0.01, walls = [], floors = [];
    const half = IN_X + 0.3, reach = Math.asin(half / WALL_R);
    for (const mid of [90 * DEG, 270 * DEG]) {
      walls.push(lathe([
        [[WALL_R, z0], [WALL_R, z1]],
        [[WALL_R, z1], [TOP_IN_R, z1]],
      ], { segs: 48, phi0: mid - reach, phiLen: 2 * reach }));
    }
    const r0 = D.backR - 0.4, nx = 40, nr = 4;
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

  function body(m, report, notes) {
    const bevel = !!m.brushedCase, right = rail(1, true, bevel), left = rail(-1, false, bevel), mid = between();
    // Air round the crown, from this outline: the nearest any part of a guard comes to the crown's flutes.
    let air = Infinity;
    for (const r of right.rows) if (r.x > D.crownX0 - 0.05 && Math.abs(r.y) < D.guardY) air = Math.min(air, Math.abs(r.y) - D.crownR);
    notes.crownToGuard = +air.toFixed(3);
    notes.crownToGrip = +(D.crownX0 - D.gripR).toFixed(3);
    notes.topUnderBezel = +(D.bezelZ0 - Math.max(right.underBezel, left.underBezel)).toFixed(3);
    if (!(air >= 0.15)) report.warnings.push(`case: only ${air.toFixed(2)} mm of air between the crown and its guards`);
    if (D.crownZ + D.crownR > D.gripZ0 && D.crownX0 - D.gripR < 0.15) report.warnings.push('case: the crown reaches the bezel\'s grip');
    if (!(notes.topUnderBezel >= 0.02)) report.warnings.push(`case: the top comes within ${notes.topUnderBezel} mm of the bezel's underside`);
    if (right.folds + left.folds > 0) report.warnings.push(`case: the top's edge doubles back at ${right.folds + left.folds} places`);
    return [
      part(merge([right.flank, left.flank, right.top, left.top]), bevel ? m.brushed : m.polished, 'case flanks and tops'),
      ...(bevel ? [part(merge([right.chamfer, left.chamfer]), m.chamfer, 'case chamfer')] : []),
      part(merge([right.under, left.under, mid.floor]), m.brushed, 'case underside'),
      part(merge([right.faces, left.faces]), m.satin, 'lug inner faces'),
      // Polished like the rest: a band of it shows between the bezel and the end link, from above.
      part(mid.wall, m.polished, 'case wall between the lugs'),
    ];
  }

  // The three dots of a Triplock crown tell the metal [R, the maker's side views]: alike on steel, a large one in the middle on
  // gold, a bar in the middle on titanium. Each is [x, radius, half the length of the bar's straight part].
  const DOTS = {
    steel: [[-0.6, 0.18], [0, 0.18], [0.6, 0.18]],
    titanium: [[-0.78, 0.18], [0, 0.18, 0.24], [0.78, 0.18]],
    ...Object.fromEntries(['everose', 'yellow', 'white'].map((g) => [g, [[-0.62, 0.15], [0, 0.27], [0.62, 0.15]]])),
  };

  /** Crown (Triplock): built along +Z from its inner face, then laid along +X. */
  function crown(m) {
    const R = D.crownR, L = D.crownX1 - D.crownX0, n = D.crownFlutes, depth = 0.34;
    const run = [[R - 0.5, 0], [R - 0.16, 0.12], [R, 0.42]];
    const zEnd = L - 0.98;
    for (let i = 1; i <= 14; i++) run.push([R, 0.42 + (zEnd - 0.42) * (i / 14)]);
    run.push([R - 0.08, L - 0.7], [R - 0.3, L - 0.4], [R - 0.62, L - 0.2]);
    // Flat-crested teeth with narrower grooves between them, as the photographs show.
    const cut = (phi) => { const u = clamp01((Math.abs(Math.sin(n * phi / 2)) - 0.56) / 0.4); return u * u * (3 - 2 * u); };
    const fade = (z) => clamp01(Math.min((z + 0.1) / 0.3, (L - 0.62 - z) / 0.5));
    const fluted = lathe([run], {
      segs: n * 16,
      mod: (r, z, phi) => [r - depth * cut(phi) * fade(z), z],
      shade: (r, z, phi) => 1 - 0.6 * cut(phi) * fade(z),
    });
    const ends = lathe([
      [[1.7, 0], [R - 0.5, 0]],
      [[1.8, -1.1], [1.8, 0.05]],
    ], { segs: 72 });
    // The end face, slightly domed and finely brushed, with the coronet and the Triplock's three dots standing on it.
    const cap = lathe([[[R - 0.62, L - 0.2], [R - 0.9, L - 0.16], [1.2, L - 0.12], [0, L - 0.11]]], { segs: 96 });
    const marks = coronetShapes(2.7, 0, 0.5, 14);
    for (const [dx, r, bar] of DOTS[m.metal] ?? DOTS.steel) {
      const dot = [];
      for (let k = 0; k < 16; k++) { const c = Math.cos(TAU * k / 16); dot.push([dx + r * c + (bar ? bar * Math.sign(c) : 0), -1.42 + r * Math.sin(TAU * k / 16)]); }
      marks.push(dot);
    }
    const relief = merge(marks.map(poly => bevelPlate(poly, L - 0.2, L, 0.035)));
    const g = new THREE.Group();
    g.name = 'crown';
    g.add(part(fluted, m.polishedAO, 'crown flutes'), part(ends, m.polished, 'crown tube'), part(cap, m.satin, 'crown end'),
      part(relief, m.polished, 'crown coronet'));
    g.rotation.y = Math.PI / 2;
    g.position.set(D.crownX0, 0, D.crownZ);
    return g;
  }

  // The kit's glass only adds reflections, so against the pale page it cannot be seen. This gives glass a faint
  // body: a grey-blue tint, normally blended, that is strongest where the surface turns away from the eye and
  // nothing where it faces it, so the dial is not veiled from the front. `floor` is the tint a surface keeps face on
  // (for edges that never lie over the dial).
  function glassBody(floor, gain, tint = 0x76838c) {
    return new THREE.ShaderMaterial({
      name: 'glassBody',
      uniforms: { tint: { value: new THREE.Color(tint) }, floor: { value: floor }, gain: { value: gain } },
      vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 tint; uniform float floor; uniform float gain; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, floor + gain * f * f);
        #include <colorspace_fragment>
      }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
  }

  /**
   * Flat sapphire with a chamfered edge, as reflecting shells, and the body of its exposed edge. The crystal stands
   * 1.08 proud of the bezel's inner lip here, so its side wall and chamfer are in plain sight.
   */
  function crystal(M) {
    const R = D.glassR, c = D.glassChamfer, T = D.glassTop;
    const shell = lathe([
      [[R, D.glassUnder], [R, T - c]],
      [[R, T - c], [R - c, T]],
      [[R - c, T], [R - c - 0.2, T], [0.2, T], [0, T]],
    ], { segs: 240 });
    const under = lathe([[[0, D.glassUnder], [0.2, D.glassUnder], [R - 0.25, D.glassUnder], [R - 0.05, D.glassUnder]]], { segs: 160 });
    const edge = lathe([
      [[R - 0.03, D.glassUnder + 0.05], [R - 0.03, T - c - 0.01]],
      [[R - 0.03, T - c - 0.01], [R - c - 0.01, T - 0.03]],
    ], { segs: 240 });
    const g = new THREE.Group();
    g.name = 'crystal';
    const a = part(shell, M.crystal, 'crystal', { cast: false, receive: false });
    const b = part(under, M.crystalInner, 'crystal underside', { cast: false, receive: false });
    const e = part(edge, glassBody(0.2, 0.3), 'crystal edge body', { cast: false, receive: false });
    a.renderOrder = 20; b.renderOrder = 19; e.renderOrder = 18;
    g.add(a, b, e, ...lens(M));
    return g;
  }

  // The date lens in plan: straight top and bottom edges, ends that bow out, soft corners. Distance from its centre
  // to its edge in the direction th.
  const LENS_END_BOW = 0.55, LENS_WALL = 0.12, LENS_ROUND = 0.28;
  function lensRho(th) {
    const a = D.lensHalfX, b = D.lensHalfY, e = LENS_END_BOW, Re = (b * b + e * e) / (2 * e), d = Re - a;
    const c = Math.abs(Math.cos(th)), sn = Math.max(1e-6, Math.abs(Math.sin(th)));
    const r1 = b / sn, r2 = -d * c + Math.sqrt(d * d * c * c - d * d + Re * Re), k = 10;
    return Math.pow(Math.pow(r1, -k) + Math.pow(r2, -k), -1 / k);
  }

  /**
   * The date lens: a short wall, a rounded shoulder and a dome, as a reflecting shell and its glass body. The
   * shoulder is what draws the lens's outline from the front; the dome's body is nothing seen face on. It does not
   * bend light: the dial draws the date at its magnified size under it (D.dateX).
   */
  function lens(M) {
    const T = D.glassTop, cx = D.lensX, wall = LENS_WALL, rs = LENS_ROUND, phi1 = 70 * DEG, nt = 144, ns = 6, nj = 12;
    const d1 = rs * (1 - Math.cos(phi1)), h1 = rs * Math.sin(phi1), dome = D.lensRise - wall - h1;
    const side = gridGeo(nt, 2, (i, j, out) => {
      const th = TAU * i / nt, r = lensRho(th);
      out[0] = cx + r * Math.cos(th); out[1] = r * Math.sin(th); out[2] = j ? T + wall : T - 0.02;
    }, (i, j, out) => { out[0] = i / nt; out[1] = j; }, { closedI: true });
    setNormals(side, (x, y, z, n) => {
      const th = Math.atan2(y, x - cx), h = 1e-3, r0 = lensRho(th - h), r1 = lensRho(th + h);
      const tx = r1 * Math.cos(th + h) - r0 * Math.cos(th - h), ty = r1 * Math.sin(th + h) - r0 * Math.sin(th - h), l = Math.hypot(tx, ty);
      n[0] = ty / l; n[1] = -tx / l; n[2] = 0;
    });
    const top = gridGeo(nt, ns + nj + 1, (i, j, out) => {
      const th = TAU * i / nt, rho = lensRho(th);
      let r, z;
      if (j <= ns) { const phi = phi1 * (j / ns); r = rho - rs * (1 - Math.cos(phi)); z = wall + rs * Math.sin(phi); }
      else { const q = 1 - (j - ns) / nj; r = (rho - d1) * q; z = wall + h1 + dome * (1 - q * q); }
      out[0] = cx + r * Math.cos(th); out[1] = r * Math.sin(th); out[2] = T + z;
    }, (i, j, out) => { out[0] = i / nt; out[1] = j / (ns + nj); }, { closedI: true });
    // The grid's own normals are right everywhere but at the middle, where its rows meet in a point.
    const P = top.attributes.position, Nn = top.attributes.normal;
    for (let k = 0; k < P.count; k++) if (Math.hypot(P.getX(k) - cx, P.getY(k)) < 1e-6 || !Number.isFinite(Nn.getX(k))) Nn.setXYZ(k, 0, 0, 1);
    const opt = { cast: false, receive: false };
    // The dome lies over the crystal's own top, so its reflection is on top of that one: it is kept weak, and the
    // lens is as dark as the dial inside. The wall and shoulder keep the full reflection, as the lens's outline.
    const soft = M.crystal.clone();
    soft.name = 'lensDome';
    soft.specularIntensity = M.crystal.specularIntensity * GLASS.lens;
    const rim = top.clone(), cap = top.clone(), all = Array.from(top.index.array), perRow = ns + nj;
    const pick = (keep) => all.filter((v, k) => keep(Math.floor(k / 6) % perRow));
    rim.setIndex(pick(j => j < ns));
    cap.setIndex(pick(j => j >= ns));
    // The wall and shoulder are a few tenths of a millimetre wide, so they return more of the studio than the
    // crystal does: in the photographs the lens is known by its thin bright outline.
    const edge = M.crystal.clone();
    edge.name = 'lensEdge';
    edge.specularIntensity = GLASS.lensEdge;
    const shell = part(merge([side.clone(), rim]), edge, 'date lens', opt);
    const shellDome = part(cap, soft, 'date lens dome', opt);
    shellDome.renderOrder = 20;
    const bodyWall = part(side, glassBody(0.3, 0.3, 0xa9b4bb), 'date lens wall body', opt);
    const bodyDome = part(top, glassBody(0, 0.55), 'date lens dome body', opt);
    shell.renderOrder = 20; bodyWall.renderOrder = 18; bodyDome.renderOrder = 18;
    return [shell, shellDome, bodyWall, bodyDome];
  }

  /** The polished seat the crystal's edge rests on, and the black gasket inside it. */
  function seat(M, m) {
    const ring = lathe([
      [[D.bezelInnerR + 0.2, D.seatZ + 0.03], [D.seatR0, D.seatZ - 0.01]],
      [[D.seatR0, D.seatZ - 0.01], [D.seatR0, D.gasketZ - 0.02]],
    ], { segs: 200 });
    const gasket = lathe([
      [[D.seatR0 + 0.05, D.gasketZ], [D.rehautR - 0.05, D.gasketZ]],
      [[D.rehautR - 0.05, D.gasketZ], [D.rehautR - 0.05, D.gasketZ - 0.2]],
    ], { segs: 200 });
    return [part(ring, m.polished, 'crystal seat'), part(gasket, M.gasket, 'crystal gasket', { cast: false })];
  }

  // This watch's sapphire (M is this build's own copy of the kit's materials). The kit's glass returns 0.2 of the
  // studio at a glancing angle, which on a flat crystal lays a bright panel over the whole dial when the watch is
  // tipped. Here it returns `edge` at a glancing angle and about half the kit's face on (`face` scales the tint that
  // sets the face-on return); the underside returns `inner` of that, the lens's dome `lens` of it, and the lens's
  // wall and shoulder `lensEdge` outright.
  const GLASS = { edge: 0.07, face: 1.6, inner: 0.45, lens: 0.35, lensEdge: 0.3 };
  function tuneGlass(M) {
    for (const [glass, k] of [[M.crystal, 1], [M.crystalInner, GLASS.inner]]) {
      glass.specularIntensity = GLASS.edge * k;
      if (glass.specularColor) glass.specularColor.setRGB(0.72 * GLASS.face, 0.84 * GLASS.face, 1.0 * GLASS.face);
    }
  }

  function buildCase({ M, F, report }) {
    const group = new THREE.Group();
    group.name = 'head';
    tuneGlass(M);
    const notes = {};
    const glass = crystal(M);
    group.add(...body(F.case, report, notes), glass, ...seat(M, F.case));
    let triangles = 0, drawCalls = 0;
    group.traverse((o) => {
      if (!o.isMesh) return;
      drawCalls++;
      triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    });
    report.case = { triangles: Math.round(triangles), drawCalls, ...notes };
    return { group, crystal: glass };
  }

  /** The crown on its own: it is of another metal than the case on a two-metal watch. */
  function buildCrown({ F }) {
    return { group: crown(F.case) };
  }

  return { buildCase, buildCrown };
};
