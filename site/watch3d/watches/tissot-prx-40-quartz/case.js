// The PRX's mid-case and crown. One flat slab: a level brushed top, a polished chamfer along each long edge, upright brushed flanks,
// and at each end a flat brushed slope cut straight across it, so the chamfer STOPS at the slope and the slope meets the flank in a
// bare crisp edge (FRONT, PROFILE, CROWN twice, and Beans & Bezels' photograph all show it so). Every face is a sheet of its own,
// trimmed where the next one starts, with a hairline bevel between them; one quarter is drawn and mirrored.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, insetPoly, lathe, merge, rng, roundPoly } from '../../kit/geo.js';
import { D, SLOPE, caseEdgeX, caseTopAt } from './dims.js';
import { shade as inShader } from './finish.js';

const T = BRUSH_TILE, PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.min(1, Math.max(0, v));
const soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
const mix = (a, b, t) => unit([0, 1, 2].map(i => lerp(a[i], b[i], t)));

// --- the lug's end, seen from the side -------------------------------------------------------------------------------------------
const TIP_Y = 21.66;         // NOT IN DIMS: PROFILE: the slope ends 0.2 short of the lug's outermost line...
const TIP_Z = 1.05;          // NOT IN DIMS: ...which is this high; from there the end leans in. dims.js has an upright face down to 0.4
const LAND_Y = 20.3;         // [R] BACK: a narrow flat along the lug's lower end, brushed along the end, before the turned underside
const CH_Z = D.caseTop - D.chamferDown, CH_Y = D.bendY - D.chamferDown / SLOPE;   // the chamfer's foot, and the |y| where the slope cuts it off
/** The underside of the flank: one smooth curve through dims.js's readings (0.09 off at most), whose straight pieces would show as facets. */
const under = (y) => { const a = Math.abs(y) - 9; return a <= 0 ? 0 : D.lugFootZ * (a / (D.lugFootY - 9)) ** 2.14; };
const SN = unit([0, -SLOPE, 1]);
/** The flank's normal at y >= 0. The outline is kept, but its direction is taken over 2 mm either way: dims.js's readings are joined by straight
 *  pieces, and the last bend, at 19.3, drew a line across a flank that PROFILE shows even. */
const edgeN = (y) => { const a = y - 2, b = Math.min(y + 2, D.lugTipY); return unit([1, -(caseEdgeX(b) - caseEdgeX(a)) / (b - a), 0]); };

/** The side outline from the chamfer's end round the lug and back along the underside: { y, z, n (outward), ef, es }: ef and es are the
 *  bevels at the flank and at the slot, finest along the slope, broader where the pictures show the edge eased. */
const RIM = (() => {
  const raw = roundPoly([[CH_Y, CH_Z, 0], [TIP_Y, caseTopAt(TIP_Y), 0.12], [D.lugTipY, TIP_Z, 0.25], [D.lugFootY, D.lugFootZ, 0.3], [LAND_Y, under(LAND_Y), 0], [10, 0, 0]], 0, 6).slice(0, -1);
  const pts = [...range(0, 0.9, 6).map(t => [lerp(raw[0][0], raw[1][0], t), lerp(raw[0][1], raw[1][1], t)]), ...raw.slice(1), ...range(LAND_Y, 0, 60).slice(1).map(y => [y, under(y)])];
  return pts.map(([y, z], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], n = unit([0, -(b[1] - a[1]), b[0] - a[0]]).map(v => v);
    const m = i === 0 ? SN : n, l = Math.hypot(y - CH_Y, z - CH_Z);
    return { y, z, n: m, ef: (0.068 - 0.023 * m[2]) * soft(-0.01, 0.2, l), es: 0.035 + 0.13 * soft(0.7, 0.93, m[1]) };
  });
})();
const SLOPE_END = RIM.findIndex(p => p.n[2] < SN[2] - 0.02) - 1, LAND = RIM.findIndex(p => p.y <= LAND_Y + 1e-9 && p.z < 0);
/** The rim drawn in by its bevel, as two lines over y: its upper and its lower side. */
function inset(key, rim = RIM) {
  const q = rim.map(p => [p.y - p.n[1] * p[key], p.z - p.n[2] * p[key]]), m = q.reduce((k, p, i) => (p[0] > q[k][0] ? i : k), 0);
  const on = (l) => (y) => { for (let i = 1; i < l.length; i++) if (y <= l[i][0]) { const [a, p] = l[i - 1], [b, r] = l[i]; return b - a < 1e-9 ? r : lerp(p, r, clamp((y - a) / (b - a))); } return l[l.length - 1][1]; };
  return { q, max: q[m][0], ys: q.map(p => p[0]), hi: on(q.slice(0, m + 1)), lo: on(q.slice(m).reverse()) };
}
const FL = inset('ef');

