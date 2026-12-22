// The Sinn 104's H-link bracelet as numbers: its written figures, where each piece lies along the chain, and the solved
// loop. Pure maths (no three.js, no canvas), so it loads in node and the loop is checked before a link is modelled.
// bracelet.js (links, pads, end links) and clasp.js both build from solveBand().
//
// How the bracelet is made, and so how it bends: a brushed link is one full-width bar with a notch in the middle of each
// end, an H on its side. A polished pad straddles every joint inside the two notches and is held by a hex screw in each
// of the two links, so a joint has TWO pins and turns half at each. The chain is therefore pad, link, pad, link ... pad,
// with `pinGap` between a pad's two pins and pitch - pinGap between a link's.
import { DEG, widthAt } from '../../kit/loop.js';
import { D, CLASP, lugTop } from './dims.js';

/** Written figures, mm. [R] read off a photograph, [E] estimated; the research file says from which. */
export const BAND = {
  pitch: 10.4,         // [R] joint to joint: 187 of 18 px/mm on the dealer's flat picture, the same over all 13 links
  pinGap: 3.4,         // [R] between the two hex screws of a joint
  segments: 7,         // [R] links on the 12 o'clock half, which ends in the quick-adjust slide: counted, as sold
  segmentsLower: 6,    // [R] and on the 6 o'clock half, which ends in the clasp's frame
  jointY: 23.45,       // [R] the first joint lies at the lug tips
  topGap: 0.5,         // [E] the end link's top sits this far below the lugs' inner top edge
  lean: -36 * DEG,     // [R] the end link's top falls like the lugs'
  claspPins: 37.8,     // [R] between the clasp's two outer pins, the slide pushed right in: joints 41.2 apart
  claspBend: 16 * DEG, // [R] the clasp is curved to the wrist: its ends point this far down from the line between its pins
  claspLean: -2 * DEG,  // [E] the clasp lies this near to level under the wrist, the way the joints turn most evenly
  minTurn: 4 * DEG, maxTurn: 30 * DEG,   // per joint, shared by its two pins
  widthLug: 19.9, widthClasp: 17.8,      // [R]
  taperLength: 58, taperOffset: 0, taperLinear: 0.8,   // [R] spent over the first five links
  thicknessUp: 1.55, thicknessDown: 1.35,              // [R] 2.9 at the crown of the arch, 0.28 of a link's length
  gap: 0.35,           // [R] between two links' round ends
  padWidth: 9.9, padLength: 5.9, notchGap: 0.32,       // [R] the pad, and the dark line round it
};

/** Bracelet width at a distance s along the joints from joint 0. */
export const bandWidth = (s, o = BAND) => widthAt(Math.max(0, s), o);

/** The middle of the first joint, hung under the lugs' top: [y, z]. */
export const firstJoint = (o = BAND) => [o.jointY, lugTop(D.lugGap / 2, o.jointY) - o.topGap - o.thicknessUp];

function solveLinear(A, b) {
  const n = b.length, m = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[best][i])) best = j;
    [m[i], m[best]] = [m[best], m[i]];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const f = m[j][i] / m[i][i];
      for (let k = i; k <= n; k++) m[j][k] -= f * m[i][k];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

/**
 * One chain walked from the upper end link's pin round the wrist to the lower end link's, in the watch's own (y, z).
 * t holds the turn of every joint, first the upper half's (segments + 1), then the lower's (segmentsLower + 1).
 */
function walk(t, o) {
  const a = o.pinGap, b = o.pitch - o.pinGap, nu = o.segments + 1, [jy, jz] = firstJoint(o);
  let th = o.lean, p = [jy - a / 2 * Math.cos(o.lean - t[0] / 2), jz - a / 2 * Math.sin(o.lean - t[0] / 2)];
  const pads = [], links = [];
  const go = (d) => { const q = [p[0] + d * Math.cos(th), p[1] + d * Math.sin(th)], seg = { a: p, b: q, th }; p = q; return seg; };
  let clasp = null;
  t.forEach((v, k) => {
    if (k === nu) { th -= o.claspBend; clasp = go(o.claspPins); th -= o.claspBend; }
    else if (k > 0) links.push(go(b));
    th -= v / 2; pads.push(go(a)); th -= v / 2;
  });
  return { pads, links, clasp, end: p, th };
}

