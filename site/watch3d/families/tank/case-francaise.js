// The Tank Française's case, curved from 12 to 6: two brancards whose brushed front falls in a gentle arc to a polished panel in the flank,
// the recess of the crown cut into the +X one, the bars above and under the dial, the frame down to the dial; and the crystal, curved with it.
// Axes: size.js. [M] maker, [R] read off a picture, [E] estimate. Built for the +X, +Y quarter and mirrored: skin() winds the faces.
// The Américaine's case (case-americaine.js) uses the parts of the body and the crystal from here.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE as TILE } from '../../kit/geo.js';
import { lifted } from './finish.js';
import { curve } from './size.js';
import { skin, lowShadow, grainMap, lerp, steps, unit, GRAIN, SHADE, INDEX } from './case.js';

const { PI, sin, cos, sqrt, hypot, min, max, abs } = Math;
const smooth = (t) => { const x = min(1, max(0, t)); return x * x * (3 - 2 * x); };

// NOT IN DIMS, all in mm:
const LINE = { brushed: 0.07, polished: 0.1 };    // [R] WSTA0105-3, WGTA0344-4: the thin polished round about the panel; on the gold one the front runs over into it
const EASE = { brushed: 0.06, polished: 0.1 };    // [E] the round of the inner edges
const TAIL = 0.4;              // [E] WSTA0067-8, WSTA0105-4: the brushed end runs this far past the panel's lower corner
const FLOOR = 0.1;             // [R] fronts: the recess is this much deeper than the crown's back (D.crownX0)
const BOW = 0.12;              // [E] how far the panel's normal turns over its length, so that its light changes
const LOW = 0.06;              // [E] the bars lie this much under the brancards
const SHADED = 0.45;           // [E] how much light reaches the floor of the crown's recess
const GAP = 0.04;              // the hairline between a bar's end and the brancard
const RIM = 0.08;              // [R] WSTA0105-3: the metal seen outside the crystal
const LEDGE = 0.22;            // [R] WSTA0105-3: the smooth slope between the grained ledge and the dial, as seen from the front

/** The brancard's two outlines seen from the side, for y > 0: P the panel's in the flank, S the silhouette, which is its inner edge.
 *  Between them the skin lies on an arc, level at the inner edge [R]: the notch at the crown and the bow of the ends both fit it. */
function sides(D, finish) {
  const front = curve(D.front), top = curve(D.panelTop), bottom = curve(D.panelBottom), k = D.endY / 16;
  const y1 = D.panelY - 0.75 * k, reach = D.endY - D.panelY, corner = D.panelBottom.at(-1), floorX = D.crownX0 - FLOOR, line = LINE[finish], ease = EASE[finish], rimX = D.outerX - line, x0 = D.innerX + ease;
  const shift = (y) => reach * smooth((y / y1 - 0.45) / 0.55);
  const ys = [...steps(4, (t) => D.notchIn * t), ...steps(4, (t) => lerp(D.notchIn, D.notchOut, t)).slice(1), ...steps(30, (t) => lerp(D.notchOut, y1, 1 - (1 - t) ** 1.5)).slice(1)];
  const tail = [corner[0] + TAIL * k, corner[1] - 0.03];
  /** Over the tip to the corner C: a round of the length r that reaches just as far out as T, then straight. */
  const over = (A, tip, C, r) => {
    const l = hypot(C[0] - tip[0], C[1] - tip[1]), B = [0, 1].map((i) => tip[i] + (C[i] - tip[i]) * r / l), T = [...tip];
    for (let i = 0; i < 40; i++) { const d = 2 * T[0] - A[0] - B[0], t = min(1, max(0, (T[0] - A[0]) / d)); T[0] += tip[0] - ((1 - t) ** 2 * A[0] + 2 * t * (1 - t) * T[0] + t * t * B[0]); }
    return [...steps(9, (t) => [0, 1].map((i) => (1 - t) ** 2 * A[i] + 2 * t * (1 - t) * T[i] + t * t * B[i])).slice(1), ...steps(8, (t) => [0, 1].map((i) => lerp(B[i], C[i], t))).slice(1)];
  };
  const P = [...ys.map((y) => [y, top(y)]), ...over([y1, top(y1)], [D.panelY, top(D.panelY)], corner, 1.1 * k)];
  const S = [...ys.map((y) => [y + shift(y), front(y + shift(y))]), ...over([y1 + reach, front(y1 + reach)], [D.endY, front(D.endY)], tail, 1.1 * k)];
  // the underside, from the middle out to the corner
  const under = (y) => { const w = smooth((y / corner[0] - 0.6) / 0.4); return [[y, bottom(y)], [y + w * TAIL * k, bottom(y) - 0.03 * w]]; };
  const u = (x) => (x - x0) / (rimX - x0), at = (p, s, x) => [0, 1].map((i) => s[i] + (p[i] - s[i]) * u(x) ** 2);
  return { D, P, S, front, top, bottom, under, corner, tail, floorX, rimX, x0, line, ease, soft: finish === 'polished', at, u, cut: 8, skinZ: (y, x) => lerp(front(y), top(y), u(x) ** 2) };
}