// --- the pocket in the flank round the crown -------------------------------------------------------------------------------------
// NOT IN DIMS: the flank is not plain there. FRONT: the case's outline is cut back to x 19.35 behind the crown and the chamfer is cut on
// the slant at y 1.80 and 0.76, which is a round pocket of radius 2.65 to 2.75 about the crown's axis; PROFILE and CROWN show its wall.
const WELL = { r: 2.68, x: 19.35, b: 0.05 }, WR = WELL.r + WELL.b, CZ = D.crownZ;
const wellPhi = (z) => Math.acos((z - CZ) / WR), WELL_TOP = wellPhi(D.caseTop), WELL_CH = wellPhi(CH_Z), WELL_0 = wellPhi(0);   // from +z round towards 12 or 6

// --- the underside: a hollow turned about the watch's axis --------------------------------------------------------------------------
// It leaves the polished ring level with it all the way round (UNDER: no lug stands in front of the ring, not even at the slot) and runs
// down into the lugs, whose lower ends are level from side to side (BACK). At 9 and 3 it is only the narrow strip PROFILE shows.
const RING = D.ringR + 0.06, RING_Z = -0.26, LEDGE = 0.3;   // [R] PROFILE: the strip's lower edge; [E] the ledge's height
const reach = (y) => 0.5 + 1.25 * soft(8, 17, Math.abs(y));  // [E] how far out the hollow has come down
const belly = (x, y) => lerp(RING_Z, under(y), soft(0, 1, (Math.hypot(x, y) - RING) / reach(y)));
// at the slot the rim follows the hollow, which has not come all the way down there
const RIM_S = RIM.map((p, i) => { if (i <= LAND) return p; const x = D.slotX + 0.035; return { ...p, z: belly(x, p.y), n: unit([0, (belly(x, p.y + 0.01) - belly(x, p.y - 0.01)) / 0.02, -1]) }; }), SL = inset('es', RIM_S);
const bellyN = (x, y) => { const e = 0.01; return unit([(belly(x + e, y) - belly(x - e, y)) / (2 * e), (belly(x, y + e) - belly(x, y - e)) / (2 * e), -1]); };

/**
 * A surface through rows of points. nor(point, i, j) is its normal there, uv(point, i, j) in mm along and across the grain. Each
 * triangle is turned to face its normals, so mirrored quarters need no care; slivers are dropped.
 */
function sheet(rows, nor, uv = (p) => [p[1], p[0]], shade = null) {
  const n = rows[0].length, P = [], N = [], U = [], C = [], I = [], cr = (a, b, c) => { const u = [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k]), v = [0, 1, 2].map(k => P[c * 3 + k] - P[a * 3 + k]); return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
  rows.forEach((r, i) => r.forEach((p, j) => { const q = uv(p, i, j); P.push(p[0], p[1], p[2]); N.push(...nor(p, i, j)); U.push(q[0] / T, q[1] / T); if (shade) C.push(...Array(3).fill(shade(p, i, j))); }));
  const put = (a, b, c) => { const g = cr(a, b, c); if (Math.hypot(...g) < 1e-9) return; const d = [a, b, c].reduce((s, k) => s + g[0] * N[k * 3] + g[1] * N[k * 3 + 1] + g[2] * N[k * 3 + 2], 0); if (d > 0) I.push(a, b, c); else I.push(a, c, b); };
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; put(a, b, b + 1); put(a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  for (const [k, d, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ...(shade ? [['color', C, 3]] : [])]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s));
  g.setIndex(I);
  return g;
}

