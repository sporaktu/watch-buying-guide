// The Marbella's folding clasp, closed: the two solid end pieces of the bracelet, the cover with TIMEX and a push button on
// each side, and the two blades that fold under the 12 o'clock half and turn on a hinge there.
//
// Everything is drawn in the watch's own frame, so the outside is -Z. The 6 o'clock half hangs from the inner blade: at each
// side one plate, bent from it, is both the flange beside the cover and the arm that holds the pin. The 12 o'clock half
// hangs from two arms bent from the outer blade.
//
// Read off w3.png (side, 14 px to the mm) and w4.png (outside, 17.2). NOT IN DIMS: every figure in CLASP. Two of them are not
// what a ruler on w3.png gives at first:
// - In that picture the clasp hangs 2.4 degrees lower towards 12 and the camera looks down on it. The loop here is solved
//   level, so the blades and their hinge are turned level with it; as pictured, the hinge would cut the links.
// - The blade's inner face was read at its near edge. Its far edge shows 1.4 mm higher only because it is further away.
// TIMEX on the cover stands upright with 6 o'clock up: in w4.png and w6.png the crown is on the right, seen from behind.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, insetPoly, lathe, merge, polyArea } from '../../kit/geo.js';
import { placed, polyGap, roundCorners, smooth } from '../../kit/link.js';
import { BAND, bandWidth, centreWidth, solveBand } from './band.js';
import { BAR0, LINK, Y0, block, body, geo, outline, pinHead, placedSides, plain, ring, tidy, topOf, tris, well } from './bracelet.js';
import { TIMEX, TIMEX_W } from './wordmark.js';

const B = BAND, P = B.pitch, H = B.half;

export const CLASP = {
  // cover
  y0: -8.4, y1: 1.7, half: 7.9,        // [R]
  end: -57.2, mid: -57.4,              // [R] its outer face, at the ends and in the middle
  inside: -53.67,                      // [R] 3.73 deep in the middle
  edge: 0.35, rOut: 0.5, rIn: 0.65,    // [R] long edges; corners seen from the side
  nameW: 11.8, nameY: -3.8,            // [R] TIMEX: width, and its middle, 0.45 from the cover's own towards 6
  nameDeep: 0.13,                      // [E]
  pin: [-7.25, -54.75],                // [R] a pin head in each side
  // push buttons
  btnY: -3.35, btnZ: -55.28, btnHalf: 2.72, btnThick: 1.25,   // [R]
  btnEnd: 0.88, btnOut: 1.62,          // [R] they stand out this far at their ends and in the middle
  // end pieces
  notchIn: 0.75, notchLen: 3.1,        // [R] at each side, for the arms
  gapIn: 0.15, gapOut: 0.28,           // [R] to the cover, on the wrist's side and outside
  // arms
  armR: 1.2, armIn: 7.25,              // [R]
  armOut6: 8.0, armOut12: 7.9,         // [R] w4.png: those on the 6 o'clock side stand out a little further
  // blades
  start: -11.2, flangeEnd: 0.35, flangeLow: -53.56,           // [R]
  thick: 0.8, seam: 0.04, under: 0.75, // [R] inner blade, the line between the two, outer blade
  hinge: [23.8, -43.4], hingeR: 1.2,   // [R] brief: y 24.7, z -44.4, which cuts link 7 (see above)
  hingeHalf: 5.2,                      // [R] roughly: the blades are narrower at the hinge
  bladeName: [6.0, 15.0],              // [R] TIMEX on the inner blade runs from here to here
};
const C = CLASP, INNER = [[-11.2, -51.78], [-7.4, -51.94], [-3.35, -52.0], [0.4, -51.86], [4.1, -51.3], [9.2, -50.15], [14.8, -48.2], [18.4, -46.5], [21.4, -44.55], [23.41, -42.88]];   // [R] the inner blade's face on the wrist's side

const COVER_Z = (y) => C.mid + (C.end - C.mid) * ((y - (C.y0 + C.y1) / 2) / ((C.y1 - C.y0) / 2)) ** 2;
const COVER_SLOPE = (y) => 2 * (C.end - C.mid) * (y - (C.y0 + C.y1) / 2) / ((C.y1 - C.y0) / 2) ** 2;
const near = () => 0.92, mirror = (f) => (y) => -f(y);

