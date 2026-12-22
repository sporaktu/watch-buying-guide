// The shape of one bracelet link, shared by bracelet.js (24 plain links) and clasp.js (the two engraved ones).
// A link is one piece of titanium across the whole band: a brushed top with a soft bow, a polished chamfer along each
// side, brushed side faces, and at the end away from the head a notch with a polished bevel. Its lower tongue reaches
// back into the notch of the piece before it. A clasp link has no notch but a V-groove of the same outline across it.
//
// A link's own frame: x across (3 o'clock on the 12 half), s along the band from its joint, n outward. place() puts it in
// the watch's frame on the half towards 12; the other half is the same turned half a turn about the watch's axis.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, roundPoly, BRUSH_TILE } from '../../kit/geo.js';
import { notch } from './dims.js';
import { BAND, linkSide } from './band.js';
import { engraved, lines } from './engrave.js';

export const NOTCH_DEPTH = 2.05;       // [R]
export const PAD_IN = 1.15, PAD_OUT = 2.75;   // [R] the pad on the wrist side, from the joint: this far back, this far on
const CORE_LOW = 0.3;                  // depth of the grooves on the wrist side
/** The groove across a clasp link, distances from the seam: its middle stretch and its two arms. [R] clasp picture, 45 px/mm. */
export const GROOVE = { mid: 5.1, arm: 3.77, inX: 4.65, outX: 6.6, half: 0.58, deep: 0.6, round: 0.7 };

/** (x, s, n) of link k to the watch's frame. */
export function placer(L, k) {
  const [py, pz] = L.pins[k], h = k < L.heading.length ? L.heading[k] : L.headHeading, c = Math.cos(h), w = Math.sin(h);
  return (x, s, n, t = []) => { t[0] = x; t[1] = py + s * c - n * w; t[2] = pz + s * w + n * c; return t; };
}

/** Points [x, v] across the piece from -to to +to along an outline symmetrical in x, given for x >= 0; `extra` adds more on long stretches. */
function across(right, round, to) {
  const poly = roundPoly([[-to - 1, right[right.length - 1][1], 0], ...right.slice().reverse().map(p => [-p[0], p[1], round]), ...right.map(p => [p[0], p[1], round]), [to + 1, right[right.length - 1][1], 0], [0, -50, 0]], 0, 7).slice(0, -1);
  const out = [];
  for (let i = 0; i + 1 < poly.length; i++) {
    const a = poly[i], b = poly[i + 1], m = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / 0.7));
    for (let j = 0; j < m; j++) out.push([a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m]);
  }
  const cut = out.filter(p => Math.abs(p[0]) < to - 1e-3), v = right[right.length - 1][1];
  return [[-to, v], ...cut, [to, v]];
}

/**
 * Link k of the solved loop L as lists of geometries by finish: { ti, ao, pol, gap }. ao carries vertex greys (F.tiAO).
 *   seam    true for a clasp link: straight far end, groove across it
 *   engrave a clasp link's engraving: { dist(x, y), at, halfX, halfY, step }, y towards the seam, `at` its middle's distance from the seam
 *   tab     true for link 0: its tongue is made by bracelet.js (the bent end tab)
 */
