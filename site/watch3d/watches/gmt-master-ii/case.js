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
import { crownSide } from './models.js';

// Shapes this file chooses (estimates, by eye from P2 and P5; none is in dims.js).
// The flank's section is widest below mid-height and leans in towards the bezel, as the light upper band and dark
// lower band of P5 show. Its edges are inset from the outline by these on the full-height case (0.53 of bow over
// the chord); thinner parts keep the same slopes, so the bands run on to the lug tips.
const BULGE_TOP = 0.7;         // inset of the flank's top edge
const BULGE_BOT = 0.37;        // inset of its bottom edge
const SECTION_MIN = 0.36;      // the section is never scaled below this share of the full one
const LIFT_IN = 0.3;           // the guards' tops begin to fall this far inside the plain flank's outline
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
const GUARD_REACH = (D.guardX - 0.3) - (flankX(D.guardY) - LIFT_IN);
function guardLift(x, y) {
  const e = (x - (flankX(y) - LIFT_IN)) / GUARD_REACH;
  return e <= 0 ? 0 : Math.pow(e, 2);
}

// Where in its height the section is widest (so its curvature is the same above and below).
const SECTION_F = Math.sqrt(BULGE_BOT) / (Math.sqrt(BULGE_BOT) + Math.sqrt(BULGE_TOP));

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

  const scAt = (x, y) => Math.min(1, Math.max(SECTION_MIN, (zT(x, y) - zU(x, y)) / D.caseTop));
  const scHeld = scAt(D.guardX - (D.guardY - D.guardInnerY), D.guardInnerY);

  // Each outline point with its outward normal, how much the flank bows there, and the edge it shares with the
  // top and underside: (ex, ey) in plan, at heights zt and zu.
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
    const bt = BULGE_TOP * sc, bb = BULGE_BOT * sc;
    const tx2 = p[0] - nx * bt, ty2 = p[1] - ny * bt, bx = p[0] - nx * bb, by = p[1] - ny * bb;
    return { x: p[0], y: p[1], nx, ny, bt, bb, tx: tx2, ty: ty2, zt: zT(tx2, ty2), bx, by, zu: zU(bx, by) };
  });

  // The flank: the outline swept through a section that is widest at SECTION_F of its height and inset at its edges.
  const V = 25, F = SECTION_F;
  const flankPt = (i, j) => {
    const r = rows[i], v = j / (V - 1);
    if (j === V - 1) return [s * r.tx, r.ty, r.zt];
    if (j === 0) return [s * r.bx, r.by, r.zu];
    const q = v < F ? r.bb * ((F - v) / F) * ((F - v) / F) : r.bt * ((v - F) / (1 - F)) * ((v - F) / (1 - F));
    return [s * (r.x - r.nx * q), r.y - r.ny * q, r.zu + (r.zt - r.zu) * v];
  };
  const flankRows = rows.map((r, i) => Array.from({ length: V }, (_, j) => flankPt(i, j)));
  const flank = gridGeo(N, V, (i, j, out) => { const p = flankRows[i][j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => { out[0] = i / N; out[1] = j / (V - 1); }, { flip: s > 0 });

  // The top and the underside: from the inner edge (a circle under the bezel or over the case back, then the lug's
  // inner face) out to the flank's edge. Grain along Y.
  const K = 9, tile = BRUSH_TILE;
  const inner = (R) => (y) => Math.max(D.lugGap / 2, Math.sqrt(Math.max(0, R * R - y * y)));
  const strip = (zf, xin, down) => {
    const yIn = down ? rows[0].by : rows[0].ty;
    const sheet = rows.map((r) => {
      const ex = down ? r.bx : r.tx, ey = down ? r.by : r.ty;
      const yc = Math.max(-yIn, Math.min(yIn, ey)), xi = xin(yc), row = [];
      for (let k = 0; k < K; k++) {
        const w = k / (K - 1), x = xi + (ex - xi) * w, y = yc + (ey - yc) * w;
        row.push(k === K - 1 ? [s * ex, ey, down ? r.zu : r.zt] : [s * x, y, zf(x, y)]);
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
    const yEnd = rows[0].ty - 0.02, n = Math.ceil((yEnd - LUG_FACE_Y0) / 0.3), x = D.lugGap / 2, sheet = [];
    for (let k = 0; k <= n; k++) {
      const yc = sy * (LUG_FACE_Y0 + (yEnd - LUG_FACE_Y0) * (k / n)), zt = zT(x, yc), zu = zU(x, yc);
      sheet.push(Array.from({ length: V }, (_, j) => [s * x, yc, zu + (zt - zu) * (j / (V - 1))]));
    }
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

/** side: +1 the crown at 3 o'clock, -1 at 9. The case is the same above and below the 3-9 line, so the left-crown case is this one
 *  turned half round: the guards change rails, and nothing is mirrored. */
function body(M, report, side) {
  const right = rail(1, side > 0), left = rail(-1, side < 0), mid = between();
  // Air round the crown, from this outline: the nearest any part of a guard comes to the crown's flutes.
  let air = Infinity;
  for (const r of (side > 0 ? right : left).rows) if (r.x > D.crownX0 - 0.05 && Math.abs(r.y) < D.guardY) air = Math.min(air, Math.abs(r.y) - D.crownR);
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

/** Crown: built along +Z from its inner face, then laid along +X, or along -X (turned, so its emblem is never reversed). */
function crown(M, side) {
  const R = D.crownR, L = D.crownX1 - D.crownX0, n = D.crownFlutes, depth = 0.36;
  const run = [[R - 0.5, 0], [R - 0.16, 0.12], [R, 0.42]];
  const zEnd = L - 0.98;
  for (let i = 1; i <= 14; i++) run.push([R, 0.42 + (zEnd - 0.42) * (i / 14)]);
  run.push([R - 0.08, L - 0.7], [R - 0.3, L - 0.4], [R - 0.62, L - 0.2]);
  const cut = (phi) => { const u = clamp01((Math.abs(Math.sin(n * phi / 2)) - 0.2) / 0.8); return u * u * (3 - 2 * u); };
  const fade = (z) => clamp01(Math.min((z - 0.08) / 0.35, (L - 0.58 - z) / 0.55));
  const fluted = lathe([run], {
    segs: n * 14,
    mod: (r, z, phi) => [r - depth * cut(phi) * fade(z), z],
    shade: (r, z, phi) => 1 - 0.6 * cut(phi) * fade(z),
  });
  const ends = lathe([
    [[1.7, 0], [R - 0.5, 0]],
    [[1.8, -1.1], [1.8, 0.05]],
  ], { segs: 72 });
  // The end face, slightly domed and finely brushed, with the coronet and its three dots standing on it.
  const cap = lathe([[[R - 0.62, L - 0.2], [R - 0.9, L - 0.16], [1.2, L - 0.12], [0, L - 0.11]]], { segs: 96 });
  const marks = coronetShapes(2.5, 0, 0.45, 14);
  for (const dx of [-0.62, 0, 0.62]) {
    const dot = [];
    for (let k = 0; k < 16; k++) dot.push([dx + 0.2 * Math.cos(TAU * k / 16), -1.42 + 0.2 * Math.sin(TAU * k / 16)]);
    marks.push(dot);
  }
  const relief = merge(marks.map(poly => bevelPlate(poly, L - 0.2, L, 0.035)));
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(fluted, M.polishedAO, 'crown flutes'), part(ends, M.polished, 'crown tube'), part(cap, M.satin, 'crown end'),
    part(relief, M.polished, 'crown coronet'));
  g.rotation.y = side * Math.PI / 2;
  g.position.set(side * D.crownX0, 0, D.crownZ);
  return g;
}

// The kit's glass only adds reflections, so against the pale page it cannot be seen. This gives glass a faint
// body: a grey-blue tint, normally blended, that is strongest where the surface turns away from the eye and
// nothing where it faces it, so the dial is not veiled from the front. `floor` is the tint a surface keeps face on
// (for edges that never lie over the dial).
function glassBody(floor, gain) {
  return new THREE.ShaderMaterial({
    name: 'glassBody',
    uniforms: { tint: { value: new THREE.Color(0x76838c) }, floor: { value: floor }, gain: { value: gain } },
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

/** Flat sapphire with a chamfered edge, as reflecting shells, and the body of its exposed edge. */
function crystal(M, side) {
  const R = D.glassR, c = D.glassChamfer, T = D.glassTop;
  const shell = lathe([
    [[R, D.glassUnder], [R, T - c]],
    [[R, T - c], [R - c, T]],
    [[R - c, T], [R - c - 0.2, T], [0.2, T], [0, T]],
  ], { segs: 200 });
  const under = lathe([[[0, D.glassUnder], [0.2, D.glassUnder], [R - 0.25, D.glassUnder], [R - 0.05, D.glassUnder]]], { segs: 160 });
  const edge = lathe([
    [[R - 0.03, D.glassUnder + 0.05], [R - 0.03, T - c - 0.01]],
    [[R - 0.03, T - c - 0.01], [R - c - 0.01, T - 0.03]],
  ], { segs: 200 });
  const g = new THREE.Group();
  g.name = 'crystal';
  const a = part(shell, M.crystal, 'crystal', { cast: false, receive: false });
  const b = part(under, M.crystalInner, 'crystal underside', { cast: false, receive: false });
  const e = part(edge, glassBody(0.2, 0.3), 'crystal edge body', { cast: false, receive: false });
  a.renderOrder = 20; b.renderOrder = 19; e.renderOrder = 18;
  g.add(a, b, e, ...lens(M, side));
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
 * shoulder is what draws the lens's outline from the front; the dome's body is nothing seen face on.
 */
function lens(M, hand) {
  const T = D.glassTop, cx = hand * D.lensX, wall = LENS_WALL, rs = LENS_ROUND, phi1 = 70 * DEG, nt = 144, ns = 6, nj = 12;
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
  const shell = part(merge([side.clone(), rim]), M.crystal, 'date lens', opt);
  const shellDome = part(cap, soft, 'date lens dome', opt);
  shellDome.renderOrder = 20;
  const bodyWall = part(side, glassBody(0.2, 0.3), 'date lens wall body', opt);
  const bodyDome = part(top, glassBody(0, 0.55), 'date lens dome body', opt);
  shell.renderOrder = 20; bodyWall.renderOrder = 18; bodyDome.renderOrder = 18;
  return [shell, shellDome, bodyWall, bodyDome];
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

// This watch's sapphire (M is this build's own copy of the kit's materials). The kit's glass returns 0.2 of the
// studio at a glancing angle, which on a flat crystal lays a bright panel over the whole dial when the watch is
// tipped. Here it returns `edge` at a glancing angle and about half the kit's face on (`face` scales the tint that
// sets the face-on return); the underside returns `inner` of that, and the lens's dome `lens` of it.
const GLASS = { edge: 0.07, face: 1.6, inner: 0.45, lens: 0.35 };
function tuneGlass(M) {
  for (const [glass, k] of [[M.crystal, 1], [M.crystalInner, GLASS.inner]]) {
    glass.specularIntensity = GLASS.edge * k;
    if (glass.specularColor) glass.specularColor.setRGB(0.72 * GLASS.face, 0.84 * GLASS.face, 1.0 * GLASS.face);
  }
}

/** G: the crown's metal. model.bezel says the side of the crown (models.js, crownSide). */
export function buildCase({ M, G = M, renderer, frozen, report, model }) {
  const group = new THREE.Group();
  group.name = 'head';
  tuneGlass(M);
  const side = crownSide(model);
  const cr = crown(G, side);
  const glass = crystal(M, side);
  group.add(...body(M, report, side), cr, glass, ...seat(M));
  void renderer; void frozen;
  return { group, crown: cr, crystal: glass };
}