/** A smooth curve z(y) through points (natural cubic spline), with its slope: [z, dz/dy]. */
function spline(pts) {
  const n = pts.length, h = pts.slice(1).map((p, i) => p[0] - pts[i][0]), m = Array(n).fill(0), c = Array(n).fill(0), d = Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const w = 2 * (h[i - 1] + h[i]) - h[i - 1] * c[i - 1];
    c[i] = h[i] / w;
    d[i] = (6 * ((pts[i + 1][1] - pts[i][1]) / h[i] - (pts[i][1] - pts[i - 1][1]) / h[i - 1]) - h[i - 1] * d[i - 1]) / w;
  }
  for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1];
  return (y) => {
    let i = 0; while (i < n - 2 && y > pts[i + 1][0]) i++;
    const a = y - pts[i][0], b = pts[i + 1][0] - y, k = h[i], A = pts[i][1] / k - m[i] * k / 6, E = pts[i + 1][1] / k - m[i + 1] * k / 6;
    return [(m[i] * b ** 3 + m[i + 1] * a ** 3) / (6 * k) + A * b + E * a, (m[i + 1] * a * a - m[i] * b * b) / (2 * k) - A + E];
  };
}
const face = spline(INNER), lean = (y) => face(y)[1];
/** The point `d` below the blade's inner face at y, square to it. */
const under = (y, d) => { const [z, s] = face(y), l = Math.hypot(1, s); return [y + s * d / l, z - d / l]; };

/** How far along the blade a station y lies. */
const reachOf = (() => { const t = [0]; for (let y = -14; y < 26; y += 0.1) t.push(t[t.length - 1] + 0.1 * Math.hypot(1, face(y + 0.05)[1])); return (y) => { const f = (y + 14) / 0.1, i = Math.min(t.length - 2, Math.max(0, Math.floor(f))); return t[i] + (t[i + 1] - t[i]) * (f - i); }; })();
/**
 * A blade's side face, x = +-half(y), between two depths below its inner face: a strip along the curve, so that the grain
 * follows it. rows: [y, depth0, depth1].
 */
