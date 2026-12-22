// The Tsuyosa's bracelet as numbers. Pure maths (no three.js), so it loads in node and the loop is checked before a link is
// drawn. bracelet.js and clasp.js both build from solveBand().
//
// How the real one is made (Citizen's side picture NJ0151-53X_Profile, 23.2 px/mm, and its back view): three rows of
// half-moons, flat on the wrist side and one arc over the top. A LINK is a pair of outer half-moons with the polished centre
// one between them, set half a pitch further on; it is rigid, and hinges on ONE pin a pitch, which passes through its outer
// pair near the end toward the watch and through the far end of the centre piece before it. So kit/loop.js's chain describes
// it, but not its loop: the two halves differ (nine links from 12, eight from 6: Citizen's profile of the NJ0150-56E, a
// bracelet closed at about 193 mm of wrist; the shop's full length has two more a side) and the clasp between them is
// level and off the middle. The solver here is this watch's own.
export const DEG = Math.PI / 180;

export const BAND = {
  linksA: 9, linksB: 8,     // [R] whole links on the 12 side and on the 6 side, counted on the side picture
  pitch: 6.95,              // [R] pin to pin: 160.5 px of 23.2 to the mm; 6.9 to 7.1 link by link
  pin0: [23.5, 1.05],       // [R] (y, z) of the first pin, in the end link just outside the case (both sides alike)
  clasp: 28.8,              // [R] from the last pin of the 12 side to the last of the 6 side, straight across
  headA: -40 * DEG, headB: -46 * DEG,      // the first link's direction: 19 to 45 in the maker's pictures, as it was laid down; these give the evenest bend
  leaveA: 9 * DEG, leaveB: 12 * DEG,       // [R] the clasp is bowed 21 degrees from end to end: its first and last piece lean this much off level
  piece: 6.4,               // [R] a half-moon's length on its wrist side...
  lead: 1.3,                // [R] ...of which this much lies before its pin
  up: 2.55, down: 1.0,      // [R] its crest above the pin line and its flat wrist side below it: 3.55 thick
  underR: 0.32,             // [R] the wrist side's corners
  widthLug: 22.3,           // [R] the first link; Citizen [P: 22]
  widthClasp: 18.0,         // [P] at the clasp
  centreW: 9.05,            // [R] the centre row, the same all the way
  hair: 0.06,               // [R] between two rows
  edge: 0.26, edgeUnder: 0.3,   // [R] the polished turn from the brushed top to the bracelet's side
  maxTurn: 26 * DEG,        // a pin turns less than this
};

/** Bracelet width at a distance s along the chain from the first pin: an even taper. */
export function bandWidth(s, o = BAND) {
  return o.widthLug + (o.widthClasp - o.widthLug) * Math.min(1, Math.max(0, s / (o.linksB * o.pitch)));
}

/** One half laid out: heading from h0 to h1 over n joints, `k` moving the turn towards the watch (+) or the clasp (-). */
function half(o, n, h0, h1, k) {
  const w = Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n; return Math.max(0.06, 1 + k * Math.cos(Math.PI * u) + 0.12 * Math.cos(2 * Math.PI * u)); });
  const sum = w.reduce((a, b) => a + b, 0), turns = w.map(v => (h1 - h0) * v / sum);
  const pins = [[...o.pin0]], heading = [];
  let h = h0;
  for (let i = 0; i < n; i++) {
    const p = pins[i];
    heading.push(h);
    pins.push([p[0] + o.pitch * Math.cos(h), p[1] + o.pitch * Math.sin(h)]);
    h += turns[i];
  }
  return { pins, heading, turns, end: pins[n], leave: h };
}

