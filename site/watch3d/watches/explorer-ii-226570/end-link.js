// The solid end links of the Oyster bracelet, and the small mesh helpers bracelet.js shares with them.
//
// An end link is one piece in three bars: two shoulders beside a longer centre tab, whose round end holds screw 0. Its top
// follows the lug tops (dims.js lugTop) straight across, right in under the bezel. The shoulders turn over in one round just
// inside the lug tips; the tab leaves the curve a little earlier and runs on, slightly proud of them, over the screw's
// barrel. Under the bezel a brushed wall in its shade stands behind the top, as the case's own does.
// Underneath, a plate laps a hair under the mid-case and ends in an arc round the back's ring, with a slot at each lug that shows the
// spring bar. Frame: the 12 o'clock end of the watch, x to 3 o'clock, y outward, z toward the reader.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge, polyArea, roundPoly } from '../../kit/geo.js';
import { smooth } from '../../kit/link.js';
import { BAND, firstPin, rowsAt } from './band.js';
import { D, lugSlope, lugTop, lugUnder, underLugTop } from './dims.js';

const B = BAND, R = B.thicknessUp, GAP = B.endGap;
export const INK = 0.06;      // grey of a filler
export const HAIR = 0.10;     // radius of the edges beside the hairline between two rows
export const BURY = 0.3;      // fillers run this far into the steel beside them
export const LIP_TOP = 1.10, LIP_UNDER = 1.22;   // NOT IN DIMS: corners of the crisp ends, about 0.4 of the thickness on gap-clasp-2

const SEAT_R = 20.5, SEAT_TOP = D.caseTop - 0.01;   // the bezel's seat, as case.js builds it beside the lugs
const IN_R = SEAT_R - 0.05;   // the brushed top runs in to here, under the bezel (21.0)
const LIP_END = 0.85;         // NOT IN DIMS: the round at a shoulder's outer end, by eye from the tilted picture (c-seams)
// The tab's top leaves the lug-top curve at y = from and meets the barrel where its slope is `slope`: fitted to the
// centre seam on c-seams, 2.9 high at y 24 and 1.9 at 25.
const TAB = { from: 20.6, slope: 1.35 };
const BACK_Y = D.wallY - 0.2; // the end link runs in to here, 0.2 into the wall between the lugs
const FLOOR = 0.09;           // its underside lies this far above the lugs' underside...
const LAP_Z = -0.03;          // ...and never higher than this, a hair under the mid-case
const ARC_R = 19.25, ARC_CORNER = 0.6;   // NOT IN DIMS: the plate's inner edge, an arc round the back's ring with rounded corners, by eye from swe-back-bracelet-clasp
const SLOT = { y: 22.55, half: 0.66, x: 8.45, r: 0.45, deep: 1.25 };   // NOT IN DIMS: the spring bar's slot, off the same photograph, good to 0.3
const LUG_CORE_Y = D.lugTipY - 1.6;   // the filler beside a lug stops here, before the lug's own end turns down
const TAB_BLEND = 4.3;        // the tab's underside starts to drop to a link's full depth this far before screw 0

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1), i));
const lerp = (a, b, t) => a + (b - a) * t;

// ---- meshes ---------------------------------------------------------------------------------------------------------------

/** Flat triangles, three [x, y, z] corners each; the same attributes as the kit's pieces, for merging. greys: one, or three a triangle. */
export function flat(tris, greys = 1) {
  const n = tris.length, g = new THREE.BufferGeometry(), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.fill(typeof greys === 'number' ? greys : greys[i], i * 3, i * 3 + 3);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat()), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}

/** The walls of a [y, z] polygon pushed from xa to xb. No ends: a filler's ends are buried in steel, or asked for. */
export function prism(poly, xa, xb, ends = false, grey = INK) {
  const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly, t = [];
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length];
    t.push([xa, ...a], [xb, ...a], [xb, ...b], [xa, ...a], [xb, ...b], [xa, ...b]);
    if (ends && i > 0 && i < q.length - 1) t.push([xb, ...q[0]], [xb, ...a], [xb, ...b], [xa, ...q[0]], [xa, ...b], [xa, ...a]);
  });
  return flat(t, grey);
}

