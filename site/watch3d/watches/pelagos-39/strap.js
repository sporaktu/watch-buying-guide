// The Pelagos 39's black rubber strap: two moulded pieces, their titanium end pieces between the lugs, and the two
// rubber keepers. The first half of this file is the strap as numbers (solveStrap), which loads in node and which
// buckle.js builds from too; the second half makes the surfaces.
//
// Both pieces are curves in the (y, z) plane, each measured by its own length from the end of its shoulders, mm. They only
// ever bend one way, round the wrist, so the worn strap has no hollow in its outline:
//   short piece  u, from the 12 o'clock lugs to the buckle's pivot P (u = uP) and a little past it.
//   long piece   s, from the 6 o'clock lugs. It hangs lower than the short one by the lap, passes under the buckle's outer
//                bar, dead straight for `head` either side of the bottom of the wrist, where the rigid buckle lies, the tang
//                coming out through one of its holes; then it follows the outside of the short piece to its tip, inside both
//                keepers.
// Lengths marked [R] are read off ref/r2-rubber-strap-full-length-front-ablogtowatch.jpg at 33.9 px/mm, as distances d
// from the watch's centre with the strap laid flat; d = FLAT0 + u on the short piece and FLAT0 + s on the long one.
import * as THREE from '../../vendor/three.module.js';
import { bothSides } from '../../kit/both-sides.js';
import { DEG, solveLoop, checkLoop } from '../../kit/loop.js';
import { BRUSH_TILE, roundPoly, insetPoly } from '../../kit/geo.js';
import { D, lugPoint, lugUnder } from './dims.js';

const FLAT0 = 22.85;
const flat = (d) => d - FLAT0;