/** Which way is out at each point of an open line that runs from the middle over the tip: [y, z] pairs. */
const outward = (L, first) => L.map((_, i) => { const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], n = unit([-(b[1] - a[1]), b[0] - a[0]]); return !i && first ? first : n; });

/** The recess of the crown in the +X flank: a round hole that is open to the rear, and to the front by a notch with slanted sides. */
function recess(q) {
  const { D, bottom, floorX, rimX } = q, R = D.recessR; let yr = R; for (let i = 0; i < 20; i++) yr = sqrt(R * R - (D.crownZ - bottom(yr)) ** 2);
  const rear = PI - Math.asin(yr / R), half = (x) => lerp(D.notchIn, D.notchOut, (x - floorX) / (rimX - floorX));
  /** Its outline at one depth, from the skin of the front to the rear edge. */
  const line = (x, n = 5, m = 18) => {
    const y = half(x), a0 = Math.asin(y / R), z0 = q.skinZ(y, x), z1 = D.crownZ + R * cos(a0);
    return { notch: steps(n, (t) => [y, lerp(z0, z1, t)]), round: steps(m, (t) => { const a = lerp(a0, rear, t); return [R * sin(a), D.crownZ + R * cos(a)]; }), a0 };
  };
  return { yr, rear, half, line };
}