/** Grey along a profile: 1 in the open, darker down in the valley at each end face { e: point, d: way it faces }. */
export function shades(poly, ends) {
  return poly.map((p) => {
    let v = 1;
    for (const { e, d } of ends) {
      const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1], h = Math.abs((p[1] - e[1]) * d[0] - (p[0] - e[0]) * d[1]);
      if (a > -0.9 && a < 0.3) v = Math.min(v, 1 - 0.72 * smooth((a + 0.9) / 0.7) * (1 - smooth((h - 0.35) / 0.9)));
    }
    return v;
  });
}

/** A flat side wall at x, facing sg, filling a [y, z] outline of any shape. */
function side(poly, x, sg, grey) {
  const pts = poly.map(p => new THREE.Vector2(p[0], p[1])), t = [];
  for (const f of THREE.ShapeUtils.triangulateShape(pts, [])) {
    const [a, b, c] = f.map(i => poly[i]), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
    for (const p of ccw === sg > 0 ? [a, b, c] : [a, c, b]) t.push([x, p[0], p[1]]);
  }
  const g = flat(t, grey), uv = g.attributes.uv;
  t.forEach((p, i) => uv.setXY(i, p[1] / BRUSH_TILE, p[2] / BRUSH_TILE));
  return g;
}

/** Outward normals of an open run of [y, z] points with the steel on its right-hand side; the nearer neighbour counts more. */
function runNormals(run) {
  return run.map((p, i) => {
    const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)];
    const h0 = Math.hypot(p[0] - a[0], p[1] - a[1]), h1 = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const w0 = h0 ? (h1 || 1) / h0 : 0, w1 = h1 ? (h0 || 1) / h1 : 0;
    const ty = (p[0] - a[0]) * w0 + (b[0] - p[0]) * w1, tz = (p[1] - a[1]) * w0 + (b[1] - p[1]) * w1, l = Math.hypot(ty, tz) || 1;
    return [-tz / l, ty / l];
  });
}

