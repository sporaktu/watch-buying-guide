// The titanium bracelet as numbers: its written figures, the three rows, and the closed loop. Pure maths (no three.js, no
// canvas), so node checks the loop before a link is drawn. bracelet.js and clasp.js both build from solveBand().
//
// A link is one rigid piece: a wide flat centre bar and a slimmer faceted bar each side. The chain turns at one screw a
// link. Side-on (Worn & Wound's picture) the flanks are capsules, so the layout is kit/knuckle.js's.
// The halves differ: 9 links toward 12 o'clock, 7 toward 6, as on that picture, which shows a watch sized for a wrist.
// As delivered it has 10 and 9 (maker's back picture).
import { DEG } from '../../kit/loop.js';
import { knuckleBars, knuckleLink, linkBends, placeLink, checkBand } from '../../kit/knuckle.js';
import { D } from './dims.js';

/** Written figures, mm. [R] Worn & Wound's side-on picture at 23.5 px/mm (enlarged), and the maker's front. */
export const BAND = {
  pitch: 7.5,             // [R] screw to screw, five gaps read: 7.4 to 7.7
  links: [9, 7],          // [R] 12 o'clock half, 6 o'clock half
  head: 13.3,             // [R] half the clasp, from its end screw to its middle: 26.6 from screw to screw
  pin0: [24.6, -3.5],     // [R] (y, z) of the screw in the end link
  heading0: -35 * DEG,    // [R] the way the first link leaves the case
  lean: 0,                // the clasp hangs level under the wrist
  minTurn: 1 * DEG, maxTurn: 32 * DEG,
  r: 1.35,                // [R] half the thickness: 2.7 thick
  endGap: 0.16,           // [E] between a bar's square end and the round it faces
  lipTop: 0.3, lipUnder: 0.45,       // [E] corner radii of the square end
  widthLug: 19.6, widthClasp: 16.0,  // [R] at the end link; [E] at the clasp
  taper: 50,              // [E] the narrowing is spent over this length
  centreShare: 0.63,      // [R] 12.2 of 19.2 across the first link
  rowGap: 0.08,           // [E]
};

/** Bracelet width at a distance s from the first screw. */
export function bandWidth(s, o = BAND) {
  const t = Math.min(1, Math.max(0, s / o.taper));
  return o.widthLug + (o.widthClasp - o.widthLug) * t;
}

/** The three rows across the bracelet at width w, left to right. */
export function rowsAt(w, o = BAND) {
  const c = w * o.centreShare / 2, g = o.rowGap / 2;
  return [{ outer: true, x0: -w / 2, x1: -c - g }, { outer: false, x0: -c + g, x1: c - g }, { outer: true, x0: c + g, x1: w / 2 }];
}

/** Where link k's bars lie along the chain: { outer: [s0, s1], centre: [s0, s1] }. */
export const barsOf = (k, o = BAND) => knuckleBars(k, { pitch: o.pitch, r: o.r, gap: o.endGap });

const step = (p, th, d) => [p[0] + d * Math.cos(th), p[1] + d * Math.sin(th)];

/** Solve A x = b for a small square matrix, with pivoting. */
function linear(A, b) {
  const n = b.length, m = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let q = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[q][i])) q = j;
    [m[i], m[q]] = [m[q], m[i]];
    for (let j = 0; j < n; j++) if (j !== i) { const f = m[j][i] / m[i][i]; for (let k = i; k <= n; k++) m[j][k] -= f * m[i][k]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}

/**
 * Close the loop: one chain from the 12 o'clock screw, over the rigid clasp, to the 6 o'clock screw. It starts from equal
 * turns and takes, each round, the smallest change to them that meets the four conditions (the far screw's place, the
 * last heading, the clasp's lean). Returns the halves in kit/loop.js's form, the second turned half round about Z.
 */