/**
 * Close the loop: of all ways to bring the chain to the lower end link with the clasp level, the one whose joints turn
 * most evenly and change least from one to the next (least squares with Lagrange multipliers), every joint kept between
 * minTurn and maxTurn: one that would pass a limit is held at it and the rest are solved again.
 */
function solveTurns(o) {
  const nu = o.segments + 1, n = nu + o.segmentsLower + 1, [jy, jz] = firstJoint(o), total = 2 * Math.PI + 2 * o.lean - 2 * o.claspBend;
  const target = (t) => { const v = t[n - 1] / 2, th = o.lean - v; return [-jy + o.pinGap / 2 * Math.cos(th), jz - o.pinGap / 2 * Math.sin(th)]; };
  const miss = (t) => { const w = walk(t, o), e = target(t); return [w.end[0] - e[0], w.end[1] - e[1], 20 * (t.reduce((s, v) => s + v, 0) - total), 20 * (w.clasp.th + Math.PI - o.claspLean)]; };
  const G = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0) - 1 / n));
  for (let i = 0; i < n - 1; i++) if (i !== nu - 1) { G[i][i] += 2; G[i + 1][i + 1] += 2; G[i][i + 1] -= 2; G[i + 1][i] -= 2; }
  let t = Array(n).fill(total / n);
  const held = new Map();
  for (let tries = 0; tries <= n; tries++) {
    for (let round = 0; round < 80; round++) {
      const c = miss(t), J = c.map(() => []);
      for (let i = 0; i < n; i++) miss(t.map((v, j) => v + (j === i ? 1e-6 : 0))).forEach((v, j) => { J[j][i] = (v - c[j]) / 1e-6; });
      const want = J.map((row, j) => row.reduce((s, v, i) => s + v * t[i], 0) - c[j]);
      for (const [i, v] of held) { J.push(t.map((_, j) => (j === i ? 1 : 0))); want.push(v); }
      const A = [...G.map((row, i) => [...row, ...J.map(q => q[i])]), ...J.map(q => [...q, ...J.map(() => 0)])];
      const next = solveLinear(A, [...t.map(() => 0), ...want]).slice(0, n);
      const move = Math.max(...next.map((v, i) => Math.abs(v - t[i]))), part = Math.min(1, 0.15 / move);
      t = t.map((v, i) => v + part * (next[i] - v));
      if (!(move > 1e-12)) break;
    }
    const past = t.map((v, i) => (held.has(i) ? 0 : Math.max(o.minTurn - v, v - o.maxTurn))), worst = past.indexOf(Math.max(...past));
    if (!(past[worst] > 1e-9)) break;
    held.set(worst, t[worst] < o.minTurn ? o.minTurn : o.maxTurn);
  }
  return { t, miss: miss(t) };
}

/**
 * Solve the loop and check it. Returns { pads, links, clasp, end, failures, summary }. A piece is { a, b, th, s, half }:
 * its two pins as [y, z], its heading, the distance of its middle along the joints from its own end link, and half 0 for
 * the 12 o'clock half, 1 for the 6 o'clock half. a is always the pin nearer the case, and th points away from the case,
 * so both halves are built the same way; the outside of the loop is to the left of th on half 0 and to the right on 1.
 */
