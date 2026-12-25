// The Constellation's integrated bracelet as numbers: its written figures, where each link lies, and the solved loop. Pure maths (no
// three.js, no canvas), so node checks it before a link is drawn.
//
// How the real one is laid out [R]: one wide link after another ("mono-rang" is the maker's word), hinged on a round bar that lies
// between two links and shows from outside as a polished line. Seen from the side: bar, link, bar, link; the links' ends are hollowed
// round the bars. The case holds the first bar itself. On each side of the clasp the last link is short (it comes out for sizing), and
// then comes the end piece, which belongs to the clasp: it is hinged on the last bar and rigid with the closed clasp.
// The pitch, the short link, the end piece and the clasp's plate are the same in all three sizes [R]; only the widths differ.
//
// Pins are the bars' middles. pin 0 is the bar in the case. Segment k runs from pin k to pin k + 1.
import { DEG } from '../../kit/loop.js';

/** The part file for one size (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, own } = size;

  const BAND = own('band', 'BAND', {
    pitch: 7.15,            // [R] bar to bar, 393 px of the flat picture at 54.9 px a mm
    short: 4.74,            // [R] the short link beside the end piece, 260 px
    links: 6,               // normal links in each half. As sold there are 7 or 8 [R, Monochrome's photographs]: this one is sized
    endPiece: 4.52,         // [R] last bar to the edge of the clasp's plate, 248 px
    plate: 11.4,            // [R] the clasp's plate, 625 px
    depth: -32.65,          // z of the last bars: searched for the smoothest loop (`rough` below)
    pin0: [14.87, 0.9],     // [R3] (y, z) of the bar in the case
    heading0: -25 * DEG,    // [R3] the first link leaves the case at 25 degrees in the maker's picture
    claspTilt: 11 * DEG,    // [R] the closed clasp is a shallow arc: each end turns up by this much
    maxTurn: 34 * DEG,
    leastTurn: 0.5 * DEG,   // no joint is quite straight, and none bends backwards
    // widths, all over (the bars' heads), at each bar from the case on; the last one holds to the clasp
    widths: [17.1, 15.9, 14.75, 13.9, 13.4],     // [R] front picture and flat picture
    // the section
    barR: 1.18,             // [R3] the bar's own radius
    headR: 1.3,             // [R3] its round heads, flush with the links' sides, the joints one sees from the side
    up: 1.32, down: 1.22,   // [R3] the links' top and underside over and under the bars' middles
    slot: 1.15,             // [R] between the top edges of two links, 63 px: the polished bar fills most of it
    slotUnder: 1.5,         // [R] between their lower edges, on the maker's picture of the back: the bend closes this one
    hollow: 0.12,           // [R3] air between a bar and the hollow end of a link
    bar: 'full',            // [R] the polished bar runs across the whole width; on the 29 it is a 'pill' let into the middle
  });
  /** The same figures under the name tools/watch3d-loopcheck.mjs reads. */
  const BRACELET = BAND;

  /** Lengths of the segments from the case on: the normal links, then the short one. */
  const lengthsOf = (o = BAND) => [...Array(o.links).fill(o.pitch), o.short];

  /** Width over the bars' heads at a distance s along the chain from pin 0. */
  function bandWidth(s, o = BAND) {
    const k = Math.max(0, s / o.pitch), i = Math.min(o.widths.length - 1, Math.floor(k)), a = o.widths[i], b = o.widths[Math.min(o.widths.length - 1, i + 1)];
    return a + (b - a) * (k - i > 1 ? 1 : k - i);
  }

  /** Solves A x = b by elimination with pivots; A and b are used up. */
  function linear(A, b) {
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
      for (let j = i + 1; j < n; j++) { const f = A[j][i] / A[i][i]; if (f) { for (let k = i; k < n; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; } }
    }
    for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) b[i] -= A[i][k] * b[k]; b[i] /= A[i][i]; }
    return b;
  }

  /**
   * One half as a chain from the bar in the case to the last bar at y = head, z = depth, where it runs on into the clasp's arc. A bend
   * is shared out by length: what is kept as even as it gets is the bend per millimetre from joint to joint, while the chain ends at that
   * bar with the clasp's slope. The kit's solveLoop does this for links of one length only.
   */
  function drape(o) {
    const len = lengthsOf(o), N = len.length, head = o.endPiece + o.plate / 2, total = Math.PI + o.heading0 - o.claspTilt, SOFT = 0.02;
    const at = len.map((_, k) => (len[k] + (len[k + 1] ?? o.endPiece)) / 2);        // the length each joint stands for: joint k is the far pin of segment k
    const claspBend = o.claspTilt / head, held = new Set();
    let t = at.map((v) => total * v / at.reduce((s, q) => s + q, 0));                // bends, clockwise positive
    const walk = () => {
      const pins = [[...o.pin0]], heading = []; let h = o.heading0;
      for (let k = 0; k < N; k++) { heading.push(h); pins.push([pins[k][0] + len[k] * Math.cos(h), pins[k][1] + len[k] * Math.sin(h)]); h -= t[k]; }
      return { pins, heading, end: h };
    };
    for (let round = 0; round < N; round++) {
      for (let step = 0; step < 120; step++) {
        const { pins } = walk(), end = pins[N], n = N + 3, A = Array.from({ length: n }, () => Array(n).fill(0)), b = Array(n).fill(0);
        for (let k = 0; k < N; k++) {
          const w = 1 / at[k];
          A[k][k] += SOFT * w * w;
          if (k) { const v = 1 / at[k - 1]; A[k][k] += w * w; A[k - 1][k - 1] += v * v; A[k][k - 1] -= w * v; A[k - 1][k] -= w * v; }
          if (k === N - 1) { A[k][k] += w * w; b[k] += w * claspBend; }
          if (held.has(k)) { A[k][k] += 1e6; b[k] += 1e6 * o.leastTurn; }
          const does = [1, end[1] - pins[k + 1][1], pins[k + 1][0] - end[0]];          // what one bend does to the sum and to where the last bar lands
          does.forEach((v, c) => { A[k][N + c] = A[N + c][k] = v; b[N + c] += v * t[k]; });
        }
        b[N] += total - t.reduce((s, v) => s + v, 0); b[N + 1] += head - end[0]; b[N + 2] += o.depth - end[1];
        const x = linear(A, b), most = Math.max(...t.map((v, k) => Math.abs(x[k] - v))), f = Math.min(1, 0.12 / most);
        t = t.map((v, k) => v + f * (x[k] - v));
        if (most < 1e-11) break;
      }
      const low = t.map((v, k) => k).filter((k) => t[k] < o.leastTurn - 1e-6 && !held.has(k));
      if (!low.length) break;
      low.forEach((k) => held.add(k));
    }
    const { pins, heading, end } = walk(), last = pins[N], s = [0];
    for (const l of len) s.push(s.at(-1) + l);
    const per = t.map((v, k) => v / at[k]);
    return {
      // turns[k]: the bend at pin k + 1, negative as the kit counts them; the last one is against the clasp's end piece
      pins, heading, len, s, turns: t.map((v) => -v), headHeading: end, head, opts: { ...o, segments: N, head, pitch: o.pitch },
      seam: [last[0] - head, last[1]], length: s.at(-1) + head,
      rough: Math.max(...per.map((v, k) => Math.abs(v - (per[k + 1] ?? claspBend)))) / DEG,
    };
  }

  /** The loop: L is one half in its own frame, y running from the case towards +12; the 6 o'clock half is the same one turned half a turn
   *  about z. claspZ is the height of the last bars. */
  function solveBand(o = BAND) {
    const failures = [], L = drape(o), N = L.len.length, need = (ok, text) => { if (!ok) failures.push(text); };
    const last = L.pins[N];
    need(Math.hypot(last[0] - L.head, last[1] - o.depth) < 0.01, `bracelet loop cannot close: the last bar is ${Math.hypot(last[0] - L.head, last[1] - o.depth).toFixed(2)} from the clasp`);
    need(Math.abs(L.headHeading - (-Math.PI + o.claspTilt)) < 0.01, 'the last link does not run on into the clasp');
    const top = Math.max(...L.turns.map(Math.abs));
    need(top <= o.maxTurn, `a joint turns ${(top / DEG).toFixed(1)} degrees, more than ${(o.maxTurn / DEG).toFixed(0)}`);
    need(L.turns.every((v) => v <= -o.leastTurn + 1e-6), 'a joint bends backwards');
    // the links' lower edges close on each other as a joint bends: each edge stands asin(slotUnder / 2 / headR) off the joint's middle line
    need(2 * Math.asin(o.slotUnder / 2 / (o.headR + o.hollow)) - top > 4 * DEG, 'two links meet under a bar at the sharpest joint');
    L.pins.forEach((p, k) => { if (k && p[1] > D.backZ - 0.2 && Math.abs(p[0]) < D.backR + o.headR) failures.push(`bar ${k} sits inside the case back`); });
    need(o.pin0[0] < D.endY + 1.2 && o.pin0[1] + o.up < D.endZ + 0.4 && o.pin0[1] - o.headR > -1, 'the first bar does not sit in the case\'s end');
    need(bandWidth(0) / 2 <= size.flankX(D.endY) + 0.25, 'the first bar is wider than the case\'s end');
    need(Math.abs(bandWidth(L.s[N]) - o.widths.at(-1)) < 0.01, 'the taper is not spent at the clasp');
    const summary = {
      failures, pin0: o.pin0, seam: L.seam.map((v) => +v.toFixed(4)), pins: 2 * L.pins.length, links: 2 * N, length: +(2 * L.length + 2 * o.pin0[0]).toFixed(1),
      maxTurnDeg: +(top / DEG).toFixed(1), widthAtLug: bandWidth(0), widthAtClasp: +bandWidth(L.s[N]).toFixed(2), lastPin: last.map((v) => +v.toFixed(3)),
      widest: +Math.max(...L.pins.map((p) => p[0])).toFixed(2), rough: +L.rough.toFixed(3), turns: L.turns.map((v) => +(-v / DEG).toFixed(1)),
    };
    return { L, claspZ: L.seam[1], failures, summary };
  }

  return { BAND, BRACELET, bandWidth, lengthsOf, solveBand };
};
