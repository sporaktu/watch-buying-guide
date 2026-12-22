// The bracelet as numbers. Pure maths (no three.js), so node checks the loop before a link is drawn. endlink.js, bracelet.js
// and clasp.js all build from solveBand().
//
// How the real one is made (maker's side picture, 127.6 px/mm at the bracelet's near edge; maker's back picture; aBlogtoWatch's
// picture of the open clasp shows the pin holes):
//   - An H-LINK is two polished capsules, one along each edge of the bracelet, joined across their middles by a polished bar.
//     It carries two pins, A (nearer the watch) and B, near the capsules' ends.
//   - A brushed CENTRE PIECE sits between the bars of two neighbours, across the joint of the capsules, pinned to both. So
//     the chain bends twice a link, half the angle at each pin, and the capsules' round ends roll past each other.
//   - The end link's own brushed centre is the first centre piece: it is fixed to the watch and reaches out to link 1's pin.
//   - Six H-links a half [R, counted on both halves of the maker's laid-out picture], then a centre piece, then half an
//     H-link whose bar is hidden under the clasp's edge.
//   - The clasp is two curved brushed plates that meet at a seam under a polished tile with the JL emblem.
export const DEG = Math.PI / 180;

export const BAND = {
  links: 6,               // [R] H-links a half
  linkA: 4.15,            // [R] pin to pin inside an H-link
  linkB: 3.00,            // [R] pin to pin across a joint, along the centre piece
  pitch: 7.15,            // [R] 7.0 to 7.2 on the side and back pictures
  thick: 2.95,            // [R] capsules and centre pieces
  endR: 1.42,             // [R] the capsules' ends are this round about their pins, so the gap at a joint stays the same
  bar: 2.05,              // [R] the polished bar's length along the bracelet
  barDrop: 0.12,          // [R] its top lies this far under the capsules'
  gap: 0.18,              // [R] between a bar and a centre piece
  centreR: 0.32,          // [R] the centre piece's polished ends: a small round at the outer face (front picture)...
  centreLow: 0.95,        // [R] ...and a big one at the wrist side (back picture), which is what lets the joint bend
  inner: 5.5,             // [R] half width at which the capsules begin: the middle does not taper
  centreHalf: 5.25,       // [R] half the centre piece's width
  widthLug: 20.0,         // [M] at the end link
  widthClasp: 17.7,       // [R] at the clasp (the clasp itself is 18)
  pin1: [23.5, -3.2],     // [R] (y, z) of link 1's pin A: the end link's wings then end 22.7 out and its centre 25.2, as from the front
  heading0: -40 * DEG,    // [R] link 1's direction (39 on the side picture)
  headingEnd: -38 * DEG,  // [R] the end link's outer end: it carries on the lug's top line
  // the clasp
  claspWidth: 18.0,       // [M] "Buckle width: 18mm"
  claspHalf: 16.0,        // [R] one plate, seam to edge, along the curve (31 to 34 long in all)
  claspR: 45,             // [E] the plates' curve along the bracelet
  claspThick: 3.4,        // [E] from the plate's face to the blades' wrist side
  halfShows: 3.6,         // [R] how much of the half link shows beside the plate
  tile: [11.0, 13.2],     // [R] the polished tile, along and across
  maxTurn: 13 * DEG,      // a pin turns less than this
};
export const bandWidth = (s, o = BAND) => o.widthLug + (o.widthClasp - o.widthLug) * Math.min(1, Math.max(0, s / (o.links * o.pitch)));
const go = (p, len, h) => [p[0] + len * Math.cos(h), p[1] + len * Math.sin(h)];

