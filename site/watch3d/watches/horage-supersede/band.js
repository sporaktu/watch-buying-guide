// The bracelet as numbers: where every link lies, and each link's side view. No three.js, so it runs in node.
// Links are H-shaped: two outer bars, and a centre bar set half a pitch further from the head, on one screw a pitch. The
// screw of link k is at s = 0 in the link's own line (s along the band away from the head, h up out of the wrist):
//   outer bars from s = -seamO to p - seamO, centre bar from s = p/2 - seamO to 3p/2 - seamO, where it reaches over screw k + 1.
// The end link carries a centre bar of its own (link -1). Side views are [s, h]; plane coordinates are [y, z].
const DEG = Math.PI / 180;
export const BAND = {
  pitch: 5.95, thick: 3.0, links: 8,                     // [R]
  seamO: 1.35, gapO: 0.2, gapC: 0.62,                    // [R] outer seam before the screw; gaps between the flat tops, with the rounding below
  topO: 0.17, topC: 0.3,                                 // [R] rounding of the outer and the centre bars' upper corners. Photographs of a real one (Worn & Wound 7, A Blog to
                                                         // Watch 25) show 0.85 to 0.95 mm dark between two centre links and 0.3 to 0.4 between two outer ones
  heading0: -40 * DEG,                                   // [E] on the wrist; [R] 27 degrees hanging loose
  start: [23.35, 0.55],                                  // where the first outer bar's top begins, just past the lug tip
  widthLug: 22, widthClasp: 16, taperTo: 25.0,           // [M] widths; [R] straight taper over this length
  centreHalf: 5.15, outerIn: 5.27,                       // [R]
  footR: 0.95, topR: 0.12,                               // [R] rounding of the lower and upper corners in the side view
  bevel: 0.4,                                            // [R] polished edge along the outside of the outer bars
  coverArc: 42, coverR: 65, coverHalf: 9.4, coverT: 1.15, claspT: 5.6,   // [R] length on its arc, radius, half width, top wall; [M] whole thickness
};
const p = BAND.pitch, t = BAND.thick;

/** Half width of the band at s mm past the first outer bar's beginning. */
export const halfWidth = (s) => (BAND.widthLug + (BAND.widthClasp - BAND.widthLug) * Math.min(1, Math.max(0, s / BAND.taperTo))) / 2;

/** Drape one half: screws 0..N in the (y, z) plane for the 12 o'clock side; the 6 o'clock side is the same with y negated. */
export function solveBand(opts = {}) {
  const o = { peak: 0.36, spread: 0.24, base: 0.34, ...opts }, N = BAND.links;
  const c = Math.cos(BAND.heading0), s = Math.sin(BAND.heading0);
  const pin0 = [BAND.start[0] + BAND.seamO * c + (t / 2) * s, BAND.start[1] + BAND.seamO * s - (t / 2) * c];
  // the cover starts where the last outer bar ends; its arc is tangent to the band and level at y = 0
  const half = BAND.coverArc / 2 - BAND.seamO, beta = half / BAND.coverR, end = -Math.PI + beta, total = end - BAND.heading0;
  const run = (bump) => {
    const w = Array.from({ length: N }, (_, k) => o.base + bump * Math.exp(-((((k + 0.5) / N - o.peak) / o.spread) ** 2))), sum = w.reduce((a, b) => a + b, 0);
    const pins = [pin0.slice()], heading = []; let th = BAND.heading0;
    for (let k = 0; k < N; k++) { heading.push(th); const a = pins[k]; pins.push([a[0] + p * Math.cos(th), a[1] + p * Math.sin(th)]); th += total * w[k] / sum; }
    const last = pins[N], R = BAND.coverR;
    return { pins, heading, headHeading: end, turns: w.map(v => v / sum * total), centreY: last[0] - R * Math.sin(beta), bottomZ: last[1] - R * (1 - Math.cos(beta)) };
  };
  let lo = -0.33, hi = 12, flo = run(lo).centreY; const fhi = run(hi).centreY;
  if (flo * fhi > 0) throw new Error(`the band cannot close: its middle lies at y ${flo.toFixed(2)} to ${fhi.toFixed(2)}`);
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2, fm = run(m).centreY; if (fm * flo <= 0) hi = m; else { lo = m; flo = fm; } }
  return { ...run((lo + hi) / 2), bump: (lo + hi) / 2, beta, opts: { pitch: p, ...BAND } };
}

