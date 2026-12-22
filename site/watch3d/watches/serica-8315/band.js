// The Expedition bracelet of the Serica 8315-2 as numbers: a woven steel mesh folded into polished clips, in two parts
// that lie one over the other under the wrist. No three.js here, so tools/watch3d-loopcheck.mjs can run it in node.
// Sources: research/watch3d/serica-8315.md. [M] maker, [P] press, [R] read off a picture, [E] estimate.
//
// How the real one works, and so how this one is laid out:
//   - the 12 o'clock part (called A) runs from its lug right round to the clasp, and lies OUTSIDE where the two overlap;
//   - the 6 o'clock part (called C) runs through the clasp's carriage, which slides along it to set the size, and on
//     INSIDE A, against the wrist, up to a sleeve at its end whose bail (the keeper) goes round the outside of A;
//   - A ends in the signed clasp plate, which hooks on the carriage's cross tube.
// Both follow one closed line in the plane of y and z. Where they overlap, A stands `apart / 2` outside that line and C
// as much inside it.
import { DEG } from '../../kit/loop.js';

export const BRACELET = {
  pitch: 2.96,          // [R] clip to clip: 8 pitches measured on the flat bracelet against its 20 mm end bar
  clipsA: 31,           // [R] clips in the 12 o'clock part, the first partly under the end block
  clipsC: 30,           // [R] clips in the 6 o'clock part, the same, before its sleeve
  firstClip: 0.77,      // [R] how much of the first clip shows beyond the end block
  width: 17.1,          // [R] over the clips; it does not taper [M: "20 mm" is the end bar]
  tab: 1.3,             // [R] width of a clip's lip on the outside, each edge
  clipGap: 0.07,        // [R] line between two clips along the edges
  plate: 2.32,          // [R] a clip's plate against the wrist; the mesh shows in the 0.64 left over
  thick: 1.35,          // [R] a clip from its lips to its plate
  apart: 3.7,           // [R] between the middle lines of the two parts where they overlap
  hinge: [21.7, 0.2],   // [R] y and z of the spring bar, at 12 and (y negative) at 6
  barLength: 2.4,       // [R] the brushed 20 mm bar between the lugs, along the bracelet
  blockGap: 0.12,       // [R] dark line between the bar and the block
  blockAt: 1.2,         // [R] from the spring bar to the near end of the block
  block: 4.35,          // [R] the polished and brushed block after the bar
  blockWidth: 18.1,     // [R]
  blockThick: 2.05,     // [R]
  sleeve: 3.95,         // [R] the sleeve on the end of C
  keeperAt: 1.0,        // [R] the keeper's bar, from the free end of the sleeve
  claspPlate: 9.7,      // [R] signed plate from its lip to the end of its tongue (lip 2.4, plate 5.9, tongue 1.4)
  carriage: 6.4,        // [R] the carriage's tray along C
  tubeAt: 8.3,          // [R] cross tube's axis, from the lip's near end
  a: 34, bottom: -55.8, top: -1, n: 2.35,      // [E] the closed line: |y/a|^n + |(z-mid)/b|^n = 1, round a 193 mm wrist
  maxTurn: 20 * DEG,    // [E] no joint may bend further
};

const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const smooth = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * t * (t * (6 * t - 15) + 10); };

/** The closed line from the 12 o'clock spring bar round to the 6 o'clock one, as points `step` apart. */
function closedLine(B, step = 0.05) {
  const b = (B.top - B.bottom) / 2, mid = (B.top + B.bottom) / 2, raw = [];
  for (let i = 0; i <= 4000; i++) {
    const t = i / 4000 * Math.PI, s = Math.sin(t), c = Math.cos(t);
    raw.push([B.a * Math.abs(s) ** (2 / B.n), mid + b * Math.sign(c) * Math.abs(c) ** (2 / B.n)]);
  }
  // from the spring bar straight to where the line is first touched
  let touch = 0, best = -Infinity;
  for (let i = 0; i < raw.length && raw[i][1] > mid; i++) {
    if (raw[i][0] <= B.hinge[0] + 0.2) continue;
    const slope = (raw[i][1] - B.hinge[1]) / (raw[i][0] - B.hinge[0]);
    if (slope > best) { best = slope; touch = i; }
  }
  const half = [B.hinge.slice(), ...raw.slice(touch)], all = [...half, ...half.slice(0, -1).reverse().map(([y, z]) => [-y, z])];
  const even = [all[0]]; let left = step;
  for (let i = 1; i < all.length; i++) {
    let p = all[i - 1], d = Math.hypot(all[i][0] - p[0], all[i][1] - p[1]);
    while (d >= left && d > 0) { p = lerp(p, all[i], left / d); even.push(p); d -= left; left = step; }
    left -= d;
  }
  return { p: even, step, length: (even.length - 1) * step, touch: half[1] };
}

