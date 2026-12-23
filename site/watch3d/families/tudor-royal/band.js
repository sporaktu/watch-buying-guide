// The Royal's integrated bracelet as numbers: its written figures, the five rows, where each link lies, and the two
// solved halves of the loop. Pure maths (no three.js, no canvas), so node checks it before a link is drawn.
//
// How the real one is laid out [R]: every 6.87 mm there is a steel piece in each outer row and in the centre row, side
// by side with their joints in line; between them, half a link further on, the two slim gold rows bridge the joints.
// So the chain turns twice a pitch: here it is a chain of half-pitch segments, by turns gold (even) and steel (odd).
// Segment 0 is the gold that runs into the slots of the case; the last segment is gold too and runs into the clasp.
//
// The two halves are not alike: 8 steel links on the 12 o'clock half and 6 on the 6 o'clock half [R]. The kit's solver
// shares the bends out by two humps, which left this uneven pair with a sharp corner beside the clasp; so this file has
// its own (drape), which hangs both halves at one depth, so the clasp is level, and changes the bend from joint to joint
// as little as the lengths allow. Where the clasp sits and how deep was searched for the smoothest whole.
import { DEG, widthAt, checkLoop } from '../../kit/loop.js';

/** The part file for one size of the Royal (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, own } = size;

  const BAND = own('band', 'BAND', {
    pitch: 3.435,          // [R] half the 6.87 from steel joint to steel joint
    segments: 17,          // [R] on the 12 o'clock half: 8 steel, 9 gold
    segments6: 13,         // [R] on the 6 o'clock half: 6 steel, 7 gold
    head: 9.05,            // [E] last pin of the 12 o'clock half to the seam (y = 0)...
    head6: 24.05,          // [E] ...and of the 6 o'clock half: the clasp sits off centre. 33.1 between the two last pins [R]
    depth: -38.5,          // [E] z of both last pins
    pin0: [21.79, 0.05],    // [E] (y, z) of the pin inside the case's slot
    heading0: -52 * DEG,   // [R] the first gold leaves close to the case's end facet (60 degrees)
    widthLug: 23.7,        // [R]
    widthClasp: 15.9,      // [R] at the fifth joint, and constant from there to the clasp
    taperOffset: -1.7,     // the taper starts at the first steel link...
    taperLength: 27.5,     // [R] ...and is spent four links on
    taperLinear: 1,
    maxTurn: 24 * DEG,
    leastTurn: 0.5 * DEG,  // no joint is quite straight, and none bends backwards
    claspTilt: 16 * DEG,   // [R] the closed clasp is an arc: each end turns up by this much
    // the links' section
    steelR: 1.5,           // [R] half the thickness, and the radius of a steel link's fully rounded ends (pills, 2.2 : 1)
    steelOver: 0.165,      // [R] the centre of each round end lies this far beyond the link's pin: 0.1 of air between two links
    goldUp: 1.35,          // [R] the gold sits slightly lower than the steel
    goldDown: 1.2,         // [E]
    goldOver: 1.117,       // [R] the gold runs this far beyond its pins (5.67 long), leaving a dark gap of 1.2 with a pin in it
    goldX: 3.43,           // [R] centre line of each gold row
    goldW: 2.2,            // [R]
    rowGap: 0.07,          // [E]
  });

  /** The same figures under the name tools/watch3d-loopcheck.mjs reads. */
  const BRACELET = BAND;

  /** Bracelet width at a distance s along the chain from pin 0. */
  function bandWidth(s, o = BAND) { return widthAt(s, o); }

  /** The five rows at width w, left to right: [{ index, metal, x0, x1 }]. Only the two outer rows taper. */
  function rowsAt(w, o = BAND) {
    const g0 = o.goldX - o.goldW / 2, g1 = o.goldX + o.goldW / 2, h = w / 2, g = o.rowGap;
    return [
      { index: 0, metal: 'steel', x0: -h, x1: -g1 - g },
      { index: 1, metal: 'gold', x0: -g1, x1: -g0 },
      { index: 2, metal: 'steel', x0: -g0 + g, x1: g0 - g },
      { index: 3, metal: 'gold', x0: g0, x1: g1 },
      { index: 4, metal: 'steel', x0: g1 + g, x1: h },
    ];
  }

  /** 'gold' or 'steel': what segment k carries. */
  const metalOf = (k) => (k % 2 ? 'steel' : 'gold');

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
   * One half as a chain of N segments from the case to its last pin at y = head, z = depth, where it runs on into the
   * clasp's arc. The bends make the sum of (change from joint to joint)^2, plus a little of (bend)^2, as small as it gets
   * while the chain ends at that pin with that slope. Same shape of result as the kit's solveLoop, but `turns` are the
   * joints' own bends: the last one is measured against the clasp's end, not against the line between the clasp's pins.
   */
  function drape(o, N, head) {
    const p = o.pitch, SOFT = 0.05, total = Math.PI + o.heading0 - o.claspTilt, on = 2 * o.claspTilt * p / (o.head + o.head6), held = new Set();
    let t = Array(N).fill(total / N);   // bends, clockwise positive; `on` is how the clasp itself bends over one segment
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
          // what one bend does to the sum and to where the last pin lands
          const does = [1, end[1] - pins[k + 1][1], pins[k + 1][0] - end[0]];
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
   * Both halves. half12 is in its own frame, y running from the case towards +12; half6 is solved the same way and is
   * turned half a turn about z when it is built. claspZ is the height of the last pins.
   */
  function solveBand(o = BAND) {
    const failures = [];
    const L12 = drape(o, o.segments, o.head), L6 = drape(o, o.segments6, o.head6);
    for (const [name, L] of [['12 o\'clock half', L12], ['6 o\'clock half', L6]]) {
      failures.push(...checkLoop(L).map(f => `${name}: ${f}`));
      const N = L.pins.length - 1;
      if (Math.abs(widthAt(L.s[N], o) - o.widthClasp) > 0.01) failures.push(`${name}: the taper is not spent at the clasp`);
      L.pins.forEach((p, k) => {
        if (p[1] > D.backZ - o.steelR && Math.abs(p[0]) < D.backR + o.steelR) failures.push(`${name}: pin ${k} sits inside the case back`);
        if (k > 0 && p[1] > D.noseZ - 0.2 && Math.abs(p[0]) < D.endY) failures.push(`${name}: pin ${k} sits inside the case`);
      });
    }
    const dz = L12.seam[1] - L6.seam[1];
    if (Math.abs(dz) > 0.05) failures.push(`the clasp is not level: one half hangs ${dz.toFixed(3)} lower`);
    if (L12.pins.length % 2 || L6.pins.length % 2) failures.push('a half does not end on a gold segment');
    if (o.pitch * 2 - 2 * (o.steelR + o.steelOver) - o.pitch < 0.08) failures.push('neighbouring steel links touch');
    const top = Math.max(...L12.turns.map(Math.abs), ...L6.turns.map(Math.abs));
    const summary = {
      failures,
      pin0: o.pin0,
      seam: L12.seam.map(v => +v.toFixed(4)),
      pins: L12.pins.length + L6.pins.length,
      links: (o.segments - 1) / 2 + (o.segments6 - 1) / 2,
      length: +(L12.length + L6.length).toFixed(1),
      maxTurnDeg: +(top / DEG).toFixed(1),
      widthAtLug: +widthAt(0, o).toFixed(2),
      widthAtClasp: +widthAt(L12.s[o.segments], o).toFixed(2),
      lastPin: L12.pins[o.segments].map(v => +v.toFixed(3)),
      widest: +Math.max(...L12.pins.map(p => p[0]), ...L6.pins.map(p => p[0])).toFixed(2),
    };
    return { L12, L6, claspZ: (L12.seam[1] + L6.seam[1]) / 2, failures, summary };
  }

  return { BAND, BRACELET, bandWidth, rowsAt, metalOf, solveBand };
};
