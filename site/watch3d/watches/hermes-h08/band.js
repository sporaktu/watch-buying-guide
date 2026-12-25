// The H08's titanium bracelet as numbers. Pure maths (no three.js), so node checks the loop before a link is drawn.
//
// How the real one is made (the maker's side picture 049427WW00_side_105, 41.9 px/mm, its front and back pictures): full-width satin
// LINKS with a notch in the middle of each end; a polished pillow-shaped PIECE lies in the two notches that face each other
// and is pinned to both links. So the chain turns twice at every seam, once at each pin, half of the turn each, and the
// piece stands at the middle angle. Each side of the clasp has six links and a short one; the clasp link between the short ones
// carries the word and the push-button. The chain is then: pin in the end piece, piece, link, piece, link ... clasp link.
// Lengths along the band [R]: a link 11.5 seam to seam, a short one 7.8, the clasp link 12.4. It does not taper [P, SJX].
//
// Everything is solved for the 12 o'clock half in (y, z); the 6 o'clock half is its mirror image (y negated).
export const DEG = Math.PI / 180;

export const BAND = {
  links: 6,             // [R] a side, counted on the side picture
  pitch: 11.5, short: 7.8, claspLen: 12.4,   // [R] seam to seam
  pinOff: 2.1,          // [R] a pin's distance from the seam (the screws in the flank)
  width: 20.8,          // [R] all the way
  up: 1.45, down: 1.3,  // [R] 2.75 thick: over and under the line of the pins at a link's middle
  piece: 8.9, pieceW: 11.9,                  // [R] the pillow's length and width...
  notch: 4.55,          // [R] ...and each notch's depth from the seam: 0.1 of air at its end
  notchAir: 0.12,       // [R] air each side of a pillow
  seam: 0.3,            // [R] between two links' ends at the line of the pins
  start: [23.35, 1.95], // [R] (y, z) of the first seam, between the end piece and the first link, on the line of the pins
  heading0: -38 * DEG,  // [R] the end piece's direction there, along the lug's top
  peak: 0.3, spread: 0.24, base: 0.55,       // how the turn is shared out: most at the wrist's side
  maxTurn: 17 * DEG,    // a pin turns less than this
};

const step = (p, h, l) => [p[0] + l * Math.cos(h), p[1] + l * Math.sin(h)];

/** Solve one half. `over` replaces figures of BAND (for the checks). */
export function solveBand(over = {}) {
  const o = { ...BAND, ...over }, n = o.links + 2;        // seams: end piece to link 1, ..., last link to the short one, short one to the clasp link
  const total = -Math.PI - o.heading0;
  const run = (bump) => {
    const w = Array.from({ length: n }, (_, j) => { const u = (j + 0.5) / n; return Math.max(0.05, o.base + bump * Math.exp(-(((u - o.peak) / o.spread) ** 2))); });
    const sum = w.reduce((a, b) => a + b, 0), turns = w.map((v) => total * v / sum);
    let h = o.heading0, p = step(o.start, h, -o.pinOff);
    const pins = [p], pieces = [], links = [];
    for (let j = 0; j < n; j++) {
      const mid = h + turns[j] / 2, q = step(p, mid, 2 * o.pinOff);
      pieces.push({ j, at: step(p, mid, o.pinOff), heading: mid });
      pins.push(q); h += turns[j];
      const kind = j < o.links ? 'link' : j === o.links ? 'short' : 'clasp', len = kind === 'link' ? o.pitch : kind === 'short' ? o.short : o.claspLen;
      links.push({ k: j, kind, len, at: step(q, h, len / 2 - o.pinOff), heading: h });
      p = step(q, h, len - 2 * o.pinOff);
      if (kind !== 'clasp') pins.push(p);
    }
    return { o, pins, pieces, links, turns, seam: links[n - 1].at };
  };
  let lo = -0.5, hi = 12, flo = run(lo).seam[0], fhi = run(hi).seam[0];
  if (flo * fhi > 0) throw new Error(`bracelet loop cannot close: the clasp link's middle is ${flo.toFixed(2)} to ${fhi.toFixed(2)} off`);
  for (let i = 0; i < 70; i++) { const mid = (lo + hi) / 2, f = run(mid).seam[0]; if (f * flo <= 0) hi = mid; else { lo = mid; flo = f; } }
  const L = run((lo + hi) / 2);
  L.bump = (lo + hi) / 2;
  L.half = o.links * o.pitch + o.short + o.claspLen / 2;   // first seam to the clasp link's middle, along the band
  return L;
}

/** Frame of a link or a piece: at(l, h) -> [y, z], l along it from its middle (towards the clasp), h out from the wrist. */
export const frameOf = ({ at, heading }) => { const c = Math.cos(heading), s = Math.sin(heading); return (l, h) => [at[0] + l * c + h * -s, at[1] + l * s + h * c]; };

/** What must hold. Returns { failures, summary }. */
export function checkBracelet(over = {}) {
  const L = solveBand(over), { o, pins, links, turns } = L, bad = [], need = (ok, t) => { if (!ok) bad.push(t); };
  need(Math.abs(L.seam[0]) < 0.01, `the clasp link's middle misses the centre line by ${L.seam[0].toFixed(3)}`);
  need(Math.abs(links[links.length - 1].heading + Math.PI) < 1e-9, 'the clasp link is not level');
  turns.forEach((t, j) => { need(t < 0, `seam ${j} bends backwards`); need(Math.abs(t / 2) <= o.maxTurn, `a pin at seam ${j} turns ${(Math.abs(t / 2) / DEG).toFixed(1)} deg`); });
  for (let i = 1; i < pins.length; i++) { const d = Math.hypot(pins[i][0] - pins[i - 1][0], pins[i][1] - pins[i - 1][1]), j = (i - 1) / 2; const want = i % 2 ? 2 * o.pinOff : links[j - 0.5].len - 2 * o.pinOff; need(Math.abs(d - want) < 1e-9, `pins ${i - 1} and ${i} are ${d.toFixed(3)} apart, not ${want}`); }
  // neighbours' inner ends: the gap closes on the wrist side as the band turns
  for (let j = 1; j < links.length; j++) {
    const a = frameOf(links[j - 1])(links[j - 1].len / 2 - o.seam / 2 - 0.45, -o.down), b = frameOf(links[j])(-links[j].len / 2 + o.seam / 2 + 0.45, -o.down);
    const h = L.pieces[j].heading, gap = (b[0] - a[0]) * Math.cos(h) + (b[1] - a[1]) * Math.sin(h);
    need(gap > 0.05, `links ${j} and ${j + 1} touch on the wrist side (${gap.toFixed(2)})`);
  }
  const n = (v) => +v.toFixed(3), depth = Math.min(...pins.map((p) => p[1])), wide = Math.max(...pins.map((p) => p[0]));
  return { failures: bad, solved: L, summary: { failures: bad, pin0: pins[0].map(n), seam: L.seam.map(n), pins: pins.map((p) => p.map(n)), links: links.length * 2 - 1, length: n(2 * L.half), pinTurnsDeg: turns.map((t) => n(-t / 2 / DEG)), depth: n(depth), halfWidth: n(wide) } };
}