/** NOT IN DIMS: every figure here, mm. [R] read off a picture, [E] estimate. */
export const STRAP = {
  segments: 64,
  head: 13,                   // [E] straight run each side of the bottom, under the buckle
  heading0: -46 * DEG,        // [R] slope of the centre band from under the end piece (y 20.9, z 2.5) to the lug's nose
  topAtLug: [FLAT0, 0.5],     // [R] (y, z) of the outer face at u = 0, level with the shoulders' ends
  base: 0.5, peak: 0.7, spread: 0.35, second: 0,   // [E] how the bend is shared out: gentle over the wrist, tighter below
  // width by the flat distance d, [R] each at the row named
  widthShort: [[22.8, 20.6], [28, 20.44], [35, 19.35], [45, 18.65], [55, 18.45], [71, 18.37], [84, 18.3], [87.5, 17.86], [95, 17.86]],
  widthLong: [[22.8, 20.6], [30, 19.73], [35, 18.94], [40, 18.4], [45, 18.05], [50, 17.9], [60, 17.7], [110, 17.65], [130.3, 17.5], [140, 17.5]],
  band: [[22.8, 10.06], [60, 10.0], [90, 9.9], [130, 9.7], [140, 9.7]],         // [R] the raised centre band
  step: 0.32,                 // [E] the groove beside the band is this deep...
  stepOuter: 0.14,            // [E] ...and the side strips rise to this much under the band at their outer edge
  thickLug: 3.8,              // [E]
  thickShort: 2.9,            // [R] the rounded end by the buckle: 72 px at 24.6 px/mm in the Fratello picture
  thickLong: 2.75,            // [E]
  thinBy: 42,                 // [E] thins to that over this length from the lugs
  pivot: flat(89.7),          // [R] buckle's pivot: the round end of its arms is at d 87.8
  shortEnd: flat(92.25),      // [R]
  slotEnd: -3.3,              // [R] the tang's slot, this far along from P; 2.7 wide
  slotW: 2.7,
  tip: flat(138.5),           // [R]
  tipStart: flat(130.1),      // [R] where the straight sides end
  tongueTop: flat(133.7),     // [R] the band's top face ends here in a round...
  tongueFoot: flat(134.9),    // [R] ...and its sloping lip here
  holes: 11, hole0: flat(60.95), holePitch: 5.904,                              // [R] eleven, d 60.95 to 119.99
  holeW: 2.4, holeL: 2.03, holeR: 0.35,                                         // [R]
  inHole: 7,                  // the tang is in this one, counted from 0 at the lugs
  holeStretch: 0.5,           // [E] the tang pulls the rubber: the hole it is in is longer by this
  tangAt: 7.7,                // [R] the tang crosses the long piece this far on from P, half way up its bend
  lapGap: 0.08,               // [E] air between the two pieces
  keeperL: 7.35, keeperW: 21.8,                                                 // [R]
  keepers: [flat(83.7), flat(76.1)],   // [R] 84.4 and 76.8, slid 0.7 along here to stand clear of the buckle's arms
  keeperYaw: [0, 2.4 * DEG],  // [E] the loose one sits a little askew, which is the slanted joint in the Fratello picture
  keeperWall: 1.5, keeperSide: 1.45, keeperAir: 0.1, keeperR: 2.0,              // [R] Fratello picture, within 0.3
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
/** A smooth line through a table of [x, y] (monotone, so it does not ripple). */
function table(t, x) {
  const n = t.length;
  if (x <= t[0][0]) return t[0][1];
  if (x >= t[n - 1][0]) return t[n - 1][1];
  let i = 0;
  while (x > t[i + 1][0]) i++;
  const d = (k) => (k < 0 || k > n - 2 ? 0 : (t[k + 1][1] - t[k][1]) / (t[k + 1][0] - t[k][0]));
  const m = (k) => { const a = d(k - 1), b = d(k); return k === 0 || k === n - 1 ? 0 : a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = t[i + 1][0] - t[i][0], q = (x - t[i][0]) / h, q2 = q * q, q3 = q2 * q;
  return (2 * q3 - 3 * q2 + 1) * t[i][1] + (q3 - 2 * q2 + q) * h * m(i) + (3 * q2 - 2 * q3) * t[i + 1][1] + (q3 - q2) * h * m(i + 1);
}

/** Width, centre band and thickness at a distance s along either piece ('short' or 'long'). */
export function sizes(piece, o = STRAP) {
  const w = piece === 'short' ? o.widthShort : o.widthLong, thin = piece === 'short' ? o.thickShort : o.thickLong;
  return {
    width: (s) => table(w, s + FLAT0),
    band: (s) => table(o.band, s + FLAT0),
    thick: (s) => mix(o.thickLug, thin, smooth(s / o.thinBy)),
  };
}

/**
 * Solve the strap. Returns { shortHalf, longHalf, short, long, buckle, holes, sTang, uTip, lap, failures, summary }.
 *   short.at(u), long.at(s)   the piece's centre line: { y, z, ty, tz, ny, nz, k }, the unit tangent away from its lugs, the
 *                             unit normal away from the wrist, and the bend k (1 / radius, positive round the wrist)
 *   buckle.at(a)              the short piece's line run straight on, a mm from the pivot P towards 6 o'clock
 *   buckle.lift               how far outside that line the long piece's centre line lies, all along the buckle
 *   buckle.sAt(a)             the place on the long piece level with a
 */
export function solveStrap(o = STRAP) {
  const failures = [], S = sizes('short', o), G = sizes('long', o);
  const uP = o.pivot, N = o.segments, sTang = o.hole0 + o.inHole * o.holePitch;
  const lap = (S.thick(uP) + G.thick(o.tipStart)) / 2 + o.lapGap;

  const n0 = [-Math.sin(o.heading0), Math.cos(o.heading0)], t0 = o.thickLug / 2;
  const pin0 = [o.topAtLug[0] - n0[0] * t0, o.topAtLug[1] - n0[1] * t0];
  const solve = (half) => solveLoop({ ...o, pitch: (half - o.head) / N, pin0 });

  // The hole the tang is in fixes the length of the two pieces together; the lap between them at the bottom of the wrist
  // fixes how it is shared out.
  const total = uP + o.tangAt + sTang, deep = (h) => solve(h).pins[N][1];
  let h0 = total / 2 - 6, h1 = total / 2;
  for (let i = 0; i < 40; i++) { const h = (h0 + h1) / 2; if (deep(h) - deep(total - h) < lap) h1 = h; else h0 = h; }
  const shortHalf = (h0 + h1) / 2, longHalf = total - shortHalf;

  /** One solved side by distance, its heading blended across the joints; before 0 it runs straight on, up under the bezel. */
  const side = (half) => {
    const L = solve(half), pitch = (half - o.head) / N;
    failures.push(...checkLoop(L));
    const at = (u) => {
      let y, z, th;
      if (u < 0) { y = pin0[0] + u * Math.cos(o.heading0); z = pin0[1] + u * Math.sin(o.heading0); th = o.heading0; }
      else if (u >= half - o.head) { y = half - u; z = L.pins[N][1]; th = -Math.PI; }
      else {
        const k = Math.min(N - 1, Math.floor(u / pitch)), f = u / pitch - k, a = L.pins[k], b = L.pins[k + 1];
        const h = L.heading[k], hp = k > 0 ? L.heading[k - 1] : h, hn = k < N - 1 ? L.heading[k + 1] : -Math.PI;
        y = mix(a[0], b[0], f); z = mix(a[1], b[1], f);
        th = f < 0.5 ? mix((hp + h) / 2, h, f * 2) : mix(h, (h + hn) / 2, f * 2 - 1);
      }
      const c = Math.cos(th), s = Math.sin(th);
      return { y, z, ty: c, tz: s, ny: -s, nz: c };
    };
    return { L, pitch, at };
  };
  const A = side(shortHalf), C = side(longHalf), loop = A.at;

  // The long piece: its own side as far as the bottom, then the short piece's line moved out by the lap, walked in small
  // steps so that s is its own true length.
  const pts = [];
  {
    let s = longHalf, p = null;
    for (let u = shortHalf; u > 4 && s < o.tip + 1; u -= 0.1) {
      const q = loop(u), y = q.y + q.ny * lap, z = q.z + q.nz * lap;
      if (p) s += Math.hypot(y - p.y, z - p.z);
      p = { y, z, s, u };
      pts.push(p);
    }
  }
  const longAt = (s) => {
    if (s <= longHalf) { const q = C.at(s); return { y: -q.y, z: q.z, ty: -q.ty, tz: q.tz, ny: -q.ny, nz: q.nz, u: shortHalf + longHalf - s }; }
    let a = 0, b = pts.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (pts[m].s <= s) a = m; else b = m; }
    const u = mix(pts[a].u, pts[b].u, (s - pts[a].s) / (pts[b].s - pts[a].s)), q = loop(u);
    return { y: q.y + q.ny * lap, z: q.z + q.nz * lap, ty: -q.ty, tz: -q.tz, ny: q.ny, nz: q.nz, u };
  };
  const withBend = (at, turn) => (s) => {
    const p = at(s), a = at(s - 0.4), b = at(s + 0.4);
    p.k = turn * (a.ty * b.tz - a.tz * b.ty) / 0.8;
    return p;
  };
  const shortAt = withBend(loop, -1), at = withBend(longAt, 1);
  const holes = Array.from({ length: o.holes }, (_, i) => o.hole0 + i * o.holePitch);
  const uTip = longAt(o.tip).u;

  // --- checks ---
  const need = (ok, text) => { if (!ok) failures.push(text); };
  const point = (p, h) => [p.y + p.ny * h, p.z + p.nz * h];
  need(Math.abs(loop(shortHalf).z - C.at(longHalf).z - lap) < 1e-6, 'the two pieces do not meet at the bottom of the wrist');
  need(Math.abs(loop(0).y + loop(0).ny * t0 - o.topAtLug[0]) < 1e-6, 'the strap does not start at the shoulders');
  // no kink: the inside of each bend must stay a bend, not a fold
  for (const [name, f, G2, end] of [['short', shortAt, S, o.shortEnd], ['long', at, G, o.tip]]) {
    let worst = 0, where = 0, least = 0, hollow = 0;
    for (let s = 1; s < end - 0.5; s += 0.5) { const k = Math.abs(f(s).k) * G2.thick(s) / 2; if (k > worst) { worst = k; where = s; } }
    // the hollow is looked for in the places themselves, not in the tangents the path reports
    for (let s = 2; s < end - 2; s += 0.5) {
      const [p, q, r] = [s - 1.5, s, s + 1.5].map(f), b = (name === 'short' ? -1 : 1) * ((q.y - p.y) * (r.z - q.z) - (q.z - p.z) * (r.y - q.y));
      if (b < least) { least = b; hollow = s; }
    }
    need(worst < 0.3, `the ${name} piece bends too sharply (${worst.toFixed(2)} of its thickness) at ${where.toFixed(1)}`);
    need(least > -2e-3, `the ${name} piece has a hollow in it at ${hollow.toFixed(1)}`);
  }
  // no layer through another: the long piece's under face against the short piece's outer face
  let air = Infinity;
  const under = [], over = [];
  for (let s = 40; s <= o.tip; s += 0.25) under.push(point(longAt(s), -G.thick(s) / 2));
  for (let u = 2; u <= o.shortEnd - 0.8; u += 0.25) over.push(point(loop(u), S.thick(u) / 2));
  for (const p of under) for (const q of over) air = Math.min(air, Math.hypot(p[0] - q[0], p[1] - q[1]));
  need(air >= 0.05, `the two pieces are ${air.toFixed(3)} apart, under 0.05`);
  // nothing into the case or its back
  for (const [f, G2, end] of [[shortAt, S, o.shortEnd], [at, G, o.tip]]) for (let s = 0; s < end; s += 0.5) for (const h of [-0.5, 0.5]) {
    const p = point(f(s), h * G2.thick(s));
    if (Math.abs(p[0]) < D.caseEndR && p[1] > D.backZ - 0.3) { need(false, `the strap runs into the case at ${s}`); s = end; break; }
  }
  const last = Math.min(...o.keepers) - o.keeperL / 2;
  need(uTip < last - 3, `the tail (tip at u ${uTip.toFixed(1)}) does not come out of the second keeper (${last.toFixed(1)})`);
  need(uTip > 12, `the tail reaches u ${uTip.toFixed(1)}, into the lugs`);
  need(Math.abs(longAt(sTang).u - (uP + o.tangAt)) < 0.05, `the tang is ${(longAt(sTang).u - uP - o.tangAt).toFixed(2)} off its hole`);
  need(uP - 2.5 > shortHalf - o.head && uP + 19.2 < shortHalf + o.head, 'the buckle runs off the straight under the wrist');
  need(o.keepers[0] + o.keeperL / 2 < uP - 1.9, 'the first keeper touches the buckle');
  need(o.keepers[0] - o.keepers[1] > o.keeperL + 0.05, 'the keepers touch');
  need(S.width(0) < D.lugGap - 0.1 && S.width(o.keepers[1]) + 0.2 < o.keeperW - 2 * o.keeperSide, 'the strap is too wide for the lugs or the keepers');

  const wide = (f, h, a, b) => { let m = 0; for (let s = a; s < b; s += 0.5) { const p = f(s); m = Math.max(m, Math.abs(p.y + p.ny * h)); } return m; };
  const summary = {
    shortHalf: +shortHalf.toFixed(2), longHalf: +longHalf.toFixed(2), bottom: +loop(shortHalf).z.toFixed(2), lap: +lap.toFixed(2),
    pin0: pin0.map(v => +v.toFixed(2)), widest12: +wide(shortAt, S.thick(30) / 2, 0, shortHalf).toFixed(2),
    widest6: +wide(at, G.thick(30) / 2, 0, longHalf).toFixed(2), widestTail: +wide(at, G.thick(100) / 2, o.tip - 40, o.tip).toFixed(2),
    tipU: +uTip.toFixed(2), tip: point(longAt(o.tip), 0).map(v => +v.toFixed(2)), air: +air.toFixed(3),
    turnMaxDegPerMm: [A, C].map(q => +(Math.max(...q.L.turns.map(Math.abs)) / DEG / q.pitch).toFixed(2)),
    round: +(total + 2 * (FLAT0 - 2)).toFixed(0),
  };
  return { o, shortHalf, longHalf, failures, summary, holes, sTang, uTip, lap, short: { at: shortAt, ...S }, long: { at, ...G }, buckle: { uP, at: (a) => shortAt(uP + a), lift: lap, sAt: (a) => sTang + o.tangAt - a } };
}

// ---------------------------------------------------------------------------------------------------------------------
// Surfaces

/** Vertices with their own normals, uv and grey, and triangles turned to face the way those normals point. */
export class Skin {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }

  v(p, n, u = 0, w = 0, grey = 1) {
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0] / l, n[1] / l, n[2] / l); this.U.push(u, w); this.C.push(grey, grey, grey);
    return this.P.length / 3 - 1;
  }

  tri(a, b, c) {
    const P = this.P, N = this.N, d = (i, j, k) => P[i * 3 + k] - P[j * 3 + k];
    const ax = d(b, a, 0), ay = d(b, a, 1), az = d(b, a, 2), bx = d(c, a, 0), by = d(c, a, 1), bz = d(c, a, 2);
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
    if (x * x + y * y + z * z < 1e-14) return;
    const s = x * (N[a * 3] + N[b * 3] + N[c * 3]) + y * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + z * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]);
    if (s >= 0) this.I.push(a, b, c); else this.I.push(a, c, b);
  }

  /** Rows of vertex numbers, all the same length, joined up; skip(i, j) leaves a cell out. */
  grid(rows, skip = null) {
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) {
      if (skip && skip(i, j)) continue;
      const [a, b, c, d] = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]];
      this.tri(a, b, c); this.tri(a, c, d);
    }
  }

  /** A flat outline of [a, b] points with holes, filled; make(p) places one point and returns its vertex number. */
  fill(outline, holes, make) {
    const ccw = (l, want) => ((THREE.ShapeUtils.area(l) > 0) === want ? l : l.slice().reverse());
    const V = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
    const out = ccw(V(outline), true), inn = holes.map(h => ccw(V(h), false));
    const id = [out, ...inn].flat().map(p => make([p.x, p.y]));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(out, inn)) this.tri(id[a], id[b], id[c]);
  }

  get triangles() { return this.I.length / 3; }

  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.P, 3)); g.setAttribute('normal', f(this.N, 3));
    g.setAttribute('uv', f(this.U, 2)); g.setAttribute('color', f(this.C, 3));
    g.setIndex(this.I);
    return g;
  }
}