/** One quarter of the case. sx = 1 is the crown's side, sy = 1 is 12 o'clock. */
function quarter(sx, sy, out) {
  const at = (x, y, z) => [sx * x, sy * y, z], nn = (v) => [sx * v[0], sy * v[1], v[2]], add = (to, rows, nor, uv, shade) => out[to].push(sheet(rows, (p, i, j) => nn(nor(p, i, j)), uv, shade));
  const along = (p) => [p[1], p[0]], crown = sx > 0, sorted = (l) => [...new Set(l.map(v => +v.toFixed(5)))].sort((a, b) => a - b), X = (p) => Math.abs(p[0]), Y = (p) => Math.abs(p[1]);

  // the level top, from the bezel's hole (or the middle) to the chamfer
  const cut = crown ? WR * Math.sin(WELL_TOP) : 0, y1 = D.bendY, H = 17.6;
  const LIP = 0.035, topOut = (y) => (y < cut ? WELL.x : caseEdgeX(y) - D.chamferIn - LIP), topIn = (y) => (y < H ? Math.sqrt(H * H - y * y) : 0);
  add('top', sorted([0, cut, ...(cut ? [cut - 2e-4] : []), ...range(0, 1, 36).map(t => H * Math.sin(t * PI / 2)), ...range(H, y1, 4)]).map(y => range(0, 1, 3).map(t => at(lerp(topIn(y), topOut(y), t), y, D.caseTop))), () => [0, 0, 1], along);
  // the slope: over the slot's full width first, then beside it
  const mitre = (y) => caseEdgeX(y) - Math.max((caseTopAt(y) - CH_Z) * D.chamferIn / D.chamferDown, 0.05 * soft(CH_Y - 0.02, CH_Y + 0.2, y)), cr = D.slotR, cy = D.slotY + cr, cx = D.slotX - cr;
  const slotIn = (y) => (y < cy ? cx + Math.sqrt(Math.max(0, cr * cr - (cy - y) ** 2)) : D.slotX + 0.035 * soft(cy, cy + 0.1, y)), long = (p) => [Math.abs(p[1]) * Math.hypot(1, SLOPE) + 3, p[0]];
  add('top', [y1, D.slotY].map(y => range(0, 1, 4).map(t => at(lerp(0, mitre(y), t), y, caseTopAt(y)))), () => SN, long);
  add('top', sorted([...range(D.slotY, cy, 6), CH_Y, ...range(cy, RIM[SLOPE_END].y, 6)]).map(y => range(0, 1, 3).map(t => at(lerp(slotIn(y), mitre(y), t), y, caseTopAt(y)))), () => SN, long);
  // the lug's end, from the slope's foot round to the flat along its underside
  const end = RIM.slice(SLOPE_END, LAND + 1), run = [0]; end.forEach((p, i) => { if (i) run.push(run[i - 1] + Math.hypot(p.y - end[i - 1].y, p.z - end[i - 1].z)); });
  add('brushed', end.map(p => range(0, 1, 4).map(t => at(lerp(D.slotX + p.es, caseEdgeX(p.y) - p.ef, t), p.y, p.z))), (p, i) => end[i].n, (p, i) => [p[0], run[i]]);

  // the polished chamfer, cut off by the slope, and beside the crown by its pocket
  const cn = (y) => { const e = edgeN(y); return unit([D.chamferDown * e[0], D.chamferDown * e[1], D.chamferIn]); };
  const low = (y, z) => (caseEdgeX(y) - D.chamferIn * (z - CH_Z) / D.chamferDown);
  const pocket = (a, b, n) => range(a, b, n).map(f => [WR * Math.sin(f), CZ + WR * Math.cos(f)]);
  const cham = [...(crown ? pocket(WELL_TOP, WELL_CH, 10).map(([y, z]) => [y, Math.min(D.caseTop - LIP, Math.max(CH_Z, z)), D.caseTop - LIP]) : []), ...range(crown ? WR * Math.sin(WELL_CH) : 0, y1, 60).map(y => [y, CH_Z, D.caseTop - LIP]), ...range(y1, CH_Y, 5).map(y => [y, CH_Z, caseTopAt(y)])];
  add('polished', cham.map(([y, a, b]) => range(0, 1, 2).map(t => at(low(y, lerp(a, b, t)), y, lerp(a, b, t)))), (p) => cn(Y(p)));

  // its upper border is a hairline that stays lit whatever the chamfer mirrors (FRONT, CROWN)
  add('hair', range(cut, y1, 60).map(y => [at(topOut(y + 1e-6), y, D.caseTop), at(low(y, D.caseTop - LIP), y, D.caseTop - LIP)]), (p, i, j) => mix([0, 0, 1], cn(Y(p)), j ? 0.6 : 0.3));

  // the flank, brushed lengthwise
  const y0 = crown ? WR : 0, side = (list) => add('brushed', list.map(([y, a, b]) => range(0, 1, 3).map(t => at(caseEdgeX(y), y, lerp(a, b, t)))), (p) => edgeN(Y(p)), (p) => [p[1], p[2] + 40]);
  side(sorted([y0, ...range(y0, 19.5, 44), ...FL.ys]).filter(y => y >= y0 && y <= FL.max).map(y => { const lo = FL.lo(y); return [y, lo, Math.max(lo, Math.min(CH_Z, y < CH_Y ? CH_Z : FL.hi(y)))]; }));
  if (crown) {
    side(pocket(WELL_CH, PI / 2, 16).map(([y, z]) => [y, z, CH_Z]));
    side(pocket(PI / 2, WELL_0, 12).map(([y, z]) => [y, Math.min(z, FL.lo(y)), z]));
  }
  // the hairline between the flank and whatever it meets, and the same along the slot; a little rounded, so it always finds a light
  const stop = crown ? WR * Math.sin(WELL_0) : 0, bevel = (key, rims, line, x, nx, from, to) => {
    const list = rims.map((p, i) => [p, line.q[i]]).filter(([p]) => p.y >= from && !(p.z > 0 && p.y < to));
    add('hair', list.map(([p, q]) => { const a = x(p.y), s = key === 'ef' ? -p.ef : p.es; return [at(a + s, p.y, p.z), at(a + s * 0.3, lerp(p.y, q[0], 0.3), lerp(p.z, q[1], 0.3)), at(x(q[0]), q[0], q[1])]; }), (p, i, j) => mix(list[i][0].n, nx(list[i][0].y), [0.2, 0.5, 0.8][j]));
  };
  bevel('ef', RIM, FL, caseEdgeX, edgeN, stop, 0);
  bevel('es', RIM_S, SL, () => D.slotX, () => [-1, 0, 0], 18.4, cy);

  // the slot: its floor with the two rounded corners, its side, and the ledge that shows between the lugs from the back
  const plan = [[0, D.slotY, 0, 1], ...range(0, PI / 2, 8).map(a => [cx + cr * Math.sin(a), cy - cr * Math.cos(a), -Math.sin(a), Math.cos(a)])];
  add('satin', plan.map(([x, y]) => [at(x, y, LEDGE), at(x, y, caseTopAt(y))]), (p, i) => [plan[i][2], plan[i][3], 0], (p, i, j) => [p[0], j * 3]);
  add('satin', sorted([...range(cy, SL.max, 8), ...SL.ys.filter(y => y > cy)]).map(y => { const a = SL.lo(y); return [at(D.slotX, y, a), at(D.slotX, y, Math.max(a, SL.hi(y)))]; }), () => [-1, 0, 0], (p) => [p[1], p[2]]);
  add('satin', range(18.4, cy, 8).map(y => [at(D.slotX, y, SL.lo(y)), at(D.slotX, y, LEDGE)]), () => [-1, 0, 0], (p) => [p[1], p[2]]);
  add('brushed', plan.map(([x, y]) => [at(x, 18.2, LEDGE), at(x, y, LEDGE)]), () => [0, 0, -1], (p) => [p[0], p[1]]);

  // the underside, brushed round the watch's axis: each row runs from the ring to the flank, the lug's end or, past the slot, from the slot
  const xi = D.slotX + 0.035, rows = [], rim = (a) => {                     // the plan's edge in the direction a
    let lo = 19, hi = 26; for (let i = 0; i < 40; i++) { const r = (lo + hi) / 2, x = r * Math.cos(a), y = r * Math.sin(a); if (y < LAND_Y && x < caseEdgeX(y) - 0.09) lo = r; else hi = r; } return lo;
  };
  if (crown) for (const [y, z] of pocket(WELL_0, wellPhi(RING_Z + 0.002), 5).reverse()) rows.push([[Math.sqrt(RING * RING - y * y), y], [stripX(y, z), y]]);
  const a0 = crown ? Math.asin(stop / RING) + 0.012 : 0, corner = Math.atan2(LAND_Y, caseEdgeX(LAND_Y) - 0.09), a1 = Math.acos(xi / RING), a2 = Math.atan2(LAND_Y, xi);
  for (const a of sorted([...range(a0, corner, 60), ...range(corner, a1, 26), ...range(a1, a2, 5)])) { const r0 = Math.max(RING, xi / Math.cos(a)), r = Math.max(r0, rim(a)); rows.push([[r0 * Math.cos(a), r0 * Math.sin(a)], [r * Math.cos(a), r * Math.sin(a)]]); }
  const steps = [0, 0.09, 0.2, 0.35, 0.55, 0.8, 1.1, 1.4, 1.75];
  add('brushed', rows.map(([p, q]) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return range(0, 14, 14).map(j => { const t = d < 2.4 ? j / 14 : (j < 9 ? steps[j] / d : lerp(1.75 / d, 1, (j - 8) / 6)), x = lerp(p[0], q[0], t), y = lerp(p[1], q[1], t); return at(x, y, belly(x, y)); }); }),
    (p) => bellyN(X(p), Y(p)), (p) => [Math.atan2(Y(p), X(p)) * 21, Math.hypot(p[0], p[1])]);
  out.dark.push(sheet(range(0, a1, 40).map(a => [-0.26, LEDGE + 0.02].map(z => at(RING * Math.cos(a), RING * Math.sin(a), z))), (p) => unit([-p[0], -p[1], 0])));   // behind the hairline outside the ring

  // the pocket's wall, darker towards its floor, with a lit lip
  if (crown) {
    const wall = [...range(WELL_TOP, WELL_CH, 8), ...range(WELL_CH, WELL_0, 30).slice(1), ...range(WELL_0, wellPhi(RING_Z + 0.002), 4).slice(1)].map(f => {
      const s = Math.sin(f), c = Math.cos(f), y = WR * s, z = Math.min(D.caseTop, CZ + WR * c), x = z > CH_Z ? low(y, z) : z >= 0 ? caseEdgeX(y) : stripX(y, z), z2 = Math.min(D.caseTop, CZ + WELL.r * c);
      return { n: [0, -s, -c], a: at(x, y, z), b: at(Math.max(WELL.x, x - WELL.b), WELL.r * s, z2), c: at(WELL.x, WELL.r * s, z2) };
    });
    add('polished', wall.map(w => [w.a, w.b]), (p, i, j) => mix(wall[i].n, [1, 0, 0], j ? 0.3 : 0.7));
    add('well', wall.map(w => [w.b, w.c]), (p, i) => wall[i].n, (p, i) => [i * 0.12, p[0]], (p, i, j) => (j ? 0.45 : 0.85));
  }
}
/** Where the strip under the flank stands at height z, at |y|. */
function stripX(y, z) { let lo = Math.sqrt(RING * RING - y * y), hi = lo + 0.6; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (belly(m, y) < z) lo = m; else hi = m; } return Math.min(lo, caseEdgeX(y)); }

