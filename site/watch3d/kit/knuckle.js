// A bracelet of rigid three-row links that reads as one smooth band (the Rolex Oyster pattern, and any flat-link
// bracelet hinged on one screw per link). Pure maths, no three.js: side profiles as [y, z] polygons, and a check.
//
// Why a chain of rigid links can look like one sheet of metal:
//   1. Every bar end that meets a neighbour at a screw is a KNUCKLE: a round of radius r (half the link's thickness)
//      CONCENTRIC with that screw. A link turning about its screw then turns its round end inside itself: nothing
//      swings out of the surface, at any angle. A bar that runs on past its screw (an overhang h) lifts its end out of
//      the band by h * sin(turn): 1.2 mm for a quarter-pitch overhang at 30 degrees.
//   2. The outer bars carry their knuckle at the link's own screw (the end nearer the watch head); the centre bar
//      carries its knuckle at the NEXT link's screw (the end nearer the clasp). The other end of each bar is cut
//      short and crisp, a gap away from the neighbour's knuckle. So the outer rows' seams sit r + gap/2 before each
//      screw and the centre row's r + gap/2 after it: the rows are staggered by thickness + gap (about 0.3 of the
//      pitch on an Oyster, NOT half a pitch), and each seam is bridged by solid metal in the next row.
//   3. The top and the underside of a link are single curves TANGENT to both knuckle cylinders. Where two links
//      meet, both tops are tangent to the same cylinder, so the outer surface has no step and no corner at any
//      turn: it is the offset of a smooth line through the screws. The tangent points sit at the bisector of the
//      joint's turn, so the top is an arc of the loop's own radius there (`follow`), or of one design radius
//      (`design`, the real thing: identical links, about 20 degrees a link, radius about 3 pitches).
// Frame of one link: its own screw A at (0, 0), the next link's screw B at (pitch, 0), +z the outer face.

export const DEG = Math.PI / 180;

/** Distances along the chain from screw 0 for link k's bars: { outer: [s0, s1], centre: [s0, s1] }. */
export function knuckleBars(k, { pitch, r, gap }) {
  return { outer: [k * pitch - r, (k + 1) * pitch - r - gap], centre: [k * pitch + r + gap, (k + 1) * pitch + r] };
}

function hermite(s0, z0, m0, s1, z1, m1) {
  const h = s1 - s0;
  return (s) => {
    const t = (s - s0) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * z0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * z1 + (t3 - t2) * h * m1;
  };
}

/** Round a corner at c, arriving along unit d1 and leaving along unit d2, with radius rad. */
function fillet(c, d1, d2, rad, n) {
  const phi = Math.atan2(d1[0] * d2[1] - d1[1] * d2[0], d1[0] * d2[0] + d1[1] * d2[1]);
  if (rad <= 1e-6 || Math.abs(phi) < 1e-6) return [c];
  const tl = rad * Math.tan(Math.abs(phi) / 2), sg = Math.sign(phi);
  const a = [c[0] - d1[0] * tl, c[1] - d1[1] * tl], o = [a[0] - d1[1] * sg * rad, a[1] + d1[0] * sg * rad];
  const a0 = Math.atan2(a[1] - o[1], a[0] - o[0]), out = [];
  for (let i = 0; i <= n; i++) out.push([o[0] + rad * Math.cos(a0 + phi * i / n), o[1] + rad * Math.sin(a0 + phi * i / n)]);
  return out;
}

/**
 * Side profiles of one link: { outer, centre } closed anticlockwise polygons of [y, z], and the curves top(s), under(s).
 * Also { both, between } for a link that meets a centre knuckle at its far end (a clasp that holds the centre row):
 * `both` is an outer bar with a round about each screw, `between` a centre bar cut crisp at both ends.
 *   pitch, r (knuckle radius = half thickness), gap (between a crisp end and the neighbour's knuckle)
 *   bendA, bendB  the joint turns (radians, positive) the top is made for at screw A and at screw B
 *   lipTop, lipUnder  corner radii of the crisp end, outer face and wrist face
 * The link is 2r thick everywhere: top and underside are parallel curves, so its flank is a curved capsule.
 */