const GRAIN = 5;              // mm covered by one tile of the rubber's fine grain
const EDGE = 0.4, EDGE_IN = 0.55;    // [E] round of the strap's outer and wrist-side long edges
const SHEAR = 2.3;            // [E] the full-width rubber's end face leans under the shoulders: its foot is this far along
const SHEAR_TO = 7;           // the stations are square to the strap again from here on
const EASE_S = [0.06, 0.14, 0.28], ease = (s) => 0.3 * Math.max(0, 1 - s / 0.28) ** 2;   // the side strips' eased ends, [E]
const HOLE_X = 1.9, HOLE_S = 1.75;   // half sizes of the patch that is meshed round each hole

/** Places points given as (x, s along the piece, h outward of its centre line) and normals given the same way. */
function placer(skin, piece) {
  const seen = new Map();
  const frame = (s) => { let f = seen.get(s); if (!f) { f = piece.at(s); seen.set(s, f); } return f; };
  return (x, s, h, n, grey = 1) => {
    const f = frame(s), y = f.y + f.ny * h, z = f.z + f.nz * h;
    return skin.v([x, y, z], [n[0], n[1] * f.ty + n[2] * f.ny, n[1] * f.tz + n[2] * f.nz], x / GRAIN, s / GRAIN, grey);
  };
}

/** Depth of a side strip under the band, t from 0 at the band to 1 at the outer edge: a groove that runs out. */
const strip = (o, t, fade) => -fade * mix(o.step, o.stepOuter, 1 - (1 - t) ** 2);
const stripGrey = (t, fade) => 1 - 0.5 * fade * (1 - smooth(t / 0.3));

/**
 * The long straight part of a piece, from the lugs to the last station: the band, its steps, the side strips, the round
 * edges and the wrist side. `rows` are { s, hT, hB, tilt } (tilt: the outer face's lean at the rounded end, radians);
 * `cols` are the x lines of the middle of both faces; `skip(face, i, x0, x1)` leaves cells of those out.
 */
