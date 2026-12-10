// The head's steel and glass: the mid-case and its four lugs as one body, the crown on its bare tube, the two
// screw-down pushers, the box-shaped domed crystal, and the seat ring and gasket the crystal stands on.
//
// The body is two rails, one each side of the watch. Each is built from ONE plan outline that runs from the inner
// corner of the 12 o'clock lug's tip round to the 6 o'clock lug's tip. Every point of the outline carries the point
// of the brushed top's edge that belongs to it, so the polished flank, the small round at its foot and the polished
// bevel that widens towards the tip are a single surface with no seam, and the brushed top and underside are cut to
// the very same edge points. The lugs' inner faces use the same section, so every edge of the body is eased.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, bevelPlate, insetPoly, polyArea, merge } from '../../kit/geo.js';
import { D, lugTop, lugSlope, lugUnder, flankX, pusherAxis } from './dims.js';
import { rose } from './emblem.js';

// Shapes this file chooses (estimates by eye from the photographs; none is in dims.js).
const STEP = 0.2;             // spacing of the outline's points, mm (even, so the flank's normals are true)
const TIP_R = 0.9;            // radius of the lug tip's outer corner, in plan
const TIP_RI = 0.4;           // ...and of its inner corner
const BOW = 0.05;             // the flank is this much fuller at mid-height than at its edges: nearly a slab
const FOOT_R = 0.25;          // round between the flank and the underside
const BEVEL_R = 0.1;          // round between the flank and the polished bevel
const BEVEL_K = 0.75;         // the bevel falls this much for each mm of its width (about 37 degrees)
const BEVEL_Y0 = 12.0;        // the bevel is D.bevelRoot wide as far as this |y|, then widens steadily to the tip
const EDGE = 0.15;            // small chamfer on the lug's end and along its inner face
const TOP_FILLET = 0.35;      // the brushed top's own corner at the tip, where the bevel runs out through the end
const WALL_R = 20.3;          // the round case wall between a pair of lugs (the end link butts against it)
const TOP_IN_R = 16.9;        // the case top is carried in to here, under the bezel; the dark inner wall stands here
const INNER_FLOOR_Z = 0.3;    // floor of the dark inside of the case
const SHOULDER_R = 0.4;       // rounded shoulder between the crystal's upright wall and its dome
const ROSE_RISE = 0.12;       // the crown's rose and rim stand this far above the end's field
const FLANGE_R = 1.95;        // the pusher tube's foot on the flank, under the collar
const THREAD_R = 1.5;         // the threaded neck that shows when a collar is unscrewed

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

/** A polyline cut into steps no longer than `fine`. */
function dense(poly, fine) {
  const out = [poly[0]];
  for (let i = 1; i < poly.length; i++) {
    const a = poly[i - 1], b = poly[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / fine));
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * (k / n), a[1] + (b[1] - a[1]) * (k / n)]);
  }
  return out;
}

/** For each point of polyline `a`, the point the same share of the way along polyline `b`. */
function matched(a, b) {
  const lengths = (p) => { const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return l; };
  const la = lengths(a), lb = lengths(b), ta = la[la.length - 1] || 1, tb = lb[lb.length - 1];
  let k = 0;
  return a.map((p, i) => {
    const s = tb * (la[i] / ta);
    while (k < b.length - 2 && lb[k + 1] < s) k++;
    const f = clamp01((s - lb[k]) / ((lb[k + 1] - lb[k]) || 1));
    return [b[k][0] + (b[k + 1][0] - b[k][0]) * f, b[k][1] + (b[k + 1][1] - b[k][1]) * f];
  });
}

/**
 * The plan outline of one side of the case with x > 0, from the 12 o'clock lug's inner tip corner round to y = 0,
 * finely stepped. Each entry is [x, y, ex, ey]: the outline's point and the brushed top's edge point that goes with
 * it. Along the flank the top's edge is the outline moved in by the bevel's width. At the tip the bevel runs out
 * through the lug's end, as on the watch, so the top keeps its own, tighter corner.
 */