export function knuckleLink({ pitch: p, r, gap: g, bendA = 0, bendB = 0, lipTop = 0.3, lipUnder = 0.4, step = 0.25, nArc = 20, nLip = 6 }) {
  const a = bendA / 2, b = bendB / 2;
  const top = hermite(-r * Math.sin(a), r * Math.cos(a), Math.tan(a), p + r * Math.sin(b), r * Math.cos(b), -Math.tan(b));
  const under = hermite(r * Math.sin(a), -r * Math.cos(a), Math.tan(a), p - r * Math.sin(b), -r * Math.cos(b), -Math.tan(b));
  const slope = (f, s) => (f(s + 1e-4) - f(s - 1e-4)) / 2e-4;
  const along = (f, s, dir) => { const m = slope(f, s), l = Math.hypot(1, m); return [dir / l, dir * m / l]; };
  const run = (f, s0, s1) => {
    const n = Math.max(2, Math.ceil(Math.abs(s1 - s0) / step)), o = [];
    for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; o.push([s, f(s)]); }
    return o;
  };
  // A crisp end is cut square to the link's own curve there, on the line that stays a gap clear of the neighbour's
  // knuckle (tangent to the circle of radius r + gap about that screw), so both its corners turn a right angle.
  const mid = (s) => (top(s) + under(s)) / 2;
  const face = (sc, s0, sign) => {            // sc: the screw the face looks at; sign: +1 facing forward, -1 facing back
    const beta = Math.atan(slope(mid, s0)), d = [Math.cos(beta), Math.sin(beta)], up = [-d[1], d[0]];
    const hit = (f) => { let s = s0; for (let i = 0; i < 12; i++) s = sc + (-sign * (r + g) - f(s) * d[1]) / d[0]; return s; };
    return { up, sTop: hit(top), sUnder: hit(under) };
  };
  // outer bar: knuckle about A, crisp front a gap short of the next link's knuckle
  const sF = p - r - g, outer = [];
  {
    const F = face(p, sF, 1);
    const cU = fillet([F.sUnder, under(F.sUnder)], along(under, F.sUnder, 1), F.up, lipUnder, nLip);
    const cT = fillet([F.sTop, top(F.sTop)], F.up, along(top, F.sTop, -1), lipTop, nLip);
    outer.push(...run(under, r * Math.sin(a), cU[0][0]).slice(0, -1), ...cU, ...cT, ...run(top, cT[cT.length - 1][0], -r * Math.sin(a)).slice(1));
    for (let i = 1; i < nArc; i++) { const t = Math.PI / 2 + a + Math.PI * i / nArc; outer.push([r * Math.cos(t), r * Math.sin(t)]); }
  }
  // centre bar: crisp tail a gap past the previous link's knuckle, knuckle about B
  const sT = r + g, centre = [];
  {
    const F = face(0, sT, -1), down = [-F.up[0], -F.up[1]];
    const cT = fillet([F.sTop, top(F.sTop)], along(top, F.sTop, -1), down, lipTop, nLip);
    const cU = fillet([F.sUnder, under(F.sUnder)], down, along(under, F.sUnder, 1), lipUnder, nLip);
    centre.push(...cT, ...cU, ...run(under, cU[cU.length - 1][0], p - r * Math.sin(b)).slice(1));
    for (let i = 1; i < nArc; i++) { const t = -Math.PI / 2 - b + Math.PI * i / nArc; centre.push([p + r * Math.cos(t), r * Math.sin(t)]); }
    centre.push(...run(top, p + r * Math.sin(b), cT[0][0]).slice(0, -1));
  }
  // the two bars of a link whose far screw is held by a centre knuckle: round at both ends, and crisp at both ends
  const both = [...run(under, r * Math.sin(a), p - r * Math.sin(b)).slice(0, -1)], between = [];
  for (let i = 0; i <= nArc; i++) { const t = -Math.PI / 2 - b + Math.PI * i / nArc; both.push([p + r * Math.cos(t), r * Math.sin(t)]); }
  both.push(...run(top, p + r * Math.sin(b), -r * Math.sin(a)).slice(1));
  for (let i = 1; i < nArc; i++) { const t = Math.PI / 2 + a + Math.PI * i / nArc; both.push([r * Math.cos(t), r * Math.sin(t)]); }
  {
    const T = face(0, sT, -1), down = [-T.up[0], -T.up[1]], F = face(p, sF, 1);
    const tT = fillet([T.sTop, top(T.sTop)], along(top, T.sTop, -1), down, lipTop, nLip);
    const tU = fillet([T.sUnder, under(T.sUnder)], down, along(under, T.sUnder, 1), lipUnder, nLip);
    const fU = fillet([F.sUnder, under(F.sUnder)], along(under, F.sUnder, 1), F.up, lipUnder, nLip);
    const fT = fillet([F.sTop, top(F.sTop)], F.up, along(top, F.sTop, -1), lipTop, nLip);
    between.push(...tT, ...tU, ...run(under, tU[tU.length - 1][0], fU[0][0]).slice(1, -1), ...fU, ...fT, ...run(top, fT[fT.length - 1][0], tT[0][0]).slice(1, -1));
  }
  return { outer, centre, both, between, top, under, sF, sT };
}