/** The clasp half in the loop, from its curve: seam level at (0, z); returns the half link's pin relative to the seam. */
function claspEnd(o) {
  const t = o.claspHalf / o.claspR, edge = [o.claspR * Math.sin(t), o.claspR * (1 - Math.cos(t))];   // the plate's edge, seam at 0,0
  const over = o.halfShows - o.linkB / 2;                                                            // edge to pin, along the tangent
  return { t, edge, pin: go(edge, over, t), heading: -Math.PI + t };
}
function run(o, k) {
  const N = o.links, end = claspEnd(o), total = end.heading - o.heading0;
  const w = Array.from({ length: N }, (_, i) => 1 + k * Math.cos(Math.PI * (i + 0.5) / N)), sum = w.reduce((a, b) => a + b, 0), turns = w.map(v => total * v / sum);
  const links = [], centres = [{ k: 0, from: go(o.pin1, -o.linkB, o.headingEnd), to: [...o.pin1], heading: o.headingEnd, fixed: true, s: -o.linkB }];
  let h = o.heading0, p = [...o.pin1], s = 0;
  for (let i = 0; i < N; i++) {
    const A = p, B = go(p, o.linkA, h);
    links.push({ k: i, A, B, heading: h, sA: s, sB: s + o.linkA, w0: bandWidth(s - o.linkB / 2, o), w1: bandWidth(s + o.linkA + o.linkB / 2, o) });
    s += o.linkA;
    const m = h + turns[i] / 2; p = go(B, o.linkB, m);
    centres.push({ k: i + 1, from: B, to: p, heading: m, s });
    s += o.linkB; h += turns[i];
  }
  const seam = [p[0] - end.pin[0], p[1] - end.pin[1]];
  return { links, centres, half: { A: p, heading: h, s, width: bandWidth(s, o) }, seam, turns, clasp: { seam, angle: end.t, edge: [seam[0] + end.edge[0], seam[1] + end.edge[1]], R: o.claspR }, length: s + (o.halfShows - o.linkB / 2) + o.claspHalf };
}

/** A capsule's side outline in the link's frame: pin A at (0, 0), pin B at (linkA, 0), +z the outer face. Anticlockwise [y, z]. */
export function capsuleProfile(o = BAND, steps = 10) {
  const T = o.thick / 2, r = o.endR, a = o.linkA, out = [], half = Math.PI / 2, f = T / r;
  for (let i = 0; i <= steps; i++) { const t = -half + Math.PI * i / steps; out.push([a + r * Math.cos(t), r * Math.sin(t) * f]); }
  for (let i = 0; i <= steps; i++) { const t = half + Math.PI * i / steps; out.push([r * Math.cos(t), r * Math.sin(t) * f]); }
  return out;
}
/** A centre piece's, in its frame: `from` at (0, 0), `to` at (linkB, 0). It reaches `reach` past each pin. */
export function centreProfile(o = BAND, steps = 5) {
  const T = o.thick / 2, reach = (o.linkA - o.bar) / 2 - o.gap, u = o.centreR, l = o.centreLow, y0 = -reach, y1 = o.linkB + reach, out = [];
  for (const [cy, cz, a0, r] of [[y1 - l, -T + l, -90, l], [y1 - u, T - u, 0, u], [y0 + u, T - u, 90, u], [y0 + l, -T + l, 180, l]])
    for (let i = 0; i <= steps; i++) { const t = (a0 + 90 * i / steps) * DEG; out.push([cy + r * Math.cos(t), cz + r * Math.sin(t)]); }
  return out;
}
/** The bar's, in the link's frame. */
export function barProfile(o = BAND) {
  const T = o.thick / 2, m = o.linkA / 2, b = o.bar / 2;
  return [[m - b, -T], [m + b, -T], [m + b, T - o.barDrop - 0.25], [m + b - 0.25, T - o.barDrop], [m - b + 0.25, T - o.barDrop], [m - b, T - o.barDrop - 0.25]];
}
/** A profile placed on the loop: points [y, z]. */
export const place = (poly, origin, heading) => { const c = Math.cos(heading), s = Math.sin(heading); return poly.map(([y, z]) => [origin[0] + y * c - z * s, origin[1] + y * s + z * c]); };

const segGap = (P, Q) => {   // least distance between two outlines (negative when a corner is inside)
  const inside = (p, q) => { let r = false; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) r = !r; }); return r; };
  const d = (p, a, b) => { const u = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2 || 1))); return Math.hypot(p[0] - a[0] - t * u[0], p[1] - a[1] - t * u[1]); };
  let m = Infinity;
  for (const [X, Y] of [[P, Q], [Q, P]]) for (const p of X) { const near = Math.min(...Y.map((a, i) => d(p, a, Y[(i + 1) % Y.length]))); m = Math.min(m, inside(p, Y) ? -near : near); }
  return m;
};