/** One half (k 1: towards 12) of a brancard; cut: the recess, or nothing on the 9 side. */
function buildHalf(q, k, cut, bright, brushed, floor) {
  const { D, P, S, under, corner, floorX, rimX, x0, line, ease } = q, m = ([y, z]) => [k * y, z];
  // --- the front: its normal from the two ways along it. The strip beside the crown is a net of its own, so that the notch leaves the rest alone
  const step = (L, j) => {
    if (!j) return [1, 0]; const a = L[j - 1], b = L[j], c = L[min(L.length - 1, j + 1)], h = hypot(b[0] - a[0], b[1] - a[1]), g = hypot(c[0] - b[0], c[1] - b[1]);
    return g < 1e-9 ? [b[0] - a[0], b[1] - a[1]] : [0, 1].map((i) => (b[i] - a[i]) / h * g + (c[i] - b[i]) / g * h);
  };
  const X1 = [0, 0.16, 0.32, 0.48, 0.63, 0.77, 0.89, 1].map((t) => lerp(x0, floorX, t)), X2 = [0, 1 / 3, 2 / 3, 1], xs = [...X1, ...X2.slice(1).map((t) => lerp(floorX, rimX, t))], along = [0];
  for (let j = 1; j < S.length; j++) along.push(along[j - 1] + hypot(S[j][0] - S[j - 1][0], S[j][1] - S[j - 1][1]));
  const spot = (j, x) => {
    const p = P[j], s = S[j], a = step(P, j), b = step(S, j), u = q.u(x), [y, z] = q.at(p, s, x), ty = lerp(b[0], a[0], u * u), tz = lerp(b[1], a[1], u * u), f = 2 * u / (rimX - x0), wy = (p[0] - s[0]) * f, wz = (p[1] - s[1]) * f;
    return { p: [x, k * y, z], n: unit([-(ty * wz - tz * wy), -k * tz, ty]), u: [along[j] / TILE, 1.08 * (x - x0) / TILE] };   // along x across; the grain keeps to its own line from 12 to 6
  };
  brushed.grid(P.map((_, j) => X1.map((x) => spot(j, x))));
  const edgeX = (j) => (cut && j < q.cut ? lerp(floorX, rimX, (P[j][0] - D.notchIn) / (D.notchOut - D.notchIn)) : rimX), from = cut ? q.cut / 2 : 0;
  brushed.grid(P.slice(from).map((_, i) => X2.map((t) => spot(from + i, lerp(floorX, edgeX(from + i), t)))));
  // --- the inner edge
  const so = outward(S, [0, 1]);
  brushed.grid(S.map((s, j) => steps(3, (t) => { const c = cos(t * PI / 2), d = sin(t * PI / 2), [y, z] = [0, 1].map((i) => s[i] - so[j][i] * ease * (1 - c) * (j < S.length - 1)); return { p: [x0 - ease * d, k * y, z], n: unit([-d, k * so[j][0] * c, so[j][1] * c]), u: [y / TILE, z / TILE] }; })));
  // --- the underside
  const yr = cut ? cut.yr : 0, cols = [...(cut ? steps(5, (t) => [yr * t, floorX]) : []), ...steps(16, (t) => [lerp(yr, corner[0], t), rimX])], slope = (y) => (q.bottom(y + 0.01) - q.bottom(max(0, y - 0.01))) / (y < 0.01 ? 0.01 + y : 0.02);
  brushed.grid(cols.map(([y, xe]) => { const [p, s] = under(y), n = unit([0, k * slope(y), -1]); return [D.innerX, ...xs.map((x) => min(x, xe))].map((x) => { const w = max(0, q.u(x)) ** 2; return { p: [x, k * lerp(s[0], p[0], w), lerp(s[1], p[1], w)], n, u: [y / TILE, x / TILE] }; }); }), (i) => cut && i === 5);

  // --- the panel and the polished line round it
  const low = steps(12, (t) => lerp(corner[0], yr, t)).slice(1).map((y) => under(y)[0]);
  let edge = [...P.slice(cut ? q.cut : 0), ...low];
  if (cut) { const l = cut.line(rimX); edge = [...edge, ...[...l.round].reverse().slice(1), ...[...l.notch].reverse().slice(1, -1)]; }
  const n = edge.length, wrap = (j) => edge[(j + n) % n];
  const inn = edge.map((p, j) => {
    // on the 9 side the panel runs on past the middle: no line there
    if (!cut && (j === 0 || j === n - 1)) return [0, j ? -1 : 1];
    const a = wrap(j - 1), b = wrap(j + 1), e = unit([-(p[1] - a[1]), p[0] - a[0]]), f = unit([-(b[1] - p[1]), b[0] - p[0]]), l = 1 + e[0] * f[0] + e[1] * f[1]; return [(e[0] + f[0]) / max(l, 0.5), (e[1] + f[1]) / max(l, 0.5)];
  });
  // where the round starts: 0 straight up, else at the front's own slant there, so that no crease is left between them
  const lean = edge.map((p, j) => { const i = j + (cut ? q.cut : 0); if (!q.soft || i >= P.length) return 0; const o = unit(inn[j]), f = 2 / (rimX - x0); return Math.atan(max(0, -((P[i][0] - S[i][0]) * o[0] + (P[i][1] - S[i][1]) * o[1]) * f)); });
  const inset = lean.map((a) => line * cos(a) / (1 - sin(a)));
  const loop = cut ? [...edge.keys(), 0] : [...edge.keys()];
  bright.grid(loop.map((j) => steps(q.soft ? 6 : 3, (t) => { const a = lerp(lean[j], PI / 2, t), e = line / (1 - sin(lean[j])), [y, z] = [0, 1].map((i) => edge[j][i] - inn[j][i] * e * (cos(lean[j]) - cos(a))), o = unit(inn[j]); return { p: [rimX + e * (sin(a) - sin(lean[j])), k * y, z], n: [sin(a), k * o[0] * cos(a), o[1] * cos(a)] }; })));
  const mid = (q.top(0) + q.bottom(0)) / 2;
  bright.flat(edge.map((p, j) => m([p[0] - inn[j][0] * inset[j], p[1] - inn[j][1] * inset[j]])), ([y, z]) => [D.outerX, y, z], ([y, z]) => [1, BOW * y / D.panelY, BOW * (z - mid) / 2]);
  if (!cut) return;

  // --- the recess: its walls and half its floor
  const depth = steps(4, (t) => lerp(rimX, floorX, t)).map((x) => ({ x, ...cut.line(x) })), out = unit([D.notchOut - D.notchIn, -(rimX - floorX)]);
  bright.grid(depth.map((l) => l.notch.map(([y, z]) => ({ p: [l.x, k * y, z], n: [out[0], k * out[1], 0] }))));
  bright.grid(depth.map((l) => l.round.map(([y, z]) => ({ p: [l.x, k * y, z], n: [0, -k * y / D.recessR, (D.crownZ - z) / D.recessR] }))));
  const l = depth.at(-1);
  floor.flat([...steps(4, (t) => [D.notchIn * t, q.skinZ(D.notchIn * t, floorX)]), ...l.notch.slice(1), ...l.round.slice(1), ...steps(5, (t) => [yr * (1 - t), q.bottom(yr * (1 - t))]).slice(1)].map(m), ([y, z]) => [floorX, y, z], [1, 0, 0], ([y, z]) => [y / TILE, z / TILE]);
}