/**
 * The turns each link's top is made for: [{ bendA, bendB }] for links 0..N-1 of a solved loop L (kit/loop.js).
 *   turn0   the turn at screw 0, between the end link's line and link 0 (radians, either sign)
 *   follow  1: every top follows its own two joints (the band is exactly smooth; links differ slightly)
 *           0: every link is the same, made for `design` (the real bracelet; smooth to a few hundredths of the thickness)
 *   design  the one turn identical links are made for (default 20 degrees)
 */
export function linkBends(L, turn0 = 0, { follow = 1, design = 20 * DEG } = {}) {
  const N = L.pins.length - 1, at = (k) => Math.abs(k === 0 ? turn0 : L.turns[k - 1]);
  const mix = (t) => design + (t - design) * follow;
  return Array.from({ length: N }, (_, k) => ({ bendA: mix(at(k)), bendB: mix(at(k + 1)) }));
}

const placed = (poly, at, turn) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return poly.map(([y, z]) => [at[0] + y * c - z * s, at[1] + y * s + z * c]);
};

/** A smooth line through the screws, tangent at each to the bisector of its joint. at(u), u in pitches from screw 0. */
export function bandLine(L, turn0 = 0) {
  const N = L.pins.length - 1, p = L.opts.pitch, dirs = [];
  for (let k = 0; k <= N; k++) {
    const hIn = k === 0 ? L.heading[0] - turn0 : L.heading[k - 1], hOut = k === N ? L.headHeading : L.heading[k];
    dirs.push((hIn + hOut) / 2);
  }
  return (u) => {
    const k = Math.min(N - 1, Math.max(0, Math.floor(u))), t = u - k, t2 = t * t, t3 = t2 * t;
    const A = L.pins[k], B = L.pins[k + 1], ca = [Math.cos(dirs[k]), Math.sin(dirs[k])], cb = [Math.cos(dirs[k + 1]), Math.sin(dirs[k + 1])];
    const f = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2], d = [6 * t2 - 6 * t, 3 * t2 - 4 * t + 1, -6 * t2 + 6 * t, 3 * t2 - 2 * t];
    const P = [0, 1].map(i => f[0] * A[i] + f[1] * p * ca[i] + f[2] * B[i] + f[3] * p * cb[i]);
    const D = [0, 1].map(i => d[0] * A[i] + d[1] * p * ca[i] + d[2] * B[i] + d[3] * p * cb[i]);
    const l = Math.hypot(D[0], D[1]);
    return { P, N: [-D[1] / l, D[0] / l] };
  };
}