/** A grid of points G[row][column] as a surface with true normals, d/row x d/column turned to face `out(point)`. uv, grey: (i, j). */
function sheet(G, uv, grey, out) {
  const n = G.length, m = G[0].length, P = new Float32Array(n * m * 3), N = new Float32Array(n * m * 3), T = new Float32Array(n * m * 2), C = new Float32Array(n * m * 3), idx = [];
  const diff = (a, p, b) => {
    const d0 = p.map((v, c) => v - a[c]), d1 = b.map((v, c) => v - p[c]), h0 = Math.hypot(...d0), h1 = Math.hypot(...d1);
    const w0 = h0 < 1e-9 ? 0 : h1 < 1e-9 ? 1 : h1 / h0, w1 = h1 < 1e-9 ? 0 : h0 < 1e-9 ? 1 : h0 / h1;
    return d0.map((v, c) => v * w0 + d1[c] * w1);
  };
  let flip = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const k = i * m + j, p = G[i][j];
    const a = diff(G[Math.max(0, i - 1)][j], p, G[Math.min(n - 1, i + 1)][j]), b = diff(G[i][Math.max(0, j - 1)], p, G[i][Math.min(m - 1, j + 1)]);
    const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c) || 1;
    if (!flip) { const o = out(p); flip = Math.sign(c[0] * o[0] + c[1] * o[1] + c[2] * o[2]) || 1; }
    P.set(p, k * 3); N.set(c.map(v => flip * v / l), k * 3); T.set(uv(i, j), k * 2); C.fill(grey(i, j), k * 3, k * 3 + 3);
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
    const a = i * m + j, b = a + m, c = b + 1, d = a + 1;
    if (flip > 0) idx.push(a, b, d, b, c, d); else idx.push(a, d, b, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  for (const [name, arr, size] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', C, 3]]) g.setAttribute(name, new THREE.BufferAttribute(arr, size));
  g.setIndex(idx);
  return g;
}

// ---- the side profiles ----------------------------------------------------------------------------------------------------

const floor = (y) => Math.min(LAP_Z, lugUnder(y) + FLOOR);

/** Height of the shoulders' top at y: the lug-top line, B.topGap lower. */
function topLine(y) {
  let v = y;
  for (let i = 0; i < 12; i++) v += (y - underLugTop(v, B.topGap)[0]) * 0.8;
  return underLugTop(v, B.topGap)[1];
}

/**
 * What the end link is made to. s runs along the first link's own line from screw 0 (+ outward), v is the height over it.
 * shoulder(x) and tab(x): the run of [y, z] over the top, from under the bezel to the underside.
 */
export function endLinkProfiles() {
  const pin = firstPin(), a0 = B.heading0, d0 = [Math.cos(a0), Math.sin(a0)], up = [-d0[1], d0[0]];
  const pt = (s, v) => [pin[0] + s * d0[0] + v * up[0], pin[1] + s * d0[1] + v * up[1]], dir = () => d0;
  const flatTop = 40;   // points along the top
  const over = (x, y1, top) => { const y0 = Math.sqrt(IN_R ** 2 - x * x); return range(flatTop, (t) => { const y = lerp(y0, y1, t); return [y, top(y)]; }); };

  // The shoulder's outer end: a round from the top into the end face, which stands a gap clear of the first link's round and
  // follows it down to the underside.
  const sO = -(R + GAP), lean = (y) => { const h = 0.01, q = (topLine(y + h) - topLine(y - h)) / (2 * h), l = Math.hypot(1, q); return [-q / l, 1 / l]; };
  const hub = (y) => { const n = lean(y); return [y - LIP_END * n[0], topLine(y) - LIP_END * n[1]]; }, along = (p) => (p[0] - pin[0]) * d0[0] + (p[1] - pin[1]) * d0[1];
  // the round touches the end face where that is straight, or, when it comes lower than the screw, the hollow round the barrel
  const past = (p) => { const v = (p[0] - pin[0]) * up[0] + (p[1] - pin[1]) * up[1]; return v > 0 ? along(p) - (sO - LIP_END) : R + GAP + LIP_END - Math.hypot(p[0] - pin[0], p[1] - pin[1]); };
  let ya = D.lugTipY - 3, yb = D.lugTipY + 0.6;
  for (let i = 0; i < 40; i++) { const y = (ya + yb) / 2; if (past(hub(y)) < 0) ya = y; else yb = y; }
  const lipIn = [ya, topLine(ya)], c = hub(ya), n0 = lean(ya), b0 = Math.atan2(n0[1], n0[0]), end = [], r = 0.4;
  const vLip = (c[0] - pin[0]) * up[0] + (c[1] - pin[1]) * up[1], aEnd = vLip > 0 ? a0 : Math.atan2(pin[1] - c[1], pin[0] - c[0]);
  for (let i = 1; i <= 12; i++) { const a = lerp(b0, aEnd, i / 12); end.push([c[0] + LIP_END * Math.cos(a), c[1] + LIP_END * Math.sin(a)]); }
  const face = [pin[0] - (R + GAP), pin[1]];
  if (vLip > 0.1) end.push(pt(sO, vLip / 2));
  for (let i = vLip > 0.02 ? 0 : 1; i <= 8; i++) { const a = lerp(aEnd + Math.PI, Math.PI, i / 8); end.push([pin[0] + (R + GAP) * Math.cos(a), pin[1] + (R + GAP) * Math.sin(a)]); }
  const corner = [face[0], floor(face[0])], inner = [corner[0] - r, floor(corner[0] - r)];
  end.push(...roundPoly([[face[0], corner[1] + r + 0.02, 0], [corner[0], corner[1], r], [inner[0], inner[1], 0]], 0, 8));
  const shoulder = (x) => [...over(x, lipIn[0], topLine), ...end];

  // the tab's top: one curve from the lug-top line onto the barrel
  const aT = Math.atan2(1, TAB.slope), T = [pin[0] + R * Math.cos(aT), pin[1] + R * Math.sin(aT)], F = [TAB.from, topLine(TAB.from)], wide = T[0] - F[0];
  const tabTop = (y) => {
    if (y <= F[0]) return topLine(y);
    const t = (y - F[0]) / wide, m0 = lugSlope(F[0]) * wide, m1 = -TAB.slope * wide;
    return (2 * t ** 3 - 3 * t * t + 1) * F[1] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * T[1] + (t ** 3 - t * t) * m1;
  };

  // the tab's round end about screw 0, then its underside, which rises to the plate
  const yT = T[0], round = [], yB = pin[0] - TAB_BLEND, sU = -0.1, p1 = [yB, floor(yB)], p2 = pt(sU, -R), d2 = dir(sU), ch = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const t1 = [ch, (floor(yB + 0.05) - floor(yB - 0.05)) / 0.1 * ch], t2 = [d2[0] * ch, d2[1] * ch];
  for (let i = 1; i <= 30; i++) { const a = lerp(aT, a0 - Math.PI / 2, i / 30); round.push([pin[0] + R * Math.cos(a), pin[1] + R * Math.sin(a)]); }
  for (let i = 14; i >= 0; i--) {
    const t = i / 14, h = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t];
    round.push([0, 1].map(c => h[0] * p1[c] + h[1] * t1[c] + h[2] * p2[c] + h[3] * t2[c]));
  }
  const tab = (x) => {
    const yi = Math.sqrt(ARC_R ** 2 - x * x);
    return [...over(x, yT, tabTop), ...round, ...range(7, (t) => { const y = lerp(yB, yi, t); return [y, floor(y)]; }).slice(1), [yi - 0.02, floor(yi) + 0.35]];
  };
  return {
    pin, d0, shoulder, tab, shoulderEnd: { e: pt(sO, 0), d: dir(sO) }, tabEnd: { e: [pin[0] + R * d0[0], pin[1] + R * d0[1]], d: d0 },
    lipRow: flatTop - 1, lipS: sO - LIP_END, tabTop, lipIn, plateY: inner[0],   // the row of the runs where the crisp end, or the round, starts
    tongue: [pt(sO - 0.4, -0.2), pt(-R + 0.4, -0.2), pt(-R + 0.4, 0.2), pt(sO - 0.4, 0.2)], coreEnd: pt(sO - 0.35, 0)[0],
  };
}