function body(o, put, piece, rows, cols, fade, skip) {
  const at = (r, x, h, n, grey) => {
    // near the lugs the stations lean: the wrist side starts further along than the outer face
    const f = clamp((h - r.hB) / (r.hT - r.hB), 0, 1), lean = SHEAR * Math.max(0, 1 - r.s / SHEAR_TO);
    return put(x, r.s + (piece.shear ? lean * (1 - f) : 0), h, n, grey);
  };
  const tip = (r, nx, nh) => [nx, Math.abs(nh) * Math.sin(r.tilt), nh * Math.cos(r.tilt)];
  const G = { band: [], under: [], sides: [[], [], []], flank: [[], [], []] };
  for (const r of rows) {
    const w = piece.width(r.s) / 2, b = piece.band(r.s) / 2, fd = fade(r.s), k = Math.min(1, (r.hT - r.hB) / 1.5);
    const e = EDGE * k, ei = EDGE_IN * k, lip = 0.07 * Math.max(fd, 0.02);
    G.band.push([-b + lip, ...cols, b - lip].map(x => at(r, x, r.hT, tip(r, 0, 1))));
    G.under.push([-w + ei, ...cols, w - ei].map(x => at(r, x, r.hB, tip(r, 0, -1))));
    for (const sg of [-1, 1]) {
      const dip = r.dip || 0, dark = dip ? Math.max(0.1, 1 - 3 * dip) : 1, low = r.hT + strip(o, 0, fd), top = r.hT + strip(o, 1, fd) - dip;
      G.sides[sg + 1].push([
        at(r, sg * (b - lip), r.hT, tip(r, 0, 1)), at(r, sg * (b - lip * 0.3), r.hT - lip * 0.3, tip(r, sg * 0.7, 0.7)), at(r, sg * b, r.hT - lip, [sg, 0, 0], 0.9),
        at(r, sg * b, low, [sg, 0, 0], 0.5),
      ]);
      const line = [];
      for (let i = 0; i <= 5; i++) {
        const t = i / 5, x = mix(b, w - e, t), slope = fd * 2 * (o.step - o.stepOuter) * (1 - t) / (w - e - b);
        line.push(at(r, sg * x, r.hT + strip(o, t, fd) - dip, tip(r, -sg * slope, 1), dark * stripGrey(t, fd)));
      }
      for (let i = 1; i <= 4; i++) { const a = i / 4 * Math.PI / 2; line.push(at(r, sg * (w - e + e * Math.sin(a)), top - e + e * Math.cos(a), tip(r, sg * Math.sin(a), Math.cos(a)), dark)); }
      for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; line.push(at(r, sg * (w - ei + ei * Math.cos(a)), r.hB + ei - ei * Math.sin(a), tip(r, sg * Math.cos(a), -Math.sin(a)))); }
      G.flank[sg + 1].push(line);
    }
  }
  const xs = [-Infinity, ...cols, Infinity];
  put.skin.grid(G.band, (i, j) => skip('band', rows[i].s, rows[i + 1].s, xs[j], xs[j + 1]));
  put.skin.grid(G.under, (i, j) => skip('under', rows[i].s, rows[i + 1].s, xs[j], xs[j + 1]));
  for (const k of [0, 2]) { put.skin.grid(G.sides[k]); put.skin.grid(G.flank[k]); }

  // the full-width part's end face, against the shoulders: it has the strap's own outline, so no daylight shows past its edge
  if (piece.shear) {
    const r = rows[0], w = piece.width(0) / 2, b = piece.band(0) / 2, T = r.hT - r.hB, n = [0, -T, -SHEAR], top = r.hT + strip(o, 1, 1) - r.dip, line = [];
    for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; line.push([w - EDGE + EDGE * Math.sin(a), top - EDGE + EDGE * Math.cos(a)]); }
    for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; line.push([w - EDGE_IN + EDGE_IN * Math.cos(a), r.hB + EDGE_IN - EDGE_IN * Math.sin(a)]); }
    for (const sg of [-1, 1]) put.skin.grid(line.map(([x, h]) => [b, x].map(v => at(r, sg * v, h, n, mix(0.5, 0.1, (h - r.hB) / (top - r.hB))))));
  }
}

const ROLL_Y = 21.08;         // [R] the band rolls over here, a dark line short of the cross-bar's nose

/** The band's own run on past the shoulders' ends: up between them to a rolled end, with a tail on in under the cross-bar. */
function tongue(skin, piece, sign) {
  const f = piece.at(0), T = piece.thick(0) / 2, x = piece.band(0) / 2 - 0.02;
  const on = (s, h) => [sign * f.y + (sign * f.ty) * s + sign * f.ny * h, f.z + f.tz * s + f.nz * h];
  const roll = on((ROLL_Y - sign * (f.y + f.ny * T)) / (sign * f.ty), T);
  const line = roundPoly([[...on(0, T), 0], [...roll, 0.35], [ROLL_Y, 1.2, 0.05], [18.95, 1.2, 0], [18.95, on(-1.7, -T)[1] + 0.4, 0.8], [...on(-1.1, -T), 1.2], [...on(SHEAR, -T), 0]], 0, 7);
  const n = line.length, len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  // the tail's top reaches a little into the shoulders, so no daylight shows beside it
  const half = (p) => (p[0] < ROLL_Y + 0.01 && p[1] > 1.1 && p[1] < 1.4 ? x + 0.25 : x), rows = [];
  for (let i = 0; i < n; i++) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], dy = b[0] - a[0], dz = b[1] - a[1];
    // the outline runs from the outer face round the inner end to the wrist side, so outward lies to its right
    rows.push([-half(line[i]), half(line[i])].map(v => skin.v([v, sign * line[i][0], line[i][1]], [0, sign * dz, -dy], v / GRAIN, -len[i] / GRAIN, line[i][1] < roll[1] - 0.5 && line[i][1] > 1.1 ? 0.05 : i > 1 && i < 7 ? 1.35 : 1)));
  }
  skin.grid(rows);
  for (const sg of [-1, 1]) skin.fill(line, [], (p) => skin.v([sg * half(p), sign * p[0], p[1]], [sg, 0, 0], p[0] / GRAIN, p[1] / GRAIN, 0.6));
}

/** A rounded rectangle about (0, c), half sizes a (across) and l (along). */
const rounded = (a, l, r, c = 0, steps = 5) => roundPoly([[a, c - l], [a, c + l], [-a, c + l], [-a, c - l]], r, steps);