/** The inner face of a brancard, both halves in one. */
function buildInner(q, brushed) {
  const so = outward(q.S, [0, 1]), half = [...q.S.slice(0, -1).map((s, j) => [s[0] - so[j][0] * q.ease, s[1] - so[j][1] * q.ease]), ...steps(12, (t) => q.under(q.corner[0] * (1 - t))[1])];
  brushed.flat([...half, ...half.slice(1, -1).reverse().map(([y, z]) => [-y, z])], ([y, z]) => [q.D.innerX, y, z], [-1, 0, 0], ([y, z]) => [y / TILE, z / TILE]);
}

/** The bar between frame and band (k 1: at 12) with the case's wall under it: brushed over the short way, or polished and fuller. */
export function buildBar({ D, front }, s, k, { full = D.barFinish === 'polished' ? 0.16 : 0.03, low = LOW, foot = D.backEdgeZ + 0.25, solid = false } = {}) {
  const y0 = D.bezelY + 0.03, y1 = D.bodyY, e0 = 0.07, e1 = 0.12, xe = D.innerX - GAP;
  const top = (y) => { const t = (y - y0) / (y1 - y0); return front(y) - low - full * (2 * t - 1) ** 2; }, line = [[y0, solid ? foot : top(y0) - 1]], yb = solid ? y0 - 0.1 : D.backY - 0.6;
  for (const t of steps(4, (t) => t * PI / 2)) line.push([y0 + e0 * (1 - cos(t)), top(y0 + e0) - e0 * (1 - sin(t))]);
  for (const y of steps(14, (t) => lerp(y0 + e0, y1 - e1, t)).slice(1)) line.push([y, top(y)]);
  for (const t of steps(5, (t) => t * PI / 2).slice(1)) line.push([y1 - e1 * (1 - sin(t)), top(y1 - e1) - e1 * (1 - cos(t))]);
  line.push([y1, foot + 0.08], [y1 - 0.08, foot]);
  const n = outward(line); n[0] = [-1, 0]; n[n.length - 1] = unit([1, -1]);
  let u = 0; s.grid(line.map((p, i) => { if (i) u += hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]); return [-xe, xe].map((x) => ({ p: [x, k * p[0], p[1]], n: [0, k * n[i][0], n[i][1]], u: [u / TILE, x / TILE] })); }));
  s.quad([-xe, k * (y1 - 0.08), foot], [xe, k * (y1 - 0.08), foot], [xe, k * yb, foot], [-xe, k * yb, foot], [0, 0, -1]);
  for (const g of [-1, 1]) s.flat([...line, [y0, foot]].map(([y, z]) => [k * y, z]), ([y, z]) => [g * xe, y, z], [g, 0, 0]);
}

