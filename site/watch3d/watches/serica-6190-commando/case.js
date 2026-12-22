// The 6190's mid-case, its four lyre lugs and the crown. Everything is drawn from curves read off the maker's pictures:
//   flank     upright, brushed along the height, one sweep from lug tip to lug tip
//   facet     the polished ribbon above it: 0.5 wide at 3 o'clock, as wide as the whole lug at its tip
//   lug top   brushed along the lug, sloping up from the facet to the lug's inner edge
//   end       the lug's slanting cut, a rounded polished nose; the underside is polished too
//   ring      the case is round (r stepR) between the lugs and shows as a brushed step round the bezel
// Faces stop short of the edge they share and a narrow rounded strip joins them, which catches the light.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, curve, flankX, flankTopZ, lugUnderZ } from './dims.js';

const SOFT = 0.06;                 // softened edges
const INNER = D.lugGap / 2;        // the lugs' inner faces
// Where the lug's end begins on the flank. The four corners in the front picture lie at y 21.9, 22.0, 22.9 and 22.9 (the
// camera stands low), so 22.4 in the middle, and the side picture says 22.4 too.
const END = {
  top: [22.0, 22.75],              // [R] y where the facet stops: at the flank, at the lug's inner corner
  under: [21.5, 22.75],            // [R] y where the underside stops, the same two places
  // [R] the nose between them in the side picture, [y, z]: control points of a curve, at the flank and at the inner corner
  c1: [[22.58, -0.8], [23.45, 0.1]], c2: [[22.6, -2.05], [23.6, -1.4]],
};
const TEETH = D.crownTeeth;

const { hypot, max, min, sin, cos, sqrt, abs } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The same curve, even about y = 0, without the small steps of its reading: a polished face shows every one of them. */
function smoothed(f, { sigma = 0.9, last = 23.2, step = 0.1 } = {}) {
  const run = (f(last) - f(last - 0.3)) / 0.3, raw = (y) => { const a = abs(y);
    return a <= last ? f(a) : f(last) + run * (a - last); };
  const reach = Math.ceil(3 * sigma / step), weights = [], table = [];
  let sum = 0;
  for (let k = -reach; k <= reach; k++) { const w = Math.exp(-0.5 * (k * step / sigma) ** 2); weights.push(w); sum += w; }
  for (let i = -1; i * step <= last + 1; i++) table.push(weights.reduce((s, w, k) => s + w * raw((i + k - reach) * step),
    0) / sum);
  return (y) => {
    const t = abs(y) / step, i = Math.floor(t), u = t - i,
      [a, b, c, d] = [0, 1, 2, 3].map(k => table[min(table.length - 1, i + k)]);
    const m = (c - a) / 2, n = (d - b) / 2, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * c + (u3 - u2) * n;
  };
}

const flank = smoothed(flankX), flankTop = smoothed(flankTopZ);
// [R] the facet's plan width at |y|, the mean of the upper left and lower right lugs in the front picture; at the tip it
// takes the whole lug
const facetW = smoothed(curve([[0, D.facet], [8, 0.46], [10, 0.44], [11, 0.55], [12, 0.72], [13, 0.92], [14, 1.12],
  [16, 1.43], [18, 1.61],
  [20, 1.79], [21, 1.96], [22, 2.23], [22.75, flank(22.75) - INNER], [23.2, 2.7]]));
// [R] height of the facet's upper edge in the side picture
const facetTop = smoothed(curve([[0, D.caseTop], [10, D.caseTop], [11.5, 4.31], [13, 4.21], [14.5, 4.07], [16, 3.85],
  [17, 3.6], [18, 3.3], [19, 2.94],
  [20, 2.5], [21, 1.97], [22, 1.35], [22.75, 0.8], [23.2, 0.42]]), { sigma: 0.7 });
// [R] how steeply the lug's top climbs from the facet to its inner edge: the light strip over the facet in the side picture
const topSlope = smoothed(curve([[0, 0], [10, 0], [14, 0.06], [16, 0.12], [17, 0.18], [18, 0.25], [19, 0.3], [20, 0.33],
  [23.2, 0.36]]));