export function makeLink(L, k, { seam = false, tab = false, engrave = null, o = BAND } = {}) {
  const out = { ti: [], ao: [], pol: [], gap: [] }, at = placer(L, k), v = linkSide(L, k, o), len = v.len, N = o.segments;
  const h0 = o.half[k], h1 = o.half[Math.min(N, k + 1)], c0 = o.crown[k], c1 = o.crown[Math.min(N, k + 1)];
  const hw = (s) => h0 + (h1 - h0) * Math.min(1, Math.max(0, s / len)), tw = (s) => hw(s) - o.chamfer;
  /** The same on a clasp link, whose brushed panels have rounded outer corners. */
  const R = 0.85, twE = (s) => { if (!seam) return tw(s); const d = Math.max(0, Math.min(s - v.s0, v.s1 - s)); return tw(s) - (d < R ? R - Math.sqrt(Math.max(0, R * R - (R - d) ** 2)) : 0) * 0.9; };
  const bow = (s) => c0 + (c1 - c0) * s / len;
  const side = (s) => v.topAt(s), top = (x, s) => side(s) + bow(s) * (1 - (x / tw(s)) ** 2);
  const seed = (k * 3.7) % 9;                       // each link's grain is its own
  const uvA = (x, s) => [(s + seed) / BRUSH_TILE, (x + seed) / BRUSH_TILE];
  /** A patch from a function (i, j) -> [x, s, n]; the outside is on the left of i x j unless flipped. */
  const patch = (list, ni, nj, f, { flip = false, uv = null, color = null } = {}) => {
    const q = [];
    list.push(gridGeo(ni, nj, (i, j, t) => { const p = f(i, j); at(p[0], p[1], p[2], t); }, (i, j, t) => { const p = f(i, j), w = uv ? uv(p) : uvA(p[0], p[1]); t[0] = w[0]; t[1] = w[1]; },
      { flip, color: color ? (i, j, t) => { const g = color(f(i, j), i, j); t[0] = t[1] = t[2] = g; } : null }));
    return q;
  };
  const lerp = (a, b, t) => a + (b - a) * t, NJ = 9;

  // --- the far edge of the brushed top: straight with the notch in it, or the near rim of the groove -------------------------
  const e = 0.1;                                    // fine bright edge at the ends that carry no notch
  const nt = notch(h1, NOTCH_DEPTH), g = GROOVE, gs = (d) => len - d;
  const line = seam
    ? across([[g.inX, gs(g.mid)], [g.outX, gs(g.arm)], [tw(gs(g.arm)), gs(g.arm)]], g.round, tw(gs(g.arm)))
    : across([[nt.floor, v.s1 - nt.depth], [nt.mouth, v.s1 - e], [tw(v.s1), v.s1 - e]], nt.round, tw(v.s1));
  const ni = line.length;
  /** Plan normal of the line at i, toward +s. */
  const nrm = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(ni - 1, i + 1)], dx = b[0] - a[0], ds = b[1] - a[1], l = Math.hypot(dx, ds); return [-ds / l, dx / l]; });
  const u = (i) => line[i][0] / line[ni - 1][0];    // -1 to 1 across the brushed top
  const off = (i, d) => { const s = line[i][1] + nrm[i][1] * d, x = line[i][0] + nrm[i][0] * d; return [x, s]; };
  // the brushed top, near end to that edge
  const farS = (i) => (seam ? off(i, -g.half)[1] : line[i][1]), farX = (i) => (seam ? off(i, -g.half)[0] : line[i][0]);
  const nearS = v.s0 + e;
  const ND = seam ? 15 : NJ, ease = (t) => (seam ? 1 - Math.cos(Math.PI / 2 * t) : t);      // closer together at the rounded end
  patch(out.ti, ni, ND, (i, j) => { const t = ease(j / (ND - 1)), s = lerp(nearS, farS(i), t), x = u(i) * twE(s) + (farX(i) - u(i) * twE(farS(i))) * t * t; return [x, s, top(x, s)]; });
  // its fine near edge
  patch(out.pol, ni, 2, (i, j) => { const x = u(i) * twE(nearS); const n = top(x, nearS); return j ? [x, nearS, n] : [x, v.start(n - e), n - e]; });

  // --- polished chamfers and brushed sides -------------------------------------------------------------------------------------
  const drop = o.chamferDrop, r = o.lipUnder;
  for (const m of [1, -1]) {
    const runs = seam ? [[v.s0, (q) => gs(g.arm) - g.half * (1 - q)], [(q) => gs(g.arm) + g.half * (1 - q), v.s1]] : [[v.s0, v.s1]];
    for (const [a, b] of runs) {
      const A = typeof a === 'function' ? a : () => a, B = typeof b === 'function' ? b : () => b;
      patch(out.pol, 7, ND, (i, j) => { const q = i / 6, t = j / (ND - 1), s = lerp(A(q), B(q), a === v.s0 ? ease(t) : 1 - ease(1 - t)), x = twE(s); return [m * lerp(x, hw(s), q), s, lerp(top(x, s), side(s) - drop, q)]; }, { flip: m < 0 });
    }
    // side face with a soft foot
    const foot = [[0, 0], [0.012, -0.35], [0.012, -1.0], [0.006, -(o.up - drop + o.down - r)]].map(([x, d]) => [x, d]);
    const P = []; for (const f of foot) P.push([f[0], f[1]]);
    for (let i = 1; i <= 5; i++) { const a = Math.PI / 2 * i / 5; P.push([-r + r * Math.cos(a), 0, -o.down + r - r * Math.sin(a)]); }
    const nAt = (p, s) => (p.length === 3 ? p[2] : lerp(side(s) - drop, -o.down + r, -p[1] / (o.up - drop + o.down - r)));
    patch(out.ti, P.length, NJ, (i, j) => { const p = P[i]; let s = lerp(v.s0, v.s1, j / (NJ - 1)); const n = nAt(p, s); s = lerp(v.start(n), v.end(n), j / (NJ - 1)); return [m * (hw(s) + p[0]), s, n]; },
      { flip: m < 0, uv: (p) => [(p[1] + seed) / BRUSH_TILE, (p[2] + seed * 2) / BRUSH_TILE] });
  }

  // --- the notch's bevel, or the groove ------------------------------------------------------------------------------------------
  const deep = (o.up + o.down) - 0.3;
  if (!seam) {
    const slope = nt.drop / nt.bevel, lim = v.s1;
    const reach = (i) => { const nS = nrm[i][1]; return Math.min(nt.bevel, nS > 1e-6 ? (lim - line[i][1]) / nS : nt.bevel); };
    // the floor's round corners are tighter than the bevel is wide, so its lower edge comes together there in one point
    const a = [nt.floor, v.s1 - nt.depth], b = [nt.mouth, v.s1 - e], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, us = (b[1] - a[1]) / l;
    const meet = a[0] - nt.bevel * (1 - ux) / us, sMeet = a[1] + nt.bevel;
    const F = (i) => {
      const d = reach(i), E = top(line[i][0], line[i][1]); let [x, s] = off(i, d);
      if (Math.abs(line[i][0]) < (a[0] + b[0]) / 2) {
        const side = Math.sign(line[i][0]) || 1, nS = nrm[i][1], q = nS > 0.9999 ? Math.min(Math.abs(x), meet) : nS < ux + 1e-3 ? Math.max(Math.abs(x), meet) : meet;
        if (q !== Math.abs(x) || (nS <= 0.9999 && nS >= ux + 1e-3)) { x = side * q; s = sMeet; }
      }
      return [x, s, E - slope * d];
    };
    patch(out.pol, ni, 5, (i, j) => { const E = [line[i][0], line[i][1], top(line[i][0], line[i][1])], f = F(i), t = j / 4; return [lerp(E[0], f[0], t), lerp(E[1], f[1], t), lerp(E[2], f[2], t)]; });
    // its normals by rule: where the lower edge comes together in a point a grid has none of its own
    const nb = out.pol[out.pol.length - 1].attributes.normal, o0 = at(0, 0, 0), hy = Math.hypot(1, slope);
    for (let i = 0; i < ni; i++) for (let j = 0; j < 5; j++) { const q = at(nrm[i][0] * slope / hy, nrm[i][1] * slope / hy, 1 / hy); nb.setXYZ(i * 5 + j, q[0] - o0[0], q[1] - o0[1], q[2] - o0[2]); }
    // the wall under the bevel and the far end face
    patch(out.ao, ni, 4, (i, j) => { const f = F(i), n = lerp(f[2], -o.down + CORE_LOW + 0.05, j / 3), s = f[1] >= lim - 0.02 ? v.end(n) : f[1]; return [f[0], s, n]; }, { color: (p, i, j) => [0.42, 0.16, 0.1, 0.1][j] });
    // the same end face under each chamfer
    for (const m of [1, -1]) patch(out.ao, 3, 3, (i, j) => { const q = i / 2, n = lerp(side(v.s1) - drop * q - 0.01, -o.down + r * 0.4, j / 2); return [m * lerp(tw(v.s1), hw(v.s1), q), v.end(n), n]; }, { flip: m < 0, color: (p, i, j) => [0.35, 0.12, 0.1][j] });
  } else {
    const val = (i) => [line[i][0], line[i][1], top(line[i][0], line[i][1]) - g.deep];
    for (const m of [-1, 1]) {
      patch(out.pol, ni, 4, (i, j) => { const [x, s] = off(i, m * g.half), R = [x, s, top(x, s)], V = val(i), t = j / 3; return [lerp(R[0], V[0], t), lerp(R[1], V[1], t), lerp(R[2], V[2], t)]; }, { flip: m > 0 });
      // the groove runs out to a point across each chamfer
      for (const q of [1, -1]) patch(out.pol, 5, 3, (i, j) => { const w = i / 4, s = gs(g.arm) + m * g.half * (1 - w) * (1 - j / 2), x = q * lerp(tw(s), hw(s), w); return [x, s, side(s) - drop * w - g.deep * (1 - w) * (j / 2)]; }, { flip: (m > 0) !== (q < 0) });
    }
    // the panel between the groove and the seam, with the engraving sunk in it
    const G = engrave || { dist: () => 1, at: 2.3, halfX: 1, halfY: 1, step: 0.5 }, E = v.s1 - e, mid = len - G.at;
    const rim = line.map((p, i) => off(i, g.half)), rimS = (x) => { let i = 0; while (i < ni - 2 && rim[i + 1][0] < x) i++; const [p, q] = [rim[i], rim[i + 1]]; return p[1] + (q[1] - p[1]) * Math.min(1, Math.max(0, (x - p[0]) / (q[0] - p[0] || 1))); };
    const outer = rim[ni - 1][0], xs = [...rim.map(p => p[0]).filter(x => x < -G.halfX - 0.02), ...lines(-G.halfX, -G.halfX, G.halfX, G.halfX, G.step, 1).slice(0, -1), ...rim.map(p => p[0]).filter(x => x > G.halfX + 0.02)];
    const bands = [5, Math.ceil(2 * G.halfY / G.step), 8], ys = Array.from({ length: bands[0] + bands[1] + bands[2] + 1 }, (_, j) => j);
    const sAt = (x, j) => {
      const s0 = rimS(x), a0 = Math.max(s0 + 0.05, mid - G.halfY), a1 = mid + G.halfY, [p, q, w] = bands;
      return j <= p ? lerp(s0, a0, j / p) : j <= p + q ? lerp(a0, a1, (j - p) / q) : lerp(a1, E, Math.sin(Math.PI / 2 * (j - p - q) / w));
    };
    const where = (x, j) => { const s = sAt(x, j), t = Math.max(0, (s - rimS(x)) / (E - rimS(x))), far = Math.abs(x) > G.halfX ? Math.sign(x) * (G.halfX + (Math.abs(x) - G.halfX) * (twE(s) - G.halfX) / (outer - G.halfX)) : x; return [x + (far - x) * Math.min(1, t * 4), s]; };
    out.ao.push(engraved({ xs, ys, depth: 0.14, slope: 0.07, dist: (x, j) => { const [X, s] = where(x, j); return Math.abs(X) > G.halfX ? 1 : G.dist(X, s - mid); },
      place: (x, j, h, t) => { const [X, s] = where(x, j); at(X, s, top(X, s) + h, t); }, uv: (x, j) => { const [X, s] = where(x, j); return uvA(X, s); } }));
    patch(out.pol, ni, 2, (i, j) => { const x = u(i) * twE(E); return j ? [x, v.s1, top(x, v.s1) - e] : [x, E, top(x, E)]; });
    patch(out.ao, 13, 4, (i, j) => { const x = lerp(-hw(v.s1), hw(v.s1), i / 12), n = lerp(side(v.s1) - e - (Math.abs(i - 6) === 6 ? drop : 0), -o.down + r * 0.4, j / 3); return [x, v.end(n), n]; }, { color: (p, i, j) => [0.4, 0.15, 0.1, 0.1][j] });
  }
  // --- near end face: seen above the tongue through the notch before it ---------------------------------------------------------
  patch(out.ao, 25, 5, (i, j) => { const w = (i / 12 - 1) * hw(v.s0), n = lerp(Math.abs(w) > tw(v.s0) ? side(v.s0) - drop * (Math.abs(w) - tw(v.s0)) / o.chamfer - 0.02 : top(w, v.s0) - e - 0.02, -o.down + r * 0.3, j / 4); return [w, v.start(n), n]; },
    { flip: true, uv: (p) => [(p[2] + seed) / BRUSH_TILE, (p[0] + seed) / BRUSH_TILE], color: (p, i, j) => [0.5, 0.34, 0.2, 0.08, 0.04][j] });   // lit at its upper edge, dark at its foot, as on the maker's front picture

  // --- the part of the tongue that shows in the notch before it: it runs on under the bevel, and darkens in the last bit before
  // it. The page's own shadow is grainy in so narrow a slot, so this list takes none (bracelet.js).
  const foot = k ? -(NOTCH_DEPTH - nt.bevel) : -0.45, halfT = padHalf(k, o), nT = o.up - o.tongue + 0.012;
  const shade = (x, s) => { const d = Math.min(s - foot, (h0 - 5.75 + (s - foot) * 1.146 - Math.abs(x)) * 0.66), q = Math.min(1, Math.max(0, (d + 0.05) / (k ? 0.4 : 0.28))); return 0.28 + 0.72 * q * q * (3 - 2 * q); };
  patch(out.ao, 61, 23, (i, j) => [(i / 30 - 1) * halfT, lerp(-1.45, 0.12, j / 22), nT], { uv: (p) => [(p[1] + k * 2.3) / BRUSH_TILE, (p[0] + 4) / BRUSH_TILE], color: (p) => shade(p[0], p[1]) });

  // --- the wrist side: two ears level with the pad, a groove round the pad ---------------------------------------------------
  const pad = padHalf(k, o), earIn = pad + 0.14;
  for (const m of [1, -1]) {
    patch(out.ti, 4, NJ, (i, j) => { const s = lerp(v.start(-o.down), v.end(-o.down), j / (NJ - 1)); return [m * lerp(earIn, hw(s) - r, i / 3), s, -o.down]; }, { flip: m > 0 });
    patch(out.gap, 2, 2, (i, j) => { const s = j ? v.end(-o.down) : v.start(-o.down); return [m * earIn, s, -o.down + (i ? CORE_LOW : 0)]; }, { flip: m < 0 });
  }
  // the pad (with the tongue it is one plate), then the web between the ears: level with them, a dark line each side of it
  if (!tab) out.ti.push(...tongue(L, k, { from: v.start(0) - PAD_IN, to: PAD_OUT, o }));
  const w0 = PAD_OUT + 0.14, w1 = seam ? v.end(-o.down) : len - PAD_IN - 0.12;
  const flat = { flip: true, color: () => 0.72 };       // its light is painted too: the page's shadow is grainy on so narrow a strip
  patch(out.ao, 2, 2, (i, j) => [(i ? 1 : -1) * earIn, j ? w1 : w0, -o.down], flat);
  if (tab) {                                        // link 0 has a second web between the end tab and its own pad
    const t1 = 0.56;
    patch(out.ao, 2, 2, (i, j) => [(i ? 1 : -1) * earIn, j ? t1 : v.start(-o.down), -o.down], flat);
    patch(out.ti, 2, 2, (i, j) => [(i ? 1 : -1) * earIn, t1, -o.down + (j ? CORE_LOW : 0)], { flip: true });
  }
  for (const [s, f] of [[w0, false], [w1, true]]) patch(out.ti, 2, 2, (i, j) => [(i ? 1 : -1) * earIn, s, -o.down + (j ? CORE_LOW : 0)], { flip: f });

  // --- the dark core: a closed body just inside the skin, so a hairline or a groove never shows daylight or a back face -------
  // It runs to half a gap past both joints; where it lies under the notch it stays below the tongue that shows there.
  const side0 = (s) => hw(s) - 0.14, lowN = -o.down + CORE_LOW, S0 = v.start(0) - (tab ? -0.3 : 0.12), S1 = len + (k < N ? 0.02 : 0);
  const sec = (s) => { const h = side0(s), hi = Math.min(o.up - o.tongue - 0.06, side(s) - drop - 0.12); return [[h, lowN], [h, hi], [-h, hi], [-h, lowN]]; };
  patch(out.gap, 2, 5, (i, j) => { const s = i ? S1 : S0, p = sec(s)[j % 4]; return [p[0], s, p[1]]; });
  for (const [s, f] of [[S0, true], [S1, false]]) patch(out.gap, 2, 2, (i, j) => { const p = sec(s); return i ? (j ? [p[1][0], s, p[1][1]] : [p[0][0], s, p[0][1]]) : (j ? [p[2][0], s, p[2][1]] : [p[3][0], s, p[3][1]]); }, { flip: !f });
  // and beside the notch, up behind the hairline between the two tops
  if (!seam) for (const m of [1, -1]) {
    const x0 = nt.mouth + 0.35, x1 = tw(v.s1) + 0.35, y0 = len - 0.35, y1 = len + 0.02, n0 = 0.2, n1 = side(v.s1) - 0.42;
    patch(out.gap, 2, 3, (i, j) => [m * (i ? x1 : x0), j === 0 ? y1 : j === 1 ? y1 : y0, j === 0 ? n0 : n1], { flip: m > 0 });
  }
  return out;
}