/** One real hole: the patch of both faces round it, a small round lip on the outer face, and its walls. */
function hole(o, put, piece, s0, stretch, rowsS) {
  const T = piece.thick(s0) / 2, a = o.holeW / 2, l = o.holeL / 2 + stretch / 2, lip = 0.12;
  const frame = [...rowsS.map(s => [HOLE_X, s]), ...rowsS.slice().reverse().map(s => [-HOLE_X, s])];
  const line = rounded(a, l, o.holeR, s0), wide = rounded(a + lip, l + lip, o.holeR + lip, s0);
  const hT = (s) => piece.thick(s) / 2;
  put.skin.fill(frame, [wide], ([x, s]) => put(x, s, hT(s), [0, 0, 1]));
  put.skin.fill(frame, [line], ([x, s]) => put(x, s, -hT(s), [0, 0, -1]));
  const rings = [], n = line.length;
  const nor = line.map((p, i) => { const q = line[(i + 1) % n], r = line[(i + n - 1) % n], dx = q[0] - r[0], ds = q[1] - r[1], m = Math.hypot(dx, ds); return [-ds / m, dx / m]; });
  const ring = (pts, h, up, grey) => { const v = pts.map((p, i) => put(p[0], p[1], h, [nor[i][0] * (1 - up), nor[i][1] * (1 - up), up], grey)); v.push(v[0]); rings.push(v); };
  ring(wide, T, 1, 1); ring(line.map((p, i) => [mix(p[0], wide[i][0], 0.35), mix(p[1], wide[i][1], 0.35)]), T - 0.035, 0.6, 0.9); ring(line, T - lip, 0, 0.7); ring(line, -T, 0, 0.4);
  put.skin.grid(rings);
}

/** The round end of the long piece: the band ends in a tongue with a sloping lip, and the side strips meet round it. */
function roundTip(o, put, piece) {
  const s0 = o.tipStart, w = piece.width(s0) / 2, b = piece.band(s0) / 2, T = piece.thick(s0) / 2, n = 28;
  const outer = o.tip - s0, foot = o.tongueFoot - s0, face = o.tongueTop - s0;
  const top = [], lip = [], ring = [], under = [];
  for (let i = 0; i <= n; i++) {
    const p = i / n * Math.PI / 2, c = Math.cos(p), q = Math.sin(p);
    const edge = (a, l, inset = 0) => { const m = Math.hypot(c * l, q * a); return [a * c - inset * c * l / m, s0 + l * q - inset * q * a / m, c * l / m, q * a / m]; };
    const F = edge(b, foot), A = edge(b - 0.07, face), run = Math.max(0.07, Math.hypot(F[0] - A[0], F[1] - A[1]));
    top.push([-1, 1].map(sg => put(sg * A[0], A[1], T, [0, 0, 1])));
    for (const sg of [-1, 1]) {
      const d = o.step, slope = [sg * F[2] * d, F[3] * d, run], e = edge(w, outer, EDGE);
      (lip[sg] ||= []).push([put(sg * A[0], A[1], T, slope), put(sg * F[0], F[1], T - o.step, slope, 0.6)]);
      const line = [];
      for (let j = 0; j <= 5; j++) {
        const t = j / 5, sl = 2 * (o.step - o.stepOuter) * (1 - t) / 3.4;
        line.push(put(sg * mix(F[0], e[0], t), mix(F[1], e[1], t), T + strip(o, t, 1), [-sg * e[2] * sl, -e[3] * sl, 1], stripGrey(t, 1)));
      }
      const O = edge(w, outer), h1 = T - o.stepOuter;
      for (let j = 1; j <= 4; j++) { const a = j / 4 * Math.PI / 2, g = EDGE * (1 - Math.sin(a)); line.push(put(sg * (O[0] - g * O[2]), O[1] - g * O[3], h1 - EDGE + EDGE * Math.cos(a), [sg * O[2] * Math.sin(a), O[3] * Math.sin(a), Math.cos(a)])); }
      for (let j = 0; j <= 4; j++) { const a = j / 4 * Math.PI / 2, g = EDGE_IN * (1 - Math.cos(a)); line.push(put(sg * (O[0] - g * O[2]), O[1] - g * O[3], -T + EDGE_IN - EDGE_IN * Math.sin(a), [sg * O[2] * Math.cos(a), O[3] * Math.cos(a), -Math.sin(a)])); }
      (ring[sg] ||= []).push(line);
    }
    const I = edge(w, outer, EDGE_IN);
    under.push([-1, 1].map(sg => put(sg * I[0], I[1], -T, [0, 0, -1])));
  }
  put.skin.grid(top); put.skin.grid(under);
  for (const sg of [-1, 1]) { put.skin.grid(lip[sg]); put.skin.grid(ring[sg]); }
}

/** Stations from a to b about `step` apart, with every place in `must` among them. */
function stations(a, b, step, must = []) {
  const stops = [a, ...must.filter(m => m > a + 1e-6 && m < b - 1e-6).sort((p, q) => p - q), b], out = [a];
  for (let i = 0; i + 1 < stops.length; i++) {
    const n = Math.max(1, Math.round((stops[i + 1] - stops[i]) / step));
    for (let k = 1; k <= n; k++) out.push(k === n ? stops[i + 1] : mix(stops[i], stops[i + 1], k / n));
  }
  return out;
}

/** The raised hands on the wrist side near the lugs: the seconds hand, the hour hand doubled, the seconds hand again. */
function relief(put, piece) {
  // [R] mm, read off ref/r2-caseback-and-strap-underside-fratello.jpg at 52.6 px/mm: [across, along]
  const one = (c, side) => [[c - 1.6, side * 0.8], [c, side * 2.32], [c + 1.6, side * 0.8]];
  const bar = (l, at) => {
    const up = at.flatMap(c => one(c, -1)), down = at.flatMap(c => one(c, 1)).reverse();
    return [[-l, -0.8], ...up, [l, -0.8], [l, 0.8], ...down, [-l, 0.8]];
  };
  const HIGH = 0.28, BEVEL = 0.07;     // [E]
  for (const [outline, s0] of [[bar(7.7, [0]), 4.0], [bar(7.5, [-5, 5]), 8.06], [bar(7.7, [0]), 12.1]]) {
    const c = SHEAR + s0, inner = insetPoly(outline, BEVEL), n = outline.length;
    const h = (s) => -piece.thick(s) / 2;
    put.skin.fill(inner, [], ([x, v]) => put(x, c + v, h(c + v) - HIGH, [0, 0, -1]));
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n, [a, b, p, q] = [outline[i], outline[k], inner[i], inner[k]], dx = b[0] - a[0], ds = b[1] - a[1], m = Math.hypot(dx, ds), nn = [ds / m, -dx / m];
      const e = (z, v, up, g) => put(z[0], c + z[1], h(c + z[1]) - v, [nn[0], nn[1], -up], g);
      put.skin.grid([[e(p, HIGH, 1), e(q, HIGH, 1)], [e(a, HIGH - BEVEL, 1), e(b, HIGH - BEVEL, 1)]]);
      put.skin.grid([[e(a, HIGH - BEVEL, 0), e(b, HIGH - BEVEL, 0)], [e(a, -0.03, 0, 0.55), e(b, -0.03, 0, 0.55)]]);
    }
  }
  for (const sg of [-1, 1]) {          // two small round pads by the shoulders
    const c = SHEAR + 1.6, r = 0.7, dot = Array.from({ length: 20 }, (_, i) => [Math.cos(i / 10 * Math.PI), Math.sin(i / 10 * Math.PI)]);
    const h = -piece.thick(c) / 2, ring = (k, v, up) => { const l = dot.map(([a, b]) => put(sg * 5.9 + a * r * k, c + b * r * k, h - v, [a * (1 - up), b * (1 - up), -up])); return [...l, l[0]]; };
    put.skin.grid([ring(1, -0.03, 0), ring(1, 0.06, 0.3), ring(0.88, 0.1, 1)]);
    put.skin.fill(dot.map(([a, b]) => [a * 0.88, b * 0.88]), [], ([a, b]) => put(sg * 5.9 + a * r, c + b * r, h - 0.1, [0, 0, -1]));
  }
}