/** Everything dark: the bore under the bezel with its floor, the ceiling over the back, and the crown's tube. */
function darkness(out) {
  out.dark.push(lathe([[[17.62, D.caseTop], [17.62, 2.9]], [[17.7, 2.9], [0, 2.9]]], { segs: 96 }), lathe([[[0, LEDGE + 0.02], [19.55, LEDGE + 0.02]]], { segs: 96 }));
  // The pocket's floor is steel too, in shade that deepens under the crown: PROFILE shows it grey, FRONT, from above, black.
  const lo = RING_Z - 0.04, hi = D.caseTop, rs = [1.6, 2.3, 2.45, 2.58, WR + 0.02], to = (c, r) => (c > 0 ? Math.min(r, (hi - CZ) / c) : c < 0 ? Math.min(r, (lo - CZ) / c) : r);
  out.well.push(sheet(range(0, 2 * PI, 120).map(a => rs.map(r => { const c = Math.cos(a), q = to(c, r); return [WELL.x, q * Math.sin(a), CZ + q * c]; })), () => [1, 0, 0], undefined, (p, i, j) => [0.03, 0.1, 0.24, 0.42, 0.5][j]));
  const tube = range(0, 2 * PI, 40).map(a => [Math.cos(a), Math.sin(a)]);
  out.dark.push(sheet(tube.map(([c, s]) => [[WELL.x - 0.1, 1.7 * c, CZ + 1.7 * s], [19.8, 1.7 * c, CZ + 1.7 * s]]), (p, i) => [0, tube[i][0], tube[i][1]]));
}