/** A half-moon's side outline in its link's frame: the pin at (0, 0), the next pin at (pitch, 0), +z out. Closed, anticlockwise. */
export function moon(y0, o = BAND, { n = 26, sq = 2.12 } = {}) {
  const y1 = y0 + o.piece, mid = (y0 + y1) / 2, a = o.piece / 2, r = o.underR, e = 2 / sq, pts = [], b = o.up + o.down - r - 0.12;
  const arc = (cx, cz, t0, t1, m) => { for (let i = 0; i <= m; i++) { const t = t0 + (t1 - t0) * i / m; pts.push([cx + r * Math.cos(t), cz + r * Math.sin(t)]); } };
  arc(y0 + r, -o.down + r, Math.PI, 1.5 * Math.PI, 5);
  for (let i = 1; i < 8; i++) pts.push([y0 + r + (o.piece - 2 * r) * i / 8, -o.down]);
  arc(y1 - r, -o.down + r, 1.5 * Math.PI, 2 * Math.PI, 5);
  for (let i = 0; i <= 2 * n; i++) {      // a short upright, then the arc: a hair fuller than an ellipse [R]
    const t = Math.PI * i / (2 * n), c = Math.cos(t), s = Math.max(0, Math.sin(t));
    pts.push([mid + a * Math.sign(c) * Math.abs(c) ** e, o.up - b + b * s ** e]);
  }
  return pts;
}
export const outerY = (o = BAND) => -o.lead;                   // where a link's outer pair starts...
export const centreY = (o = BAND) => o.pitch / 2 - o.lead;     // ...and its centre piece
/** A profile placed on the loop. */
export const place = (poly, at, heading) => { const c = Math.cos(heading), s = Math.sin(heading); return poly.map(([y, z]) => [at[0] + y * c - z * s, at[1] + y * s + z * c]); };

/** The least distance between two closed polygons; negative when a corner of one lies in the other. */
function gapOf(A, B) {
  let d = Infinity, cut = false;
  for (const [F, G] of [[A, B], [B, A]]) for (const p of F) {
    let inside = false;
    for (let i = 0, j = G.length - 1; i < G.length; j = i++) {
      const a = G[i], b = G[j], vy = b[0] - a[0], vz = b[1] - a[1];
      const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * vy + (p[1] - a[1]) * vz) / (vy * vy + vz * vz || 1)));
      d = Math.min(d, Math.hypot(p[0] - a[0] - vy * t, p[1] - a[1] - vz * t));
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < vy * (p[1] - a[1]) / vz + a[0]) inside = !inside;
    }
    if (inside) cut = true;
  }
  return cut ? -d : d;
}

/**
 * Solve the loop and check it. Returns { A, B, failures, band, summary }: A the 12 o'clock half, B the 6 o'clock half, each
 * { pins, links, end, leave } in its own (y outwards, z) plane; links[k] = { k, at, heading, s, w0, w1 }. `end` is the pin the
 * clasp hangs on and `leave` the direction its first piece sets off in. The 6 o'clock half is drawn with y negated.
 */
