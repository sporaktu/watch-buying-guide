// The Alpine Eagle's bracelet as numbers. Pure maths (no three.js), so it loads in node and the loop is checked before a
// link is drawn. bracelet.js and clasp.js both build from solveBand().
//
// How the real one is made (Chopard's side picture c-chopard-05.jpg, 34.4 px/mm; Chopard: "a single ingot-shaped link,
// topped by a raised central cap"; Deployant: pins "designed as a figure of 8"):
//   - Each LINK is one rigid block the full width of the bracelet, with a raised polished cap across its middle. It has
//     two pins, A (nearer the watch) and B, `a` apart.
//   - Between two blocks a small figure-8 CONNECTOR joins pin B of one to pin A of the next, `b` apart. So the chain bends
//     twice a link, a few degrees at each pin, which is why flat blocks drape without steps. kit/loop.js bends once a
//     pitch and cannot describe it; the solver here is this watch's own.
//   - Twelve links a half. The last one of each half is longer and carries the clasp: the two meet at the seam under one
//     long cap engraved CHOPARD.
export const DEG = Math.PI / 180;

export const BAND = {
  segments: 11,         // [R] ordinary links a half, counted on the side picture; the twelfth is the clasp's
  pitch: 6.83,          // [R] pin A to the next pin A along the chain: linkA + linkB, the first seven links
  linkA: 4.66,          // [R] pin to pin inside a link (mean of the first seven on both sides: 4.52 to 4.77)
  linkB: 2.17,          // [R] pin to pin across a connector there (2.13 to 2.23)
  nearLinks: 4,         // [R] the four links nearest the clasp are shorter in the picture, on both sides alike...
  nearA: 4.2,           // [R] ...4.08 to 4.30
  nearB: 2.37,          // [R] ...with a longer connector, 2.29 to 2.46
  head: 5.84,           // [R] the clasp's link: its pin A to the seam
  pin0: [24.1, 0.5],    // [R] (y, z) of the first pin, just outside the end of the case
  heading0: -44 * DEG,  // [R] the first link's direction (43.5 and 44.5 on the two sides)
  widthLug: 23.9,       // [R] the first link, as wide as the end of the case
  widthClasp: 20.9,     // [R] at the clasp
  taperLength: 66,      // [R] an even taper all the way
  thicknessUp: 1.42,    // [R] the brushed top's height over the pin line (bracelet.js measures again)
  thicknessDown: 1.38,  // [R] the wrist face's depth under it
  capUp: 0.42,          // [R] the polished cap stands this far over the brushed top
  capHalf: 2.95,        // [R] half the cap's width: the caps do not taper
  gap: 0.3,             // [R] between two blocks, along the chain, at the pin line (0.30 to 0.34 on the level links)
  endBevel: 0.85,       // [R] length of the bevel at each end of a block's top...
  endBevelDrop: 0.5,    // [R] ...and how far it falls
  sideBevel: 0.95,      // [R] width of the polished bevel along each side
  pinR: 0.76,           // [R] the pins' visible round ends, flush in the flanks
  maxTurn: 12 * DEG,    // a pin turns less than this
  half: 36.9,           // [R] the measured loop: widest pin from the middle...
  depth: 52.4,          // [R] ...and the lowest pin under the first
};
// The turn from link to link, degrees, traced on both halves of the side picture and averaged; solveBand() smooths it.
const TRACED = [5.8, 14.6, 14.9, 15.6, 13.4, 18.3, 11.5, 5.3, 17.1, 8.0, 11.5];

/** Bracelet width at a distance s along the chain from the first pin. */
export function bandWidth(s, o = BAND) {
  return o.widthLug + (o.widthClasp - o.widthLug) * Math.min(1, Math.max(0, s / o.taperLength));
}
const smoothed = (v, n) => Array.from({ length: n }, (_, k) => {          // resampled to n joints and smoothed twice
  const at = (i) => v[Math.min(v.length - 1, Math.max(0, i))], u = n > 1 ? k * (v.length - 1) / (n - 1) : 0;
  let s = 0, w = 0;
  for (let i = -6; i <= 6; i += 0.5) { const f = Math.exp(-((i / 2.2) ** 2)), j = Math.floor(u + i); s += f * (at(j) + (at(j + 1) - at(j)) * (u + i - j)); w += f; }
  return s / w;
});