/** A keeper: a square rubber loop round both pieces, its long edges softened. */
function keeper(o, put, S, u0, yaw) {
  const T = S.short.thick(u0) / 2, top = S.lap + S.long.thick(o.tipStart) / 2 + o.keeperAir, low = -T - o.keeperAir - 0.05;
  const X = o.keeperW / 2, c = (top + low) / 2, H = (top - low) / 2, steps = 6;
  const out = roundPoly([[X, c - H - o.keeperWall], [X, c + H + o.keeperWall], [-X, c + H + o.keeperWall], [-X, c - H - o.keeperWall]], o.keeperR, steps);
  const inn = roundPoly([[X - o.keeperSide, c - H], [X - o.keeperSide, c + H], [-X + o.keeperSide, c + H], [-X + o.keeperSide, c - H]], 0.6, steps);
  const n = out.length, R = 0.28, L = o.keeperL / 2;
  // round the wall's own section: outer face, end, inner face, end; q is the depth into the wall (mm), v along
  const path = [];
  const W = 1.45;
  for (let i = 1; i < 6; i++) path.push([0, mix(-L + R, L - R, i / 6), -1, 0]);
  for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI / 2; path.push([R - R * Math.cos(a), L - R + R * Math.sin(a), -Math.cos(a), Math.sin(a)]); }
  for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI / 2; path.push([W - R + R * Math.sin(a), L - R + R * Math.cos(a), Math.sin(a), Math.cos(a)]); }
  for (let i = 1; i < 6; i++) path.push([W, mix(L - R, -L + R, i / 6), 1, 0]);
  for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI / 2; path.push([W - R + R * Math.cos(a), -L + R - R * Math.sin(a), Math.cos(a), -Math.sin(a)]); }
  for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI / 2; path.push([R - R * Math.sin(a), -L + R - R * Math.cos(a), -Math.sin(a), -Math.cos(a)]); }
  const rows = [];
  for (let j = 0; j < n; j++) {
    const p = out[j], q = inn[j], a = out[(j + n - 1) % n], b = out[(j + 1) % n], m = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const N = [(b[1] - a[1]) / m, -(b[0] - a[0]) / m], dark = (d) => (d > W - 0.01 ? 0.4 : 1);
    const row = path.map(([d, v, nd, nv]) => {
      const f = d / W, x = mix(p[0], q[0], f), h = mix(p[1], q[1], f);
      return put(x, u0 + v + x * Math.tan(yaw), h, [-N[0] * nd, nv, -N[1] * nd], dark(d));
    });
    row.push(row[0]);
    rows.push(row);
  }
  rows.push(rows[0]);
  put.skin.grid(rows);
}

// ---------------------------------------------------------------------------------------------------------------------
// The titanium end piece: two shoulders level with the lugs, a lower cross-bar between them, a spring-bar lever in each

// NOT IN DIMS: mm; [R] off the strap's front picture and ref/r2-profile-lug-strap-endpiece-ablogtowatch.jpg (69.4 px/mm)
const END = {
  x0: 5.1, x1: 10.45,         // [R] shoulder, inner and lug side
  y1: 22.8,                   // [R] its end
  drop: 0.04, yIn: 14.9,      // as the bracelet's end link: a hair under the lug's top line, and run in under the bezel
  barZ: 3.2, barY: 20.95,     // [R] lower edge of the cross-bar's round nose
  slotY: 20.2, slotW: 1.2, slotX: 8.05, slotDeep: 1.1,    // [R] slot under each shoulder, open towards the lug; depth [E]
  pinR: 0.48,                 // [E] the spring bar in it
};
const floorAt = (y) => mix(0.15, lugUnder(y) + 0.14, smooth((y - 18.1) / 1.2));

/** Sweep an open line of [y, z] across x0..x1, outward to its right, with a small satin bevel on each long edge. */
function across(skin, line, x0, x1, { bevel = 0.1, grey = () => 1, crease = 0.6, dim = [1, 1] } = {}) {
  const n = line.length, dir = [], len = [0];
  for (let i = 0; i + 1 < n; i++) { const dy = line[i + 1][0] - line[i][0], dz = line[i + 1][1] - line[i][1], m = Math.hypot(dy, dz); dir.push([dz / m, -dy / m]); len.push(len[i] + m); }
  for (let i = 0; i + 1 < n; i++) {
    const nor = [i, i + 1].map((k) => {
      const a = dir[k - 1], b = dir[k], own = dir[i];
      if (!a || !b || a[0] * b[0] + a[1] * b[1] < crease) return own;
      return [a[0] + b[0], a[1] + b[1]];
    });
    const row = (x, dn, nx, g = 1) => [i, i + 1].map((k, m) => { const l = Math.hypot(...nor[m]), N = [nor[m][0] / l, nor[m][1] / l]; return skin.v([x, line[k][0] - N[0] * dn, line[k][1] - N[1] * dn], [nx, N[0], N[1]], len[k] / BRUSH_TILE, x / BRUSH_TILE, g * grey(line[k][0], line[k][1])); });
    if (!bevel) { skin.grid([row(x0, 0, 0), row(x1, 0, 0)]); continue; }
    skin.grid([row(x0 + bevel, 0, 0), row(x1 - bevel, 0, 0)]);
    skin.grid([row(x0, bevel, -1, dim[0]), row(x0 + bevel, 0, -1, dim[0])]);
    skin.grid([row(x1 - bevel, 0, 1, dim[1]), row(x1, bevel, 1, dim[1])]);
  }
}