// [R] the underside along the flank, and along the lug's inner face, where it turns up sooner
const underOut = smoothed(curve([...[0, 9, 12, 13.5, 15, 16, 16.9, 17.8, 18.7, 19.6, 20.5].map(y => [y, lugUnderZ(y)]),
  [21, -2.5], [21.5, -2.62], [23.2, -2.72]]), { sigma: 0.6 });
const underIn = smoothed(curve([...[0, 9, 12, 13.5, 15, 16, 16.9, 17.8, 18.7, 19.6].map(y => [y, lugUnderZ(y)]), [20.5, -2.2],
  [21.2, -2.4], [21.8, -2.47], [22.75, -2.24], [23.2, -2.05]]), { sigma: 0.6 });

const facetX = (y) => flank(y) - facetW(y);                                            // the facet's inner edge in plan
const topZ = (x, y) => facetTop(y) + topSlope(y) * (facetX(y) - x);                    // the lug's brushed top
// Broad polished faces are crowned a hair across, so that some part of their width finds a light in a dark room. How far
// their normals lean is set apart from the shape (`lean` times the crown), or the crown would show in the outline.
// TILT turns the facet's normals a few degrees more towards the front.
const LEAN = { facet: 2, end: 0.4, under: 2 }, TILT = 0.12;
/** The facet: u from the flank to its inner edge. */
const facetAt = (u, y, lean = 1) => {
  const w = facetW(y), h = facetTop(y) - flankTop(y), l = hypot(w, h), c = lean * 0.03 * w * 4 * u * (1 - u);
  return [flank(y) - w * u + c * h / l, y, flankTop(y) + h * u + c * w / l + (lean > 1 ? TILT * w * (1 - u) : 0)];
};
/** The underside of case and lug. */
const underZ = (x, y, lean = 1) => {
  const a = (flank(y) - x) / (flank(y) - INNER);
  return lerp(underOut(y), underIn(y), a) - lean * 0.07 * 4 * a * (1 - a) * smooth(12, 18, y);
};

const facetEnd = (u) => lerp(...END.top, u), underEnd = (u) => lerp(...END.under, u);
/** The lug's end: a across it from the flank to the inner face, b down it from the facet to the underside. */
function endAt(a, b, lean = 0) {
  const p0 = facetAt(a, facetEnd(a)), y3 = underEnd(a), x3 = lerp(flank(END.under[0]), INNER, a);
  const c = 1 - b, w = [c * c * c, 3 * c * c * b, 3 * c * b * b, b * b * b];
  const mix = (k, first, last) => w[0] * first + w[1] * lerp(END.c1[0][k], END.c1[1][k], a) + w[2] * lerp(END.c2[0][k],
    END.c2[1][k], a) + w[3] * last;
  // the flank bends along the nose, so the outer end of every row follows it
  const yOut = w[0] * END.top[0] + w[1] * END.c1[0][0] + w[2] * END.c2[0][0] + w[3] * END.under[0];
  const x = lerp(flank(yOut), INNER, a) + c * (p0[0] - lerp(flank(END.top[0]), INNER, a));
  return [x, mix(0, p0[1], y3) + lean * 0.08 * 4 * a * (1 - a), mix(1, p0[2], underZ(x3, y3))];
}

/** The polished under-rim of the case, a quarter round from the wall (r 18.95) in to the lid: height at a radius r. */
export const RIM = { r0: 17.35, r1: 18.95 };
export const underRim = (r) => D.backRimZ * sqrt(max(0, 1 - ((r - RIM.r0) / (RIM.r1 - RIM.r0)) ** 2));

const T = BRUSH_TILE;
const bez = (a, e, b, t) => a.map((v, k) => (1 - t) * (1 - t) * v + 2 * t * (1 - t) * e[k] + t * t * b[k]);

/** Build a face of the 3 o'clock, 12 o'clock quarter, and its mirror images: in x alone, or in x and y. Its normals can
 *  be given (`normal`, at a |y|) or taken from another, more crowned surface (`leaning`). */
