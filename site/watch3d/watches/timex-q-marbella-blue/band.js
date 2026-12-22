// The Marbella's bracelet as numbers. Pure maths (no three.js), so it loads in node and the loop is checked before a link is
// drawn. bracelet.js and clasp.js both build from solveBand(). Sources: research/watch3d/timex-q-marbella-blue.md.
//
// How the real one is made (maker's pictures 01, 03, 04, 06): full-width links shaped like an H, and centre plates that lie in the
// notches of two neighbouring links and turn on a pin in each. Every pin is the same step from the next, so the chain is
//   lug pin -plate 0- pin 0 -H link 0- pin 1 -plate 1- pin 2 -H link 1- pin 3 ... -last plate- pin -short link- clasp pin -clasp-.
// Plate 0 sits in the notch between the lugs, on the line of the lugs' faces: it is held, so the free chain starts at pin 0.
// The pins lie nearer the wrist than the outside (1.16 of 3.4 mm), as they must where flat links close round a wrist.
//
// Sold with 10 links and a short one on the 12 o'clock half and 9 and a short one on the other (counted in picture 03). It is worn
// sized: here two are out of each half, all from among those with removable pins, so the clasp sits one half link off the middle.
import { D, DEG, lugHeading } from './dims.js';

export const BAND = {
  links12: 8, links6: 7,   // whole H links a half: [R] 10 and 9 as sold, two taken out of each [E]
  segments: 16,            // free pin steps on the 12 o'clock half (the loop check's own name for it)
  pitch: 4.2,              // [R] pin to pin; a link and a plate together are 8.4 (picture 03, three links: 8.41)
  up: 2.24, down: 1.16,    // [R] outer and wrist face from the pins: 3.4 thick (picture 03)
  linkPast: 1.95,          // [R] an H link's legs run this far past its pins: 8.1 long, 0.3 between two
  platePast: 0.95,         // [R] and a centre plate this far: 6.1 long
  firstPast: 2.5,          // [R] pin 0 lies this far beyond the lug's end, along its face (picture 03: y 25.2, z -2.8)
  bridge: 1.8,             // [R] the bar between an H link's two notches
  bevel: 0.78,             // [R] a 45 degree polished-looking bevel across both ends of every outer face
  under: 1.0,              // [R] round of the ends on the wrist side
  rowGap: 0.13,            // [R] between a plate and the legs beside it
  // widths [R] pictures 01 and 04: [distance along the chain from pin 0, half width]; the sides of each link are straight
  band: [[-2.2, 12.2], [6, 11.72], [14.4, 10.9], [22.8, 10.05], [31, 9.4], [39, 9.1], [48, 9.0], [90, 9.0]],
  plate: [[-4.2, 7.42], [6.3, 6.45], [14.7, 5.72], [23.1, 5.2], [31.5, 5.1], [90, 5.1]],
  // the clasp: from the last pin to the clasp's own pin in the short link, then across under the cover to the other
  stub: 4.85, clasp: 13.35,   // [R] pictures 03 and 04
  cover: 10.35, coverHalf: 9.25,   // [R] length along the band, half width
  removable: 3,            // [R] links next to the clasp with a pin end in the flank after sizing on the 12 half (5 as sold), 1 on the other (3)
  // the drape [E]: how much more it bends at the sides of the wrist than elsewhere, over how much of its length, and how flat it lies underneath
  bend: 2, spread: 0.12, flat: 0.6,
  maxTurn: 20 * DEG,
  widthLug: 24.4, widthClasp: 18.0, taperLength: 48,
};

/** Read a [distance, value] table: straight between its points. */
const table = (t, s) => { let i = 0; while (i < t.length - 2 && s > t[i + 1][0]) i++; const [a, u] = t[i], [b, v] = t[i + 1]; return u + (v - u) * Math.min(1, Math.max(0, (s - a) / (b - a))); };
export const bandHalf = (s, o = BAND) => table(o.band, s);
export const plateHalf = (s, o = BAND) => table(o.plate, s);

/** Pin 0 of the 12 half (y, z): on the line of the lug's face, the outer face of the plate flush with it. */
export function firstPin(o = BAND) {
  const h = lugHeading, along = [Math.cos(h), Math.sin(h)], n = [-along[1], along[0]];
  const foot = [D.lugTipY, D.lugEndZ], past = o.firstPast;
  return [foot[0] + along[0] * past - n[0] * o.up, foot[1] + along[1] * past - n[1] * o.up];
}

/** The guide curve: heading by arc length, even about its middle under the wrist: tightest round the two sides of the wrist, flatter under
 *  it. How far down the sides that lies (`peak`) is solved so that it ends in the other lug. Returns its points, `length` long. */