function halfOutline() {
  const inX = D.lugGap / 2, tipY = D.lugTipY, fine = 0.02;
  const corner = fillet([inX, tipY], [flankX(tipY), tipY], [flankX(tipY - 1), tipY - 1], TIP_R, 60);
  const t1 = corner[0], t2 = corner[corner.length - 1];
  // The corner's arc was fitted to a straight flank; ease its small miss into the curve over 2 mm.
  const miss = t2[0] - flankX(t2[1]);
  const plain = (y) => flankX(y) + miss * Math.pow(Math.max(0, 1 - (t2[1] - y) / 2), 2);
  const normal = (y) => { const s = (plain(y + 1e-3) - plain(y - 1e-3)) / 2e-3, l = Math.hypot(1, s); return [1 / l, -s / l, s]; };
  const width = (y) => D.bevelRoot + (D.bevelTip - D.bevelRoot) * clamp01((Math.abs(y) - BEVEL_Y0) / (t2[1] - BEVEL_Y0));
  const topEdge = (y) => { const n = normal(y), w = width(y) + BOW, x = plain(y); return [x - n[0] * w, y - n[1] * w]; };

  const out = [];
  const add = (a, b) => { const e = matched(a, b); a.forEach((p, i) => { if (!out.length || i > 0) out.push([p[0], p[1], e[i][0], e[i][1]]); }); };
  // The inner corner: outline and top's edge are concentric arcs.
  const arcOf = (r) => { const pts = []; for (let k = 0; k <= 24; k++) { const t = Math.PI - (Math.PI / 2) * (k / 24); pts.push([inX + TIP_RI + r * Math.cos(t), tipY - TIP_RI + r * Math.sin(t)]); } return pts; };
  add(arcOf(TIP_RI), arcOf(TIP_RI - EDGE));
  // The lug's end, and the outer corner: the top's edge runs along the end, turns its own corner and joins the flank's.
  const p2 = topEdge(t2[1]), slope = normal(t2[1])[2];
  const v = [p2[0] + slope * (tipY - EDGE - p2[1]), tipY - EDGE];
  const turn = fillet([inX + TIP_RI, tipY - EDGE], v, p2, TOP_FILLET, 16);
  add(dense([[inX + TIP_RI, tipY], t1], fine), [[inX + TIP_RI, tipY - EDGE], turn[0]]);
  add(corner, dense(turn.concat([p2]), fine));
  for (let y = t2[1] - fine; y > 0; y -= fine) { const e = topEdge(y); out.push([plain(y), y, e[0], e[1]]); }
  const e0 = topEdge(0);
  out.push([plain(0), 0, e0[0], e0[1]]);
  return out;
}

/** The whole side, 12 o'clock tip to 6 o'clock tip, as points an even distance apart, each with its top-edge point. */
function sideOutline() {
  const up = halfOutline();
  const pts = up.concat(up.slice(0, -1).reverse().map(p => [p[0], -p[1], p[2], -p[3]]));
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len[len.length - 1], n = Math.round(total / STEP), out = [];
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const s = total * (i / n);
    while (k < pts.length - 2 && len[k + 1] < s) k++;
    const f = (s - len[k]) / ((len[k + 1] - len[k]) || 1);
    out.push(pts[k].map((c, m) => c + (pts[k + 1][m] - c) * f));
  }
  return out;
}

const NB = 6, NC = 4, V = NB + NC + 6;   // points up one section

/**
 * The body's section at an outline point (px, py) whose outward normal in plan is (nx, ny) and whose top-edge point
 * is (ex, ey): from the underside's edge, round the foot, up the nearly flat flank, round into the bevel and up it
 * to the brushed top. V points [x, y, z], the first shared with the underside and the last with the top.
 */
