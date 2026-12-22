// The Marbella's integrated bracelet as numbers: its written figures, the rows of a link, and the two solved halves of the
// loop. Pure maths (no three.js, no canvas), so node checks it before a link is drawn.
//
// How the real one is laid out [R]: every link is an H, two legs a full pitch long and a cross bar between them. A separate
// centre piece bridges each joint, lying in the window between the bars of the two H's. Both its ends are cut to a slope, so
// where the band is seen at an angle the end facing the reader shows its slope, lit, and the other a dark slot; in the maker's
// pictures those two swap over between the front and the back view. Pin k here is joint k, in the middle of the
// legs' thickness; segment k is the H from joint k to joint k + 1; centre piece k lies across joint k. Joint 0 is where the
// first legs meet the end of the case, and centre piece 0 sits in the notch there. The last segment of each half is the
// solid end piece the clasp's arms hold (clasp.js), so the last pin is the clasp's own.
//
// The halves are unequal (10 links and an end piece towards 12, 9 and an end piece towards 6), so the kit's solver, which
// takes two equal halves, cannot hang them level. drape() lets each half find the bends that change least from joint to
// joint while it ends at its pin of the clasp.
import { DEG, widthAt, checkLoop } from '../../kit/loop.js';
import { D, endFace } from './dims.js';

const GAP = 0.3;           // [R] between two legs, on the pins' line
const [endMidY, endMidZ] = endFace(1.4);

export const BAND = {
  pitch: 7.1,            // [R] joint to joint
  segments: 11,          // [R] 12 o'clock half: 10 links and the end piece
  segments6: 10,         // [R] 6 o'clock half: 9 links and the end piece
  head: 3.3,             // [R] the clasp's pin on the 12 o'clock side, from y = 0...
  head6: 10.0,           // [R] ...and on the 6 o'clock side: 13.3 between them, the clasp 3.35 towards 6
  depth: -55.4,          // [R] z of both
  pin0: [endMidY + GAP / 2 * Math.cos(D.slope * DEG), endMidZ - GAP / 2 * Math.sin(D.slope * DEG)],
  heading0: -43 * DEG,   // [R] the first link leaves close to the slope of the case's end (41)
  widthLug: 20.2,        // [R]
  widthClasp: 15.5,      // [R]
  taperOffset: 0,
  taperLength: 58,       // [R] about eight links, evenly
  taperLinear: 1,
  maxTurn: 24 * DEG,
  leastTurn: 0.5 * DEG,  // no joint is quite straight, and none bends backwards
  claspTilt: 7 * DEG,    // [R] the closed clasp is a shallow arc: each end turns up by this much
  // the links' section
  half: 1.4,             // [R] half the thickness
  gap: GAP,
  centreLug: 12.0, centreClasp: 9.75,   // [R] width of the centre pieces, at the case and at the clasp
  windowBack: 2.7,       // [R] the window round a joint reaches this far towards the case, along the band...
  windowFore: 2.8,       // [R] ...and this far towards the clasp; what is left of the pitch, 1.6, is the cross bar
  back: 2.45,            // [R] a centre piece reaches this far past its joint towards the case (the first one 2.6)...
  back0: 2.6,            // [R] ...because the first fits close in the notch of the case, and is not cut to a slope there
  fore: 2.55,            // [R] ...and this far towards the clasp
  cut: 0.8,              // [R] length of the sloping cut at each end...
  cutDeep: 0.55,         // [E] ...and how far it goes down
  rowGap: 0.06,          // [E] between a leg and a centre piece
};

/** The same figures under the name tools/watch3d-loopcheck.mjs reads. */
export const BRACELET = BAND;

/** Bracelet width at a distance s along the chain from pin 0. */
export function bandWidth(s, o = BAND) { return widthAt(s, o); }

/** Width of the centre pieces at s: it narrows in step with the bracelet. */
export function centreWidth(s, o = BAND) {
  const f = (widthAt(s, o) - o.widthClasp) / (o.widthLug - o.widthClasp);
  return o.centreClasp + (o.centreLug - o.centreClasp) * f;
}

/** Solves A x = b by elimination with pivots; A and b are used up. */
function linear(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let j = i + 1; j < n; j++) {
      const f = A[j][i] / A[i][i];
      if (f) { for (let k = i; k < n; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; }
    }
  }
  for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) b[i] -= A[i][k] * b[k]; b[i] /= A[i][i]; }
  return b;
}

/**
 * One half as a chain of N segments from the case to the clasp's pin at y = head, z = depth, where it runs on into the
 * clasp's shallow arc. The bends make the sum of (change from joint to joint)^2, plus a little of (bend)^2, as small as it
 * gets while the chain ends at that pin with that slope. Same shape of result as the kit's solveLoop.
 */