function mirrored(quarters, ni, nj, pos, uv, flip, { normal, leaning } = {}) {
  const out = [];
  for (const sx of [1, -1]) for (const sy of quarters ? [1, -1] : [1]) {
    const grid = (at) => gridGeo(ni, nj, (i, j, o) => { const p = at(i, j); o[0] = sx * p[0]; o[1] = sy * p[1]; o[2] = p[2]; },
      (i, j, o) => { const t = uv ? uv(pos(i, j)) : [i / 9, j / 9]; o[0] = t[0]; o[1] = t[1]; },
        { flip: flip !== (sx * sy < 0) });
    const g = grid(pos);
    if (leaning) g.setAttribute('normal', grid(leaning).attributes.normal);
    if (normal) for (let i = 0, N = g.attributes.normal; i < N.count; i++) {
      const n = normal(abs(g.attributes.position.getY(i)));
      N.setXYZ(i, sx * n[0], (quarters ? sy : Math.sign(g.attributes.position.getY(i))) * n[1], n[2]);
    }
    out.push(g);
  }
  return out;
}

/** Fill the small hole where three softened edges meet: the edges' ends as [from, corner, to], in turn round the hole. */
function corner(arcs, away) {
  const loop = arcs.flatMap(([a, e, b]) => [0, 0.25, 0.5, 0.75].map(t => bez(a, e, b, t))), n = loop.length;
  const mid = loop.reduce((s, p) => s.map((v, k) => v + p[k] / n), [0, 0, 0]).map((v, k) => v + away[k] * SOFT * 0.12);
  // the hole is a twentieth of a millimetre and not flat: drawn from both sides, it cannot be left open
  return [true, false].flatMap(flip => mirrored(true, 2, n + 1, (i, j) => (i ? mid : loop[j % n]), null, flip,
    { normal: () => away }));
}

