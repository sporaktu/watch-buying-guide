// The Alpine Eagle 41's mid-case: the brushed barrel to the ends of the lugs, the low polished step the bezel stands on,
// the polished block on each flank, the centre cap between each pair of lugs, the crown and its collar.
// Pictures: front a-chopard-01.jpg (46.4 px/mm), side c-chopard-05.jpg (34.4 px/mm, heights times 0.924), steps and
// joints also on f-deployant-01.jpg and d-deployant-grey-01.jpg. The barrel's underside plate and rim are back.js's.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, extrude, roundPoly, merge, xform, BRUSH_TILE, DEG } from '../../kit/geo.js';
import { D, caseEdgeX, caseUnderAt } from './dims.js';

const T = BRUSH_TILE;
// The lugs' level brushed top is at 5.36, not caseTop (6.0). The side picture shows a polished upright band from
// 5.36 to 6.05 above it (y pixel 1371 to 1345) which is round, not lug: Deployant's pictures show it as a polished step
// between the bezel's foot and the brushing. caseTop is the top of that step.
const LUG_Z = D.lugZ, STEP_R = D.stepR;   // the step's radius: its ends on the side picture, at the bezel's own scale; 20.3 on the front one
const CREASE = 0.15;         // half the bright band along the crease (front picture, pixels 3313 to 3327)
const END_Y = 23.05;         // the falling top stops here and a steeper brushed bevel runs to the end (front, pixel 3463)
const END_Z = 1.75;          // that bevel's foot, at endTopY
const FALL = (LUG_Z - D.endTopZ) / (D.endTopY - D.shoulderY);
const END = [[D.shoulderY + CREASE, LUG_Z - CREASE * FALL], [END_Y, LUG_Z - (END_Y - D.shoulderY) * FALL], [D.endTopY, END_Z]];
/** Height of the lug's brushed top at |y|. */
const topAt = (y) => {
  if (y <= D.shoulderY - CREASE) return LUG_Z;
  let a = [D.shoulderY - CREASE, LUG_Z];
  for (const b of END) { if (y <= b[0]) return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); a = b; }
  return END_Z;
};
const table = (t) => (y) => { for (let i = 1; i < t.length; i++) if (y <= t[i][0]) { const [a, p] = t[i - 1], [b, q] = t[i]; return p + (q - p) * Math.max(0, y - a) / (b - a); } return t[t.length - 1][1]; };
// The top chamfer's width and drop change along the case. Width on the front picture, drop on the side one.
const chamferW = table([[10.8, 0.12], [12.3, 0.2], [14.1, 0.31], [16.6, 0.52], [18.76, 0.82], [20.4, 1.06], [23.5, 0.93]]);
const chamferDrop = table([[10.8, 0.05], [12.8, 0.12], [15.7, 0.28], [18.6, 0.6], [20.4, 0.95], [23.5, 0.4]]);
/** The end face's sloping line: its |y| at a height. */
const endY = (z) => D.endUnderY + (D.endTopY - D.endUnderY) * (z - D.endUnderZ) / (END_Z - D.endUnderZ);

const lerp = (a, b, t) => a + (b - a) * t;
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
function mesh(list, mat, name) {
  const m = new THREE.Mesh(merge(list.map(g => (g.index ? g.toNonIndexed() : g))), mat);
  m.name = name; m.castShadow = m.receiveShadow = true;
  return m;
}
/** Surface through rows of points; uv(p) in mm. The normal is d(row) x d(column), or the reverse when flip is set. */
const sheet = (rows, uv, flip) => gridGeo(rows.length, rows[0].length, (i, j, o) => { o[0] = rows[i][j][0]; o[1] = rows[i][j][1]; o[2] = rows[i][j][2]; },
  (i, j, o) => { const q = uv ? uv(rows[i][j]) : [0, 0]; o[0] = q[0] / T; o[1] = q[1] / T; }, { flip });