// --- the crown -------------------------------------------------------------------------------------------------------------------
// 22 teeth: the crown's edge unwrapped about its own centre on PROFILE and on CROWN's side picture, and its radius taken apart into
// waves: 22 round the turn is by far the strongest in both. The valleys between them are sharp and the crests all but.
const TEETH = 22, VALLEY = D.crownR - 0.2;   // NOT IN DIMS: 0.2 deep, PROFILE
// NOT IN DIMS: the dome: a ball of radius 3.48 from (r 2.46, x 21.78) to its crest at 22.80, off FRONT's outline (0.03 off at most)
const DOME = 3.48, CREST = 22.79, dome = (r) => CREST - DOME + Math.sqrt(DOME * DOME - r * r), domeN = (y, z) => unit([Math.sqrt(DOME * DOME - y * y - z * z), y, z]);
const REAR = (r) => 19.71 + (r - 2.26) / 0.456;   // NOT IN DIMS: the teeth run out in a cone at the back, FRONT
const tooth = (t) => 0.3 * Math.cos(t * PI / 2) + 0.7 * (1 - (Math.sqrt(t * t + 0.03) - 0.173) / 0.842);   // almost a plain V turned over, its crest a little round
function crown(out) {
  const at = (r, a, x) => [x, r * Math.cos(a), CZ + r * Math.sin(a)], N = 14, half = PI / TEETH, E = 0.03;
  for (let k = 0; k < TEETH; k++) {
    const col = range(-1, 1, N).map(t => { const deep = D.crownR - VALLEY, r = VALLEY + deep * tooth(t), dr = deep * (tooth(t + 1e-3) - tooth(t - 1e-3)) / 2e-3 / half, a = (2 * k + t) * half; return { r, a, n: unit([0, r * Math.cos(a) + dr * Math.sin(a), r * Math.sin(a) - dr * Math.cos(a)]) }; });   // a crest at 12 o'clock's side, a valley on top, as photographed
    const radial = (c) => [0, Math.cos(c.a), Math.sin(c.a)];
    out.polished.push(
      sheet(col.map(c => [at(2.1, c.a, REAR(2.1)), at(c.r, c.a, REAR(c.r))]), (p, i) => mix([-1, 0, 0], radial(col[i]), 0.6)),
      sheet(col.map(c => [at(c.r, c.a, REAR(c.r)), at(c.r, c.a, dome(c.r) - E)]), (p, i) => col[i].n),
      sheet(col.map(c => [at(c.r, c.a, dome(c.r) - E), at(c.r - E, c.a, dome(c.r - E))]), (p, i, j) => mix(col[i].n, domeN(p[1], p[2] - CZ), j ? 0.75 : 0.3)));
    out.face.push(sheet(col.map(c => [c.r - E, ...range(VALLEY - 0.08, 0, 8)].map(r => at(r, c.a, dome(r)))), (p) => domeN(p[1], p[2] - CZ), (p) => [p[1], p[2]]));
  }
  // The raised T, upright with the dial up (PROFILE, CROWN), its top following the dome. NOT IN DIMS: 2.43 wide and 2.43 high on both;
  // its bar 0.62 and its stem 0.76 thick on PROFILE, both heavier than CROWN_T in letters.js, so it is drawn here.
  const w = 1.215, h = 1.215, bar = 0.62, st = 0.38, E2 = 0.045, U = D.crownT, X = (y, z, up) => [dome(Math.hypot(y, z)) + up, y, CZ + z];
  const line = [[-st, -h], [st, -h], [st, h - bar], [w, h - bar], [w, h], [-w, h], [-w, h - bar], [-st, h - bar]], inner = insetPoly(line, E2), nd = (p) => domeN(p[1], p[2] - CZ);
  for (const [ya, za, yb, zb] of [[-w + E2, h - bar + E2, w - E2, h - E2], [-st + E2, -h + E2, st - E2, h - bar + E2]]) out.polished.push(sheet(range(ya, yb, 10).map(y => range(za, zb, 10).map(z => X(y, z, U))), nd));
  line.forEach((a, i) => {
    const b = line[(i + 1) % 8], p = inner[i], q = inner[(i + 1) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [0, (b[1] - a[1]) / l, -(b[0] - a[0]) / l], t = range(0, 1, 10);
    out.polished.push(sheet(t.map(s => [X(lerp(a[0], b[0], s), lerp(a[1], b[1], s), -0.03), X(lerp(a[0], b[0], s), lerp(a[1], b[1], s), U - E2)]), () => n),
      sheet(t.map(s => [X(lerp(a[0], b[0], s), lerp(a[1], b[1], s), U - E2), X(lerp(p[0], q[0], s), lerp(p[1], q[1], s), U)]), (c, i2, j) => mix(n, nd(c), j ? 0.75 : 0.25)));
  });
}

// --- the steels of the head ------------------------------------------------------------------------------------------------------
/** How strong the stage's room is now, 1 by day in either light and less at night, for light that is drawn and not mirrored. */
const daylight = (m, scene, home = null) => Math.min(1, (m.envMap && m.envMap !== home ? 8 : 1) * scene.environmentIntensity);
/**
 * The brushed steel of the case and the back: the kit's, with its own scratches at the scale the bracelet has them, so a lug and its end link
 * are cut from one bar; only paler, never darker than `least` and never blank white. A STATED TRICK: the kit's room is dark round its sides, and the
 * flanks went from grey to near black towards the lugs where PROFILE stays a light satin (158 to 200); in front its panels are so bright
 * that the slopes went white and lost their grain, where FRONT has them at 190 to 215. So the light on it is held between two soft bounds.
 */
export function satinSteel(M, { least = 0.38 } = {}) {
  const day = { value: 1 }, make = (base) => {
    const m = base.clone();
    m.color.set(0xf2f4f6);
    m.onBeforeRender = (r, scene) => { day.value = daylight(m, scene); };
    return inShader(m, `satin-${least}`, `{
      float seen = max(dot(outgoingLight, vec3(0.3, 0.6, 0.1)), 1e-4), floorLight = day * ${least.toFixed(3)} * diffuseColor.g / max(diffuse.g, 1e-3);
      outgoingLight += vec3(0.99, 1.0, 1.01) * (pow(pow(seen, 3.0) + pow(floorLight, 3.0), 1.0 / 3.0) - seen);
      float lit = dot(outgoingLight, vec3(0.3, 0.6, 0.1)), knee = 0.66 * diffuseColor.g / max(diffuse.g, 1e-3), room = 0.4 * diffuseColor.g / max(diffuse.g, 1e-3) + 1e-4;
      if (lit > knee) outgoingLight *= (knee + room * (1.0 - exp((knee - lit) / room))) / lit;
    }`, { head: 'uniform float day;', uniforms: { day } });
  }, all = [make(M.brushed), make(M.brushedAO)];
  return { plain: all[0], shaded: all[1], top: () => make(M.brushed), dispose: () => all.forEach(m => m.dispose()) };
}

/**
 * A faint second grain for the level top and the lug slopes, as a picture 36 mm across the brushing and 27 along it, so it hardly repeats on the
 * case: streaks 0.05 to 0.12 mm wide and 1.5 to 5 mm long, as measured on FRONT, and nothing broader than 0.25. The kit's scratches are a hundredth of a millimetre and melt into plain satin from
 * 150 mm, where FRONT still shows grain. Each line is weighed against its neighbours, or they bunch up and steel looks like wood.
 */
function longGrain(anisotropy, across = 1024, along = 256) {
  const r = rng(40), h = new Float32Array(across * along), d = new Uint8Array(across * along), low = 5;
  for (let k = 0; k < across * 24; k++) {
    const y = (r() * across) | 0, x = (r() * along) | 0, len = 14 + ((r() * 34) | 0), a = r() - 0.5, w = 0.6 + 0.6 * r();
    for (let j = -4; j <= 4; j++) { const g = a * Math.exp(-j * j / (2 * w * w)), row = ((y + j + across) % across) * along; for (let i = 0; i < len; i++) h[row + (x + i) % along] += g * Math.sin(PI * i / len); }
  }
  const q = h.slice(); let v = 0;
  for (let x = 0; x < along; x++) { let sum = 0; for (let j = -low; j <= low; j++) sum += h[((j + across) % across) * along + x]; for (let y = 0; y < across; y++) { q[y * along + x] -= sum / (2 * low + 1); v += q[y * along + x] ** 2; sum += h[((y + low + 1) % across) * along + x] - h[((y - low + across) % across) * along + x]; } }
  const k = 0.42 / Math.sqrt(v / q.length);
  q.forEach((g, i) => { d[i] = 127.5 + 127.5 * Math.tanh(g * k); });       // held at both ends: no dark lines
  const t = new THREE.DataTexture(d, along, across, THREE.RedFormat);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: anisotropy || 1, needsUpdate: true });
  return t;
}
const LONG = 0.08;                                             // how far it takes the light up or down at most; between too plain and wood, too plain
/** The same steel with that grain laid over it. The kit lays its own map twice to a tile across the grain, hence the 8. */
function longGrained(steel, M) {
  const map = longGrain(M.maxAniso), m = steel.top();
  inShader(m, 'long', `diffuseColor.rgb *= 1.0 + ${LONG} * (texture2D(longMap, vec2(vMapUv.x / 3.0, vMapUv.y / 8.0)).r * 2.0 - 1.0);`, { hook: '#include <color_fragment>', head: 'uniform sampler2D longMap;', uniforms: { longMap: { value: map } } });
  return { m, dispose: () => { m.dispose(); map.dispose(); } };
}