function bladeSide(rows, half, side, grey) {
  const p = [], n = [], u = [], c = [], idx = [];
  rows.forEach(([y, d0, d1], i) => {
    const s = face(y)[1], l = Math.hypot(1, s), k = (half(y + 0.1) - half(y - 0.1)) / (0.2 * l), m = Math.hypot(1, k);
    for (const d of [d0, d1]) { p.push(side * half(y), ...under(y, d)); n.push(side / m, -k / l / m, -k * s / l / m); u.push(reachOf(y) / BRUSH_TILE, -d / BRUSH_TILE); c.push(grey, grey, grey); }
    if (i) { const a = 2 * i - 2; if (side > 0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  return geo(p, n, u, c, idx);
}

/** Stations from a to b no more than `step` apart, with the given ones among them. */
function stations(a, b, step, must = []) {
  const stops = [a, ...must.filter(y => y > a + 1e-6 && y < b - 1e-6).sort((p, q) => p - q), b], out = [a];
  for (let i = 1; i < stops.length; i++) { const n = Math.max(1, Math.ceil((stops[i] - stops[i - 1]) / step)); for (let k = 1; k <= n; k++) out.push(stops[i - 1] + (stops[i] - stops[i - 1]) * k / n); }
  return out;
}

/** The part of a convex polygon of [x, y] above y = at (keep +1) or below it (-1). */
function clip(poly, at, keep) {
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], a = (p[1] - at) * keep, b = (q[1] - at) * keep;
    if (a >= 0) out.push(p);
    if ((a > 0 && b < 0) || (a < 0 && b > 0)) out.push([p[0] + (q[0] - p[0]) * a / (a - b), at]);
  });
  return out;
}

/**
 * A panel of a swept piece's skin with shapes sunk into it, in place of the rows body() was told to skip. Its rim takes the
 * skin's own points, so the two meet without a crack.
 *   prof, up    the swept profile, and which way its face looks (+1 or -1 in z)
 *   y0, y1, x   the panel: two stations of the profile, and half its width at y
 *   slope       of the face at y, dz/dy, so that the panel shades as the skin round it does
 *   shapes      closed outlines of [x, y]; deep, wall and floor: their depth and the greys inside; flush: the skin's own grey
 */
function sunk(prof, up, y0, y1, x, slope, shapes, { deep, flush = 1, wall = 0.4, floor = 0.6, inset = 0.05, turn = Math.PI / 4 }) {
  const run = prof.filter((p, i) => {
    const a = prof[(i + prof.length - 1) % prof.length], b = prof[(i + 1) % prof.length];
    return p[0] > y0 - 1e-6 && p[0] < y1 + 1e-6 && (a[0] - b[0]) * up > 0;
  }).sort((p, q) => p[0] - q[0]);
  const zOf = (y) => { let i = 0; while (i < run.length - 2 && y > run[i + 1][0]) i++; const [a, b] = [run[i], run[i + 1]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); };
  const normal = (y) => { const s = slope(y), l = Math.hypot(1, s); return [0, -s * up / l, up / l]; };
  const p = [], n = [], u = [], c = [];
  const put = (pt, nor, uv, g) => { p.push(...pt); n.push(...nor); u.push(uv[0] / BRUSH_TILE, uv[1] / BRUSH_TILE); c.push(g, g, g); };
  const at = ([a, y], d) => { const m = normal(y); return [a, y - m[1] * d, zOf(y) - m[2] * d]; };
  const sheet = (ringIn, holes, d, grey, rot) => {
    const all = [ringIn, ...holes].flat(), v2 = (l) => l.map(q => new THREE.Vector2(q[0], q[1])), cs = Math.cos(rot), sn = Math.sin(rot);
    for (const t of THREE.ShapeUtils.triangulateShape(v2(ringIn), holes.map(v2))) {
      const [i, j, k] = t.map(q => all[q]), ccw = (j[0] - i[0]) * (k[1] - i[1]) - (k[0] - i[0]) * (j[1] - i[1]) > 0;
      // cut at the skin's own stations: a triangle that spans several of them would lie as a flat facet in the curve
      for (let b = 0; b < run.length - 1; b++) {
        const piece = clip(clip(ccw === up > 0 ? [i, j, k] : [i, k, j], run[b][0], 1), run[b + 1][0], -1);
        for (let e = 1; e + 1 < piece.length; e++) {
          const [A, E, F] = [piece[0], piece[e], piece[e + 1]];
          if (Math.abs((E[0] - A[0]) * (F[1] - A[1]) - (F[0] - A[0]) * (E[1] - A[1])) < 1e-7) continue;
          for (const q of [A, E, F]) put(at(q, d), normal(q[1]), [q[1] * cs + q[0] * sn, q[0] * cs - q[1] * sn], grey);
        }
      }
    }
  };
  const holes = shapes.map(s => (polyArea(s) < 0 ? [...s].reverse() : s)), ys = run.map(q => q[0]);
  sheet([...ys.map(y => [x(y), y]), ...[...ys].reverse().map(y => [-x(y), y])], holes, 0, flush, 0);
  for (const h of holes) {
    const low = insetPoly(h, inset);
    sheet(low, [], deep, floor, turn);
    h.forEach((a, i) => {
      const j = (i + 1) % h.length, b = h[j], q = [at(a, 0), at(b, 0), at(low[j], deep), at(low[i], deep)];
      const e = q[1].map((v, k) => v - q[0][k]), f = q[3].map((v, k) => v - q[0][k]), N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...N) || 1;
      const s = N[2] * up < 0 ? -1 : 1, m = N.map(v => s * v / l), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const uv = [[0, 0], [len, 0], [len, deep], [0, deep]];
      for (const k of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) put(q[k], m, uv[k], wall);
    });
  }
  return geo(p, n, u, c);
}