/** A line that follows `line` at a distance off(s) outside it, with places found by their own length along it. */
function layer(line, off) {
  const n = line.p.length, at = (i) => {
    const a = line.p[Math.max(0, i - 1)], b = line.p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];                 // outwards: left of travel from 12 over the wrist's side
  };
  return line.p.map((q, i) => { const m = at(i), d = off(i * line.step); return [q[0] + m[0] * d, q[1] + m[1] * d]; });
}

/** The point of polyline P first `d` away from q (a straight distance), searching from index i. */
function hop(P, i, q, d) {
  for (let k = i; k < P.length - 1; k++) {
    const e = Math.hypot(P[k + 1][0] - q[0], P[k + 1][1] - q[1]);
    if (e >= d) {
      let lo = 0, hi = 1;
      for (let n = 0; n < 40; n++) { const m = (lo + hi) / 2, x = lerp(P[k], P[k + 1], m); if (Math.hypot(x[0] - q[0], x[1] - q[1]) < d) lo = m; else hi = m; }
      return { i: k, p: lerp(P[k], P[k + 1], hi) };
    }
  }
  return null;
}

/**
 * Everything the bracelet and clasp builders place their parts by. Each piece is { p, q, heading }: the ends of its middle
 * line and the direction from p to q as an angle whose cosine is along +y and sine along +z. Outwards is always to the LEFT
 * of the direction for A and to the RIGHT for C; `out` is that unit vector.
 */