function section(px, py, nx, ny, ex, ey) {
  const dA = BOW + FOOT_R, zu = lugUnder(py - ny * dA);
  const cx = px - nx * BOW, cy = py - ny * BOW, bx = ex - cx, by = ey - cy, L = Math.hypot(bx, by) || 1e-6;
  const zt = lugTop(ey), zc = zt - BEVEL_K * L;
  // In the section's own plane: d is the distance in from the outline, z the height.
  const slab = [0.25, 0.5, 0.75].map(u => [BOW * (2 * u - 1) * (2 * u - 1), zu + (zc - zu) * u]);
  const foot = fillet([dA + 1, zu], [BOW, zu], slab[0], FOOT_R, NB);
  const brow = fillet(slab[2], [BOW, zc], [BOW + L, zt], BEVEL_R, NC);
  const out = [];
  for (const q of foot.concat(slab)) out.push([px - nx * q[0], py - ny * q[0], q[1]]);
  for (const q of brow) {
    if (q[0] <= BOW) out.push([px - nx * q[0], py - ny * q[0], q[1]]);
    else out.push([cx + (bx / L) * (q[0] - BOW), cy + (by / L) * (q[0] - BOW), q[1]]);
  }
  out.push([ex, ey, zt]);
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

/** One side of the case; s is +1 for the crown side, -1 for the other. Returns its geometries by finish. */
function rail(s, O) {
  const N = O.length, inX = D.lugGap / 2;
  const sec = O.map((p, i) => {
    const a = O[Math.max(0, i - 1)], b = O[Math.min(N - 1, i + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty);
    let nx = -ty / l, ny = tx / l;
    if (i === 0 || i === N - 1) { nx = -1; ny = 0; }
    return section(p[0], p[1], nx, ny, p[2], p[3]);
  });
  const mirror = (rows) => rows.map(r => r.map(p => [s * p[0], p[1], p[2]]));

  // The polished band: foot round, flank, brow round and bevel.
  const flank = gridFrom(mirror(sec), (p, out) => { out[0] = p[1] / BRUSH_TILE; out[1] = p[2] / BRUSH_TILE; }, s > 0);

  // The top and the underside: from the inner edge (a circle under the bezel or over the case back, then the edge
  // of the lug's inner face) out to the band's edge. Grain along Y.
  const K = 5, tile = BRUSH_TILE;
  const faceTop = inX + EDGE, faceUnder = section(inX, 20, -1, 0, faceTop, 20)[0][0];
  const inner = (R, x0) => (y) => Math.max(x0, Math.sqrt(Math.max(0, R * R - y * y)));
  const strip = (zf, xin, down) => {
    const j = down ? 0 : V - 1, yIn = sec[0][j][1];
    const sheet = sec.map((r) => {
      const e = r[j], yc = Math.max(-yIn, Math.min(yIn, e[1])), xi = Math.min(xin(yc), e[0]), row = [];
      for (let k = 0; k < K; k++) {
        const w = k / (K - 1), y = yc + (e[1] - yc) * w;
        row.push(k === K - 1 ? [s * e[0], e[1], e[2]] : [s * (xi + (e[0] - xi) * w), y, zf(y)]);
      }
      return row;
    });
    const g = gridFrom(sheet, (p, out) => { out[0] = arcY(p[1]) / tile; out[1] = p[0] / tile; }, (s > 0) === down);
    const h = 0.01, sg = down ? -1 : 1;
    return setNormals(g, (x, y, z, n) => {
      const zy = (zf(y + h) - zf(y - h)) / (2 * h), l = Math.hypot(zy, 1);
      n[0] = 0; n[1] = -sg * zy / l; n[2] = sg / l;
    });
  };
  const top = strip(lugTop, inner(TOP_IN_R, faceTop), false);
  const under = strip(lugUnder, inner(D.backR - 0.4, faceUnder), true);

  // The lugs' inner faces: the same section, from inside the round wall to the tip, where the band's end closes them.
  const y0 = Math.sqrt(WALL_R * WALL_R - inX * inX) - 0.3;
  const faces = [];
  for (const sy of [1, -1]) {
    const yEnd = Math.abs(O[0][1]), n = Math.ceil((yEnd - y0) / 0.3), sheet = [];
    for (let k = 0; k < n; k++) { const y = sy * (y0 + (yEnd - y0) * (k / n)); sheet.push(section(inX, y, -1, 0, faceTop, y)); }
    sheet.push(sec[sy > 0 ? 0 : N - 1]);
    faces.push(gridFrom(mirror(sheet), (p, out) => { out[0] = p[1] / tile; out[1] = p[2] / tile; }, s * sy > 0));
  }
  return { flank, top, under, faces: merge(faces), sec };
}

/** The round wall that closes the body between a pair of lugs, the case top under the bezel there, and the underside. */
function between() {
  const z1 = D.caseTop - 0.02, r = 0.25, walls = [], floors = [];
  const run = [];
  for (let k = 0; k <= 6; k++) { const t = -Math.PI / 2 + (Math.PI / 2) * (k / 6); run.push([WALL_R - r + r * Math.cos(t), 0.02 + r + r * Math.sin(t)]); }
  run.push([WALL_R, z1]);
  for (const phi0 of [50 * DEG, 230 * DEG]) {
    walls.push(lathe([run, [[WALL_R, z1], [TOP_IN_R, z1]]], { segs: 64, phi0, phiLen: 80 * DEG }));
  }
  const half = D.lugGap / 2 + 0.6, r0 = D.backR - 0.4, r1 = WALL_R - r + 0.02, nx = 40, nr = 4;
  for (const sy of [1, -1]) {
    const sheet = [];
    for (let i = 0; i <= nr; i++) {
      const rr = r0 + (r1 - r0) * (i / nr), row = [];
      for (let j = 0; j <= nx; j++) { const x = -half + 2 * half * (j / nx); row.push([x, sy * Math.sqrt(rr * rr - x * x), 0.02]); }
      sheet.push(row);
    }
    const g = gridFrom(sheet, (p, out) => { out[0] = p[1] / BRUSH_TILE; out[1] = p[0] / BRUSH_TILE; }, sy < 0);
    floors.push(setNormals(g, (x, y, z, n) => { n[0] = 0; n[1] = 0; n[2] = -1; }));
  }
  return { wall: merge(walls), floor: merge(floors) };
}

function body(M, report, checks) {
  const O = sideOutline();
  const right = rail(1, O), left = rail(-1, O), mid = between();
  // The brushed top must keep a real width beside the bevel, all the way to the tip.
  let topWidth = Infinity;
  for (const r of right.sec) { const e = r[V - 1]; if (Math.abs(e[1]) > 17.5 && Math.abs(e[1]) < D.lugTipY - 0.6) topWidth = Math.min(topWidth, e[0] - D.lugGap / 2 - EDGE); }
  checks.lugTopWidthAtTip = +topWidth.toFixed(3);
  if (!(topWidth >= 0.6)) report.warnings.push(`case: the brushed top of the lug is only ${topWidth.toFixed(2)} mm wide beside the bevel`);
  // The dark inside of the case, so nothing shows through the opening when the dial is absent or seen at a glance.
  const dark = M.dark.clone();
  dark.name = 'caseInside'; dark.side = THREE.DoubleSide;
  const inside = lathe([
    [[0, INNER_FLOOR_Z], [D.backR + 0.3, INNER_FLOOR_Z]],
    [[TOP_IN_R, INNER_FLOOR_Z], [TOP_IN_R, D.seatZ - 0.02]],
  ], { segs: 96 });
  return [
    part(merge([right.flank, left.flank]), M.polished, 'case flanks and bevels'),
    part(merge([right.top, left.top]), M.brushed, 'case and lug tops'),
    part(merge([right.under, left.under, mid.floor]), M.brushed, 'case underside'),
    part(merge([right.faces, left.faces]), M.satin, 'lug inner faces'),
    part(mid.wall, M.brushed, 'case wall between the lugs'),
    part(inside, dark, 'case inside', { cast: false }),
  ];
}

/** A raised line along a closed outline: `w` wide, rising from z0 at its edges to z1 along its middle. Flat shaded. */
function ridge(outline, w, z0, z1) {
  let poly = outline.map(p => [p[0], p[1]]);
  if (polyArea(poly) < 0) poly.reverse();
  const mid = insetPoly(poly, w / 2), inn = insetPoly(poly, w), P = [], U = [];
  const quad = (a, b, c, d) => { for (const v of [a, b, c, a, c, d]) { P.push(v[0], v[1], v[2]); U.push(v[0], v[1]); } };
  for (let i = 0, n = poly.length; i < n; i++) {
    const j = (i + 1) % n;
    quad([poly[i][0], poly[i][1], z0], [poly[j][0], poly[j][1], z0], [mid[j][0], mid[j][1], z1], [mid[i][0], mid[i][1], z1]);
    quad([mid[i][0], mid[i][1], z1], [mid[j][0], mid[j][1], z1], [inn[j][0], inn[j][1], z0], [inn[i][0], inn[i][1], z0]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

/** Crown: built along +Z from its inner face, then laid along +X. Its end carries the rose inside a raised rim. */
function crown(M) {
  const R = D.crownR, L = D.crownX1 - D.crownX0, n = D.crownFlutes, depth = 0.24;
  const run = [[R - 0.45, 0], [R - 0.12, 0.1], [R, 0.35]];
  const zEnd = L - 0.8;
  for (let i = 1; i <= 12; i++) run.push([R, 0.35 + (zEnd - 0.35) * (i / 12)]);
  run.push([R - 0.07, L - 0.58], [R - 0.26, L - 0.34], [R - 0.52, L - 0.15]);
  const cut = (phi) => { const u = clamp01((Math.abs(Math.sin(n * phi / 2)) - 0.15) / 0.85); return u * u * (3 - 2 * u); };
  const fade = (z) => clamp01(Math.min((z - 0.06) / 0.3, (L - 0.42 - z) / 0.45));
  const fluted = lathe([run], {
    segs: n * 8,
    mod: (r, z, phi) => [r - depth * cut(phi) * fade(z), z],
    shade: (r, z, phi) => 1 - 0.6 * cut(phi) * fade(z),
  });
  const rimR = R - 0.82, fieldR = rimR - 0.14, fieldZ = L - ROSE_RISE;
  const plain = lathe([
    [[D.crownTubeR - 0.2, 0], [R - 0.45, 0]],
    [[D.crownTubeR, -(D.crownX0 - 19.4)], [D.crownTubeR, 0.05]],
    [[R - 0.52, L - 0.15], [R - 0.68, L - 0.05], [rimR, L]],
    [[rimR, L], [fieldR + 0.03, L]],
    [[fieldR + 0.03, L], [fieldR, L - 0.03], [fieldR, fieldZ - 0.01]],
  ], { segs: 120 });
  const field = lathe([[[fieldR + 0.01, fieldZ], [1.2, fieldZ], [0.2, fieldZ], [0, fieldZ]]], { segs: 96 });
  // The rose: each ring of the drawing at its own height (they overlap), a petal towards the dial. The drawing's +Y
  // is turned to the crown's -X, which is the watch's +Z once the crown is laid along +X.
  const drawn = rose(2 * fieldR - 0.5, 0, 0, 24), turn = (poly) => poly.map(([x, y]) => [-y, x]);
  const plates = [];
  // Petals are raised outlines, as the crown's relief is a line drawing; the leaves and the centre are solid.
  for (const p of drawn.petals) plates.push(ridge(turn(p), 0.13, fieldZ - 0.01, fieldZ + ROSE_RISE));
  for (const p of drawn.inner) plates.push(ridge(turn(p), 0.11, fieldZ - 0.01, fieldZ + ROSE_RISE * 0.9));
  for (const p of drawn.leaves) plates.push(bevelPlate(turn(p), fieldZ - 0.02, fieldZ + ROSE_RISE * 0.6, 0.04));
  plates.push(bevelPlate(turn(drawn.centre), fieldZ - 0.02, fieldZ + ROSE_RISE, 0.07));
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(fluted, M.polishedAO, 'crown flutes'), part(plain, M.polished, 'crown tube and rim'),
    part(field, M.satin, 'crown end'), part(merge(plates), M.polished, 'crown rose', { cast: false }));
  g.rotation.y = Math.PI / 2;
  g.position.set(D.crownX0, 0, D.crownZ);
  return g;
}

/**
 * One pusher, built along +Z with z the distance from the watch's centre, then turned onto its axis. The tube's foot
 * and threaded neck are fixed to the case; the collar and the button ride on a slide that moves out as the collar
 * unscrews. `set` only moves and turns these.
 */
function pusher(M, side, geo) {
  const axis = pusherAxis(side);
  const object = new THREE.Group();
  object.name = side > 0 ? 'start pusher' : 'reset pusher';
  object.position.set(0, 0, D.pusherZ);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(axis.dir[0], axis.dir[1], 0));
  const slide = new THREE.Group();
  const collar = part(geo.collar, M.polishedAO, 'pusher collar');
  const button = part(geo.button, M.polished, 'pusher button');
  slide.add(collar, button);
  object.add(part(geo.neck, M.polished, 'pusher tube', { cast: false }), slide);
  const set = (press, screw) => {
    slide.position.z = screw * D.pusherUnscrew;
    collar.rotation.z = screw * 2 * TAU;
    button.position.z = -press * D.pusherTravel;
  };
  set(0, 0);
  return { object, set };
}

function pusherGeo() {
  const R0 = D.pusherR0, R1 = D.pusherR1, R2 = D.pusherR2, cR = D.collarR, bR = D.buttonR, n = D.collarFlutes;
  // Fixed: the tube's foot against the flank, and a neck with a fine thread that only shows once the collar is out.
  const thread = [];
  const tEnd = R0 + D.pusherUnscrew + 0.25;
  for (let z = R0 - 0.04, k = 0; z <= tEnd; z += 0.09, k++) thread.push([THREAD_R + (k % 2 ? 0.07 : 0), z]);
  const neck = lathe([
    [[FLANGE_R, 19.4], [FLANGE_R, R0 - 0.14], [FLANGE_R - 0.1, R0 - 0.04]],
    [[FLANGE_R - 0.1, R0 - 0.04], [THREAD_R, R0 - 0.04]],
    thread,
  ], { segs: 56 });
  // The collar: coarse flutes with broad lands, then a smooth ring chamfered down to the button.
  const fl0 = R0 + 0.06, fl1 = R0 + 1.42, ringR = cR - 0.2;
  const run = [[cR - 0.22, R0], [cR - 0.05, R0 + 0.1], [cR, R0 + 0.25]];
  for (let i = 1; i <= 8; i++) run.push([cR, R0 + 0.25 + 0.95 * (i / 8)]);
  run.push([cR - 0.04, R0 + 1.3], [cR - 0.14, R0 + 1.4], [ringR, R0 + 1.46]);
  const groove = (phi) => { const u = 1 - clamp01(Math.abs(Math.sin(n * phi / 2)) / 0.5); return u * u * (3 - 2 * u); };
  const fade = (z) => clamp01(Math.min((z - fl0) / 0.14, (fl1 - z) / 0.16));
  const fluted = lathe([run], {
    segs: n * 14,
    mod: (r, z, phi) => [r - 0.22 * groove(phi) * fade(z), z],
    shade: (r, z, phi) => 1 - 0.55 * groove(phi) * fade(z),
  });
  const smooth = lathe([
    [[THREAD_R - 0.1, R0], [cR - 0.22, R0]],
    [[ringR, R0 + 1.46], [ringR, R1 - 0.42], [ringR - 0.04, R1 - 0.3], [ringR - 0.2, R1 - 0.06], [ringR - 0.27, R1]],
    [[ringR - 0.27, R1], [bR - 0.05, R1]],
  ], { segs: 80 });
  white(smooth);
  // The button: a polished shank, a chamfer and a gently domed cap.
  const capR = bR - 0.3, capZ = R2 - 0.16, dome = [];
  for (let k = 0; k <= 10; k++) { const q = 1 - k / 10; dome.push([capR * q, capZ + (R2 - capZ) * (1 - q * q)]); }
  const button = lathe([
    [[bR, R0 + 0.9], [bR, R2 - 0.62], [bR - 0.03, R2 - 0.52]],
    [[bR - 0.03, R2 - 0.52], [capR + 0.03, capZ - 0.03], [capR, capZ]],
    dome,
  ], { segs: 72 });
  return { neck, collar: merge([fluted, smooth]), button };
}

/** Give a geometry a white vertex colour, so it can be merged with one that carries shading. */
function white(g) {
  const c = new Float32Array(g.attributes.position.count * 3).fill(1);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

// The kit's glass only adds reflections, so against the pale page it cannot be seen. This gives glass a faint
// body: a grey-blue tint, normally blended, that is strongest where the surface turns away from the eye and
// `floor` where it faces it (nothing over the dial, so the dial is not veiled from the front).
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

// This watch's sapphire: own copies of the kit's glass (other parts share M). `outer` and `inner` are how much of
// the studio the two faces return at a glancing angle: under half the kit's, which over this pale dial laid a veil
// on the far half of the dome from the three-quarter view.
const GLASS = { outer: 0.09, inner: 0.04, wallBody: [0.16, 0.3], domeBody: [0, 0.1] };

/** The box crystal: upright wall, rounded shoulder, shallow dome; a domed underside; and the body of its wall. */
function crystal(M, checks) {
  const R = D.glassR, rs = SHOULDER_R;
  // The dome is a sphere through the shoulder's end and the crown of the dome, tangent to the shoulder there.
  let phi1 = 85 * DEG, re = 0, ze = 0, Rs = 0;
  for (let it = 0; it < 6; it++) {
    re = R - rs + rs * Math.cos(phi1); ze = D.glassEdgeZ + rs * Math.sin(phi1);
    const h = D.glassTop - ze;
    Rs = (re * re + h * h) / (2 * h);
    phi1 = Math.PI / 2 - Math.asin(re / Rs);
  }
  const domeZ = (r) => D.glassTop - Rs + Math.sqrt(Rs * Rs - r * r);
  const wall = [[R, D.seatZ], [R, D.seatZ + 0.45], [R, D.seatZ + 0.9], [R, D.glassEdgeZ - 0.12]];
  const shoulder = [];
  for (let k = 0; k <= 12; k++) { const t = phi1 * (k / 12); shoulder.push([R - rs + rs * Math.cos(t), D.glassEdgeZ + rs * Math.sin(t)]); }
  const dome = [];
  for (let k = 1; k <= 18; k++) { const r = re * (1 - Math.pow(k / 18, 0.85)); dome.push([r, domeZ(r)]); }
  const shell = lathe([wall.concat(shoulder, dome)], { segs: 240 });
  // The underside: its own dome, D.glassThick under the crown of the outer one, coming down to just above the seat.
  const u0 = D.glassTop - D.glassThick, uR = D.seatR0 - 0.3, uEdge = D.seatZ + 0.22, ur = 0.3;
  const under = [];
  for (let k = 0; k <= 12; k++) { const r = uR * Math.pow(k / 12, 0.9); under.push([r, u0 - (u0 - uEdge) * (r / uR) * (r / uR)]); }
  for (let k = 1; k <= 6; k++) { const t = (80 * DEG) * (k / 6); under.push([uR + ur * Math.sin(t), uEdge - ur * (1 - Math.cos(t)) * 0.75]); }
  const inner = lathe([under], { segs: 160 });
  const inset = (run, d) => run.map(p => [p[0] - d, p[1]]);
  const wallBody = lathe([inset(wall.concat(shoulder), 0.02)], { segs: 240 });
  const domeBody = lathe([dome.map(p => [p[0], p[1] - 0.01])], { segs: 120 });

  const outerMat = M.crystal.clone(), innerMat = M.crystalInner.clone();
  outerMat.name = 'boxCrystal'; innerMat.name = 'boxCrystalInner';
  outerMat.specularIntensity = GLASS.outer; innerMat.specularIntensity = GLASS.inner;
  const g = new THREE.Group();
  g.name = 'crystal';
  const opt = { cast: false, receive: false };
  const a = part(shell, outerMat, 'crystal', opt);
  const b = part(inner, innerMat, 'crystal underside', opt);
  const e = part(wallBody, glassBody(...GLASS.wallBody), 'crystal wall body', opt);
  const f = part(domeBody, glassBody(...GLASS.domeBody), 'crystal dome body', opt);
  a.renderOrder = 20; b.renderOrder = 19; e.renderOrder = 18; f.renderOrder = 18;
  g.add(a, b, e, f);
  checks.crystal = { domeRadius: +Rs.toFixed(1), shoulderEndR: +re.toFixed(3), shoulderEndZ: +ze.toFixed(3), undersideAtCentre: +u0.toFixed(2) };
  return g;
}

/** The polished seat the crystal's wall stands on, and the black gasket at its inner edge, down to the rehaut. */
function seat(M) {
  const gR = D.seatR0 + 0.14;
  const ring = lathe([[[D.bezelInnerR + 0.2, D.seatZ], [gR, D.seatZ]]], { segs: 200 });
  const gasket = lathe([
    [[gR, D.seatZ - 0.012], [D.seatR0, D.seatZ - 0.012]],
    [[D.seatR0, D.seatZ - 0.012], [D.seatR0, D.rehautZ - 0.15]],
  ], { segs: 200 });
  return [part(ring, M.polished, 'crystal seat'), part(gasket, M.gasket, 'crystal gasket', { cast: false })];
}

export async function buildCase({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'head';
  const checks = {};
  const cr = crown(M);
  const glass = crystal(M, checks);
  const geo = pusherGeo();
  const start = pusher(M, 1, geo), reset = pusher(M, -1, geo);
  group.add(...body(M, report, checks), cr, start.object, reset.object, glass, ...seat(M));

  // A collar must clear the flank where the lug's straight edge leaves the round, on its lug side.
  const ax = pusherAxis(1), px = ax.dir[0] * D.pusherR0 - ax.dir[1] * D.collarR, py = ax.dir[1] * D.pusherR0 + ax.dir[0] * D.collarR;
  checks.collarClearsFlank = +(px - flankX(py)).toFixed(3);
  if (!(checks.collarClearsFlank >= 0.05)) report.warnings.push(`case: a pusher's collar is ${checks.collarClearsFlank} mm from the flank on its lug side`);
  report.case = checks;
  void renderer; void frozen;
  return { group, pushers: { start, reset } };
}