function run(o, k) {
  const N = o.segments, total = -Math.PI - o.heading0, t = smoothed(TRACED, N);
  const w = t.map((v, i) => Math.max(0.5, v * (1 + k * Math.cos(Math.PI * (i + 0.5) / N))));   // k moves the turn towards the watch or the clasp
  const sum = w.reduce((a, b) => a + b, 0), links = [], pins = [[...o.pin0]];
  let h = o.heading0, p = [...o.pin0], s = 0;
  const step = (len, dir) => { p = [p[0] + len * Math.cos(dir), p[1] + len * Math.sin(dir)]; pins.push(p); s += len; };
  for (let i = 0; i < N; i++) {
    const near = i >= N - o.nearLinks, a = near ? o.nearA : o.linkA, b = near ? o.nearB : o.linkB, A = p, sA = s, turn = total * w[i] / sum;
    step(a, h);
    links.push({ k: i, A, B: p, a, heading: h, sA, sB: s, w0: bandWidth(sA, o), w1: bandWidth(s, o), next: { b, heading: h + turn / 2, from: p } });
    step(b, h + turn / 2);
    h += turn;
  }
  const A = p, sA = s, seam = [p[0] + o.head * Math.cos(h), p[1] + o.head * Math.sin(h)];
  const head = { k: N, A, B: seam, a: o.head, heading: h, sA, sB: s + o.head, w0: bandWidth(sA, o), w1: bandWidth(s + o.head, o), clasp: true };
  return { links, head, pins, seam, turns: w.map(v => total * v / sum), length: s + o.head };
}

/** A block's side outline in its own frame: pin A at (0, 0), pin B at (a, 0), +z the outer face. Anticlockwise [y, z]. */
export function blockProfile(link, o = BAND) {
  const bBefore = link.k > o.segments - o.nearLinks ? o.nearB : o.linkB, bAfter = link.next ? link.next.b : 0;
  const y0 = -(bBefore - o.gap) / 2, y1 = link.clasp ? link.a - o.gap / 4 : link.a + (bAfter - o.gap) / 2, T = o.thicknessUp, U = -o.thicknessDown;
  return [[y0 + 0.1, U + 0.7], [y0 + 0.5, U], [y1 - 0.5, U], [y1 - 0.1, U + 0.7], [y1, T - o.endBevelDrop], [y1 - o.endBevel, T], [y0 + o.endBevel, T], [y0, T - o.endBevelDrop]];
}
/** A profile placed on the loop. */
export const place = (poly, origin, heading) => { const c = Math.cos(heading), s = Math.sin(heading); return poly.map(([y, z]) => [origin[0] + y * c - z * s, origin[1] + y * s + z * c]); };

/**
 * Solve the loop and check it: { links, head, pins, seam, turns, failures, summary, band }. One half, 12 o'clock side, in the
 * (y, z) plane; the 6 o'clock half is the same turned half a turn about Z. links[k] = { k, A, B, a, heading, sA, sB, w0, w1,
 * next: { b, heading, from } } (next: the connector after it); head is the clasp's link, from its pin A to the seam, level.
 */