// ---- the bars -------------------------------------------------------------------------------------------------------------

/** One bar's skin: run(x) swept from xa to xb, both long edges rounded by HAIR; ends: see shades(). s0: distance along the band at the lip row. */
function skin(run, xa, xb, ends, lipRow, s0) {
  const cols = [], half = (n) => range(n + 1, t => { const a = Math.PI / 2 * (1 - t); return [HAIR * (1 - Math.sin(a)), HAIR * (1 - Math.cos(a))]; });
  for (const [dx, d] of half(3)) cols.push([xa + dx, d]);
  const x0 = xa + HAIR + 0.05, x1 = xb - HAIR - 0.05, n = Math.max(6, Math.ceil((x1 - x0) / 0.55));
  for (let i = 0; i <= n; i++) cols.push([lerp(x0, x1, i / n), 0]);
  for (const [dx, d] of half(3).reverse()) cols.push([xb - dx, d]);
  const runs = cols.map(([x, d]) => { const r = run(x), nor = runNormals(r); return r.map((p, i) => [x, p[0] - nor[i][0] * d, p[1] - nor[i][1] * d]); });
  const lens = cols.map(([x]) => { const r = run(x), l = [0]; for (let i = 1; i < r.length; i++) l.push(l[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1])); return l.map(v => s0 + v - l[lipRow]); });
  const base = shades(run((xa + xb) / 2), ends), G = runs[0].map((_, i) => runs.map(r => r[i]));
  const under = (p) => (p[2] > -0.5 ? lerp(0.4, 1, smooth((Math.hypot(p[0], p[1]) - SEAT_R) / 0.4)) : 1);
  const edge = (j) => (cols[j][1] ? 1 - 0.45 * cols[j][1] / HAIR : 1);
  return sheet(G, (i, j) => [lens[j][i] / BRUSH_TILE, cols[j][0] / BRUSH_TILE], (i, j) => base[i] * edge(j) * under(G[i][j]), () => [0, 0, 1]);
}

/** The outline of a bar's side wall at x: its run, closed under the case. */
const outline = (run, x) => { const r = run(x), a = r[r.length - 1]; return a[0] > BACK_Y ? [...r, [BACK_Y, floor(BACK_Y)], [BACK_Y, Math.min(r[0][1], topLine(BACK_Y)) - 0.4]] : r; };

/**
 * The underside of one shoulder, for x > 0: the plate with its arc, the slot for the spring bar and what is seen in it.
 * Every row of the plate is one span of x: the slot opens toward the lug.
 */