/** A flat polygon of [x, y, z] corners, seen anticlockwise. */
function facet(points, uv) {
  const P = [], U = [];
  for (let i = 1; i < points.length - 1; i++) for (const p of [points[0], points[i], points[i + 1]]) { P.push(...p); const q = uv ? uv(p) : [0, 0]; U.push(q[0] / T, q[1] / T); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

/** One corner of the barrel (sx, sy = +-1): each face is its own sheet, so every crease between them stays sharp. */
function lug(sx, sy, out) {
  const f = sx * sy < 0, at = (x, y, z) => [sx * x, sy * y, z], turn = (l) => (f ? [...l].reverse() : l);
  const along = (p) => [p[1], p[0]];                                       // brushed 12 to 6
  const y0 = 10.95, inner = (y) => Math.max(D.notchX, y < 19.7 ? Math.sqrt(19.7 ** 2 - y * y) : 0), edge = (y) => caseEdgeX(y) - chamferW(y);
  // The brushed top: level, the crease's own narrow band, the straight fall, the end's bevel. x runs out, y towards the lug.
  const top = (ys) => out.brushed.push(sheet(ys.map(y => [0, 0.5, 1].map(t => at(lerp(Math.min(inner(y), edge(y)), edge(y), t), y, topAt(y)))), along, !f));
  top(range(y0, D.shoulderY - CREASE, 40)); top([D.shoulderY - CREASE, D.shoulderY + CREASE]); top(range(D.shoulderY + CREASE, END_Y, 4)); top([END_Y, D.endTopY]);
  // Where the chamfer's lower edge meets the sloping end face.
  let lo = 22, hi = D.endTopY;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (m < endY(topAt(m) - chamferDrop(m))) lo = m; else hi = m; }
  const yC = lo, low = (y) => topAt(y) - chamferDrop(y), sh = D.shoulderY;
  const cham = (a, b, a2, b2, n) => out.polished.push(sheet(range(0, 1, n).map(t => { const p = lerp(a, b, t), q = lerp(a2, b2, t); return [at(edge(p), p, topAt(p)), at(caseEdgeX(q), q, low(q))]; }), null, !f));
  cham(y0, sh - CREASE, y0, sh - CREASE, 30); cham(sh - CREASE, sh + CREASE, sh - CREASE, sh + CREASE, 4); cham(sh + CREASE, END_Y, sh + CREASE, yC, 12);
  const A = at(edge(END_Y), END_Y, topAt(END_Y)), B = at(edge(D.endTopY), D.endTopY, END_Z), C = at(caseEdgeX(yC), yC, low(yC));
  out.polished.push(facet(turn([A, C, B])));
  // The flank, brushed upright. It stops underChamfer over the underside, and past the lower corner at the end face.
  const foot = (y) => { const z = caseUnderAt(y) + D.underChamfer; return y <= D.endUnderY ? z : Math.max(z, D.endUnderZ + (END_Z - D.endUnderZ) * (y - D.endUnderY) / (D.endTopY - D.endUnderY)); };
  const ys = [...range(y0, D.underY, 36), ...range(D.underY, D.endUnderY, 8).slice(1), ...range(D.endUnderY, yC, 8).slice(1)];
  out.brushed.push(sheet(ys.map(y => range(0, 1, 2).map(t => at(caseEdgeX(y), y, lerp(low(y), Math.min(foot(y), low(y)), t)))), (p) => [p[2], p[1]], !f));
  // The thin bevel under it; back.js's plate starts at its inner edge.
  const bev = (list) => out.polished.push(sheet(list.map(y => [at(caseEdgeX(y), y, foot(y)), at(caseEdgeX(y) - D.underChamfer, y, caseUnderAt(y))]), null, !f));
  bev(range(y0, D.underY, 24)); bev(range(D.underY, D.endUnderY, 4));
  // The fine dark joint between the barrel and the flank block (side picture, pixel 1271).
  out.shadow.push(sheet([10.7, 11.05].map(y => [5.3, 0.95].map(z => at(caseEdgeX(y) - 0.12, y, z))), null, !f));
  // The sloping end face, and the wall of the slot the cap sits in.
  const u = D.endUnderY, eu = caseEdgeX(u);
  out.brushed.push(facet(turn([at(D.notchX, D.endTopY, END_Z), B, C, at(eu, u + 0.18, foot(u + 0.18)), at(eu - D.underChamfer, u, D.endUnderZ), at(D.notchX, u, D.endUnderZ)].reverse()), (p) => [p[0], p[2]]));
  const line = [...[19, sh - CREASE, sh + CREASE, END_Y, D.endTopY].map(y => [y, topAt(y)]), [u, D.endUnderZ], [D.underY, D.caseUnder], [19, D.caseUnder]];
  out.shadow.push(facet(turn(line.map(([y, z]) => at(D.notchX, y, z)))));
}

/** The cap between two lugs: over 12 o'clock (sy = 1) or 6. */
function cap(sy, out) {
  // All off the side picture's upper outline, at the bezel's scale there (33.1 px/mm: the cap stands as far
  // back as the bezel's middle), and the front picture (pixels 1281 and 3505 its ends, 1413 and 3328 its crease).
  const half = 2.95, z0 = 6.1, crease = 20.6, y1 = 23.6, z1 = 2.95;
  const side = [[18.6, z0, 0.05], [crease, z0, 0.35], [y1, z1, 0.12], [23.95, 2.3, 0.1], [22.05, D.endUnderZ, 0.05], [D.endUnderY, D.endUnderZ, 0], [D.underY, D.caseUnder, 0], [18.6, D.caseUnder, 0]];
  const g = extrude(roundPoly(side, 0, 5), 2 * half, { edge: 0.26 }), parts = [g.skin, g.capA, g.capB];
  // The level face and the falling one are bowed a little, as the links' caps are (links.js).
  const nor = g.skin.attributes.normal, pos = g.skin.attributes.position, fall = Math.hypot(y1 - crease, z0 - z1);
  for (let i = 0; i < nor.count; i++) {
    const v = [nor.getX(i), nor.getY(i), nor.getZ(i)], t = (pos.getY(i) - crease) / (y1 - crease), falls = v[1] * (z0 - z1) / fall + v[2] * (y1 - crease) / fall > 0.998;
    if (!falls && v[2] < 0.998) continue;
    v[0] += 0.038 * pos.getX(i) / half; if (falls) v[1] += 0.045 * (2 * t - 1);
    const l = Math.hypot(...v); nor.setXYZ(i, v[0] / l, v[1] / l, v[2] / l);
  }
  // Its underside is brushed; the sheet hangs 0.02 under the polished body's own.
  const under = [[18.7, D.caseUnder], [D.underY, D.caseUnder], [D.endUnderY, D.endUnderZ], [21.95, D.endUnderZ]].map(([y, z]) => [-half + 0.26, half - 0.26].map(x => [x, y, z - 0.02]));
  const brushed = [];
  for (let i = 1; i < under.length; i++) brushed.push(sheet([under[i - 1], under[i]], (p) => [p[1], p[0]], false));
  // The joint each side is dark: a floor 0.35 down between the cap and the slot's wall.
  const dark = [];
  for (const s of [-1, 1]) dark.push(sheet([19, D.shoulderY, 23.1].map(y => [2.8, 3.08].map(x => [s * x, y, topAt(y) - 0.35])), null, s > 0));
  const rz = sy > 0 ? 0 : Math.PI;
  for (const [list, to] of [[parts, out.bright], [brushed, out.brushed], [dark, out.shadow]]) for (const p of list) to.push(xform(p, { rz }));
}

// The flank block's outline, (|y|, x), from the front picture's silhouette (both sides; the picture gives 20.6 to 20.7 at
// the widest, drawn in to the stated 20.5): barrel, corner, the lean out to the widest, and the cut-back middle.
const BLOCK = [[10.85, 17.1, 0], [8.65, 19.78, 0.5], [3.45, 20.5, 0.45], [2.25, STEP_R + 0.05, 0.3]];
/** One polished block, right (s = 1) or left (-1): one piece with its middle cut back; the crown sits there on the right. */
function block(s, out) {
  const half = BLOCK.map(([y, x, r]) => [x, y, r]), pts = [...half, ...[...half].reverse().map(([x, y, r]) => [x, -y, r])];
  const poly = roundPoly([...pts, [15, -10.85, 0], [15, 10.85, 0]], 0, 8).filter(p => p[0] > 16);
  // Its top and underside are turned: on the side picture their edges rise and fall with the distance from the middle
  // (5.71 at 21.4, 5.87 at 20.85, 6.05 at 20.2; underneath 0.75, 0.47 and 0.15).
  const up = (r) => Math.min(D.caseTop + 0.03, 6.04 - 0.29 * (r - 20.2)), dn = (r) => Math.max(0.03, 0.15 + 0.5 * (r - 20.2));
  const E = 0.09, EZ = 0.26;                                                 // the eased upper edge under it: 1358 to 1368 in pixels
  const nor = poly.map((p, i) => { const a = poly[Math.max(0, i - 1)], b = poly[Math.min(poly.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const P = (p, z) => [s * p[0], p[1], z], R = (p) => Math.hypot(p[0], p[1]);
  const inw = (p, r) => { const k = r / R(p); return [p[0] * k, p[1] * k]; };
  const inset = poly.map((p, i) => [p[0] - nor[i][0] * E, p[1] - nor[i][1] * E]);
  const f = s < 0;
  // The outline runs from +y to -y; columns run from the top down or outwards.
  const add = (fn) => out.bright.push(sheet(poly.map((p, i) => fn(p, inset[i])), null, f));
  add((p, q) => [19.6, 20.05].map(r => { const c = inw(q, Math.min(r, R(q))); return P(c, up(r)); }).concat([P(q, up(R(q)))]));
  add((p, q) => [P(q, up(R(q))), P(p, up(R(p)) - EZ)]);
  add((p) => [0, 0.5, 1].map(t => P(p, lerp(up(R(p)) - EZ, dn(R(p)), t))));
  add((p) => [P(p, dn(R(p))), P(inw(p, Math.min(19.95, R(p) - 0.05)), 0.03), P(inw(p, 19.3), 0.03)]);
  // The block's two ends, which stand a little clear of the barrel.
  for (const e of [1, -1]) { const q = [[16, 10.85], [17.1, 10.85]].map(([x, y]) => [x, y * e]); out.bright.push(facet((s * e > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]).map(k => [P(q[0], 0.03), P(q[0], 6.0), P(q[1], up(20.25) - 0.1), P(q[1], 0.17)][k]))); }
}

/** The low polished step the bezel stands on, left out where the caps cross it, and the bore behind everything. */
function step(out) {
  const a = Math.asin((D.notchX - 0.01) / STEP_R), run = [[[STEP_R + 0.02, LUG_Z - 0.2], [STEP_R, D.caseTop - 0.1]], [[STEP_R, D.caseTop - 0.1], [STEP_R - 0.1, D.caseTop]], [[STEP_R - 0.1, D.caseTop], [18.8, D.caseTop]]];
  for (const c of [0, Math.PI]) out.polished.push(lathe(run, { segs: 150, phi0: c - Math.PI / 2 + a, phiLen: Math.PI - 2 * a }));
  out.shadow.push(lathe([[[16, D.caseTop], [16, 0.9]]], { segs: 72 }));
}

// Nine flutes. Unwrapped round its middle (1642, 1447), the crown on the side picture has valleys at 2, 43,
// 83, 123, 163, 203, 243, 283 and 323 degrees from the top: nine, 40 apart, one straight up. On the front picture
// neighbouring lobes stand 105 px apart, which is also 40 degrees at 3.5 (36 would be 95).
const FLUTES = D.crownFlutes;
function crown(out) {
  const p = [], x0 = 20.57, x1 = 23.1, lo = 3.08, hi = D.crownR;             // the lobes run 20.57 to 23.1 (front, 2608 to 2726)
  const flute = (phi) => {                                                   // half a period: floor to 4 degrees, lobe from 9.5
    const d = phi / DEG - 180, a = Math.abs(((d % (360 / FLUTES)) + 540) % (360 / FLUTES) - 180 / FLUTES), v = 180 / FLUTES - a;
    const t = Math.min(1, Math.max(0, (v - 3.5) / 6)); return lerp(lo, hi, t * t * (3 - 2 * t) * 0.5 + t * 0.5);
  };
  // Each end's bevel is a cone cut off by the flute, so a row lies exactly on the lobe's edge all the way round.
  const r0 = lo - 0.02, cone = (r) => 0.35 * (r - r0) / (hi - r0);
  const ring = (fn) => p.push(lathe([[[r0, 0], [hi, 1]]], { segs: 360, mod: (r, z, phi, t) => fn(flute(phi), t) }));
  ring((r, t) => [lerp(r0, r, t), x0 + cone(lerp(r0, r, t))]);
  ring((r, t) => [r, lerp(x0 + cone(r), x1 - cone(r), t)]);
  ring((r, t) => [lerp(r, r0, t), x1 - cone(lerp(r, r0, t))]);
  // The end: a thin dark line, then the plain rim, slightly coned, its inner wall, a fine lip round the field.
  const rim = [[2.98, x1 - 0.1], [2.98, 23.3], [2.93, 23.36], [2.7, D.crownX1 - 0.05], [2.67, D.crownX1 - 0.05], [2.64, 23.52], [2.64, 23.15]];
  p.push(lathe(rim.slice(1).map((b, i) => [rim[i], b]), { segs: 144 }));
  p.push(lathe([[[2.42, 23.15], [2.42, 23.44]], [[2.42, 23.44], [2.36, 23.44]], [[2.36, 23.44], [2.34, 23.22]]], { segs: 144 }));
  // The collar where it meets the flank.
  p.push(lathe([[[3.0, 19.4], [3.0, x0 + 0.1]]], { segs: 96 }));
  const dark = [lathe([[[3.1, x1 - 0.04], [2.9, x1 - 0.04]], [[2.66, 23.2], [2.4, 23.2]]], { segs: 96 })];
  const field = [lathe([[[2.35, 23.27], [1.2, 23.27], [0, 23.27]]], { segs: 96 })];
  // The rose, off the side picture (36 px/mm on the end face: the crown's 7 mm is 252 px there). Long points to 1.96 with their
  // inner corners at 0.64 on the diagonals; darts from 0.97 to 1.98, 0.56 wide, their ridge highest at 1.07.
  const z = 23.26, h = 0.33, pt = (r, deg, zz) => [r * Math.cos(deg * DEG), r * Math.sin(deg * DEG), zz];
  for (let k = 0; k < 4; k++) {
    const a = 90 * k, C = [0, 0, z + h], tip = pt(1.96, a, z + 0.02);
    p.push(facet([C, pt(0.64, a - 45, z), tip]), facet([C, tip, pt(0.64, a + 45, z)]));
    const d = a + 45, w = Math.atan2(0.28, 0.97) / DEG, rb = Math.hypot(0.28, 0.97), A = pt(1.09, d, z + 0.2), t2 = pt(1.98, d, z + 0.01), b1 = pt(rb, d - w, z), b2 = pt(rb, d + w, z);
    p.push(facet([A, b1, t2]), facet([A, t2, b2]), facet([A, b2, b1]));
  }
  for (const [list, to] of [[p, out.polished], [dark, out.shadow], [field, out.blasted]]) for (const g of list) to.push(xform(g, { ry: Math.PI / 2, t: [0, 0, D.crownZ] }));   // +Z of the lathe becomes +X
}

export async function buildCase({ F, report }) {
  const group = new THREE.Group(), out = { brushed: [], polished: [], bright: [], shadow: [], blasted: [] };
  for (const sx of [1, -1]) { for (const sy of [1, -1]) lug(sx, sy, out); block(sx, out); }
  for (const sy of [1, -1]) cap(sy, out);
  step(out); crown(out);
  let triangles = 0;
  for (const [k, list] of Object.entries(out)) { const m = mesh(list, F[k], `case ${k}`); triangles += m.geometry.attributes.position.count / 3; group.add(m); }
  report.case = { triangles, meshes: group.children.length };
  if (triangles > 80000) report.warnings.push(`case: ${triangles} triangles, over 80000`);
  return { group };
}
