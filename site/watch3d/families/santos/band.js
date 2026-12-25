// The bracelet's line: pins a pitch apart, each link rigid between two, closed under the wrist with the clasp level. The slope of
// every link is read off the maker's side pictures (dims.js); the shape is not a solver's guess. The two halves are alike, so one is
// worked out, as [y, z] for the half towards 12; the other is its mirror image in y. No three.js: node checks this.
import { DEG, checkLoop } from '../../kit/loop.js';

export default function (size) {
  const { D } = size, chain = size.own('band', 'chain', {});

  /** The half's line in the form kit/loop.js gives: { pins, heading, turns, headHeading, seam, s, length, opts }. */
  function line() {
    const { pitch: p, segments: N, head, pin0, headings } = chain;
    // read headings do not quite close the loop: the middle links take up the rest, evenly
    const run = (c) => {
      const h = headings.map((d, k) => (d + c * Math.sin(Math.PI * (k + 0.5) / N)) * DEG), pins = [[...pin0]];
      h.forEach((a, k) => pins.push([pins[k][0] + p * Math.cos(a), pins[k][1] + p * Math.sin(a)]));
      return { pins, heading: h, seam: [pins[N][0] - head, pins[N][1]] };
    };
    let lo = -25, hi = 25;
    if (run(lo).seam[0] * run(hi).seam[0] > 0) throw new Error('the bracelet cannot close');
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (run(m).seam[0] * run(lo).seam[0] <= 0) hi = m; else lo = m; }
    const L = run((lo + hi) / 2);
    L.shift = (lo + hi) / 2;   // degrees the middle link had to give
    L.headHeading = -Math.PI;
    L.turns = L.heading.map((a, k) => (k + 1 < N ? L.heading[k + 1] : -Math.PI) - a);
    L.opts = chain; L.s = L.pins.map((_, k) => k * p); L.length = N * p + head;
    return L;
  }

  /** Width of the band, s mm along the line from the end link's pin: an even taper to the clasp, whose cover is all one width. */
  const widthAt = (s) => D.bandW + (D.claspW - D.bandW) * Math.min(1, Math.max(0, s / (chain.pitch * chain.segments)));

  /** Failures of the line, empty when it is a real closed bracelet. */
  function checkLine(L) {
    const bad = checkLoop(L);
    if (Math.abs(L.shift) > 6) bad.push(`the loop closes only with ${L.shift.toFixed(1)} degrees that were not read`);
    return bad;
  }
  return { chain, line, widthAt, checkLine };
}