/** Half the width of the pad on the wrist side, which is also the tongue's: it just fills the notch's mouth. */
export const padHalf = (k, o = BAND) => o.half[k] - 3.0;

/** The tongue and the pad it is part of: one plate with round corners, from s = from to s = to in link k's frame. */
export function tongue(L, k, { from, to, o = BAND, half = padHalf(k, o), top = o.up - o.tongue, low = -o.down, round = 0.9 }) {
  const at = placer(L, k), poly = roundPoly([[-half, from], [half, from], [half, to], [-half, to]], round, 6), n = poly.length, out = [], b = 0.09;
  const inner = roundPoly([[-half + b, from + b], [half - b, from + b], [half - b, to - b], [-half + b, to - b]], round - 0.08, 6);
  const wall = (A, zA, B, zB) => out.push(gridGeo(n, 2, (i, j, t) => { const p = j ? B[i] : A[i]; at(p[0], p[1], j ? zB : zA, t); }, (i, j, t) => { t[0] = (j ? zB : zA) / BRUSH_TILE; t[1] = i / n; }, { closedI: true }));
  wall(poly, low + b, poly, top - b); wall(poly, top - b, inner, top); wall(inner, low, poly, low + b);
  const shape = new THREE.ShapeGeometry(new THREE.Shape(inner.map(p => new THREE.Vector2(p[0], p[1]))));
  for (const [z, up] of [[top, true], [low, false]]) {
    const g = shape.clone(), P = g.attributes.position, U = g.attributes.uv, Nn = g.attributes.normal, t = [], a = at(0, 0, 0), c = at(0, 0, 1);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), s = P.getY(i); at(x, s, z, t); P.setXYZ(i, ...t); U.setXY(i, (s + k * 2.3) / BRUSH_TILE, (x + 4) / BRUSH_TILE); const f = up ? 1 : -1; Nn.setXYZ(i, 0, f * (c[1] - a[1]), f * (c[2] - a[2])); }
    if (!up) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; } }
    out.push(g);
  }
  return out;
}