function outermost(polys, o, n) {
  let best = -Infinity, tilt = Math.PI;
  for (const poly of polys) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1], den = n[0] * ey - n[1] * ex;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((a[0] - o[0]) * ey - (a[1] - o[1]) * ex) / den, u = ((a[0] - o[0]) * n[1] - (a[1] - o[1]) * n[0]) / den;
      if (u < -1e-9 || u > 1 + 1e-9 || t < -4 || t > 8 || t <= best) continue;
      best = t;
      tilt = Math.acos(Math.min(1, Math.abs((ey * n[0] - ex * n[1]) / Math.hypot(ex, ey))));
    }
  }
  return [best, tilt];
}

/**
 * How smooth the band is, measured on the placed side profiles of the two kinds of row.
 *   outer, centre  lists of link polygons in the loop's own (y, z) frame (see placeLink)
 * Returns numbers as fractions of the thickness t (and of the pitch for the seam):
 *   ripple       peak-to-valley of each row's tops about the smooth line through the screws (outer, centre, worst)
 *   step         the largest jump of a row's top across one of its seams
 *   mismatch     the largest height difference between the outer and centre rows' tops, where both have one
 *   seam         share of the pitch that is not top (rounds, lips and gap), per seam
 * and failures: text for every figure over its limit (ripple 0.10, step 0.05, mismatch 0.04 of the thickness).
 */
export function checkBand(L, { outer, centre, thickness, turn0 = 0, from = 1.0, to = null, limits = {} }) {
  const lim = { ripple: 0.10, step: 0.05, mismatch: 0.04, ...limits };
  const N = L.pins.length - 1, p = L.opts.pitch, line = bandLine(L, turn0), flat = 10 * DEG;
  const end = to ?? N - 0.45, rows = { outer, centre }, S = {}, out = { failures: [] };
  for (const [name, polys] of Object.entries(rows)) {
    const us = [], es = [], top = [];
    for (let u = from; u <= end; u += 0.02 / p) {
      const f = line(u), [e, tilt] = outermost(polys, f.P, f.N);
      us.push(u * p); es.push(e); top.push(tilt < flat && e > 0);
    }
    const tops = es.filter((_, i) => top[i]);
    let step = 0, seams = 0, notTop = 0;
    for (let i = 1; i < es.length; i++) {
      if (top[i]) continue;
      let j = i;
      while (j < es.length && !top[j]) j++;
      if (top[i - 1] && j < es.length) { step = Math.max(step, Math.abs(es[j] - es[i - 1])); seams++; notTop += us[j] - us[i - 1]; }
      i = j;
    }
    S[name] = { us, es, top, ripple: (Math.max(...tops) - Math.min(...tops)) / thickness, step: step / thickness, seam: seams ? notTop / seams / p : 0 };
  }
  let mm = 0;
  S.outer.es.forEach((e, i) => { if (S.outer.top[i] && S.centre.top[i]) mm = Math.max(mm, Math.abs(e - S.centre.es[i])); });
  const r3 = (v) => +v.toFixed(3);
  out.ripple = { outer: r3(S.outer.ripple), centre: r3(S.centre.ripple), worst: r3(Math.max(S.outer.ripple, S.centre.ripple)) };
  out.step = r3(Math.max(S.outer.step, S.centre.step));
  out.mismatch = r3(mm / thickness);
  out.seam = { outer: r3(S.outer.seam), centre: r3(S.centre.seam) };
  if (out.ripple.worst > lim.ripple) out.failures.push(`the link tops wander ${out.ripple.worst} of the thickness about a smooth band, over ${lim.ripple}`);
  if (out.step > lim.step) out.failures.push(`a row's top steps ${out.step} of the thickness at a seam, over ${lim.step}`);
  if (out.mismatch > lim.mismatch) out.failures.push(`the outer and centre rows' tops differ by ${out.mismatch} of the thickness, over ${lim.mismatch}`);
  return out;
}

/** A link's profile placed on the solved loop: screw at L.pins[k], turned to L.heading[k]. */
export function placeLink(L, k, poly) {
  return placed(poly, L.pins[k], L.heading[k]);
}