/** Stations round a rectangle with rounded corners, close enough along 12 to 6 for a curved case. */
function stations() {
  const at = [], N = 14;
  for (let c = 0; c < 4; c++) {
    const [sx, sy] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][c]; for (const t of steps(8, (t) => t)) { const a = (c + t) * PI / 2; at.push([sx, sy, cos(a), sin(a), 1]); }
    if (c % 2) for (const t of steps(N, (t) => t).slice(1, -1)) at.push([sx, sy * (1 - 2 * t), c === 1 ? -1 : 1, 0, 0]);
  }
  at.push(at[0]);
  return (hx, hy, r) => at.map(([sx, sy, c, s, round]) => (round ? [sx * (hx - r) + r * c, sy * (hy - r) + r * s, c, s] : [sx * hx, sy * (hy - r), c, s]));
}
const ROUND = stations();
/** A skin through such rectangles whose height goes with y: levels [{ hx, hy, r, z: (y) => , b }], b the normal's angle from outward (0) over up (90) to inward (180). */
export function wrap(s, levels, tile = TILE) {
  let v = 0;
  s.grid(levels.map((l, i) => {
    const b = l.b * PI / 180; if (i) v += hypot(l.hx - levels[i - 1].hx, l.z(0) - levels[i - 1].z(0));
    let u = 0, was; return ROUND(l.hx, l.hy, l.r).map(([x, y, c, e]) => {
      if (was) u += hypot(x - was[0], y - was[1]); was = [x, y]; const up = sin(b), lean = (l.z(y + 0.05) - l.z(y - 0.05)) / 0.1;
      return { p: [x, y, l.z(y)], n: unit([c * cos(b), e * cos(b) - max(0, up) * lean, up]), u: abs(b - PI / 2) < 0.6 ? [x / tile, y / tile] : [u / tile, v / tile] };
    });
  }));
}

/** What frame and crystal share: the crystal stands in a thin rim, on a ledge that is put where it seems to lie through the sapphire. */
export function seat(D) {
  const front = D.frameUnder ? ((f) => (y) => f(y) - D.frameUnder)(curve(D.front)) : curve(D.front), glass = curve(D.glass), box = (d, r) => ({ hx: D.bezelX - d, hy: D.bezelY - d, r }), corner = max(0.22, D.bezelR);
  const bed = D.dialUnder ? (y) => glass(y) - D.dialUnder : () => D.dialTop;
  return { front, glass, bed, box, corner, open: (d) => ({ hx: D.openX + d, hy: D.openY + d, r: D.openR + d }), ledge: (y) => glass(y) - D.glassT / INDEX - 0.02 };
}