function close(o) {
  const [nu, nl] = o.links, n = nu + nl, end = -2 * Math.PI - o.heading0, P = o.pitch;
  const walk = (t) => {
    let th = o.heading0, p = o.pin0;
    for (let k = 0; k < nu; k++) { p = step(p, th, P); th -= t[k]; }
    const clasp = th;
    p = step(p, th, 2 * o.head);
    for (let k = nu; k < n; k++) { th -= t[k]; p = step(p, th, P); }
    return [p[0] + o.pin0[0], p[1] - o.pin0[1], 20 * (th - end), 20 * (clasp + Math.PI + o.lean)];
  };
  let t = Array(n).fill((o.heading0 - end) / n);
  for (let round = 0; round < 200; round++) {
    const c = walk(t);
    if (Math.max(...c.map(Math.abs)) < 1e-11) break;
    const J = c.map(() => Array(n).fill(0));
    for (let i = 0; i < n; i++) walk(t.map((v, j) => v + (j === i ? 1e-6 : 0))).forEach((v, j) => { J[j][i] = (v - c[j]) / 1e-6; });
    const JJ = J.map(a => J.map(b => a.reduce((s, v, i) => s + v * b[i], 0))), y = linear(JJ, c.map(v => -v));
    const d = t.map((_, i) => J.reduce((s, r, j) => s + r[i] * y[j], 0)), part = Math.min(1, 0.2 / Math.max(...d.map(Math.abs), 1e-12));
    t = t.map((v, i) => v + part * d[i]);
  }
  const half = (turns) => {
    const pins = [[...o.pin0]], heading = [];
    let th = o.heading0;
    for (const v of turns) { heading.push(th); pins.push(step(pins[pins.length - 1], th, P)); th -= v; }
    const N = turns.length;
    return { pins, heading, headHeading: th, seam: step(pins[N], th, o.head), turns: turns.map(v => -v), opts: { ...o, segments: N }, s: pins.map((_, k) => k * P), length: N * P + o.head };
  };
  return [half(t.slice(0, nu)), half(t.slice(nu).reverse())];
}

/** Side profiles of one half's links, each made for the turns at its own two screws. */
export function profiles(L, o = BAND) {
  return linkBends(L, 0).map(b => knuckleLink({ pitch: o.pitch, r: o.r, gap: o.endGap, lipTop: o.lipTop, lipUnder: o.lipUnder, ...b }));
}

/** Solve the loop and check it. Returns { halves, failures, summary }; halves are the 12 and the 6 o'clock half. */
export function solveBand(o = BAND) {
  const halves = close(o), failures = [], names = ['12', '6'], smooth = [];
  const need = (ok, text) => { if (!ok) failures.push(text); };
  const [a, b] = halves, miss = Math.hypot(a.seam[0] + b.seam[0], a.seam[1] - b.seam[1]);
  need(miss < 0.01, `the halves miss each other in the clasp by ${miss.toFixed(3)}`);
  need(Math.abs(a.headHeading + Math.PI + o.lean) < 1e-6 && Math.abs(b.headHeading + Math.PI - o.lean) < 1e-6, 'the clasp is not level');
  need(Math.abs(a.seam[0]) <= 9, `the clasp sits ${a.seam[0].toFixed(1)} off centre`);
  halves.forEach((L, h) => {
    L.turns.forEach((v, k) => {
      const deg = -v / DEG;
      need(-v >= o.minTurn && -v <= o.maxTurn, `joint ${k + 1} of the ${names[h]} o'clock half turns ${deg.toFixed(1)} degrees`);
    });
    L.pins.forEach((p, k) => need(k < 1 || p[1] + o.r < D.backZ || Math.abs(p[0]) > D.lugTipY, `screw ${k} of the ${names[h]} o'clock half sits inside the head`));
    const P = profiles(L, o), at = (key) => P.map((q, k) => placeLink(L, k, q[key]));
    const band = checkBand(L, { outer: at('outer'), centre: at('centre'), thickness: 2 * o.r });
    failures.push(...band.failures.map(f => `${names[h]} o'clock half: ${f}`));
    smooth.push({ ripple: band.ripple.worst, step: band.step, mismatch: band.mismatch });
  });
  need(o.widthLug <= 2 * D.gapX - 0.1, 'the end link is wider than the gap between the lugs');
  const lows = halves.flatMap(L => L.pins.map(p => p[1])), wide = halves.map(L => Math.max(...L.pins.map(p => p[0])));
  const summary = {
    failures, links: o.links, seam: a.seam.map(v => +v.toFixed(3)), length: +(a.length + b.length).toFixed(1),
    turnsDeg: halves.map(L => L.turns.map(v => +(-v / DEG).toFixed(1))), band: smooth,
    outside: [+(wide[0] + wide[1] + 2 * o.r).toFixed(1), +(D.glassTop - Math.min(...lows) + o.r).toFixed(1)],
  };
  return { halves, failures, summary };
}