function plate(xa, xb, y1) {
  const r = ARC_CORNER, cx = xb - r, cy = Math.sqrt((ARC_R + r) ** 2 - cx * cx), touch = cy * ARC_R / (ARC_R + r);
  const bow = (y) => Math.sqrt(Math.max(0, r * r - (y - cy) ** 2));
  const left = (y) => (y < touch ? cx - bow(y) : Math.max(xa, Math.sqrt(Math.max(0, ARC_R ** 2 - y * y))));
  const s = SLOT, slotX = (y) => { const q = Math.max(0, Math.abs(y - s.y) - (s.half - s.r)); return s.x + s.r - Math.sqrt(Math.max(0, s.r * s.r - q * q)); };
  const right = (y, inSlot) => (inSlot ? slotX(y) : y < cy ? cx + bow(y) : xb);
  const ya = s.y - s.half, yb = s.y + s.half, rows = [];
  for (const t of range(9, v => v)) rows.push([cy - r * Math.cos(Math.PI / 2 * t), 0]);
  for (const t of range(12, v => v).slice(1)) rows.push([lerp(cy, ya, t), 0]);
  for (const t of range(17, v => v)) rows.push([s.y - s.half * Math.cos(Math.PI * t), 1]);
  for (const t of range(5, v => v)) rows.push([lerp(yb, y1, t), 0]);
  const G = rows.map(([y, q]) => range(7, (t) => { const x = lerp(left(y), right(y, q), t); return [x, y, floor(y)]; }));
  const steel = [sheet(G, (i, j) => [G[i][j][1] / BRUSH_TILE, G[i][j][0] / BRUSH_TILE], () => 1, () => [0, 0, -1])], dark = [];
  const wall = (pts, up, grey) => {
    const t = [], c = [];
    pts.slice(1).forEach((b, i) => { const a = pts[i], A = [a[0], a[1], a[2] + up], Bz = [b[0], b[1], b[2] + up]; t.push(a, b, Bz, a, Bz, A); c.push(grey, grey, INK, grey, INK, INK); });
    dark.push(flat(t, c));
  };
  wall(rows.filter(q => !q[1] && q[0] < 19.3).map(([y]) => [left(y), y, floor(y)]), 0.4, 0.3);   // the edge along the arc
  const lip = rows.filter(q => q[1]).map(([y]) => [slotX(y), y, floor(y)]);
  wall([[xb, ya, floor(ya)], ...lip, [xb, yb, floor(yb)]], s.deep, 0.75);
  const z = floor(s.y) + s.deep - 0.03;
  dark.push(flat([[s.x - 0.1, ya - 0.1, z], [xb, yb + 0.1, z], [xb, ya - 0.1, z], [s.x - 0.1, ya - 0.1, z], [s.x - 0.1, yb + 0.1, z], [xb, yb + 0.1, z]], INK));
  // the spring bar: its sleeve, the shoulder a tool is set against, and its tip
  const zb = floor(s.y) + 0.85, turned = [[s.x - 0.1, 0.45], [9.45, 0.45], [9.45, 0.62], [9.78, 0.62], [9.78, 0.4], [xb, 0.4]], seg = 20;
  for (let k = 0; k < turned.length - 1; k++) {
    const [[a, ra], [b, rb]] = [turned[k], turned[k + 1]];
    steel.push(sheet([[a, ra], [b, rb]].map(([x, q]) => range(seg + 1, t => [x, s.y + q * Math.cos(2 * Math.PI * t), zb + q * Math.sin(2 * Math.PI * t)])),
      (i, j) => [j / seg * 0.3, i * 0.1], () => 0.62, (p) => (a === b ? [Math.sign(ra - rb), 0, 0] : [0, p[1] - s.y, p[2] - zb])));
  }
  return { steel, dark };
}

/** The same piece on the other side of the middle. */
function mirrored(g) {
  const o = g.clone(), p = o.attributes.position, n = o.attributes.normal, ix = o.index.array;
  for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); }
  for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; }
  return o;
}

