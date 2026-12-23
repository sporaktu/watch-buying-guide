// The rubber strap as numbers (ref. M7939G1A0NRU-0002): the line both halves follow from the lugs to the clasp, and its widths. Pure maths,
// so node can check it. strap.js makes the rubber and the steel between the lugs from it, strap-clasp.js the clasp.
//
// A half is one line in the (y, z) plane, through the middle of its thickness, by its own length u from the lug's tip; h is the
// height off it, away from the wrist. The strap has no holes: it is cut to length and closed by the clasp, so both halves are alike.
// Read on Tudor's front picture (19.25 px/mm) and its flat picture of the clasp (28.7 px/mm). [R] read off pictures, [E] chosen.
import { DEG, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';
import { claspArc } from './band.js';

export const STRAP = {
  pitch: 1,             // the line is solved in steps of this
  segments: 68,         // [E] length of a half, lug to the clasp's pin: 4 longer round than the three-link bracelet, so that the clasp hangs as deep
  straight: 9,          // [E] its last stretch is straight, over the clasp's folded blades
  head: 18.75,          // [R] half the clasp, pin to pin: its cover is 2 longer than the three-link bracelet's
  headTurn: 11.7 * DEG, // [E] the clasp is curved: it meets the strap at this angle
  pin0: [D.lugTipY - 0.03, -1.25],   // [E] (y, z): the wings then end level with the lugs' tips
  heading0: -56 * DEG,  // [E] from the slope of the centre band between the lugs in the wrist pictures
  peak: 0.82, spread: 0.34, base: 0.25,    // [E] the wrist's shape
  thick: [[0, 2.8], [30, 2.7], [99, 2.7]],                                      // [E]
  width: [[0, 19.7], [1.9, 19.3], [4, 19], [6.6, 18.4], [8.7, 17.9], [10.75, 17.4], [12.8, 17], [15.9, 16.4], [19.1, 16.05], [22.2, 15.88], [25, 15.8], [99, 15.8]],   // [R]
  band: 8.86,           // [R] the raised centre band
  step: 0.32,           // [E] the wings lie this far under it
  groove: 0.14, grooveDeep: 0.14,   // [R] the dark line beside it is this wide; depth [E]
  bandIn: 19.75,        // [R] between the lugs the band ends here, a hair outside the bezel
  claspWidth: 18.1, thickness: 2.9, claspR: 80, claspOut: 2.35,     // the three-link bracelet's clasp
};

export function table(t, x) {
  let i = 0;
  while (i < t.length - 2 && x > t[i + 1][0]) i++;
  const [a, b] = [t[i], t[i + 1]], f = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * f;
}

export function solveStrap(o = STRAP) {
  const N = o.segments, total = -Math.PI - o.heading0 + o.headTurn, bent = N - o.straight / o.pitch;
  const run = (bump) => {
    const w = []; let sum = 0;
    for (let k = 1; k < N; k++) { const v = k > bent ? 0 : Math.max(0.02, o.base + bump * Math.exp(-(((k / bent - o.peak) / o.spread) ** 2))); w.push(v); sum += v; }
    const pins = [[...o.pin0]], heading = [], turns = w.map(v => v / sum * total);
    let th = o.heading0;
    for (let k = 0; k < N; k++) { heading.push(th); const a = pins[k]; pins.push([a[0] + o.pitch * Math.cos(th), a[1] + o.pitch * Math.sin(th)]); th += turns[k] || 0; }
    return { pins, heading, turns: [...turns, -o.headTurn], headHeading: -Math.PI, seam: [pins[N][0] - o.head, pins[N][1]], s: pins.map((_, k) => k * o.pitch), opts: o };
  };
  let lo = -0.24, hi = 40;
  const f = (b) => run(b).seam[0], up = Math.sign(f(hi));
  const failures = [];
  if (up * f(lo) > 0) failures.push(`the strap cannot close: it misses the clasp by ${f(lo).toFixed(2)} to ${f(hi).toFixed(2)}`);
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(m) * up > 0) hi = m; else lo = m; }
  const L = run((lo + hi) / 2);
  failures.push(...checkLoop(L));
  /** The line at u, its heading blended across the steps; before 0 and past the pin it runs straight on. */
  const at = (u) => {
    const k = Math.min(N - 1, Math.max(0, Math.floor(u / o.pitch))), t = u / o.pitch - k, a = L.pins[k], h = L.heading[k];
    const hp = L.heading[k - 1] ?? h, hn = L.heading[k + 1] ?? h, y = a[0] + t * o.pitch * Math.cos(h), z = a[1] + t * o.pitch * Math.sin(h);
    const th = t < 0 || t > 1 ? h : t < 0.5 ? (hp + h) / 2 + (h - hp) * t : h + (hn - h) * (t - 0.5), c = Math.cos(th), s = Math.sin(th);
    return { y, z, ty: c, tz: s, ny: -s, nz: c };
  };
  const thick = (u) => table(o.thick, u), width = (u) => table(o.width, u);
  for (let u = 0; u <= N; u++) for (const h of [-0.5, 0.5]) {
    const p = at(u), y = p.y + p.ny * h * thick(u), z = p.z + p.nz * h * thick(u);
    if (y < D.backR + 0.5 && z > D.backZ - 0.3) failures.push(`the strap runs into the case at ${u}`);
  }
  if (width(0) > D.lugGap - 0.1) failures.push('the strap is wider than the gap between the lugs');
  const summary = {
    failures, pin0: o.pin0.map(v => +v.toFixed(3)), seam: L.seam.map(v => +v.toFixed(4)), pins: 2 * (N + 1), links: 2 * N, length: 2 * (N * o.pitch + o.head),
    maxTurnDeg: +(Math.max(...L.turns.slice(0, -1).map(Math.abs)) / DEG).toFixed(2), widthAtLug: width(0), widthAtClasp: width(N), widest: +Math.max(...L.pins.map(p => p[0])).toFixed(2),
  };
  return { o, L, at, thick, width, failures, summary, clasp: claspArc(L, L, o) };
}