function drape(o, N, head) {
  const p = o.pitch, SOFT = 0.05, total = Math.PI + o.heading0 - o.claspTilt, on = 2 * o.claspTilt * p / (o.head + o.head6), held = new Set();
  let t = Array(N).fill(total / N);
  const walk = () => {
    const pins = [[...o.pin0]], heading = [];
    let h = o.heading0;
    for (let k = 0; k < N; k++) {
      heading.push(h);
      pins.push([pins[k][0] + p * Math.cos(h), pins[k][1] + p * Math.sin(h)]);
      h -= t[k];
    }
    return { pins, heading };
  };
  for (let round = 0; round < N; round++) {
    for (let step = 0; step < 80; step++) {
      const { pins } = walk(), end = pins[N], n = N + 3;
      const A = Array.from({ length: n }, () => Array(n).fill(0)), b = Array(n).fill(0);
      for (let k = 0; k < N; k++) {
        A[k][k] += SOFT;
        if (k) { A[k][k]++; A[k - 1][k - 1]++; A[k][k - 1]--; A[k - 1][k]--; }
        if (k === N - 1) { A[k][k]++; b[k] += on; }
        if (held.has(k)) { A[k][k] += 1e6; b[k] += 1e6 * o.leastTurn; }
        const does = [1, end[1] - pins[k + 1][1], pins[k + 1][0] - end[0]];   // what one bend does to the sum and to the last pin
        does.forEach((v, c) => { A[k][N + c] = A[N + c][k] = v; b[N + c] += v * t[k]; });
      }
      b[N] += total - t.reduce((s, v) => s + v, 0); b[N + 1] += head - end[0]; b[N + 2] += o.depth - end[1];
      const x = linear(A, b), most = Math.max(...t.map((v, k) => Math.abs(x[k] - v))), f = Math.min(1, 0.12 / most);
      t = t.map((v, k) => v + f * (x[k] - v));
      if (most < 1e-11) break;
    }
    const low = t.map((v, k) => k).filter(k => t[k] < o.leastTurn - 1e-6 && !held.has(k));
    if (!low.length) break;
    low.forEach(k => held.add(k));
  }
  const { pins, heading } = walk(), last = pins[N];
  return {
    pins, heading, opts: { ...o, segments: N, head }, turns: t.map(v => -v), headHeading: heading[N - 1] - t[N - 1] - o.claspTilt,
    seam: [last[0] - head, last[1]], s: pins.map((_, k) => k * p), length: N * p + head,
  };
}

/**
 * Both halves. L12 is in its own frame, y running from the case towards +12; L6 is solved the same way and is turned half a
 * turn about z when it is built. claspZ is the height of the clasp's two pins.
 */
export function solveBand(o = BAND) {
  const failures = [];
  const L12 = drape(o, o.segments, o.head), L6 = drape(o, o.segments6, o.head6);
  for (const [name, L] of [['12 o\'clock half', L12], ['6 o\'clock half', L6]]) {
    failures.push(...checkLoop(L).map(f => `${name}: ${f}`));
    const N = L.pins.length - 1, end = L.pins[N];
    if (Math.hypot(end[0] - L.opts.head, end[1] - o.depth) > 0.02) failures.push(`${name}: ends ${Math.hypot(end[0] - L.opts.head, end[1] - o.depth).toFixed(2)} mm from the clasp's pin`);
    if (Math.abs(widthAt(L.s[N], o) - o.widthClasp) > 0.01) failures.push(`${name}: the taper is not spent at the clasp`);
    L.pins.forEach((p, k) => { if (k > 0 && p[1] > D.backZ - o.half && Math.abs(p[0]) < D.endY) failures.push(`${name}: pin ${k} sits inside the case`); });
  }
  const dz = L12.seam[1] - L6.seam[1];
  if (Math.abs(dz) > 0.05) failures.push(`the clasp is not level: one half hangs ${dz.toFixed(3)} lower`);
  if (o.windowBack + o.windowFore > o.pitch - 1.2) failures.push('no room for the cross bar between two windows');
  if (o.back > o.windowBack - 0.1 || o.fore > o.windowFore - 0.1) failures.push('a centre piece does not fit its window');
  const top = Math.max(...L12.turns.map(Math.abs), ...L6.turns.map(Math.abs));
  const summary = {
    failures,
    pin0: o.pin0.map(v => +v.toFixed(4)),
    seam: L12.seam.map(v => +v.toFixed(4)),
    pins: L12.pins.length + L6.pins.length,
    links: o.segments - 1 + o.segments6 - 1,
    length: +(L12.length + L6.length).toFixed(1),
    maxTurnDeg: +(top / DEG).toFixed(1),
    widthAtLug: +widthAt(0, o).toFixed(2),
    widthAtClasp: +widthAt(L12.s[o.segments], o).toFixed(2),
    lastPin: L12.pins[o.segments].map(v => +v.toFixed(3)),
    widest: +Math.max(...L12.pins.map(p => p[0]), ...L6.pins.map(p => p[0])).toFixed(2),
  };
  return { L12, L6, claspZ: (L12.seam[1] + L6.seam[1]) / 2, failures, summary };
}