/** One end piece in its segment's own frame, its far end cut along the cover's. h: 0 the 12 o'clock half, 1 the other. */
function endPiece(L, h) {
  const N = L.pins.length - 1, s0 = L.s[N - 1], w = bandWidth(s0) / 2, xi = centreWidth(s0) / 2 + B.rowGap, xn = w - C.notchIn;
  const cover = h ? -C.y0 : C.y1, t = L.heading[N - 1], cs = Math.cos(t), sn = Math.sin(t);
  // where a height z of the piece meets a line across the band `gap` from the cover
  const reach = (z, gap) => (cover + gap - L.pins[N - 1][0] + z * sn) / cs;
  const yIn = reach(-H, C.gapIn), yOut = reach(H, C.gapOut), yN = (yIn + yOut) / 2 - C.notchLen, top = topOf((yIn + yOut) / 2);
  const tops = (from) => [7.7, 6.6, yN + 0.07, yN, 4.2, BAR0 + 0.07, BAR0, 2, 1.2].filter(y => y > from).map(y => [y, top(y)]);
  const legIn = [Y0, -H, LINK.rIn, 7], legOut = [Y0, top(Y0), LINK.rOut, 6], far = [[yIn, -H, 0.4, 5], [yOut, top(yOut), 0.3, 5]], flats = [BAR0, BAR0 + 0.07, yN, yN + 0.07].map(y => [y, -H]);
  const long = outline([legIn, ...flats, ...far, ...tops(1), legOut]);
  const short = outline([legIn, ...flats.slice(0, 2), [yN, -H, 0.24, 4], [yN, top(yN), 0.24, 4], ...tops(1).filter(p => p[0] < yN - 0.3), legOut]);
  const mid = outline([[BAR0, -H, LINK.barIn, 5], ...flats.slice(2), ...far, ...tops(BAR0 + 0.1), [BAR0, top(BAR0), 0.07, 3]]);
  const inner = (y) => (y > BAR0 + 0.06 ? 0 : LINK.hair), notch = (y) => (y > yN + 0.06 ? 0.1 : 0), u = s0, hole = ring(LINK.pinY, LINK.pinZ, LINK.pinR);
  const brushed = [body(mid, { xa: -xi, xb: xi, faceA: null, faceB: null, tuckA: true, tuckB: true, u }).skin], polished = [];
  for (const side of [1, -1]) {
    const x = (a, b) => (side > 0 ? { xa: a, xb: b } : { xa: -b, xb: -a }), ends = (a, b, key) => (side > 0 ? { [key + 'A']: a, [key + 'B']: b } : { [key + 'A']: b, [key + 'B']: a });
    const r = (a, b) => (side > 0 ? { ra: a, rb: b } : { ra: b, rb: a }), n = (a, b) => (side > 0 ? { na: a, nb: b } : { na: b, nb: a });
    brushed.push(...Object.values(body(long, { ...x(xi, xn), ...r(inner, notch), ...n(2, 2), ...ends(0.3, 0.45, 'face'), u })));
    brushed.push(...Object.values(body(short, { ...x(xn, w), ...r(0, LINK.edge), ...n(1, 5), ...ends(null, 0.96, 'face'), ...ends(true, false, 'tuck'), ...ends([], [hole], 'holes'), u })));
    brushed.push(...well(hole, side * w, side, 0.2, 0.25, 0.15));
    brushed.push(...pinHead(LINK.pinY, LINK.pinZ, side * w, side));
    // the clasp's own pin, seen between the notch and the arm
    polished.push(lathe([[[0.36, 0], [0.36, C.armIn + 0.1 - xn + 0.2]]], { segs: 20 }).rotateY(side * Math.PI / 2).translate(side * (xn - 0.2), P, 0));
  }
  const move = (g) => { g.rotateX(t).translate(0, L.pins[N - 1][0], L.pins[N - 1][1]); return h ? g.rotateZ(Math.PI) : g; };
  return { brushed: brushed.map(move), polished: polished.map(move), side: placed(long, L.pins[N - 1], t) };
}