export function solveBand(o = BAND) {
  const { t, miss } = solveTurns(o), w = walk(t, o), nu = o.segments + 1, nl = o.segmentsLower + 1, failures = [];
  const turn = (q) => ({ a: q.b, b: q.a, th: q.th + Math.PI });
  const pads = [], links = [];
  for (let k = 0; k < nu; k++) pads.push({ ...w.pads[k], s: k * o.pitch, half: 0, k });
  for (let k = 0; k < nl; k++) pads.push({ ...turn(w.pads[nu + nl - 1 - k]), s: k * o.pitch, half: 1, k });
  for (let k = 0; k < o.segments; k++) links.push({ ...w.links[k], s: (k + 0.5) * o.pitch, half: 0, k });
  for (let k = 0; k < o.segmentsLower; k++) links.push({ ...turn(w.links[o.segments + o.segmentsLower - 1 - k]), s: (k + 0.5) * o.pitch, half: 1, k });

  const dist = (q) => Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]);
  for (const q of pads) if (!(Math.abs(dist(q) - o.pinGap) < 1e-9)) failures.push(`the pad at joint ${q.k} of half ${q.half} is ${dist(q)} between its pins`);
  for (const q of links) if (!(Math.abs(dist(q) - o.pitch + o.pinGap) < 1e-9)) failures.push(`link ${q.k + 1} of half ${q.half} is ${dist(q)} between its pins`);
  const open = Math.hypot(miss[0], miss[1]);
  if (!(open < 0.01)) failures.push(`the loop stays open by ${open.toFixed(4)} mm at the lower end link`);
  if (!(Math.abs(miss[3]) / 20 < 1e-6 && Math.abs(o.claspLean) < 3.01 * DEG)) failures.push('the clasp is not level');
  t.forEach((v, k) => {
    const name = k < nu ? `joint ${k} of the 12 o'clock half` : `joint ${nu + nl - 1 - k} of the 6 o'clock half`;
    if (!(v >= o.minTurn - 1e-9)) failures.push(`${name} turns ${(v / DEG).toFixed(1)} deg, less than ${(o.minTurn / DEG).toFixed(0)}`);
    if (!(v <= o.maxTurn + 1e-9)) failures.push(`${name} turns ${(v / DEG).toFixed(1)} deg, more than ${(o.maxTurn / DEG).toFixed(0)}`);
  });
  if (o.widthLug > D.lugGap - 0.05) failures.push('the end link is wider than the gap between the lugs');
  if (o.widthClasp > CLASP.inner - 0.1) failures.push('the last link is wider than the inside of the clasp');
  if (bandWidth(o.segmentsLower * o.pitch, o) > o.widthClasp + 0.01) failures.push('the taper is not spent before the clasp');
  if (o.pinGap < 2 * o.thicknessDown + o.gap) failures.push('the links of a joint run into each other');
  for (const q of links) for (const [y, z] of [q.a, q.b]) if (z + o.thicknessUp > D.backZ && Math.abs(y) < D.backR + 1) failures.push(`link ${q.k + 1} of half ${q.half} sits inside the case back`);
  const length = nu * o.pinGap + nl * o.pinGap + links.length * (o.pitch - o.pinGap) + o.claspPins;
  const summary = {
    failures,
    pin0: w.pads[0].a.map(v => +v.toFixed(3)),
    seam: [(w.clasp.a[0] + w.clasp.b[0]) / 2, w.clasp.a[1]].map(v => +v.toFixed(3)),
    pins: 2 * (nu + nl), links: links.length, linksUpper: o.segments, linksLower: o.segmentsLower,
    length: +length.toFixed(1),
    turnsDeg: [t.slice(0, nu), t.slice(nu).reverse()].map(h => h.map(v => +(v / DEG).toFixed(1))),
    maxTurnDeg: +(Math.max(...t) / DEG).toFixed(1),
    widthAtLug: +bandWidth(0, o).toFixed(2), widthAtClasp: +bandWidth(o.segmentsLower * o.pitch, o).toFixed(2),
    widest: [Math.max(...links.map(q => q.b[0])), -Math.min(...links.map(q => q.b[0]))].map(v => +v.toFixed(1)),
  };
  return { pads, links, clasp: w.clasp, turns: t, failures, summary };
}