export function solveBand(B = BRACELET) {
  const line = closedLine(B), T = line.length, failures = [], half = B.apart / 2;
  const piece = (p, q, side) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), uy = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l;
    return { p, q, length: l, heading: Math.atan2(uz, uy), out: side > 0 ? [-uz, uy] : [uz, -uy], mid: lerp(p, q, 0.5) };
  };
  // Where the overlap begins and ends depends on where the parts reach, so it is settled in a few rounds.
  let claspS = T * 0.7, keeperS = T * 0.45, out = null;
  for (let round = 0; round < 12; round++) {
    const offA = (s) => half * smooth((s - (keeperS - 12)) / 17);
    const offC = (s) => -half * smooth((claspS + 11 - s) / 13);
    const A = layer(line, offA), Cs = layer(line, offC).reverse();
    const run = (P, side, clips) => {
      let at = hop(P, 0, P[0], B.blockAt);
      const b0 = at.p; at = hop(P, at.i, b0, B.block);
      const block = piece(b0, at.p, side), hidden = lerp(at.p, b0, B.pitch * (1 - B.firstClip) / B.block), pins = [hidden];
      at = { i: hop(P, 0, P[0], B.blockAt + B.block - B.pitch).i, p: hidden };
      for (let k = 0; k < clips; k++) { at = hop(P, at.i, at.p, B.pitch); if (!at) throw new Error('the bracelet is longer than its own loop'); pins.push(at.p); }
      return { block, pins, clips: pins.slice(1).map((q, k) => piece(pins[k], q, side)), end: at };
    };
    const a = run(A, 1, B.clipsA), c = run(Cs, -1, B.clipsC);
    const plateEnd = hop(A, a.end.i, a.end.p, B.claspPlate), sleeveEnd = hop(Cs, c.end.i, c.end.p, B.sleeve);
    if (!plateEnd || !sleeveEnd) throw new Error('the clasp does not fit in the loop');
    const sOf = (P, i) => (P === A ? i : line.p.length - 1 - i) * line.step;
    const plate = piece(a.end.p, plateEnd.p, 1), sleeve = piece(c.end.p, sleeveEnd.p, -1);
    // The carriage lies on C under the cross tube: the place on C nearest to the tube.
    const tube = lerp(plate.p, plate.q, B.tubeAt / B.claspPlate);
    let near = 0, d = Infinity;
    Cs.forEach((q, i) => { const e = Math.hypot(q[0] - tube[0], q[1] - tube[1]); if (e < d) { d = e; near = i; } });
    const k = Math.round(B.carriage / 2 / line.step);
    const carriage = piece(Cs[near - k], Cs[near + k], -1);
    out = { line, A: a, C: c, plate, sleeve, tube, carriage, tubeGap: d, claspS, keeperS };
    const nextClasp = sOf(A, plateEnd.i) - B.claspPlate + B.tubeAt, nextKeeper = sOf(Cs, sleeveEnd.i) + B.keeperAt;
    const move = Math.abs(nextClasp - claspS) + Math.abs(nextKeeper - keeperS);
    claspS = nextClasp; keeperS = nextKeeper;
    if (move < 0.05) break;
    if (round === 11) failures.push(`the overlap did not settle (still moving ${move.toFixed(2)} mm)`);
  }
  // ---- the checks ----
  const turns = (pieces, name) => {
    let max = 0, back = 0;
    for (let i = 1; i < pieces.length; i++) {
      let t = (pieces[i].heading - pieces[i - 1].heading) * (name === 'A' ? -1 : 1);
      while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI;
      max = Math.max(max, t); back = Math.min(back, t);
    }
    if (max > B.maxTurn) failures.push(`part ${name}: a joint turns ${(max / DEG).toFixed(1)} degrees, more than ${(B.maxTurn / DEG).toFixed(0)}`);
    if (back < -6 * DEG) failures.push(`part ${name}: a joint bends backwards by ${(-back / DEG).toFixed(1)} degrees`);
    return { max, back };
  };
  const tA = turns([out.A.block, ...out.A.clips, out.plate], 'A'), tC = turns([out.C.block, ...out.C.clips, out.sleeve], 'C');
  for (const [name, part] of [['A', out.A], ['C', out.C]]) for (const c of part.clips) if (Math.abs(c.length - B.pitch) > 1e-3) { failures.push(`part ${name}: a clip is ${c.length.toFixed(3)} long, not ${B.pitch}`); break; }
  // where the parts overlap the two must not touch
  let air = Infinity;
  for (const x of out.A.clips) for (const y of out.C.clips) air = Math.min(air, Math.hypot(x.mid[0] - y.mid[0], x.mid[1] - y.mid[1]));
  if (air < B.thick + 0.4) failures.push(`the two parts come within ${air.toFixed(2)} mm of each other`);
  const overlap = out.A.clips.filter(c => { const s = Math.min(...out.C.clips.map(d => Math.hypot(c.mid[0] - d.mid[0], c.mid[1] - d.mid[1]))); return s < B.apart + 0.6; }).length;
  if (overlap < 6 || overlap > 22) failures.push(`${overlap} clips overlap: the real one runs from about 8 (longest) to 22 (shortest)`);
  const tilt = Math.abs(Math.abs(out.plate.heading / DEG) - 180);
  const summary = {
    length: out.line.length, overlap, tilt, air, maxTurnDeg: Math.max(tA.max, tC.max) / DEG, backTurnDeg: Math.min(tA.back, tC.back) / DEG,
    blockHeading: -out.A.block.heading / DEG, reach: Math.max(...out.A.pins.map(p => p[0])), low: Math.min(...out.A.pins.map(p => p[1])),
    toCarriage: out.C.clips.findIndex(c => Math.hypot(c.q[0] - out.carriage.p[0], c.q[1] - out.carriage.p[1]) < B.pitch) + 1,
  };
  return { ...out, failures, summary };
}

/** Fills report.bracelet the way the page, the wrist view and tools/watch3d-loopcheck.mjs read it, and passes on failures. */
export function reportBand(report, L, B = BRACELET) {
  const s = L.summary;
  report.bracelet = {
    failures: L.failures, pin0: B.hinge, seam: L.tube, pins: L.A.pins.length + L.C.pins.length, links: L.A.clips.length + L.C.clips.length,
    length: s.length, maxTurnDeg: s.maxTurnDeg, widthAtLug: B.barLength ? 20 : B.width, widthAtClasp: B.width, overlap: s.overlap, claspTiltDeg: s.tilt,
  };
  (report.warnings ||= []).push(...L.failures.map(f => `bracelet: ${f}`));
}