export async function buildClasp({ report, gold }) {
  const { L12, L6 } = solveBand(), brushed = [], polished = [], bad = [];
  const add = (g) => { brushed.push(...Object.values(g)); return g; };
  const ends = [L12, L6].map((L, h) => endPiece(L, h));
  for (const e of ends) { brushed.push(...e.brushed); polished.push(...e.polished); }

  // --- cover: a block, since its hollow is shut by the blades when it is closed ---
  const cap = C.nameW / TIMEX_W, yT = [C.nameY - cap / 2 - 0.5, C.nameY + cap / 2 + 0.5];
  const cover = outline([
    [C.y1, C.inside, C.rIn, 6], [C.y0, C.inside, C.rIn, 6], [C.y0, COVER_Z(C.y0), C.rOut, 6],
    ...stations(C.y0 + 0.9, C.y1 - 0.9, 0.6, yT).map(y => [y, COVER_Z(y)]), [C.y1, COVER_Z(C.y1), C.rOut, 6],
  ]);
  {
    const [hy, hz] = [C.btnHalf + 0.07, C.btnThick / 2 + 0.08], cy = C.btnY, cz = C.btnZ;
    const slot = roundCorners([[cy - hy, cz - hz, 0.26, 6], [cy + hy, cz - hz, 0.26, 6], [cy + hy, cz + hz, 0.26, 6], [cy - hy, cz + hz, 0.26, 6]]);
    const holes = [slot, ring(...C.pin, LINK.pinR)];
    add(body(cover, {
      xa: -C.half, xb: C.half, ra: C.edge, rb: C.edge, na: 6, nb: 6, faceA: 0.96, faceB: 0.96, holesA: holes, holesB: holes,
      skip: (y, n0, n1) => n0 < -0.9 && n1 < -0.9 && y > yT[0] && y < yT[1],
    }));
    const letters = TIMEX.map(l => l.map(([a, b]) => [(a - TIMEX_W / 2) * cap, C.nameY - (b - 0.5) * cap]));
    brushed.push(sunk(cover, -1, ...yT, () => C.half - C.edge, COVER_SLOPE, letters, { deep: C.nameDeep }));

    // --- push buttons: a curved outline seen from outside, as thick as the opening; polished round edges ---
    const a = C.btnHalf - 0.1, sag = C.btnOut - C.btnEnd, R = (a * a + sag * sag) / (2 * sag), bow = (y) => C.btnOut - R + Math.sqrt(R * R - y * y);
    const plan = outline([[-C.btnHalf, -0.45], [C.btnHalf, -0.45], [C.btnHalf, bow(C.btnHalf), 0.22, 5], ...stations(-2.4, 2.4, 0.13).reverse().map(y => [y, bow(y)]), [-C.btnHalf, bow(C.btnHalf), 0.22, 5]], 9);
    for (const side of [1, -1]) {
      brushed.push(...well(slot, side * C.half, side, 0.42, 0.2, 0.1), ...well(holes[1], side * C.half, side, 0.2, 0.25, 0.15));
      brushed.push(...pinHead(...C.pin, side * C.half, side));
      const g = body(plan, { xa: -C.btnThick / 2, xb: C.btnThick / 2, ra: 0.16, rb: 0.16, na: 4, nb: 4, faceA: 0.92, faceB: 0.92, grey: (y, z) => 0.45 + 0.55 * smooth(z / 0.6) });
      const turn = (q) => q.rotateY(side * Math.PI / 2).translate(side * C.half, cy, cz);
      brushed.push(turn(g.skin), turn(g.faceA), turn(g.faceB));
      polished.push(turn(plain(g.edgeA)), turn(plain(g.edgeB)));
    }
  }

  // --- blades ---
  const [hy, hz] = C.hinge, tail = 0.8, dir = Math.atan(face(hy - 0.4)[1]), yEnd = INNER[INNER.length - 1][0] - tail * Math.cos(dir);
  const half = (y) => C.armIn - (C.armIn - C.hingeHalf + 0.05) * smooth((y - 14.5) / 7);
  const bladeCap = (C.bladeName[1] - C.bladeName[0]) / TIMEX_W;
  // the letters run along the blade's own length: y at each distance from the first one
  const yAlong = (() => { const t = []; let y = C.bladeName[0] - 1; for (let i = 0; i < 1200; i++) { t.push(y); y += 0.01 / Math.hypot(1, face(y)[1]); } return (s) => { const f = (s + 1) / 0.01, i = Math.floor(f); return t[i] + (t[i + 1] - t[i]) * (f - i); }; })();
  const gaps = [-0.25, 1.11, 1.66, 3.23, 4.38, TIMEX_W + 0.25].map(v => yAlong(v * bladeCap));
  const slotY = [yEnd - 2.0, yEnd - 0.25];                      // [R] the dark slot before the hinge
  const slotP = [slotY[0] - 0.2, slotY[1] + 0.12];
  const ys = stations(C.start, yEnd, 0.55, [C.flangeEnd - 0.07, C.flangeEnd, ...gaps, ...slotP]);
  const inner = outline([[...under(C.start, C.thick), 0.1, 3], ...ys.slice(1, -1).map(y => under(y, C.thick)), [...under(yEnd, C.thick), 0], [...under(yEnd, 0), 0], ...ys.slice(1, -1).reverse().map(y => under(y, 0)), [...under(C.start, 0), 0.12, 3]], 1.4);
  {
    const free = (y) => (y > C.flangeEnd - 0.01 ? 0.15 : 0), x = (y) => half(y) - free(y), minus = mirror(half);
    const panels = [...gaps.slice(1).map((g, i) => [gaps[i], g]), slotP];
    add(body(inner, {
      xa: minus, xb: half, ra: free, rb: free, na: 3, nb: 3, faceA: null, faceB: null, grey: near,
      skip: (y, n0, n1) => n0 > 0.5 && n1 > 0.5 && panels.some(([a, b]) => y > a && y < b),
    }));
    TIMEX.forEach((l, i) => brushed.push(sunk(inner, 1, ...panels[i], x, lean, [l.map(([a, b]) => [(0.5 - b) * bladeCap, yAlong(a * bladeCap)])], { deep: 0.1, inset: 0.03, flush: near() })));
    brushed.push(sunk(inner, 1, ...slotP, x, lean, [[[-2.3, slotY[0]], [2.3, slotY[0]], [2.3, slotY[1]], [-2.3, slotY[1]]]], { deep: 0.6, inset: 0.02, flush: near(), wall: 0.3, floor: 0.12 }));
  }
  const o0 = C.thick + C.seam, o1 = o0 + C.under, yB = [-1, yEnd - 0.9];
  const bs = stations(...yB, 0.55), outer = outline([[...under(yB[0], o1), 0.1, 3], ...bs.slice(1, -1).map(y => under(y, o1)), [...under(yB[1], o1), 0.25, 4], [...under(yB[1], o0), 0.06, 2], ...bs.slice(1, -1).reverse().map(y => under(y, o0)), [...under(yB[0], o0), 0.06, 2]]);
  add(body(outer, { xa: (y) => -half(y) - 0.05, xb: (y) => half(y) + 0.05, ra: 0.12, rb: 0.12, na: 3, nb: 3, faceA: null, faceB: null, grey: (y, z, ny, nz) => (nz > 0.5 ? 0.3 : 0.75) }));
  {
    const a = 0.15 - 0.012, b = 0.12 - 0.012, from = C.flangeEnd - 0.07;   // as far in as the blades' long edges are round, less a little, so that no hairline opens
    const one = [...ys.filter(y => y > from - 1e-6 && y < yEnd - 0.2), yEnd - a].map(y => [y, a, C.thick - a]);
    const two = [...[yB[0] + b, ...bs.filter(y => y > yB[0] + 0.2 && y < yB[1] - 0.3), yB[1] - 0.25].map(y => [y, o0 + b, o1 - b]), [yB[1] - b, o0 + b, o1 - 0.22]];
    for (const side of [1, -1]) brushed.push(bladeSide(one, half, side, 0.9), bladeSide(two, (y) => half(y) + 0.05, side, 0.85));
  }
  // its thin tongue into the hinge
  add(body(outline([under(yB[1] - 0.4, o0 + 0.45), under(yEnd + 0.1, o0 + 0.42), under(yEnd + 0.1, o0 + 0.06), under(yB[1] - 0.4, o0 + 0.06)]), { xa: -2.2, xb: 2.2, ra: 0.05, rb: 0.05, na: 1, nb: 1, faceA: 0.5, faceB: 0.5, grey: () => 0.5 }));

  // --- hinge: the inner blade's two ends are rolled round a pin, the outer blade's one between them ---
  {
    const r = C.hingeR, q = 0.52, arcs = (rad, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [hy + rad * Math.cos(t), hz + rad * Math.sin(t)]; });
    const curl = [...arcs(r, -84, 214, 40), ...arcs(q, 214, -84, 28)];
    for (const side of [1, -1]) {
      const e = C.hingeHalf, a = 2.35;
      add(body(curl, { xa: side > 0 ? a : -e, xb: side > 0 ? e : -a, ra: 0.1, rb: 0.1, na: 3, nb: 3, faceA: 0.9, faceB: 0.9, grey: (y, z) => (Math.hypot(y - hy, z - hz) > q + 0.1 ? 0.95 : 0.25) }));
    }
    const drum = (rad, w, g, e = 0.1) => lathe([[[0, -w], [rad - e, -w], [rad, -w + e], [rad, w - e], [rad - e, w], [0, w]].map(([p, z]) => [p, z])], { segs: 40, shade: () => g }).rotateY(Math.PI / 2).translate(0, hy, hz);
    brushed.push(drum(r, 2.27, 0.9), drum(q + 0.03, C.hingeHalf - 0.55, 0.3, 0.05));
  }

  // --- arms: at 6 one plate is flange and arm, at 12 a tab bent from the outer blade ---
  const [z6, z12] = [L6, L12].map(L => L.pins[L.pins.length - 1][1]), y6 = -B.head6, y12 = B.head, r = C.armR;
  const foot = (y, z) => Array.from({ length: 19 }, (_, i) => { const t = Math.PI * (1 + i / 18); return [y + r * Math.cos(t), z + r * Math.sin(t)]; });
  const fs = stations(C.start + 0.5, C.flangeEnd - 0.4, 0.55).reverse(), flange = outline([
    ...foot(y6, z6), [y6 + r, C.flangeLow, 0.25, 4], [C.flangeEnd, C.flangeLow, 0.85, 6], [...under(C.flangeEnd, 0), 0.22, 4], ...fs.map(y => under(y, 0)), [y6 - r, face(y6 - r)[0], 0.22, 4],
  ]);
  const tab = outline([...foot(y12, z12), [y12 + r, under(y12 + r, o0 + 0.42)[1], 0.22, 4], [y12 - r, under(y12 - r, o0 + 0.42)[1], 0.22, 4]]);
  for (const side of [1, -1]) {
    for (const [prof, out, y, z] of [[flange, C.armOut6, y6, z6], [tab, C.armOut12, y12, z12]]) {
      const s = side > 0, own = prof === flange, hole = ring(y, z, LINK.pinR);
      add(body(prof, {
        xa: s ? C.armIn : -out, xb: s ? out : -C.armIn, ra: s ? 0 : 0.18, rb: s ? 0.18 : 0, na: 4, nb: 4, grey: near, tuckA: s && own, tuckB: !s && own,
        faceA: s ? 0.5 : 0.96, faceB: s ? 0.96 : 0.5, holesA: s ? [] : [hole], holesB: s ? [hole] : [],
      }));
      brushed.push(...well(hole, side * out, side, 0.2, 0.25, 0.15));
      brushed.push(...pinHead(y, z, side * out, side));
    }
  }
  brushed.push(block([-C.armIn + 0.1, C.armIn - 0.1], [C.y0 + 0.4, C.y1 - 0.4], [C.inside - 0.2, face(-3)[0] - C.thick + 0.2]));   // no light between cover and blades

  // --- checks: the blades and the hinge against the links they fold under, and the end pieces against cover and arms ---
  const S = placedSides(L12), disc = ring(hy, hz, C.hingeR), room = { links: Infinity, cover: Infinity };
  const need = (key, a, b, least, text) => { const g = polyGap(a, b); room[key] = Math.min(room[key], g); if (g < least) bad.push(`${text}: ${g.toFixed(3)} mm`); };
  for (let k = 5; k < S.legs.length; k++) for (const [what, poly] of [['link', S.legs[k]], ['centre piece', S.centres[k]]]) {
    if (k === S.legs.length - 1 && what === 'link') continue;         // the end piece has its own profile, below
    for (const [name, blade] of [['inner blade', inner], ['outer blade', outer], ['hinge', disc]]) need('links', poly, blade, 0.1, `${name} against ${what} ${k}`);
  }
  need('links', ends[0].side, outer, 0.1, 'outer blade against the 12 o\'clock end piece');
  need('cover', ends[0].side, cover, 0.1, 'cover against the 12 o\'clock end piece');
  need('cover', ends[1].side.map(([y, z]) => [-y, z]), cover, 0.1, 'cover against the 6 o\'clock end piece');
  need('cover', flange, cover, 0.1, 'cover against the flange');
  need('cover', outer, cover, 0.1, 'cover against the outer blade');

  const group = new THREE.Group();
  group.name = 'clasp';
  let triangles = 0;
  for (const [name, list, mat] of [['clasp', brushed, gold.brushed], ['button edges and pins', polished, gold.polished]]) {
    const g = merge(list);
    if (!g) { bad.push(`the parts of "${name}" could not be merged`); continue; }
    if (g.attributes.position.array.some(v => !Number.isFinite(v)) || g.attributes.normal.array.some(v => !Number.isFinite(v))) bad.push(`"${name}" has a point that is not a number`);
    triangles += tris(tidy(g));
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = list === brushed;
    group.add(mesh);
  }
  if (report) {
    report.clasp = { triangles, room: Object.fromEntries(Object.entries(room).map(([k, v]) => [k, +v.toFixed(3)])) };
    if (Array.isArray(report.warnings)) report.warnings.push(...bad.map(f => `clasp: ${f}`));
  }
  return { group };
}
