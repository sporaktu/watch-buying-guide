// The Aria's mid-case as surfaces: every face of one quarter (x > 0, y > 0) as its own patch, with crisp edges between
// them, and the mirror that makes the other three. No materials here; case.js gives each list its metal.
// The end of each lug is one slanted face: from its tip (y 22.725) it leans in and down to the lug's lowest point.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, roundPoly } from '../../kit/geo.js';
import { D, caseHalf, topHalf, creaseY, caseTopZ, tipTop, flankLow, notch } from './dims.js';

// --- figures read off the pictures here, not in dims.js ---
// NOT IN DIMS: the notch's bevel. On the square-on front it shows 0.3 wide (dims gives a link's 0.8): the top already
// falls at 47 degrees there, so a bevel 0.8 wide would lie in the same plane as the top.
export const BEVEL = { wide: 0.32, drop: 0.85 };
// NOT IN DIMS: corner radii of the case's notch [R]: the floor's corner is drawn out softly, the mouth's is tighter (dims: 0.55)
const ROUND = { floor: 2.0, mouth: 0.8 };
const FLOOR_Z = -0.9;            // floor behind the back plate, 0.1 above the plate's face
const HOLE_R = 16.6;             // the round opening the movement stands in
const TOP_IN = 17.2;             // the top runs in to here, hidden under the bezel
const FILLET = 0.5;              // [E] corner of the recess, beside the lug
const SOFT = 0.25;               // [E] the crease's shading is blended this far each side; the shape itself is sharp
const BEND = 1.4;                // [R] the chamfer's lower edge and the flank's lower edge turn over this much each side

const TILE = 1 / BRUSH_TILE, TIP = D.lugTipY;
export const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const stations = (...lists) => [...new Set(lists.flat().map(v => +v.toFixed(6)))].sort((a, b) => a - b);
/** Where f changes sign between a and b. */
const root = (f, a, b) => { const s = f(a) > 0; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if ((f(m) > 0) === s) a = m; else b = m; } return (a + b) / 2; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/**
 * A surface from rows of points. `toward` says which way it faces, a vector or a function of the point; the normal is
 * measured on the grid, or given by `normal(p)`. `uv(p)` is in mm, [along the grain, across it].
 */