/** A smooth line through the screws (a cubic between each pair, tangent to the bisector of the turn): at(u) -> { P, T }, u in pitches. */
function spine(L) {
  const N = L.pins.length - 1, dir = L.pins.map((_, k) => ((k === 0 ? L.heading[0] : L.heading[k - 1]) + (k === N ? L.headHeading : L.heading[k])) / 2);
  return (u) => {
    if (u < 0) return { P: [L.pins[0][0] + u * p * Math.cos(dir[0]), L.pins[0][1] + u * p * Math.sin(dir[0])], a: dir[0] };
    if (u > N) { const d = (u - N) * p / BAND.coverR, a = L.headHeading, R = BAND.coverR; return { P: [L.pins[N][0] + R * (Math.sin(a) - Math.sin(a - d)), L.pins[N][1] - R * (Math.cos(a) - Math.cos(a - d))], a: a - d }; }
    const k = Math.min(N - 1, Math.floor(u)), x = u - k, A = L.pins[k], B = L.pins[k + 1], a = dir[k], b = dir[k + 1], x2 = x * x, x3 = x2 * x;
    const f = [2 * x3 - 3 * x2 + 1, x3 - 2 * x2 + x, 3 * x2 - 2 * x3, x3 - x2], g = [6 * x2 - 6 * x, 3 * x2 - 4 * x + 1, 6 * x - 6 * x2, 3 * x2 - 2 * x];
    const mix = (q, i, tr) => q[0] * A[i] + q[1] * p * tr(a) + q[2] * B[i] + q[3] * p * tr(b);
    return { P: [mix(f, 0, Math.cos), mix(f, 1, Math.sin)], a: Math.atan2(mix(g, 1, Math.sin), mix(g, 0, Math.cos)) };
  };
}

/** Round the corners of a closed [s, h] outline: pts are [s, h, r]. Returns points in turn. */
export function rounded(pts, n = 8) {
  const out = [];
  pts.forEach((b, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length], c = pts[(i + 1) % pts.length], r = b[2] || 0;
    if (!r) { out.push([b[0], b[1]]); return; }
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ua = [(a[0] - b[0]) / la, (a[1] - b[1]) / la], uc = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc];
    const ang = Math.acos(Math.max(-1, Math.min(1, ua[0] * uc[0] + ua[1] * uc[1]))), d = Math.min(r / Math.tan(ang / 2), la * 0.49, lc * 0.49), R = d * Math.tan(ang / 2);
    const mx = ua[0] + uc[0], my = ua[1] + uc[1], ml = Math.hypot(mx, my), h = R / Math.sin(ang / 2), C = [b[0] + mx / ml * h, b[1] + my / ml * h];
    const s0 = Math.atan2(b[1] + ua[1] * d - C[1], b[0] + ua[0] * d - C[0]); let ds = Math.atan2(b[1] + uc[1] * d - C[1], b[0] + uc[0] * d - C[0]) - s0;
    while (ds > Math.PI) ds -= 2 * Math.PI; while (ds < -Math.PI) ds += 2 * Math.PI;
    for (let k = 0; k <= n; k++) { const q = s0 + ds * k / n; out.push([C[0] + R * Math.cos(q), C[1] + R * Math.sin(q)]); }
  });
  return out;
}

/**
 * Side views for the half solved in L, in the plane [y, z]:
 *   outer[k]   k = 0..N-1, the outer bars of link k
 *   centre[k]  k = 0..N, the centre bar set at (k - 1/2) pitches; centre[0] sits in the end link, centre[N] runs into the clasp
 * Each is { top, end1, foot, end0, poly, mid, turn }: top and foot are lists from the head end to the clasp end, poly the closed outline,
 * mid the middle of the bar and turn its heading. B: the band's figures; another Supersede may have its own gaps, and its own rounding of
 * the outer (topO) and the centre bars (topC), on the same line. Tops follow one smooth line through the whole band, so the drape has no steps.
 */