function endPiece(skin, dark) {
  const E = END, top = [];
  let u1 = 1;
  while (lugPoint(u1)[0] > E.y1) u1 -= 0.0005;
  let u0 = 0;
  while (lugPoint(u0)[0] < E.yIn) u0 += 0.0005;
  for (let i = 0; i <= 34; i++) { const p = lugPoint(mix(u1, u0, i / 34)); top.push([p[0], p[1] - E.drop, i ? 0 : 0.18]); }
  const heel = 1.0, ys = [];
  for (let i = 0; i <= 8; i++) ys.push(mix(21.0, E.y1 - heel - 0.1, i / 8));
  const back = roundPoly([[20.8, floorAt(20.8), 0], ...ys.map(y => [y, floorAt(y), 0]), [E.y1, floorAt(E.y1), heel], ...top, [E.yIn, 1, 0]], 0, 8);
  const a = back.findIndex(p => p[0] >= 21.0 - 1e-9), z = back.length - 1;
  const outer = back.slice(a, z), inner = [];
  for (let i = 0; i <= 14; i++) { const y = mix(E.yIn, 19.4, i / 14); inner.push([y, floorAt(y)]); }
  const mid = [inner.at(-1), [20.2, floorAt(20.2)], [21.0, floorAt(21.0)]];
  const shade = (y, q) => (y < 19.6 && q > 2 ? mix(1, 0.35, smooth((19.9 - y) / 1.2)) : 1);   // under the bezel's overhang
  for (const sg of [-1, 1]) {
    const x0 = sg > 0 ? E.x0 : -E.x1, x1 = sg > 0 ? E.x1 : -E.x0;
    const dim = sg > 0 ? [0.2, 1] : [1, 0.2];                     // the edge towards the rubber lies in its shade
    across(skin, outer, x0, x1, { grey: shade, dim });
    across(skin, inner, x0, x1, { dim });
    // the underside between, with the lever's slot cut into it
    const h = E.slotW / 2, zAt = (y) => (y < 20.2 ? mix(mid[0][1], mid[1][1], (y - 19.4) / 0.8) : mix(mid[1][1], mid[2][1], (y - 20.2) / 0.8));
    const nz = (y) => { const d = zAt(Math.min(y + 0.01, 21)) - zAt(Math.max(y - 0.01, 19.4)); return [0, d / 0.02, -1]; };
    const round = Array.from({ length: 9 }, (_, i) => { const t = Math.PI / 2 + i / 8 * Math.PI; return [E.slotX + h + h * Math.cos(t), E.slotY + h * Math.sin(t)]; });
    const cut = [[E.x1, E.slotY + h], ...round, [E.x1, E.slotY - h]];
    skin.fill([[E.x1, 19.4], [E.x0, 19.4], [E.x0, 21.0], [E.x1, 21.0], ...cut], [], ([x, y]) => skin.v([sg * x, y, zAt(y)], nz(y), y / BRUSH_TILE, x / BRUSH_TILE));
    const deep = zAt(E.slotY) + E.slotDeep, wall = [[], []];
    cut.forEach((p, i) => {
      const q = cut[Math.min(i + 1, cut.length - 1)], r = cut[Math.max(i - 1, 0)], n = [sg * (q[1] - r[1]), -(q[0] - r[0]), 0];
      wall[0].push(skin.v([sg * p[0], p[1], zAt(p[1])], n.map(v => -v), p[1] / BRUSH_TILE, 0, 0.55)); wall[1].push(skin.v([sg * p[0], p[1], deep], n.map(v => -v), p[1] / BRUSH_TILE, 0.1, 0.12));
    });
    skin.grid(wall);
    skin.fill(cut, [], ([x, y]) => skin.v([sg * x, y, deep], [0, 0, -1], y / BRUSH_TILE, x / BRUSH_TILE, 0.12));
    // side faces: metal towards the lug; towards the rubber a narrow gap that is always in shade, so it is matt black (as
    // metal it caught a white glint at a glancing angle). `dark` holds both ends of the watch, `skin` one.
    const face = insetPoly([...inner.slice(0, -1), ...mid, ...outer.slice(1)], 0.1);
    skin.fill(face, [], (p) => skin.v([sg * E.x1, p[0], p[1]], [sg, 0, 0], p[0] / BRUSH_TILE, p[1] / BRUSH_TILE, 0.55));
    for (const e of [-1, 1]) dark.fill(face, [], (p) => dark.v([e * sg * E.x0, e * p[0], p[1]], [-e * sg, 0, 0], p[0] / GRAIN, p[1] / GRAIN, 0.15));
    // the spring bar's end in the slot: turned, two grooves, a pointed nose
    const zc = zAt(E.slotY) + 0.42, R = E.pinR;
    const bar = [[E.x1 + 0.03, R], [9.95, R], [9.9, 0.34], [9.72, 0.34], [9.67, R], [9.35, R], [9.3, 0.36], [9.18, 0.36], [9.13, R], [8.62, R], [8.3, 0.24], [8.28, 0]];
    for (let i = 0; i + 1 < bar.length; i++) {
      const [p, q] = [bar[i], bar[i + 1]], nx = sg * (q[1] - p[1]) * (p[0] > q[0] ? -1 : 1), nr = Math.abs(p[0] - q[0]), rows = [p, q].map(([x, r]) => {
        const l = [];
        for (let k = 0; k <= 14; k++) { const t = k / 14 * 2 * Math.PI; l.push(skin.v([sg * x, E.slotY + r * Math.cos(t), zc + r * Math.sin(t)], [nx, nr * Math.cos(t), nr * Math.sin(t)], x / BRUSH_TILE, t / 6, r < 0.4 ? 0.5 : 1)); }
        return l;
      });
      skin.grid(rows);
    }
  }
  // the cross-bar: from under the bezel over to a round nose, the rubber coming out below it
  const nose = [[19.2, E.barZ - 0.25], [E.barY - 0.35, E.barZ - 0.25]];
  for (let i = 1; i <= 8; i++) { const t = -Math.PI / 2 + i / 8 * Math.PI / 2; nose.push([E.barY - 0.35 + 0.35 * Math.cos(t), E.barZ + 0.1 + 0.35 * Math.sin(t)]); }
  for (let i = 1; i <= 14; i++) { const t = i / 14 * Math.PI / 2; nose.push([18.35 + (E.barY - 18.35) * Math.cos(t) ** 0.9, E.barZ + 0.1 + (5.72 - E.barZ - 0.1) * Math.sin(t)]); }
  nose.push([16.8, 5.72]);
  for (const sg of [-1, 1]) skin.fill([...nose, [16.8, E.barZ - 0.25]], [], (p) => skin.v([sg * E.x0, p[0], p[1]], [sg, 0, 0], p[0] / BRUSH_TILE, p[1] / BRUSH_TILE, 0.6));
  across(skin, nose, -E.x0, E.x0, { bevel: 0, grey: (y, z) => (z < E.barZ + 0.02 ? 0.35 : mix(0.8, 0.35, smooth((20.4 - y) / 1.0))) });
}