export function solveBand(o = BAND) {
  const f = (k) => run(o, k).seam[0];
  let lo = -0.95, hi = 0.95, flo = f(lo);
  const failures = [];
  if (flo * f(hi) > 0) throw new Error(`bracelet loop cannot close: seam y is ${flo.toFixed(2)} to ${f(hi).toFixed(2)}`);
  for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2, v = f(m); if (v * flo <= 0) hi = m; else { lo = m; flo = v; } }
  const L = run(o, (lo + hi) / 2), need = (ok, t) => { if (!ok) failures.push(t); };
  need(Math.abs(L.seam[0]) < 0.01, `the seam misses the centre line by ${L.seam[0].toFixed(3)}`);
  need(Math.abs(L.head.heading + Math.PI) < 1e-9, 'the clasp is not level');
  need(o.segments === TRACED.length, `${o.segments} links a half and the clasp's, not the ${TRACED.length} counted`);
  need(Math.abs(o.linkA + o.linkB - o.pitch) < 1e-9, 'linkA and linkB do not make the pitch');
  L.turns.forEach((t, k) => { need(t < 0, `link ${k + 1} bends backwards`); need(Math.abs(t) / 2 <= o.maxTurn, `a pin after link ${k + 1} turns ${(Math.abs(t) / 2 / DEG).toFixed(1)} degrees`); });
  const widest = Math.max(...L.pins.map(p => p[0])), low = Math.min(...L.pins.map(p => p[1]), L.seam[1]);
  need(Math.abs(widest - o.half) < 0.05 * o.half, `the loop is ${widest.toFixed(1)} to its widest pin; the picture shows ${o.half}`);
  need(Math.abs(o.pin0[1] - low - o.depth) < 0.05 * o.depth, `the loop is ${(o.pin0[1] - low).toFixed(1)} deep; the picture shows ${o.depth}`);
  // The band's smoothness. The real links are flat ingots, so the standard is Chopard's side picture, not the Oyster's
  // capsule: neighbours' tops must meet without a step, the V between them stay shallow, and the blocks never touch.
  const all = [...L.links, L.head], poly = all.map(l => place(blockProfile(l, o), l.A, l.heading));
  let step = 0, vee = 0, clear = 9, jump = 0;
  for (let i = 1; i < all.length; i++) {
    const P = poly[i - 1], Q = poly[i], mid = (all[i - 1].heading + all[i].heading) / 2, n = [-Math.sin(mid), Math.cos(mid)], t = [Math.cos(mid), Math.sin(mid)];
    const dot = (p, d) => p[0] * d[0] + p[1] * d[1];
    step = Math.max(step, Math.abs(dot(P[5], n) - dot(Q[6], n)));                // the two flats' ends, square to the band
    vee = Math.max(vee, dot(Q[6], t) - dot(P[5], t));                            // the V's width at the tops
    for (const [a, b] of [[4, 7], [3, 0], [2, 1]]) clear = Math.min(clear, dot(Q[b], t) - dot(P[a], t));   // corner to corner, outer to wrist side
    if (i > 1) jump = Math.max(jump, Math.abs(L.turns[i - 1] - L.turns[i - 2]) / DEG);
  }
  const band = { step: +step.toFixed(3), vee: +vee.toFixed(2), clear: +clear.toFixed(3), jumpDeg: +jump.toFixed(1) };
  need(step <= 0.05, `neighbouring links' tops step ${step.toFixed(3)} at a joint, over 0.05`);
  need(vee <= 2.7, `the V between two links is ${vee.toFixed(2)} wide, over 2.7`);
  need(clear >= 0, `two links run ${(-clear).toFixed(3)} into each other at a joint`);
  need(jump <= 4, `the turn jumps ${jump.toFixed(1)} degrees from one link to the next, over 4`);
  const r = (v, n = 2) => +v.toFixed(n);
  const summary = { failures, band, pin0: [...o.pin0], seam: L.seam.map(v => r(v, 4)), pins: L.pins.length * 2, links: (o.segments + 1) * 2, length: r(2 * L.length, 1),
    maxTurnDeg: r(Math.max(...L.turns.map(t => Math.abs(t) / 2)) / DEG, 1), widthAtLug: r(bandWidth(0, o)), widthAtClasp: r(L.head.w1), widest: r(widest), lowest: r(low) };
  return { ...L, band, failures, summary };
}