export function profiles(L, B = BAND) {
  const N = L.pins.length - 1, line = spine(L);
  const bar = (u0, u1, topR = B.topR) => {
    const at = (u, h) => { const { P, a } = line(u); return [P[0] - h * Math.sin(a), P[1] + h * Math.cos(a)]; };
    // out of the wrist is to the left of travel (y falls, z falls): the normal (sin a, -cos a) turned to point away from the wrist's middle
    const side = (() => { const m = line((u0 + u1) / 2), q = [m.P[0] - Math.sin(m.a), m.P[1] + Math.cos(m.a)], c = [0, -20]; return Math.hypot(q[0] - c[0], q[1] - c[1]) > Math.hypot(m.P[0] - c[0], m.P[1] - c[1]) ? 1 : -1; })();
    const n = 10, top = [], A = at(u0, side * -t / 2), Q = at(u1, side * -t / 2);
    for (let i = 0; i <= n; i++) top.push(at(u0 + (u1 - u0) * i / n, side * t / 2));
    // the foot is straight, its corners very round; the top corners only just broken
    const outline = rounded([...top.map((q, i) => (i === 0 || i === n ? [...q, topR] : q)), [...Q, B.footR], [...A, B.footR]], 8);
    const m = line((u0 + u1) / 2);
    return { poly: outline, top, foot: [A, Q], mid: m.P, turn: m.a, side, u0, u1 };
  };
  const a = B.seamO / p, g = B.gapO / p / 2, gc = B.gapC / p / 2;
  const outer = Array.from({ length: N }, (_, k) => bar(k - a + g, k + 1 - a - g, B.topO));
  const centre = Array.from({ length: N + 1 }, (_, k) => bar(k - 0.5 - a + gc, k + 0.5 - a - gc, B.topC));
  return { outer, centre, line, at: (u, h) => { const { P, a: q } = line(u), s = outer[0].side; return [P[0] - s * h * Math.sin(q), P[1] + s * h * Math.cos(q)]; } };
}

const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const inside = (q, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

/** Is the drape a real bracelet? Returns { failures, summary }. */
export function checkDrape(L = solveBand(), P = profiles(L)) {
  const f = [], N = BAND.links, deg = L.turns.map(v => Math.abs(v) / DEG);
  if (Math.abs(L.centreY) > 0.01) f.push(`the two halves miss each other by ${(2 * L.centreY).toFixed(2)} mm`);
  if (Math.max(...deg) > 24) f.push(`a joint turns ${Math.max(...deg).toFixed(1)} degrees, over 24`);
  if (L.turns.some(v => v > 0)) f.push('a joint bends the wrong way');
  // The top of every bar against the smooth line, along the bar and across every seam.
  let step = 0, wander = 0;
  const dist = (q) => { let best = 1e9; for (let i = 0; i <= 1600; i++) { const c = P.at(-0.8 + (N + 1.6) * i / 1600, t / 2); best = Math.min(best, Math.hypot(q[0] - c[0], q[1] - c[1])); } return best; };
  for (const b of [...P.outer, ...P.centre]) for (let i = 1; i < b.top.length; i++) wander = Math.max(wander, dist([(b.top[i][0] + b.top[i - 1][0]) / 2, (b.top[i][1] + b.top[i - 1][1]) / 2]));
  for (const row of [P.outer, P.centre]) for (let k = 1; k < row.length; k++) {
    const a = row[k - 1].top, b = row[k].top, e = a[a.length - 1], d = a[a.length - 2], l = Math.hypot(e[0] - d[0], e[1] - d[1]);
    step = Math.max(step, Math.abs(cross(d, e, b[0])) / l - Math.hypot(b[0][0] - e[0], b[0][1] - e[1]) * Math.sin(Math.abs(row[k].turn - row[k - 1].turn) * 0.75));
    for (const q of row[k].poly) if (inside(q, row[k - 1].poly)) { f.push(`bars ${k - 1} and ${k} run into each other`); break; }
  }
  if (step / t > 0.05) f.push(`tops step ${(step / t).toFixed(3)} of the thickness at a seam, over 0.05`);
  if (wander / t > 0.04) f.push(`tops wander ${(wander / t).toFixed(3)} of the thickness from one smooth line, over 0.04`);
  const ratio = p / t; if (Math.abs(ratio - 1.98) > 0.1) f.push(`a link is ${ratio.toFixed(2)} long for its thickness, 1.98 on the photo`);
  const bottom = L.bottomZ - t / 2 - 0.12, wrist = [2 * Math.max(...L.pins.map(q => q[0])), -2.05 - L.bottomZ - t / 2];
  return { failures: f, summary: { links: 2 * N, turns: deg.map(v => +v.toFixed(1)), step: +(step / t).toFixed(3), wander: +(wander / t).toFixed(3), clearInside: wrist.map(v => +v.toFixed(1)), bottomZ: +bottom.toFixed(1) } };
}