export function patch(rows, toward, { uv = (p) => [p[1], p[0]], normal = null } = {}) {
  const ni = rows.length, nj = rows[0].length, P = [], N = [], U = [], idx = [];
  const facing = typeof toward === 'function' ? toward : () => toward;
  const lim = (v, n) => clamp(v, 0, n - 1);
  const measured = (i, j) => {
    // where rows or columns run together there is nothing to measure: look a step further in, until there is
    for (let k = 0; k < Math.max(ni, nj); k++) for (const [a, b] of [[lim(i + (i > ni / 2 ? -k : k), ni), j], [i, lim(j + (j > nj / 2 ? -k : k), nj)]]) {
      const u = sub(rows[lim(a + 1, ni)][b], rows[lim(a - 1, ni)][b]), v = sub(rows[a][lim(b + 1, nj)], rows[a][lim(b - 1, nj)]), n = cross(u, v);
      if (Math.hypot(...n) > 1e-7 && Math.hypot(...n) > 0.02 * Math.hypot(...u) * Math.hypot(...v)) return n;
    }
    return facing(rows[i][j]);
  };
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const p = rows[i][j], f = facing(p);
    let n = unit(normal ? normal(p) : measured(i, j));
    if (dot(n, f) < 0) n = [-n[0], -n[1], -n[2]];
    if (!normal && p[1] < 1e-9) n = unit([n[0], 0, n[2]]);             // the other half is a mirror image: they meet square
    P.push(p); N.push(n); const t = uv(p); U.push(t[0] * TILE, t[1] * TILE);
  }
  const face = (a, b, c) => {
    const g = cross(sub(P[b], P[a]), sub(P[c], P[a]));
    if (Math.hypot(...g) < 1e-9) return;
    if (dot(g, N[a]) + dot(g, N[b]) + dot(g, N[c]) > 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const a = i * nj + j, b = a + nj;
    face(a, b, a + 1); face(b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}
/** Rows ruled straight from the line A to the line B, at the fractions ts. lift(p) moves a point onto a curved face. */
const between = (A, B, ts, lift = (p) => p) => A.map((a, i) => ts.map(t => lift(a.map((v, c) => mix(v, B[i][c], t)))));

/** The same surface mirrored left to right, top to bottom, or both. */
export function mirrored(g, sx, sy) {
  const o = g.clone();
  for (const name of ['position', 'normal']) { const a = o.attributes[name]; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); }
  if (sx * sy < 0) { const ix = Array.from(o.index.array); for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; o.setIndex(ix); }
  return o;
}

// ---------------------------------------------------------------- the shape as functions

/** The lug's end face: its y at (x, z). Straight from the top's edge down to the lug's lowest point. */
export const endY = (x, z) => mix(TIP, D.lugLowY, (tipTop(x) - z) / (tipTop(x) - D.lugLowZ));
const END_N = unit([0, D.lugTopZ - D.lugLowZ, D.lugLowY - TIP]);
/** The crease meets the edge of the brushed top here. */
export const xc = root((x) => topHalf(creaseY(x)) - x, 10, 18), yc = creaseY(xc);

const average = (f, y, w) => { let s = 0; for (let i = 0; i < 9; i++) s += f(y + w * (i - 4) / 4) * (i % 8 ? 1 : 0.5); return s / 8; };
const edgeZ = (y) => caseTopZ(topHalf(y), y);
/** Lower edge of the chamfer: it follows the top's edge 0.54 below, but bends over the corner softly. */
export const chamferZ = (y) => average(edgeZ, y, BEND * smooth(0, 3, TIP - y)) - D.chamferDrop;
/** Lower edge of the flank, its corner softened the same way. */
export const lowZ = (y) => average(flankLow, y, BEND * smooth(0, 3, D.lugLowY - y));
/** The flank ends here: where the chamfer's lower edge meets the lug's end face. */
export const yEnd = root((y) => endY(caseHalf(y), chamferZ(y)) - y, 21, TIP);
const fade = (y) => clamp((D.lugLowY - y) / (D.lugLowY - 13), 0, 1);
/** The polished bevel under the flank dwindles from y 13 to nothing at the lug's end. */
export const underX = (y) => caseHalf(y) - D.underIn * fade(y);
export const underZ = (y) => lowZ(y) - D.underH * fade(y);

/** The back plate's edge, so far as the case has to know it: two arcs through its half axes and its corner. */
const bow = (half, v) => { const c = D.backCorner, s = half - c, R = (c * c + s * s) / (2 * s); return half - R + Math.sqrt(R * R - v * v); };
const plateX = (y) => Math.min(bow(D.backX, y), underX(y) - 0.12);
const plateY = (x) => bow(D.backY, x);

/** Slope of the fall between the crease and the lug's end, as an upward normal. */
function fallNormal(x, y) {
  const z = (X, Y) => { const c = creaseY(X); return D.caseTop + (tipTop(X) - D.caseTop) * (Y - c) / (TIP - c); }, h = 0.01, v = Math.max(y, creaseY(x));
  return unit([-(z(x + h, v) - z(x - h, v)) / (2 * h), -(z(x, v + h) - z(x, v - h)) / (2 * h), 1]);
}
/** Normal of the brushed top: level inside the crease, the fall's outside it, blended over the crease itself. */
const topNormal = ([x, y]) => { const w = smooth(-SOFT, SOFT, y - creaseY(x)); if (w === 0) return [0, 0, 1]; const n = fallNormal(x, y); return unit([n[0] * w, n[1] * w, mix(1, n[2], w)]); };

/** The notch's upper edge from the middle of its floor out to the lug's end, then on to the lug's tip: [x, y]. */
export function notchEdge() {
  const n = notch(caseHalf(TIP)), y0 = TIP - n.depth, tip = topHalf(TIP);
  const line = roundPoly([[0, 0, 0], [0, y0, 0], [n.floor, y0, ROUND.floor], [n.mouth, TIP, ROUND.mouth], [tip, TIP, 0], [tip, 0, 0]], 0, 8).slice(1, -1);
  const out = [line[0]];
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.45); for (let j = 1; j <= k; j++) out.push([mix(a[0], b[0], j / k), mix(a[1], b[1], j / k)]); }
  return out;
}
/** The bevel's upper edge and its foot, point for point. The foot stops on the lug's end face, which makes the mitre. */
export function bevelLines() {
  const E = notchEdge(), top = [], foot = [];
  E.forEach((e, i) => {
    if (e[1] > TIP - 1e-6 && i && E[i - 1][1] > TIP - 1e-6) return;    // along the lug's end there is no bevel
    const a = E[Math.max(0, i - 1)], b = E[Math.min(E.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    const z = caseTopZ(e[0], e[1]), at = (t) => [e[0] + m[0] * BEVEL.wide * t, e[1] + m[1] * BEVEL.wide * t, z - BEVEL.drop * t];
    const out = (t) => { const p = at(t); return p[1] - endY(p[0], p[2]); };
    top.push([e[0], e[1], z]); foot.push(at(out(1) <= 0 ? 1 : out(1e-4) >= 0 ? 0 : root(out, 1e-4, 1)));
  });
  foot[0][0] = 0;
  return { top, foot };
}
/** A line of points read at x. */
const readAt = (line, x) => { let i = 0; while (i < line.length - 2 && line[i + 1][0] < x) i++; const a = line[i], b = line[i + 1]; return a.map((v, c) => mix(v, b[c], clamp((x - a[0]) / (b[0] - a[0] || 1), 0, 1))); };

// ---------------------------------------------------------------- one quarter of the case

/** Returns { brushed, polished }: lists of geometries for x > 0, y > 0. */
export function quarter() {
  const brushed = [], polished = [];
  // heights up the side, shared by every face that meets another along it, so that no cracks show
  const ys = stations(span(0, 9, 14), span(9, yc - 2, 14), span(yc - 2, yc + 2, 24), span(yc + 2, D.lugLowY, 12), span(D.lugLowY, yEnd, 6), [yc]);
  // 1. the brushed top: the level shoulder, then the fall from the crease out to the notch and the lug's end
  const rim = [...ys.filter(y => y <= yc + 1e-6).map(y => [topHalf(y), y, D.caseTop]), ...span(xc, 0, 40).slice(1).map(x => [x, creaseY(x), D.caseTop])];
  const inner = rim.map(([x, y]) => { const l = Math.hypot(x, y); return [x / l * TOP_IN, y / l * TOP_IN, D.caseTop]; });
  brushed.push(patch(between(inner, rim, [0, 0.4, 0.7, 0.8, 0.88, 0.94, 1]), [0, 0, 1], { normal: topNormal }));
  const E = notchEdge(), tip = topHalf(TIP);
  const crease = E.map(([x]) => { const X = x / tip * xc; return [X, creaseY(X), D.caseTop]; });
  brushed.push(patch(between(crease, E.map(([x, y]) => [x, y, 0]), [0, 0.03, 0.07, 0.12, 0.2, 0.35, 0.5, 0.65, 0.8, 1], ([x, y]) => [x, y, caseTopZ(x, Math.max(y, creaseY(x)))]), [0, 0.3, 1], { normal: topNormal }));

  // 2. the polished chamfer, mitred onto the lug's end face
  const last = [caseHalf(yEnd), yEnd, chamferZ(yEnd)], tipPoint = [tip, TIP, caseTopZ(tip, TIP)];
  const cy = [...ys, ...span(yEnd, TIP, 4).slice(1)];
  const upper = cy.map(y => [topHalf(y), y, edgeZ(y)]);
  const lower = cy.map(y => (y <= yEnd ? [caseHalf(y), y, chamferZ(y)] : last.map((v, c) => mix(v, tipPoint[c], (y - yEnd) / (TIP - yEnd)))));
  polished.push(patch(between(upper, lower, [0, 0.33, 0.67, 1]), (p) => [1, 0.2, 1]));

  // 3. the brushed flank, upright, cut off by the end face past the lug's lowest point
  const side = (p) => { const h = 0.01, s = (caseHalf(p[1] + h) - caseHalf(Math.max(0, p[1] - h))) / (p[1] < h ? p[1] + h : 2 * h); return unit([1, p[1] < 1e-9 ? 0 : -s, 0]); };
  const endZ = (y) => mix(D.lugLowZ, last[2], (y - D.lugLowY) / (yEnd - D.lugLowY));
  const flankFoot = ys.map(y => [caseHalf(y), y, y <= D.lugLowY ? lowZ(y) : endZ(y)]);
  let run = 0; const along = new Map(ys.map((y, i) => { if (i) run += Math.hypot(y - ys[i - 1], caseHalf(y) - caseHalf(ys[i - 1])); return [y, run]; }));
  brushed.push(patch(between(ys.map(y => [caseHalf(y), y, chamferZ(y)]), flankFoot, [0, 0.5, 1]), [1, 0, 0], { normal: side, uv: (p) => [along.get(p[1]) ?? p[1], p[2]] }));

  // 4. the polished bevel under it
  const by = ys.filter(y => y <= D.lugLowY + 1e-6);
  polished.push(patch(between(by.map(y => [caseHalf(y), y, lowZ(y)]), by.map(y => [underX(y), y, underZ(y)]), [0, 0.5, 1]), [1, 0, -0.7]));

  // 5. the underside: the floor behind the back plate, the lug beside it, and the recess between the lugs
  const yk = plateY(D.recessX - FILLET), xk = D.recessX - FILLET, down = [0, 0, -1];
  const plate = [...span(0, 1, 24).map(t => { const y = D.backCorner * t; return [plateX(y), y]; }), ...span(D.backCorner, xk, 8).slice(1).map(x => [Math.min(x, plateX(plateY(x))), plateY(x)]), ...span(xk, 0, 14).slice(1).map(x => [x, plateY(x)])];
  brushed.push(patch(between(plate.map(([x, y]) => { const l = Math.hypot(x, y); return [x / l * HOLE_R, y / l * HOLE_R, FLOOR_Z]; }), plate.map(([x, y]) => [x, y, FLOOR_Z]), [0, 1]), down, { normal: () => down }));
  // the wall in which the plate sits, where the lug stands lower than the floor (or the floor lower than the bevel)
  const wallOf = (line, top, foot, toward, opt) => brushed.push(patch(line.map(([x, y]) => [[x, y, top(x, y)], [x, y, foot(x, y)]]), toward, opt));
  const seat = plate.filter(p => p[0] >= xk - 1e-9);
  const dip = seat.filter(p => underZ(p[1]) < FLOOR_Z);
  wallOf(dip, () => FLOOR_Z, (x, y) => underZ(y), (p) => [-p[0], -p[1], 0]);
  wallOf(seat.filter(p => underZ(p[1]) > FLOOR_Z), (x, y) => underZ(y), () => FLOOR_Z, (p) => [p[0], p[1], 0]);
  // inner edge of the lug's flat underside: the plate's edge, then the recess's rounded corner and its side
  const seatX = (y) => { let i = 0; while (i < seat.length - 2 && seat[i + 1][1] < y) i++; const a = seat[i], b = seat[i + 1]; return mix(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1] || 1), 0, 1)); };
  const lugIn = (y) => (y <= yk ? seatX(y) : y < yk + FILLET ? xk + Math.sqrt(Math.max(0, FILLET ** 2 - (yk + FILLET - y) ** 2)) : D.recessX);
  const uy = stations(by, seat.map(p => p[1]), span(yk, yk + FILLET, 7), span(yk + FILLET, D.lugLowY, 6));
  const underN = (p) => { const h = 0.02, s = (underZ(Math.min(D.lugLowY, p[1] + h)) - underZ(p[1] - h)) / (Math.min(D.lugLowY, p[1] + h) - p[1] + h); return [0, s, -1]; };
  brushed.push(patch(between(uy.map(y => [lugIn(y), y, underZ(y)]), uy.map(y => [underX(y), y, underZ(y)]), [0, 0.5, 1]), down, { normal: underN }));

  // the recess: its ceiling under the case's top, a wall round it, and the edge of the top under the notch's bevel
  const ceiling = (x, y) => caseTopZ(x, y) - D.skin;
  const yWall = root((y) => endY(D.recessX, ceiling(D.recessX, y)) - y, 20, TIP);
  const { top, foot } = bevelLines();
  const lip = [0, ...foot.map(p => p[0]).filter(x => x > 0.05 && x < xk - 0.02), ...span(0, Math.PI / 2, 7).map(a => xk + FILLET * Math.sin(a))].sort((a, b) => a - b).map(x => {
    const f = readAt(foot, x), y = Math.min(f[1], root((v) => endY(x, ceiling(x, v)) - v, 20, TIP + 0.5));
    return { f, c: [x, y, ceiling(x, y)] };
  });
  const recessIn = (x) => (x <= xk ? plateY(x) : yk + FILLET - Math.sqrt(Math.max(0, FILLET ** 2 - (x - xk) ** 2)));
  const roof = lip.map(({ c: [x, y] }) => { const a = recessIn(x), c = Math.max(a + 0.01, creaseY(x)); return [0, 0.5, 0.8, 1, 1.05, 1.12, 1.25, 1.5, 1.75, 2].map(t => { const v = t < 1 ? mix(a, c, t) : mix(c, y, t - 1); return [x, v, ceiling(x, v)]; }); });
  brushed.push(patch(roof, [0, -0.5, -1], { normal: (p) => topNormal(p).map(v => -v) }));
  brushed.push(patch(lip.map(({ f, c }) => [f, c]), [0, 1, 0], { uv: (p) => [p[0], p[2]] }));
  const toRecess = (p) => (p[0] < xk + 1e-6 ? [-p[0] * 0.1, 1, 0] : [-1, 0.6, 0]);
  wallOf([...span(0, xk, 14).map(x => [x, plateY(x)])], ceiling, () => FLOOR_Z, toRecess, { uv: (p) => [p[0], p[2]] });
  const corner = span(0, Math.PI / 2, 7).map(a => [xk + FILLET * Math.sin(a), yk + FILLET - FILLET * Math.cos(a)]);
  wallOf(corner, ceiling, (x, y) => Math.min(FLOOR_Z, underZ(y)), toRecess, { normal: (p) => [xk - p[0], yk + FILLET - p[1], 0], uv: (p) => [p[0] + p[1], p[2]] });
  const endLow = (y) => { const z = root((v) => endY(D.recessX, v) - y, D.lugLowZ, D.lugTopZ + 0.4); return z; };
  wallOf(stations(span(yk + FILLET, D.lugLowY, 6), span(D.lugLowY, yWall, 6)).map(y => [D.recessX, y]), ceiling, (x, y) => (y <= D.lugLowY ? underZ(y) : endLow(y)), [-1, 0, 0], { normal: () => [-1, 0, 0] });

  // 6. the notch's polished bevel, and the lug's slanted end face up to it, to the top's end and to the chamfer
  polished.push(patch(between(top, foot, [0, 0.5, 1]), (p) => [-0.5 * Math.sign(p[0]), 1, 0.4]));
  const mouth = foot[foot.length - 1][0];
  const crown = [readAt(foot, D.recessX), ...foot.filter(p => p[0] > D.recessX + 0.01), ...span(mouth, tip, 8).slice(1).map(x => [x, TIP, caseTopZ(x, TIP)]), ...span(0, 1, 4).slice(1).map(t => tipPoint.map((v, c) => mix(v, last[c], t)))];
  const base = crown.map((p, i) => [mix(D.recessX, caseHalf(D.lugLowY), i / (crown.length - 1)), D.lugLowY, D.lugLowZ]);
  brushed.push(patch(between(base, crown, [0, 0.33, 0.67, 1]), END_N, { normal: () => END_N, uv: (p) => [p[0], p[2] * 1.4] }));
  // the plain round wall the movement stands in
  brushed.push(patch(span(0, Math.PI / 2, 40).map(a => [FLOOR_Z, 2].map(z => [HOLE_R * Math.cos(a), HOLE_R * Math.sin(a), z])), (p) => [-p[0], -p[1], 0], { normal: (p) => [-p[0], -p[1], 0], uv: (p) => [HOLE_R * Math.atan2(p[1], p[0]), p[2]] }));
  return { brushed, polished };
}