function curve(length, o, p0) {
  const n = 1600, turn = 2 * Math.PI + 2 * lugHeading;
  const run = (peak) => {
    const w = Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, v = Math.min(u, 1 - u); return 1 + o.bend * Math.exp(-(((v - peak) / o.spread) ** 2)) - o.flat * Math.exp(-(((v - 0.5) / 0.1) ** 2)); });
    const sum = w.reduce((a, b) => a + b, 0), P = [[...p0]], ds = length / n; let th = lugHeading, [y, z] = p0;
    for (const v of w) { const d = -turn * v / sum; th += d / 2; y += ds * Math.cos(th); z += ds * Math.sin(th); th += d / 2; P.push([y, z]); }
    return P;
  };
  const miss = (k) => run(k)[n][0] + p0[0];
  let lo = 0.02, hi = 0.4; const m0 = miss(lo); if (m0 * miss(hi) > 0) return { P: run(0.2), miss: miss(0.2), peak: null };
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (miss(m) * m0 <= 0) hi = m; else lo = m; }
  return { P: run((lo + hi) / 2), miss: miss((lo + hi) / 2), peak: (lo + hi) / 2 };
}
/** Walk along the curve from its start in straight steps of the given lengths: every pin lies on it. */
function walk(P, steps) {
  const out = [P[0].slice()]; let i = 1;
  for (const d of steps) {
    const a = out[out.length - 1]; while (i < P.length && Math.hypot(P[i][0] - a[0], P[i][1] - a[1]) < d) i++;
    if (i >= P.length) return null;
    const p = P[i - 1], q = P[i]; let lo = 0, hi = 1;
    for (let k = 0; k < 40; k++) { const t = (lo + hi) / 2; if (Math.hypot(p[0] + (q[0] - p[0]) * t - a[0], p[1] + (q[1] - p[1]) * t - a[1]) < d) lo = t; else hi = t; }
    out.push([p[0] + (q[0] - p[0]) * lo, p[1] + (q[1] - p[1]) * lo]);
  }
  return out;
}

/** The side profile of an H link's legs, of a plate, or of the bar between its notches: [y, z] in the piece's own frame, y along it from its
 *  first pin, z = 0 at the pins, anticlockwise seen from +X. `cut`: the bevel at each end, `round`: the round at the wrist face. */
export function pieceProfile(y0, y1, o = BAND, { cut = o.bevel, round = o.under, up = o.up, down = o.down } = {}) {
  const pts = [[y0 + round, -down], [y1 - round, -down]], arc = (cx, a0, a1) => { for (let i = 1; i <= 6; i++) { const a = a0 + (a1 - a0) * i / 6; pts.push([cx + round * Math.cos(a), round - down + round * Math.sin(a)]); } };
  arc(y1 - round, -Math.PI / 2, 0);
  pts.push([y1, up - cut], [y1 - cut, up], [y0 + cut, up], [y0, up - cut], [y0, round - down]);
  for (let i = 1; i < 6; i++) { const a = Math.PI + Math.PI / 2 * i / 6; pts.push([y0 + round + round * Math.cos(a), round - down + round * Math.sin(a)]); }
  return pts;
}
export const place = (poly, [y, z], h) => { const c = Math.cos(h), s = Math.sin(h); return poly.map(([a, b]) => [y + a * c - b * s, z + a * s + b * c]); };

/**
 * Both halves. up is the half towards 12, down the half towards 6, each { pins, heading, turns, pieces, stub, claspPin } in the
 * (y, z) plane with y counted away from the middle on its own side (turn `down` half a turn about Z to place it).
 * pieces: { kind: 'link' | 'plate', k, at (its first pin), heading, y0, y1 (its ends from that pin), s (that pin's distance from pin 0), pinEnd }.
 * Link k lies on pins 2k and 2k + 1, plate k on pins 2k - 1 and 2k; plate 0 on the lug's pin and pin 0, held on the lug's line.
 * clasp: { at, heading, length }: the straight line between the two clasp pins, from the 12 half's to the 6 half's, on the 12 half's side.
 */