export function buildFrame(D, s) {
  const { front, bed, box, corner, open, ledge } = seat(D), e = 0.03, at = (d) => (y) => front(y) + d, L = [{ ...box(0, 0.15), z: at(-1), b: 0 }];
  for (const t of steps(3, (t) => t)) L.push({ ...box(e * (1 - cos(t * PI / 2)), 0.15), z: at(-0.02 - e * (1 - sin(t * PI / 2))), b: 90 * t });
  L.push({ ...box(RIM - 0.02, corner), z: at(-0.02), b: 90 }, { ...box(RIM, corner), z: at(-0.04), b: 150 }, { ...box(RIM, corner), z: ledge, b: 180 });
  wrap(s, L, GRAIN);
  const low = (d) => (y) => ledge(y) - d;
  wrap(s, [{ ...box(RIM, corner), z: ledge, b: 96 }, { ...open(LEDGE), z: low(0.05), b: 96 }], GRAIN);
  wrap(s, [{ ...open(LEDGE), z: low(0.05), b: 118 }, ...[1, 2, 3].map((i) => ({ ...open(LEDGE - 0.05 * i), z: low(0.05 + 0.035 * i * i), b: 118 + 17 * i })), { ...open(0.02), z: (y) => bed(y) + 0.06, b: 172 }, { ...open(0), z: bed, b: 176 }, { ...open(0), z: (y) => bed(y) - 0.25, b: 180 }], GRAIN);
}

/** A sheet over a rounded rectangle whose height goes with y, facing the front (n 1) or the back (-1). */
export function sheet(s, { hx, hy, r }, z, n) {
  const half = (y) => { const d = max(0, abs(y) - hy + r); return hx - r + sqrt(max(0, r * r - d * d)); };
  s.grid(steps(40, (t) => -hy * cos(PI * t)).map((y) => { const lean = (z(y + 0.05) - z(y - 0.05)) / 0.1, m = unit([0, -lean * n, n]); return [-1, 0, 1].map((x) => ({ p: [x * half(y), y, z(y)], n: m })); }));
}

/** The dark inside: a tub under the dial, seen only through the hairlines. */
export function buildInside(D, s, under = () => 0.25) {
  const { front, bed } = seat(D), hx = D.innerX + 0.1, hy = D.bodyY - 0.3, floor = (y) => bed(y) - D.dialT - 0.05, o = { hx, hy, r: 0.05 }, i = { hx: D.openX + 0.35, hy: D.openY + 0.35, r: D.openR + 0.35 };
  const top = D.dialUnder ? (y) => bed(y) + 0.3 : () => min(front(hy) - 0.5, D.dialTop + 0.3);
  wrap(s, [{ ...o, z: under, b: 0 }, { ...o, z: top, b: 0 }]); wrap(s, [{ ...o, z: top, b: 90 }, { ...i, z: top, b: 90 }]); wrap(s, [{ ...i, z: top, b: 180 }, { ...i, z: floor, b: 180 }]);
  sheet(s, i, floor, 1); sheet(s, o, under, -1);
}

/** The frame's metal: fine soft grain. */
export function grainOf(M, F, k = 0.6) {
  const m = lifted(F.soft.clone(), 0.2, 0.18); m.envMap = F.brushed.envMap; m.roughness = 0.5; m.normalMap = grainMap(); m.normalMap.anisotropy = M.maxAniso || 1; m.normalScale = new THREE.Vector2(k, k);
  return m;
}

/** The polish of a bent front: it mirrors every lamp in small, so it is a little softer than the straight Tank's, as in the maker's pictures. */
export function softened(F, roughness = 0.17) { const m = lifted(F.polished.clone(), 0.24); m.roughness = roughness; return m; }

/** The same metal in the shade of the crown. */
function shaded(m) { const k = m.clone(); k.onBeforeCompile = m.onBeforeCompile; k.customProgramCacheKey = m.customProgramCacheKey; k.color.multiplyScalar(SHADED); return k; }

