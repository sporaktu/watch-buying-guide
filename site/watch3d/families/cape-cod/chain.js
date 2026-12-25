// The way of the Cape Cod's bracelet round the wrist, as numbers: no three.js here, node loads this.
//
// Five rows of links in a brick pattern: the two outer rows and the middle one in step ('steel' links), the two rows between them half a
// link further on ('between' links; gold on the watch in steel and gold). Every link holds two pins half a link apart, and each pin goes
// through both kinds. So the chain is a line of pins, half a pitch from one to the next, and turns at every one of them; step k lies
// between pin k and pin k + 1 and is by turns a row of three steel links (even) and of two between links (odd).
//
// Pin 0 is the spring bar at 12 and the last pin the one at 6. The first and the last step are the longer links that hang on the bars.
// The pins lie on the outline the straps use too (band.js), half a link's thickness above the skin. How big the wrist is follows from the
// number of links: it is the size at which the whole number of them closes.
//
//   chain.steps   [{ k, kind, a, b (its pins, [y, z]), mid, along (unit, from 12 round under the wrist to 6), up (unit, out of the loop),
//                 end: 12 or 6 for a link on a bar, clasp: true under the clasp's lid, turn0, turn1 (the bend at its pins, radians) }]
import { hang, DEG } from './band.js';

/** size: as sizeOf() makes it; B: the bracelet's own measures, the table links.CHAIN in the dims.js of a size that has one. */
export function solveChain(size, B) {
  const failures = [], need = (ok, text) => { if (!ok) failures.push(text); };
  const T = { ...size.strap, barY: B.barY, barZ: B.barZ, barDrop: 0 }, h = B.pitch / 2;

  /** The line the pins lie on for a wrist of this girth: from the bar straight to where it touches, then round. */
  const line = (girth) => {
    const H = hang({ ...T, girth: girth + 2 * Math.PI * B.down, top: T.top + B.down });
    return { H, L: H.O.girth, at: (q) => (q > H.O.half ? H.mirrored(H.setOff(H.O.girth - q)) : H.setOff(q)) };
  };
  /** Pins from the bar on, each at its distance from the one before; stops at the middle under the wrist. */
  const pinsOn = (P) => {
    const n = (B.steps - 1) / 2, q = [P.H.q0]; let pins = [P.at(q[0])];
    for (let k = 0; k < n; k++) {
      const far = k ? h : B.first, a = pins[k]; let lo = q[k], hi = q[k] + far * 1.3;
      for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2, p = P.at(m); if (Math.hypot(p[0] - a[0], p[1] - a[1]) < far) lo = m; else hi = m; }
      q.push(hi); pins.push(P.at(hi));
    }
    return pins;
  };
  // the last pin of the half must lie half a step beside the middle, so that the step across it is level and as long as the others
  let lo = 110, hi = 230;
  while (hi - lo > 1e-7) {
    const m = (lo + hi) / 2, all = pinsOn(line(m)), p = all[all.length - 1];
    if (p[1] > -10 || p[0] > h / 2) hi = m; else lo = m;                                        // too far round for so few links
  }
  const girth = (lo + hi) / 2, P = line(girth), twelve = pinsOn(P).map(([y, z]) => [y, z]);
  const pins = [...twelve, ...[...twelve].reverse().map(([y, z]) => [-y, z])];

  const heading = []; for (let k = 0; k < pins.length - 1; k++) heading.push(Math.atan2(pins[k + 1][1] - pins[k][1], pins[k + 1][0] - pins[k][0]));
  const bend = (i, j) => { let t = heading[j] - heading[i]; while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI; return t; };
  const middle = (B.steps - 1) / 2;
  const steps = heading.map((t, k) => ({
    k, kind: k % 2 ? 'between' : 'steel', a: pins[k], b: pins[k + 1], mid: [(pins[k][0] + pins[k + 1][0]) / 2, (pins[k][1] + pins[k + 1][1]) / 2],
    along: [Math.cos(t), Math.sin(t)], up: [-Math.sin(t), Math.cos(t)], end: k === 0 ? 12 : k === B.steps - 1 ? 6 : 0, clasp: Math.abs(k - middle) <= B.lid,
    turn0: k ? bend(k - 1, k) : 0, turn1: k < heading.length - 1 ? bend(k, k + 1) : 0,
  }));

  need(steps.length === B.steps, `the chain has ${steps.length} steps, not ${B.steps}`);
  need(Math.abs(twelve[twelve.length - 1][0] - h / 2) < 0.01, `the chain misses the middle by ${(twelve[twelve.length - 1][0] - h / 2).toFixed(3)} mm`);
  steps.forEach((s, k) => {
    const d = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
    need(Math.abs(d - (s.end ? B.first : h)) < 0.01, `step ${k} is ${d.toFixed(3)} long`);
    if (k) need(s.turn0 < 0.002 && s.turn0 > -B.maxTurn * DEG, `the chain bends ${(s.turn0 / DEG).toFixed(1)} degrees at pin ${k}`);
  });
  need(B.steps % 2 === 1, 'the number of steps must be odd: both ends hang on a steel link');

  const top = Math.max(...steps.map((s) => Math.abs(s.turn0)));
  return {
    pins, steps, failures, girth, middle,
    summary: { failures, girth: +girth.toFixed(1), steps: steps.length, most: +(top / DEG).toFixed(1), setsOff: +(Math.atan(P.H.slope) / DEG).toFixed(1), widest: +Math.max(...pins.map((p) => p[0])).toFixed(1), deepest: +Math.min(...pins.map((p) => p[1])).toFixed(1) },
  };
}