function body() {
  const brushed = [], polished = [], e = SOFT;
  const N = 110, along = Array.from({ length: N + 1 }, (_, i) => 1 - (1 - i / N) ** 1.35);     // closer together at the tip
  const signed = [...along.slice(1).reverse().map(s => -s), ...along];
  const soft = (quarters, stations, a, edge, b, flip) => polished.push(...mirrored(quarters, 5, stations.length, (i, j) => {
    const s = stations[j]; return bez(a(s), edge(s), b(s), i / 4);
  }, null, flip));
  const evenly = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

  // --- the flank: its outline (y, z) goes along the facet, round the nose and back along the underside ---
  const nose = evenly(28);
  const rim = [...along.map(s => { const y = s * END.top[0]; return [y, flankTop(y)]; }),
    ...nose.slice(1).map(b => endAt(0, b).slice(1)),
    ...along.slice(0, -1).reverse().map(s => { const y = s * END.under[0]; return [y, underZ(flank(y), y)]; })];
  const inset = rim.map((p, i) => {
    const a = rim[max(0, i - 1)], b = rim[min(rim.length - 1, i + 1)], dy = b[0] - a[0], dz = b[1] - a[1], l = hypot(dy, dz);
    return [i === 0 || i === rim.length - 1 ? 0 : p[0] + dz / l * e, p[1] - dy / l * e];
  });
  const far = inset.reduce((k, p, i) => (p[0] > inset[k][0] ? i : k), 0);
  const upper = inset.slice(0, far + 1), lower = inset.slice(far).reverse();
  const readZ = (list, y) => {
    let i = 0; while (i < list.length - 2 && list[i + 1][0] < y) i++;
    const [p, q] = [list[i], list[i + 1]]; return lerp(p[1], q[1], min(1, max(0, (y - p[0]) / (q[0] - p[0] || 1))));
  };
  const cols = [...upper.slice(1).reverse().map(p => [-1, p]), ...upper.map(p => [1, p])];
  const slope = (y) => (flank(y + 0.05) - flank(y - 0.05)) / 0.1;
  brushed.push(...mirrored(false, 5, cols.length, (i, j) => {
    const [sg, [y, top]] = cols[j]; return [flank(y), sg * y, lerp(readZ(lower, y), top, i / 4)];
  }, p => [p[2] / T, p[1] / T], true, { normal: y => { const k = slope(y), l = hypot(1, k); return [1 / l, -k / l, 0]; } }));
  const onFlank = ([y, z]) => [flank(y), y, z], K = along.length - 1;
  const flankIn = (part, k) => onFlank(inset[part === 'top' ? k : part === 'nose' ? K + k : rim.length - 1 - k]);

  // --- the facet ---
  const facetGrid = (f, s, lean) => {
    const w = lerp(e / hypot(D.facet, D.facet), e / 2.7, smooth(9, 20, abs(s) * END.top[0])), u = lerp(w, 1 - w, f);
    return facetAt(u, s * (facetEnd(u) - e), lean);
  };
  polished.push(...mirrored(false, 9, signed.length, (i, j) => facetGrid(i / 8, signed[j]), null, true,
    { leaning: (i, j) => facetGrid(i / 8, signed[j], LEAN.facet) }));
  const index = new Map(along.map((s, k) => [s, k]));
  const sided = (s, p) => [p[0], s < 0 ? -abs(p[1]) : p[1], p[2]];
  soft(false, signed, s => sided(s, flankIn('top', index.get(abs(s)))), s => sided(s, onFlank(rim[index.get(abs(s))])),
    s => facetGrid(0, s), true);
  // its inner edge: on to the case's shoulder, and further out on to the lug's top
  const topIn = (y) => { const x = max(facetX(y) - e, (facetX(y) + INNER) / 2); return [x, y, topZ(x, y)]; };
  soft(false, signed, s => facetGrid(1, s), s => facetAt(1, s * END.top[1]), s => topIn(s * END.top[1]), true);

  // --- where the facet's inner edge passes r = stepR the lug's top begins, and the round of the case shows ---
  let y0 = 8; while (hypot(facetX(y0), y0) < D.stepR && y0 < 14) y0 += 0.01;
  const root = sqrt(D.stepR ** 2 - INNER ** 2), topStations = evenly(90).map(t => lerp(y0, END.top[1], t));
  brushed.push(...mirrored(true, 6, topStations.length, (i, j) => {
    const y = topStations[j], out = topIn(y)[0], from = y < root ? sqrt(D.stepR ** 2 - y * y) - 0.1 : INNER + e;
    const x = lerp(min(from, out - 0.01), out, i / 5);         // never quite nothing, or it has no normal
    return [x, y, topZ(x, y)];
  }, p => [p[1] / T, p[0] / T], false));

  // --- the end, its two upright edges and the edges above and below ---
  const ea = e / 2.7, eb = e / 3.2, grid = (a, b, lean) => endAt(lerp(ea, 1 - ea, a), lerp(eb, 1 - eb, b), lean),
    lanes = evenly(12);
  polished.push(...mirrored(true, 25, 13, (i, j) => grid(j / 12, i / 24), null, false,
    { leaning: (i, j) => grid(j / 12, i / 24, LEAN.end) }));
  soft(true, lanes, a => facetGrid(a, 1), a => facetAt(lerp(ea, 1 - ea, a), facetEnd(lerp(ea, 1 - ea, a))), a => grid(a, 0),
    false);
  soft(true, nose, b => flankIn('nose', Math.round(b * 28)), b => endAt(0, b), b => grid(0, b), true);

  // --- the underside, from the flank in to the round rim and the lug's inner face ---
  const underStop = (y) => max(INNER + e, sqrt(max(0, 18.55 ** 2 - y * y)));
  const underGrid = (a, s, lean) => {
    const yo = s * (END.under[0] - e), yi = s * (END.under[1] - e), x0 = flank(yo) - e, x1 = underStop(yi);
    const x = lerp(x0, min(x0, x1), a), y = lerp(yo, yi, a); return [x, y, underZ(x, y, lean)];
  };
  polished.push(...mirrored(true, 11, along.length, (i, j) => underGrid(i / 10, along[j]), null, false,
    { leaning: (i, j) => underGrid(i / 10, along[j], LEAN.under) }));
  soft(true, along, s => flankIn('under', index.get(s)), s => onFlank(rim[rim.length - 1 - index.get(s)]),
    s => underGrid(0, s), false);
  soft(true, lanes, a => grid(a, 1), a => endAt(lerp(ea, 1 - ea, a), 1), a => underGrid(a, 1), false);

  // --- the lug's inner face, upright, from inside the round wall to the nose ---
  const yIn = root - 0.5, innerTop = evenly(40).map(t => lerp(yIn, END.top[1], t)),
    innerUnder = evenly(40).map(t => lerp(yIn, END.under[1], t));
  const ring = [...innerTop.map(y => [y, topZ(INNER, y)]), ...nose.slice(1).map(b => endAt(1, b).slice(1)),
    ...innerUnder.slice(0, -1).reverse().map(y => [y, underZ(INNER, y)])];
  const ringIn = ring.map((p, i) => {
    const a = ring[max(0, i - 1)], b = ring[min(ring.length - 1, i + 1)], dy = b[0] - a[0], dz = b[1] - a[1], l = hypot(dy, dz);
    return [i === 0 || i === ring.length - 1 ? yIn : p[0] + dz / l * e, p[1] - dy / l * e];
  });
  const farIn = ringIn.reduce((k, p, i) => (p[0] > ringIn[k][0] ? i : k), 0), up = ringIn.slice(0, farIn + 1),
    low = ringIn.slice(farIn).reverse();
  brushed.push(...mirrored(true, 4, up.length, (i, j) => [INNER, up[j][0], lerp(readZ(low, up[j][0]), up[j][1], i / 3)],
    p => [p[1] / T, p[2] / T], false, { normal: () => [-1, 0, 0] }));
  const onInner = ([y, z]) => [INNER, y, z];
  soft(true, innerTop, y => topIn2(y), y => [INNER, y, topZ(INNER, y)], y => onInner(ringIn[innerTop.indexOf(y)]), true);
  soft(true, nose, b => grid(1, b), b => endAt(1, b), b => onInner(ringIn[40 + Math.round(b * 28)]), true);
  soft(true, innerUnder, y => onInner(ringIn[ring.length - 1 - innerUnder.indexOf(y)]), y => [INNER, y, underZ(INNER, y)],
    y => underGrid(1, min(1, y / (END.under[1] - e))), true);
  function topIn2(y) { const x = min(INNER + e, topIn(y)[0]); return [x, y, topZ(x, y)]; }

  // [R] the corner between that face and the round wall is hollowed out a little: upright, with its small flats above and below
  const F = 0.28, cx = INNER - F, cy = sqrt((D.stepR + F) ** 2 - cx * cx), sweep = Math.PI - Math.atan2(cy, cx);
  const hollow = (t) => [cx + F * cos(sweep * t), cy - F * sin(sweep * t)],
    flat = (i, j) => { const [x, y] = hollow(j / 10); return [lerp(x, INNER + 0.1, i), lerp(y, root - 0.1, i)]; };
  const foot = (y, t) => lerp(underZ(INNER, y), -0.03, smooth(0, 1, t));       // it runs out into the wall's lower edge
  brushed.push(...mirrored(true, 2, 11, (i, j) => { const [x, y] = hollow(j / 10);
    return [x, y, i ? topZ(INNER, y) : foot(y, j / 10)]; }, p => [p[1] / T, p[2] / T], true),
    ...mirrored(true, 2, 11, (i, j) => { const [x, y] = flat(i, j); return [x, y, topZ(INNER, y) - 0.004]; },
      p => [p[1] / T, p[0] / T], true));
  polished.push(...mirrored(true, 2, 11, (i, j) => { const [x, y] = flat(i, j);
    return [x, y, lerp(foot(y, j / 10), underZ(INNER, y), i) + 0.004]; }, null, false));

  // --- the small three-sided gaps at the lug's four corners ---
  const top = (a) => facetAt(a, facetEnd(a)), c0 = endAt(0, 0), c1 = endAt(0, 1), c2 = endAt(1, 1), c3 = endAt(1, 0);
  polished.push(
    ...corner([[flankIn('nose', 0), c0, facetGrid(0, 1)], [facetGrid(0, 1), top(ea), grid(0, 0)],
      [grid(0, 0), c0, flankIn('nose', 0)]], [0.65, 0.6, 0.46]),
    ...corner([[flankIn('nose', 28), c1, grid(0, 1)], [grid(0, 1), endAt(ea, 1), underGrid(0, 1)],
      [underGrid(0, 1), c1, flankIn('nose', 28)]], [0.6, 0.4, -0.69]),
    ...corner([[onInner(ringIn[68]), c2, underGrid(1, 1)], [underGrid(1, 1), endAt(1 - ea, 1), grid(1, 1)],
      [grid(1, 1), c2, onInner(ringIn[68])]], [-0.6, 0.5, -0.62]),
    ...corner([[onInner(ringIn[40]), c3, grid(1, 0)], [grid(1, 0), top(1 - ea), facetGrid(1, 1)],
      [facetGrid(1, 1), c3, topIn2(END.top[1])],
      [topIn2(END.top[1]), c3, onInner(ringIn[40])]], [-0.5, 0.6, 0.62]));

  // --- the round of the case: its shoulder under the bezel, the step, the wall between the lugs ---
  const inside = 18.2, sides = evenly(60).map(t => lerp(-y0, y0, t));
  brushed.push(...mirrored(false, 2, sides.length, (i, j) => {
    const y = sides[j], x = facetX(y) - e, r = hypot(x, y);
    return [lerp(x, x * inside / r, i), lerp(y, y * inside / r, i), D.caseTop];
  }, p => [Math.atan2(p[1], p[0]) * D.stepR / T, (D.caseTop - hypot(p[0], p[1])) / T], true));
  const a0 = Math.asin(y0 / D.stepR), arcs = [[a0, Math.PI - a0], [Math.PI + a0, TAU - a0]], S = 120;
  for (const [f0, f1] of arcs) {
    const round = (pts, m) => m.push(gridGeo(pts.length, S + 1, (i, j, o) => {
      const f = lerp(f0, f1, j / S); o[0] = pts[i][0] * cos(f); o[1] = pts[i][0] * sin(f); o[2] = pts[i][1];
    }, (i, j, o) => { o[0] = lerp(f0, f1, j / S) * D.stepR / T; o[1] = (pts[i][1] - pts[i][0]) / T; }, { flip: true }));
    const R = D.stepR, soften = (a, c, b) => [0, 0.25, 0.5, 0.75, 1].map(t => bez(a, c, b, t));
    round([[R, 0.05], [R, 1.4], [R, 2.8], [R, D.caseTop - e]], brushed);
    round(soften([R, D.caseTop - e], [R, D.caseTop], [R - e, D.caseTop]), polished);
    round([[R - e, D.caseTop], [inside, D.caseTop]], brushed);
    round(soften([RIM.r1, underRim(RIM.r1 - 0.002)], [R, 0], [R, 0.05]), polished);
  }
  // the round polished rim under it; back.js goes on with it from backR in to the lid
  const bowl = [];
  for (let i = 0; i <= 16; i++) { const q = Math.PI / 2 * i / 16, r = RIM.r0 + (RIM.r1 - RIM.r0) * sin(q);
    if (r > D.backR) bowl.push([r, underRim(r)]); }
  polished.push(lathe([[[D.backR, underRim(D.backR)], ...bowl]], { segs: 256 }));
  return { brushed: merge(brushed), polished: merge(polished) };
}