export function solveBand(o = BAND) {
  const failures = [], need = (ok, t) => { if (!ok) failures.push(t); };
  const run = (a, b) => [half(o, o.linksA, o.headA, -Math.PI + o.leaveA, a), half(o, o.linksB, o.headB, -Math.PI + o.leaveB, b)];
  const miss = (a, b) => { const [A, B] = run(a, b); return [A.end[1] - B.end[1], A.end[0] + B.end[0] - o.clasp]; };
  let a = 0, b = 0;
  for (let i = 0; i < 60; i++) {            // Newton on the two shape figures: ends level, and the clasp's length apart
    const f = miss(a, b), e = 1e-5, fa = miss(a + e, b), fb = miss(a, b + e);
    const m = [[(fa[0] - f[0]) / e, (fb[0] - f[0]) / e], [(fa[1] - f[1]) / e, (fb[1] - f[1]) / e]], det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
    const da = (f[0] * m[1][1] - f[1] * m[0][1]) / det, db = (m[0][0] * f[1] - m[1][0] * f[0]) / det, k = Math.min(1, 0.3 / Math.max(Math.abs(da), Math.abs(db), 1e-9));
    a -= k * da; b -= k * db;
    if (!Number.isFinite(a + b)) { a = b = 0; break; }
  }
  const [A, B] = run(a, b), off = miss(a, b);
  need(Math.abs(off[0]) < 1e-3, `the clasp is not level: its ends are ${off[0].toFixed(3)} apart in height`);
  need(Math.abs(off[1]) < 1e-3, `the clasp does not close: the last pins are ${(A.end[0] + B.end[0]).toFixed(3)} apart, not ${o.clasp}`);
  need(o.linksA === 9 && o.linksB === 8, `${o.linksA} and ${o.linksB} links, not the 9 and 8 counted`);
  const rel = { gap: Infinity, step: 0, jump: 0 };
  for (const [H, side] of [[A, '12'], [B, '6']]) {
    const n = H.turns.length;
    H.links = Array.from({ length: n }, (_, k) => ({ k, at: H.pins[k], heading: H.heading[k], s: k * o.pitch, w0: bandWidth(k * o.pitch, o), w1: bandWidth((k + 1) * o.pitch, o) }));
    H.turns.forEach((t, k) => {
      need(t < 0, `${side} side, joint ${k + 1} bends backwards`);
      need(Math.abs(t) <= o.maxTurn, `${side} side, joint ${k + 1} bends ${(Math.abs(t) / DEG).toFixed(1)} degrees`);
      if (k) rel.jump = Math.max(rel.jump, Math.abs(t - H.turns[k - 1]) / DEG);
    });
    for (let k = 1; k < n; k++) {
      const P = H.links[k - 1], Q = H.links[k];
      for (const y of [outerY(o), centreY(o)]) {
        const p = place(moon(y, o), P.at, P.heading), q = place(moon(y, o), Q.at, Q.heading);
        rel.gap = Math.min(rel.gap, gapOf(p, q));
        // the wrist side: neighbours' flats must meet without a step (their near corners, square to the band)
        const mid = (P.heading + Q.heading) / 2, up = [-Math.sin(mid), Math.cos(mid)], end = place([[y + o.piece, -o.down]], P.at, P.heading)[0], start = place([[y, -o.down]], Q.at, Q.heading)[0];
        rel.step = Math.max(rel.step, Math.abs((end[0] - start[0]) * up[0] + (end[1] - start[1]) * up[1]));
      }
    }
  }
  need(rel.gap >= 0.12, `two half-moons of one row come within ${rel.gap.toFixed(3)} of each other`);
  // A pin stands 1.3 mm inside its link, so a bent joint kicks the link's near end out of line, on the real one too: 0.5 to 0.7 at
  // the 15 to 28 degree joints of the maker's side picture [R].
  need(rel.step <= 0.7, `neighbours' wrist sides step ${rel.step.toFixed(3)}, over 0.7`);
  need(rel.jump <= 7, `the bend jumps ${rel.jump.toFixed(1)} degrees from one joint to the next`);
  const r = (v, n = 2) => +v.toFixed(n), pins = [...A.pins, ...B.pins];
  const summary = {
    failures, band: { gap: r(rel.gap, 3), step: r(rel.step, 3), jumpDeg: r(rel.jump, 1), shape: [r(a, 3), r(b, 3)] },
    pin0: [...o.pin0], seam: [r(off[1], 4), r(A.end[1], 3)], pins: pins.length, links: o.linksA + o.linksB,
    length: r((o.linksA + o.linksB) * o.pitch + o.clasp + 2 * o.pin0[0], 1),
    maxTurnDeg: r(Math.max(...[...A.turns, ...B.turns].map(Math.abs)) / DEG, 1), widthAtLug: r(bandWidth(0, o)), widthAtClasp: r(bandWidth(1e3, o)),
    widest: [r(Math.max(...A.pins.map(p => p[0]))), r(Math.max(...B.pins.map(p => p[0])))], lowest: r(A.end[1]), claspMiddle: r((A.end[0] - B.end[0]) / 2),
  };
  return { A, B, failures, band: summary.band, summary };
}