/**
 * Solve the loop and check it: { links, centres, half, clasp, seam, turns, failures, summary }. One half, the 12 o'clock side, in
 * the (y, z) plane; the 6 o'clock half is the same turned half a turn about Z.
 *   links[k]   { k, A, B, heading, sA, sB, w0, w1 }    an H-link; w0 and w1 its widths at the two ends
 *   centres[k] { k, from, to, heading, s, fixed? }     a brushed centre piece; k = 0 is the end link's own (part of endlink.js)
 *   half       { A, heading, s, width }                the half link that runs under the clasp's edge
 *   clasp      { seam, angle, edge, R }                the plate's curve: centre at (seam y, seam z + R), seam lowest and level
 */
export function solveBand(o = BAND) {
  const f = (k) => run(o, k).seam[0], failures = [], need = (ok, t) => { if (!ok) failures.push(t); };
  let lo = -0.9, hi = 0.9, flo = f(lo);
  if (flo * f(hi) > 0) throw new Error(`bracelet loop cannot close: the seam's y runs from ${flo.toFixed(2)} to ${f(hi).toFixed(2)}`);
  for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2, v = f(m); if (v * flo <= 0) hi = m; else { lo = m; flo = v; } }
  const L = run(o, (lo + hi) / 2);
  need(Math.abs(L.seam[0]) < 0.01, `the seam misses the centre line by ${L.seam[0].toFixed(3)}`);
  need(o.links === 6, `${o.links} H-links a half, not the 6 counted`);
  need(Math.abs(o.linkA + o.linkB - o.pitch) < 1e-9, 'linkA and linkB do not make the pitch');
  L.turns.forEach((t, k) => { need(t < 0, `link ${k + 1} bends backwards`); need(Math.abs(t) / 2 <= o.maxTurn, `a pin after link ${k + 1} turns ${(Math.abs(t) / 2 / DEG).toFixed(1)} degrees`); });
  const jump = Math.max(...L.turns.slice(1).map((t, i) => Math.abs(t - L.turns[i]) / DEG));
  need(jump <= 5, `the turn jumps ${jump.toFixed(1)} degrees from one link to the next`);
  // Smoothness and clearance, on the outlines themselves.
  const caps = L.links.map(l => place(capsuleProfile(o), l.A, l.heading)), mids = L.centres.map(c => place(centreProfile(o), c.from, c.heading)), bars = L.links.map(l => place(barProfile(o), l.A, l.heading));
  caps.push(place(capsuleProfile(o), L.half.A, L.half.heading));
  let capGap = Infinity, capGapMax = 0, barGap = Infinity, step = 0;
  for (let i = 1; i < caps.length; i++) { const g = segGap(caps[i - 1], caps[i]); capGap = Math.min(capGap, g); capGapMax = Math.max(capGapMax, g); }
  L.links.forEach((l, i) => { barGap = Math.min(barGap, segGap(bars[i], mids[i]), segGap(bars[i], mids[i + 1])); });
  // How far a centre piece's face stands off the straight line between its neighbours' faces, at its two pins.
  L.centres.forEach((c, i) => { if (!i || !L.links[i]) return; const a = L.links[i - 1].heading; step = Math.max(step, o.thick / 2 * (1 - Math.cos(c.heading - a))); });
  need(capGap >= 0.08, `two capsules come within ${capGap.toFixed(3)} of each other`);
  need(capGapMax <= 0.3, `two capsules part by ${capGapMax.toFixed(3)}`);
  need(barGap >= 0.0, `a centre piece runs ${(-barGap).toFixed(3)} into a bar`);
  need(step <= 0.05, `a centre piece steps ${step.toFixed(3)} at a pin`);
  const all = [...L.links.flatMap(l => [l.A, l.B]), L.half.A], widest = Math.max(...all.map(p => p[0])), r = (v, n = 2) => +v.toFixed(n);
  const inner = 2 * (o.pin1[0] + L.length) - 2 * Math.PI * o.thick / 2;
  need(inner > 145 && inner < 185, `the wrist is ${inner.toFixed(0)} mm round`);
  const summary = { failures, seam: L.seam.map(v => r(v, 4)), links: 2 * o.links, turns: L.turns.map(t => r(t / DEG, 1)), jumpDeg: r(jump, 1), capGap: [r(capGap, 3), r(capGapMax, 3)], barGap: r(barGap, 3), step: r(step, 3),
    widest: r(widest), lowest: r(L.seam[1]), wrist: r(inner, 0), widthAtLug: r(bandWidth(0, o)), widthAtClasp: r(L.half.width) };
  return { ...L, failures, summary };
}