/** Fine even grain, so the matt black does not look like plastic film: a small tile of soft noise used as a bump map. */
function grain() {
  const n = 128, data = new Uint8Array(n * n * 4);
  let a = 20407;
  const rnd = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
  const raw = Float32Array.from({ length: n * n }, rnd);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0;
    for (const [dx, dy, w] of [[0, 0, 0.4], [1, 0, 0.15], [n - 1, 0, 0.15], [0, 1, 0.15], [0, n - 1, 0.15]]) v += w * raw[((y + dy) % n) * n + (x + dx) % n];
    data.set([v * 255, v * 255, v * 255, 255], (y * n + x) * 4);
  }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function buildStrap({ F, report }) {
  const o = STRAP, S = solveStrap(o), group = new THREE.Group();
  group.name = 'strap';
  report.warnings.push(...S.failures.map(f => `strap: ${f}`));

  const rubber = new Skin(), metal = new Skin(), gap = new Skin();
  // --- the short piece ---
  {
    const piece = { ...S.short, shear: true }, put = Object.assign(placer(rubber, piece), { skin: rubber });
    const uP = o.pivot, end = o.shortEnd, r = 1.1, slot = uP + o.slotEnd, round = 0.6;
    const rows = stations(0, end - r, 1.1, [...EASE_S, slot, slot + round]).map(s => ({ s, hT: piece.thick(s) / 2, hB: -piece.thick(s) / 2, tilt: 0, dip: ease(s) }));
    for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2, h = piece.thick(end) / 2 - r + r * Math.cos(a); rows.push({ s: end - r + r * Math.sin(a), hT: h, hB: -h, tilt: a }); }
    const a = o.slotW / 2, fade = (s) => 1 - smooth((s - uP + 7.5) / 4.6);
    const open = (face, s0, s1, x0) => x0 === -a && s0 >= slot - 1e-6;
    body(o, put, piece, rows, [-a, a], fade, open);
    // the slot for the tang: its two inside corners are round
    const inner = roundPoly([[-a, slot + round, 0], [-a, slot, round], [a, slot, round], [a, slot + round, 0]], 0, 6), H = piece.thick(slot) / 2;
    for (const sg of [-1, 1]) {
      const c = [[sg * a, slot], ...inner.filter(p => p[0] * sg > a - round - 1e-6)];
      for (const h of [H, -H]) rubber.fill(c, [], ([x, s]) => put(x, s, h, [0, 0, h]));
      const last = rows.filter(q => q.s >= slot + round - 1e-6);
      rubber.grid(last.map(q => [put(sg * a, q.s, q.hT, [-sg, 0, 0], 0.7), put(sg * a, q.s, q.hB, [-sg, 0, 0], 0.7)]));
      const q = rows.at(-1), w = piece.width(q.s) / 2;
      rubber.grid([[put(sg * a, q.s, q.hT, [0, 1, 0]), put(sg * w, q.s, q.hT, [0, 1, 0])], [put(sg * a, q.s, q.hB, [0, 1, 0]), put(sg * w, q.s, q.hB, [0, 1, 0])]]);
    }
    rubber.grid(inner.map((p) => { const n = [-Math.sign(p[0]) * smooth((Math.abs(p[0]) - a + round) / round), 1, 0]; return [put(p[0], p[1], H, n, 0.7), put(p[0], p[1], -H, n, 0.7)]; }));
    tongue(rubber, piece, 1);
    relief(put, piece);
    o.keepers.forEach((u, i) => keeper(o, put, S, u, o.keeperYaw[i]));
  }
  // --- the long piece ---
  {
    const piece = { ...S.long, shear: true }, put = Object.assign(placer(rubber, piece), { skin: rubber });
    const around = (s) => [-1, -0.5, 0, 0.5, 1].map(k => s + k * HOLE_S);
    const rows = stations(0, o.tipStart, 1.2, [...EASE_S, ...S.holes.flatMap(around)]).map(s => ({ s, hT: piece.thick(s) / 2, hB: -piece.thick(s) / 2, tilt: 0, dip: ease(s) }));
    const cut = (face, s0, s1, x0) => x0 === -HOLE_X && S.holes.some(h => (s0 + s1) / 2 > h - HOLE_S && (s0 + s1) / 2 < h + HOLE_S);
    body(o, put, piece, rows, [-HOLE_X, HOLE_X], () => 1, cut);
    S.holes.forEach((s, i) => hole(o, put, piece, s, i === o.inHole ? o.holeStretch : 0, around(s)));
    roundTip(o, put, piece);
    tongue(rubber, piece, -1);
    relief(put, piece);
  }
  endPiece(metal, gap);

  // TRICK: a little light of its own (dark at night, like the room). The stage's tone mapping crushes near-black, which left
  // the 6 o'clock half as black as the dial and blue; this holds the rubber at the photographs' neutral dark grey.
  const black = new THREE.MeshPhysicalMaterial({
    color: 0x1c1d1d, metalness: 0, roughness: 0.8, specularIntensity: 0.4, vertexColors: true, bumpMap: grain(), bumpScale: 0.35,
    emissive: new THREE.Color(0.024, 0.024, 0.024),
  });
  black.name = 'rubber';
  const add = (geometry, material, name, turn = 0) => {
    const m = new THREE.Mesh(geometry, material);
    m.name = name; m.castShadow = m.receiveShadow = true; m.rotation.z = turn;
    group.add(m);
  };
  add(rubber.geometry(), black, 'rubber');
  add(gap.geometry(), black, 'end-piece-gaps');
  const ends = metal.geometry();
  add(ends, F.tiAO, 'end-piece-12');
  add(ends, F.tiAO, 'end-piece-6', Math.PI);
  // All the rubber lies below the cross-bars' noses, and all the metal below the case's top (it runs in under the bezel), so
  // no surface between two of their points can cross in front of the case.
  for (const [what, skin, top] of [['rubber', rubber, END.barZ], ['end pieces', metal, D.caseTop], ['end pieces\' gaps', gap, D.caseTop]]) {
    let n = 0, worst = 0;
    for (let i = 2; i < skin.P.length; i += 3) if (skin.P[i] > top) { n++; worst = Math.max(worst, skin.P[i] - top); }
    if (n) report.warnings.push(`strap: ${n} points of the ${what} stand in front of the case, by up to ${worst.toFixed(2)}`);
  }
  const triangles = rubber.triangles + gap.triangles + 2 * metal.triangles;
  if (triangles > 45000) report.warnings.push(`strap: ${triangles} triangles, over 45,000`);
  report.strap = { triangles, rubber: rubber.triangles, endPieces: 2 * metal.triangles, ...S.summary };
  bothSides(group, 'end-piece-12', 'end-piece-6');
  return { group };
}