/**
 * What the polished edges mirror: the chamfers, the crown's teeth and its T. A STATED TRICK, like finish.js's room for the bezel: a pale room with
 * dark cards hung where FRONT and PROFILE say they were. On FRONT the chamfer runs from 20 of 255 at the lug's bend through 110 to 215 from
 * |y| 9 on. Seen from in front it mirrors a spot 17 degrees behind the dial's plane, 19 to 23 degrees round from 3 o'clock as one
 * goes from |y| 7 to 19: so there the card begins. The teeth are white on one side and black on the other: a card in front, light behind.
 * That card ends at z 0.8, because PROFILE shows the chamfer pale (237 to 249), and from the side it mirrors what stands straight in front.
 * The same cards, as shader text, light these edges in the display case, whose own room is dark but for its lamps.
 */
const CARD = [0.32, 0.41, 0.62, 0.95];                         // radians round from 3 or 9 o'clock: pale until, black from, to, pale again
const cards = (x, y, z) => {
  const round = Math.atan2(Math.abs(y), Math.abs(x)), side = (soft(CARD[0], CARD[1], round) - soft(CARD[2], CARD[3], round)) * soft(-0.85, -0.6, z) * (1 - soft(-0.12, 0.02, z));
  const front = (1 - soft(0.3, 0.5, Math.abs(x))) * soft(0.12, 0.3, z) * (1 - soft(0.8, 0.9, z));
  return 1 - 0.97 * Math.max(side, 0.94 * front);
};
const CARDS = `float cards(vec3 d) {
  float round = atan(abs(d.y), abs(d.x)), side = (smoothstep(${CARD[0]}, ${CARD[1]}, round) - smoothstep(${CARD[2]}, ${CARD[3]}, round)) * smoothstep(-0.85, -0.6, d.z) * (1.0 - smoothstep(-0.12, 0.02, d.z));
  float front = (1.0 - smoothstep(0.3, 0.5, abs(d.x))) * smoothstep(0.12, 0.3, d.z) * (1.0 - smoothstep(0.8, 0.9, d.z));
  return 1.0 - 0.97 * max(side, 0.94 * front);
}`;
function edgeSteel(M, renderer) {
  const ball = new THREE.SphereGeometry(10, 512, 256), p = ball.attributes.position, c = new Float32Array(p.count * 3), scene = new THREE.Scene();
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i) / 10, p.getY(i) / 10, p.getZ(i) / 10]; c.fill((0.95 + 0.2 * z + 0.12 * y) * cards(x, y, z), i * 3, i * 3 + 3); }
  ball.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false }), pmrem = new THREE.PMREMGenerator(renderer);
  scene.add(new THREE.Mesh(ball, paint));
  const room = pmrem.fromScene(scene, 0, 0.1, 50, { size: 512 }), m = M.polished.clone(), shop = { value: 0 };
  pmrem.dispose(); ball.dispose(); paint.dispose();
  Object.assign(m, { envMap: room.texture, envMapIntensity: 1.25, roughness: 0.05 });
  m.userData.sparkle = { room: 'sharp', strength: 1 };
  m.onBeforeRender = (r, sc) => { shop.value = m.envMap !== room.texture ? daylight(m, sc, room.texture) : 0; };
  inShader(m, 'edge', `if (shop > 0.0) {
    float seen = max(dot(outgoingLight, vec3(0.3, 0.6, 0.1)), 1e-4), floorLight = shop * (0.03 + 0.42 * cards(inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix)));
    outgoingLight += vec3(0.99, 1.0, 1.01) * (pow(pow(seen, 3.0) + pow(floorLight, 3.0), 1.0 / 3.0) - seen);
  }`, { head: `uniform float shop;\n${CARDS}`, uniforms: { shop } });
  return { m, dispose: () => { m.dispose(); room.dispose(); } };
}