/** The crystal, bent from 12 to 6. In an open case (D.window) it lies inside the frame, else it covers it. */
export function crystalOf(M, D) {
  const { front, glass, box, corner, open } = seat(D), group = new THREE.Group(), edge = skin(), pane = skin(), under = skin(), seal = skin(), c = D.window ? 0.03 : 0.08, G = RIM + 0.02; group.name = 'crystal';
  const inn = (d) => (D.window ? open(-0.01 - d) : box(G + d, max(0.05, corner - d)));
  wrap(edge, [{ ...inn(0), z: D.window ? (y) => glass(y) - 0.4 : (y) => front(y) - 0.06, b: 0 }, { ...inn(0), z: (y) => glass(y) - c, b: 0 }, ...[1, 2, 3, 4].map((k) => ({ ...inn(c * (1 - cos(k / 4 * PI / 2))), z: (y) => glass(y) - c + c * sin(k / 4 * PI / 2), b: 90 * k / 4 }))]);
  sheet(pane, inn(c), glass, 1); sheet(under, D.window ? inn(0.02) : open(0), (y) => glass(y) - D.glassT, -1);
  if (!D.window) wrap(seal, [{ ...box(RIM - 0.01, corner), z: (y) => front(y) - 0.07, b: 90 }, { ...inn(0.02), z: (y) => front(y) - 0.07, b: 90 }]);
  const face = M.crystal.clone(), inner = M.crystalInner.clone(), rim = M.crystal.clone();
  face.specularIntensity = 0.035; inner.specularIntensity = 0.008; rim.specularIntensity = 0.18;   // as on the Must
  for (const [name, s, m, order] of [...(D.window ? [] : [['gasket', seal, M.gasket, 0]]), ['crystal edge', edge, rim, 18], ['crystal underside', under, inner, 19], ['crystal', pane, face, 20]]) {
    const o = new THREE.Mesh(s.geo(), m); o.name = name; o.renderOrder = order; group.add(o);
  }
  return { group };
}

/** Puts the pieces of a case together: [name, faces, metal]; no shadow falls from higher than `top` over the dial. */
export function assemble(group, pieces, shadow, end) {
  for (const [name, s, m] of pieces) { const o = new THREE.Mesh(s.geo(), m); o.name = name; o.castShadow = o.receiveShadow = true; o.customDepthMaterial = shadow; group.add(o); }
  group.children[0].userData.caseEnd = end;      // for the wrist and hand views (kit/wrist.js): the band bends from here on
  return { group, dispose() { shadow.dispose(); } };
}

export default (size) => ({
  buildCase({ M, metal, model }) {
    const D = size.of(model), F = metal(model), group = new THREE.Group(), bright = skin(), brushed = skin(), grained = skin(), dark = skin(), floor = skin(), polished = model.metal !== 'steel', q = sides(D, polished ? 'polished' : 'brushed'), cut = recess(q); group.name = 'case';   // [R] WGTA0344-4: the gold one's brancards are polished all over
    for (const side of [1, -1]) {
      bright.side = brushed.side = side;
      for (const k of [1, -1]) buildHalf(q, k, side > 0 && cut, bright, brushed, floor);
      buildInner(q, brushed);
    }
    bright.side = brushed.side = 1;
    for (const k of [1, -1]) buildBar(q, D.barFinish === 'polished' ? bright : brushed, k);
    buildFrame(D, grained); buildInside(D, dark);
    const front = polished ? softened(F, 0.32) : F.brushed;     // [R] WGTA0344-4: its light is nearly even from edge to edge
    return assemble(group, [['brancards', brushed, front], ['crown recess', floor, shaded(front)], ['flank panels', bright, F.polished], ['frame', grained, grainOf(M, F)], ['case inside', dark, F.dark]], lowShadow(D.dialTop + SHADE), D.endY);
  },
  buildCrystal: ({ M, model }) => crystalOf(M, size.of(model)),
});