/** An end link's geometry by finish: { brushed, dark }. linkHalf: half the first link's width, for the filler between them. */
export function endLinkGeometry(E, linkHalf) {
  const rows = rowsAt(B.widthLug), c = rows[1].x1, a = rows[2].x0, b = rows[2].x1, brushed = [], dark = [];
  brushed.push(skin(E.tab, -c, c, [E.tabEnd], E.lipRow, 0));
  const sh = skin(E.shoulder, a, b, [E.shoulderEnd], E.lipRow, E.lipS), under = plate(a, b, E.plateY);
  // Fillers: one well inside the steel along each slit, following its top, and a tongue across to link 0's round.
  const core = (x) => {
    const all = E.shoulder(x), nor = runNormals(all), r = all.map((p, i) => [p[0] - 0.3 * nor[i][0], p[1] - 0.3 * nor[i][1]]).filter(p => p[0] < E.coreEnd && p[0] > BACK_Y);
    return [...r, ...r.map(p => [p[0], floor(p[0]) + 0.35]).reverse()];
  };
  // the hairline beside a lug: dark all along, level with the top until the lug's own end turns down
  const line = range(24, (t) => { const y = lerp(17.2, LUG_CORE_Y, t); return [y, topLine(y) - 0.03 - 0.5 * smooth((t - 0.75) / 0.25)]; });
  const hairline = [...line, ...line.map(p => [p[0], p[1] - 0.6]).reverse()];
  const parts = [side(outline(E.shoulder, a), a + 0.004, -1, 0.3), side(outline(E.tab, c), c - 0.004, 1, 0.42),
    prism(core(a), c - BURY, a + BURY), prism(hairline, b - 0.05, D.lugGap / 2 + 0.05), prism(E.tongue, c - BURY, linkHalf, true), ...under.dark];
  // the steel wall under the bezel, from lug to lug, a hair outside the case's own seat, darker the deeper in its shade
  const r = SEAT_R + 0.02, a1 = Math.asin(b / r);
  brushed.push(sheet(range(61, t => { const q = lerp(-a1, a1, t), x = r * Math.sin(q), y = r * Math.cos(q); return range(6, v => [x, y, lerp(topLine(y) - 0.3, SEAT_TOP, v)]); }),
    (i, k) => [i / 60 * 2 * a1 * r / BRUSH_TILE, k * 0.4 / BRUSH_TILE], (i, k) => 0.95 - 0.1 * k, p => [p[0], p[1], 0]));
  for (const g of [sh, side(outline(E.shoulder, b), b - 0.004, 1, 0.6), ...under.steel]) brushed.push(g, mirrored(g));
  for (const g of parts) dark.push(g, mirrored(g));
  return { brushed: merge(brushed), dark: merge(dark) };
}

/** What must hold for the end link to sit right. Returns failures and a few figures. E: endLinkProfiles(). */
export function checkEndLink(E, firstPin) {
  const bad = [], xs = range(23, t => lerp(0, rowsAt(B.widthLug)[2].x1, t)), c = rowsAt(B.widthLug)[1].x1;
  if (Math.hypot(E.pin[0] - firstPin[0], E.pin[1] - firstPin[1]) > 0.002) bad.push('the end link does not hold screw 0 where the loop starts');
  const pts = xs.flatMap(x => (x < c ? E.tab : E.shoulder)(x).map(p => [x, ...p]));
  if (!pts.flat().every(Number.isFinite)) bad.push('the end link has a point that is not a number');
  // outside the bezel the shoulders lie a hair under the lug tops, and no top curve dips: each falls ever more steeply
  const proud = Math.max(...E.shoulder(xs.at(-1)).filter(p => p[1] > 0 && p[0] < E.lipIn[0]).map(p => p[1] - lugTop(p[0])));
  if (proud > 0) bad.push(`the end link stands ${proud.toFixed(3)} above the lug tops`);
  for (const [name, run] of [['shoulder', E.shoulder(8)], ['tab', E.tab(0)]]) {
    const top = run.slice(0, run.findIndex((p, i) => i && p[0] <= run[i - 1][0])), slopes = top.slice(1).map((p, i) => (p[1] - top[i][1]) / (p[0] - top[i][0]));
    if (!(top.length > 20) || slopes.some((v, i) => i && v > slopes[i - 1] + 0.004)) bad.push(`the end link's ${name} has a dip in its top`);
  }
  const under = pts.filter(p => p[2] > 0 && Math.hypot(p[0], p[1]) < D.bezelR + 0.1), air = D.bezelZ0 - Math.max(...under.map(p => p[2]));
  if (!(air > 0.05)) bad.push(`the end link is ${air.toFixed(3)} from the bezel`);
  const near = Math.min(...E.shoulder(8).map(p => Math.hypot(p[0] - E.pin[0], p[1] - E.pin[1]))) - R;
  if (near < GAP - 0.03) bad.push(`the end link's shoulder is ${near.toFixed(3)} from the first link's round`);
  return { bad, figures: { underBezel: +air.toFixed(3), tabAt: [24, 25, 26].map(y => +E.tabTop(y).toFixed(2)), shoulderAt: [22, 23, 24].map(y => +topLine(y).toFixed(2)), shoulderEndsAt: +Math.max(...E.shoulder(8).map(p => p[0])).toFixed(2), tabEndsAt: +(E.pin[0] + R).toFixed(2), belowLugTops: +(-proud).toFixed(3), shoulderGap: +near.toFixed(3) } };
}