/** The tooth blasting leaves, as a normal map that repeats: a BRUSH_TILE is 14 repeats of 128: pits of about 0.01 mm. */
function blast(anisotropy, n = 128) {
  const r = rng(22), h = Float32Array.from({ length: n * n }, () => r() - 0.5), H = (x, y) => h[((y + n) % n) * n + (x + n) % n], d = new Uint8Array(n * n * 4);
  const S = (x, y) => (H(x - 1, y) + H(x + 1, y) + H(x, y - 1) + H(x, y + 1) + 2 * H(x, y)) / 3;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d.set([...unit([S(x - 1, y) - S(x + 1, y), S(x, y - 1) - S(x, y + 1), 1]).map(v => 127.5 + 127.5 * v), 255], (y * n + x) * 4);
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: anisotropy || 1, needsUpdate: true });
  t.repeat.set(14, 14);
  return t;
}

export async function buildCase({ M, F, renderer, report }) {
  const group = new THREE.Group(), out = { top: [], brushed: [], polished: [], hair: [], satin: [], dark: [], well: [], face: [] };
  for (const sx of [1, -1]) for (const sy of [1, -1]) quarter(sx, sy, out);
  darkness(out); crown(out);
  const face = M.polished.clone(), grain = blast(M.maxAniso);   // the crown's end is blasted, not brushed: an even, soft satin with a fine tooth
  Object.assign(face, { roughness: 0.55, normalMap: grain, normalScale: new THREE.Vector2(0.16, 0.16) });
  const steel = satinSteel(M), top = longGrained(steel, M), edge = edgeSteel(M, renderer);
  const mats = { top: top.m, brushed: steel.plain, polished: edge.m, hair: F.mirror, satin: M.satin, dark: F.gap, well: steel.shaded, face };
  let triangles = 0;
  for (const [k, list] of Object.entries(out)) {
    const m = new THREE.Mesh(merge(list), mats[k]);
    m.name = { top: 'case top', brushed: 'case flanks and underside', polished: 'case chamfers and crown teeth', hair: 'case hairlines', satin: 'case slots', dark: 'case shadow', well: 'crown pocket', face: 'crown end' }[k];
    m.castShadow = m.receiveShadow = true;
    triangles += m.geometry.index.count / 3; group.add(m);
  }
  report.case = { triangles, meshes: group.children.length };
  if (!(triangles <= 130000)) report.warnings.push(`case: ${triangles} triangles, over 130000`);
  return { group, dispose: () => { face.dispose(); grain.dispose(); steel.dispose(); top.dispose(); edge.dispose(); } };
}