/** The crown, turned about the x axis at height crownZ: V-cut teeth, their ends cut off by faceted cones, a plain dome. */
function crown() {
  const out = [], R = 3.85, valley = 3.6;                    // [R] 7.7 over the teeth, cut 0.25 deep, both pictures
  const half = Math.PI / TEETH, turn = 12.5 * DEG;           // [R] a tooth stands 12.5 degrees past the top in both
  const at = (x, t, d, a) => { const r = hypot(t, d), f = a + Math.atan2(t, d); return [x, r * sin(f), D.crownZ + r * cos(f)]; };
  const revolve = (pts, segs = 96) => out.push(gridGeo(pts.length, segs, (i, j, o) => {
    const f = TAU * j / segs; o[0] = pts[i][0]; o[1] = pts[i][1] * sin(f); o[2] = D.crownZ + pts[i][1] * cos(f);
  }, (i, j, o) => { o[0] = i / 9; o[1] = j / 9; }, { closedJ: true }));
  // the cones: x at a distance d from the axis, measured across the middle of each tooth gap, so every gap has a flat of its own
  const inner = 3.07, xBack = (d) => D.crownX0 + (d - inner) * 0.84, xFront = (d) => D.crownX1 - 0.03 - (d - inner) * 0.5;
  const peak = [R * sin(half), R * cos(half)], keep = 0.92;
  /** One side of a gap, q from the valley (0) to the tooth's edge (+-1): [across, out], with a hair of crown. */
  const side = (q) => {
    const k = abs(q), c = 0.012 * 4 * k * (1 - k), dx = peak[0], dy = peak[1] - valley, l = hypot(dx, dy);
    return [Math.sign(q) * (dx * k - c * dy / l), valley + dy * k + c * dx / l];
  };
  const edge = (k, t) => {                                    // the rounded edge between gap k and the next, t 0 to 1
    const a = side(keep), b = side(-keep), A = at(0, a[0], a[1], turn + 2 * half * k + half),
      B = at(0, b[0], b[1], turn + 2 * half * (k + 1) + half);
    const P = at(0, peak[0], peak[1], turn + 2 * half * k + half), p = bez(A, P, B, t),
      d = lerp(lerp(a[1], peak[1], 1 - abs(2 * t - 1)), peak[1], 0.5);
    return { y: p[1], z: p[2], d };
  };
  const span = (i, n, d) => lerp(xBack(d), xFront(d), i / n);
  for (let k = 0; k < TEETH; k++) {
    const a = turn + 2 * half * k + half;
    for (const s of [-1, 1]) out.push(gridGeo(5, 5, (i, j, o) => {
      const q = s < 0 ? lerp(-keep, 0, j / 4) : lerp(0, keep, j / 4), [t, d] = side(q || 1e-9 * s), v = i / 4;
      const g = 1 + 0.02 * 4 * v * (1 - v) / hypot(t, d), p = at(span(i, 4, d), t * g, d * g, a); o[0] = p[0]; o[1] = p[1];
      o[2] = p[2];
    }, (i, j, o) => { o[0] = i / 9; o[1] = j / 9; }));
    out.push(gridGeo(5, 5, (i, j, o) => {
      const p = edge(k, j / 4), v = i / 4, g = 0.02 * 4 * v * (1 - v), r = hypot(p.y, p.z - D.crownZ);
      o[0] = span(i, 4, p.d); o[1] = p.y * (1 + g / r); o[2] = D.crownZ + (p.z - D.crownZ) * (1 + g / r);
    }, (i, j, o) => { o[0] = i / 9; o[1] = j / 9; }));
    // the flats at both ends of the gap
    const q = [-1, -keep, -0.6, -0.3, 0, 0.3, 0.6, keep, 1];
    for (const front of [true, false]) out.push(gridGeo(3, q.length, (i, j, o) => {
      const f = q[j] * half, xAt = front ? xFront : xBack;
      let p;
      if (abs(q[j]) === 1) { const m = edge(q[j] > 0 ? k : (k + TEETH - 1) % TEETH, 0.5); p = [xAt(m.d), m.y, m.z]; } else {
        const [t, d] = side(q[j]); p = at(xAt(d), t, d, a);
      }
      const n = at(xAt(inner * cos(f)), inner * sin(f), inner * cos(f), a), w = front ? i / 2 : 1 - i / 2;
      for (let c = 0; c < 3; c++) o[c] = lerp(p[c], n[c], w);
    }, (i, j, o) => { o[0] = i / 9; o[1] = j / 9; }));
  }
  const x1 = xFront(inner), rim = inner - 0.05, foot = x1 - 0.05, rise = D.crownX2 - foot;
  revolve([[D.crownX0, 1.5], [D.crownX0, 2.6], [D.crownX0 + 0.002, inner + 0.01]]);
  revolve([[x1 + 0.005, inner + 0.01], [x1 - 0.1, inner - 0.02], [x1 - 0.1, rim], [foot, rim]], 72);
  // [R] the dome in the front picture: a smooth band turning over at the rim, then nearly level. As on the lugs its
  // normals lean a little more than its shape, or seen end-on the middle of it is one dead tone.
  const dome = (lean) => Array.from({ length: 33 }, (_, i) => { const u = cos(Math.PI / 2 * i / 32);
    return [foot + rise * sqrt(1 - u ** 4.5) - lean * u * u, rim * u]; });
  revolve(dome(0)); revolve(dome(0.28));
  const lean = out.pop(); out[out.length - 1].setAttribute('normal', lean.attributes.normal);
  // the tube it is screwed on
  revolve([[18.3, D.crownTubeR + 0.35], [18.95, D.crownTubeR + 0.35], [19.06, D.crownTubeR + 0.05], [19.14, D.crownTubeR],
    [D.crownX0 + 0.1, D.crownTubeR]], 72);
  return merge(out);
}

export function buildCase({ M, F }) {
  const group = new THREE.Group();
  group.name = 'case';
  const add = (name, g, m) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true;
    group.add(o); };
  const { brushed, polished } = body();
  add('case brushed', brushed, M.brushed);
  add('case polished', polished, F.steel);
  add('crown', crown(), F.steel);
  return { group };
}