export function solveBand(o = BAND) {
  const p0 = firstPin(o), failures = [], need = (ok, t) => { if (!ok) failures.push(t); };
  const n12 = o.segments, n6 = o.links6 * 2, P = o.pitch;
  const steps = (n) => [...Array(n).fill(P), o.stub], chords = (n12 + n6) * P + 2 * o.stub + o.clasp;
  const at = (length) => {
    const c = curve(length, o, p0), a = walk(c.P, steps(n12)), b = walk(c.P.map(([y, z]) => [-y, z]).reverse(), steps(n6));
    return a && b ? { c, a, b, gap: Math.hypot(a.at(-1)[0] + b.at(-1)[0], a.at(-1)[1] - b.at(-1)[1]) - o.clasp } : { c, gap: -99 };
  };
  let lo = chords - 2, hi = chords + 12, S = at(hi);
  if (!(S.gap > 0)) failures.push('bracelet loop cannot close: the links do not reach round it');
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; S = at(m); if (S.gap > 0) hi = m; else lo = m; }
  S = at(hi);
  if (!S.a) { failures.push('bracelet loop cannot close'); return { failures, summary: { failures, pins: 0, links: [0, 0] } }; }
  need(S.c.peak !== null && Math.abs(S.c.miss) < 0.01, `the loop misses the other lug by ${S.c.miss.toFixed(3)} mm`);
  const half = (pins, n, name) => {
    const heading = pins.slice(1).map((q, i) => Math.atan2(q[1] - pins[i][1], q[0] - pins[i][0])).map(h => (h > 0 ? h - 2 * Math.PI : h));
    const turns = heading.map((h, i) => h - (i ? heading[i - 1] : lugHeading));
    turns.forEach((t, k) => { need(t < 1e-9, `joint ${k} of the ${name} half bends backwards`); need(Math.abs(t) <= o.maxTurn, `joint ${k} of the ${name} half bends ${(Math.abs(t) / DEG).toFixed(1)} deg, more than a link allows`); });
    for (let k = 0; k < n; k++) need(Math.abs(Math.hypot(pins[k + 1][0] - pins[k][0], pins[k + 1][1] - pins[k][1]) - P) < 1e-3, `pins ${k} and ${k + 1} of the ${name} half are not a pitch apart`);
    const back = [Math.cos(lugHeading), Math.sin(lugHeading)], lugPin = [pins[0][0] - P * back[0], pins[0][1] - P * back[1]];
    const pieces = [{ kind: 'plate', k: 0, at: lugPin, heading: lugHeading, y0: -o.platePast, y1: P + o.platePast, s: -P }];
    for (let j = 0; j < n; j++) {
      const link = j % 2 === 0, past = link ? o.linkPast : o.platePast, k = link ? j / 2 : (j + 1) / 2;
      pieces.push({ kind: link ? 'link' : 'plate', k, at: pins[j], heading: heading[j], y0: -past, y1: P + past, s: j * P, pinEnd: link && (k === 0 || k >= n / 2 - (name === '12' ? o.removable : 1)) });
    }
    return { pins: pins.slice(0, n + 1), lugPin, heading: heading.slice(0, n), turns, pieces, n, stub: { at: pins[n], heading: heading[n], y0: -o.linkPast, length: o.stub, s: n * P }, claspPin: pins[n + 1] };
  };
  const up = half(S.a, n12, '12'), down = half(S.b, n6, '6'), A = up.claspPin, B = [-down.claspPin[0], down.claspPin[1]];
  const clasp = { at: A, heading: Math.atan2(B[1] - A[1], B[0] - A[0]), length: Math.hypot(B[0] - A[0], B[1] - A[1]) };
  const lean = Math.abs(Math.abs(clasp.heading) - Math.PI);
  need(lean < 4 * DEG, `the clasp leans ${(lean / DEG).toFixed(1)} deg`);
  // two links must not touch at the loop's own angles, and neighbouring outer faces must not step at the pin they share
  let clear = 9, step = 0;
  for (const H of [up, down]) for (const kind of ['link', 'plate']) {
    const Q = H.pieces.filter(p => p.kind === kind).map(p => place(pieceProfile(p.y0, p.y1, o), p.at, p.heading));
    if (kind === 'link') Q.push(place(pieceProfile(H.stub.y0, H.stub.length, o), H.stub.at, H.stub.heading));
    for (let i = 1; i < Q.length; i++) for (const p of Q[i - 1]) for (let j = 0; j < Q[i].length; j++) {
      const a = Q[i][j], b = Q[i][(j + 1) % Q[i].length], d = [b[0] - a[0], b[1] - a[1]], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)));
      clear = Math.min(clear, Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t));
    }
  }
  for (const H of [up, down]) H.turns.forEach(t => { step = Math.max(step, 2 * o.up * (1 / Math.cos(t / 2) - 1) + (o.platePast - o.bevel) * Math.abs(Math.sin(t))); });
  need(clear >= 0.06, `two pieces of a row come within ${clear.toFixed(3)} at a joint, under 0.06`);
  need(step <= 0.2, `neighbouring rows step ${step.toFixed(3)} where a plate ends, over 0.2`);
  need(Math.hypot(up.lugPin[0] - D.lugHole[0], up.lugPin[1] - D.lugHole[1]) < 0.12, `the first plate's pin is at [${up.lugPin.map(v => v.toFixed(2))}], not in the lug's hole`);
  const all = [...up.pins, ...down.pins, up.claspPin, down.claspPin], lowest = Math.min(...all.map(p => p[1])) - o.up, widest = [up, down].map(H => Math.max(...H.pins.map(p => p[0])) + o.up);
  need(n12 === o.links12 * 2, `${n12 / 2} links on the 12 o'clock half, not ${o.links12}`);
  for (const H of [up, down]) H.pins.forEach((p, k) => need(!(k > 1 && p[1] + o.up > D.backZ && p[0] < D.lugTipY), `pin ${k} sits under the head`));
  const r = (v, d = 2) => +v.toFixed(d);
  const summary = { failures, links: [n12 / 2, n6 / 2], pins: n12 + n6 + 4, pin0: p0.map(v => r(v, 3)), seam: [r((A[0] + B[0]) / 2), r((A[1] + B[1]) / 2)], length: r(chords, 1), peak: r(S.c.peak || 0, 3), claspLeanDeg: r(lean / DEG, 1),
    turnsDeg: [up, down].map(H => H.turns.map(t => r(-t / DEG, 1))), widest: widest.map(v => r(v, 1)), lowest: r(lowest, 1), band: { clear: r(clear, 3), step: r(step, 3) } };
  return { up, down, clasp, failures, summary };
}
