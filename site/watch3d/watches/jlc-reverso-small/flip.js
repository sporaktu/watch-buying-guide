// How the Reverso's case slides out of its carriage, turns over and seats itself again: where it stands at every moment, a check that it
// clears the carriage all the way, and the state the reader drives. No three.js: node runs the check.
//
// The way was read off the maker's two press pictures of the case half turned (work in research/watch3d/jlc-reverso-small.md): both fit one hinge line,
// parallel to 12-6, 9.2 mm from the case's middle on its 9 o'clock side and over the middle of the carriage. The strokes follow from that:
//   out   the case slides towards 3 o'clock until its studs stand over the carriage's middle
//   over  it turns half a turn about them, its crown rising first
//   home  it slides on the same way until it is seated, its plain back up and its crown at 9
// The way back is the same strokes in reverse.
import { D, sectionZ } from './dims.js';

export const TIMES = { out: 0.75, over: 1.5, home: 0.75 };   // [E] seconds
export const TOTAL = TIMES.out + TIMES.over + TIMES.home;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), soft = (t) => t * t * (3 - 2 * t), unit = (t) => Math.min(1, Math.max(0, t));

/** Where the case is at t, from 0 (seated, dial up) to 1 (seated, back up): its middle's x and z in the watch's axes, and its turn in radians. */
export function pose(t, d = D) {
  const s = unit(t) * TOTAL, a = soft(unit(s / TIMES.out)), b = ease(unit((s - TIMES.out) / TIMES.over)), c = soft(unit((s - TIMES.out - TIMES.over) / TIMES.home));
  const turn = Math.PI * b, hinge = d.hingeX * (a + c - 1);
  return { x: hinge + d.hingeX * Math.cos(turn), z: d.midZ + d.hingeX * Math.sin(turn), turn, hinge };
}

/** Failures of the way from end to end: the case must clear the carriage's floor and plate, and be seated in the middle at both ends. */
export function checkFlip(d = D) {
  const bad = [], rim = [];
  for (let i = -106; i <= 106; i++) { const x = (i / 106) * d.halfW, z = sectionZ(x); rim.push([x, z], [x, -z]); }
  for (let i = 0; i <= 8; i++) { const z = d.crownR * (i / 4 - 1); rim.push([d.crownX1, z], [d.crownX0, z]); }
  const floor = (x) => { const a = Math.abs(x); return a <= d.floorX ? d.floorTop : a <= d.floorEdge ? d.floorTop + (d.floorEdgeZ - d.floorTop) * (a - d.floorX) / (d.floorEdge - d.floorX) : a <= d.plateX ? d.floorEdgeZ : -Infinity; };
  let least = Infinity, at = 0;
  for (let k = 0; k <= 400; k++) {
    const p = pose(k / 400, d), c = Math.cos(p.turn), s = Math.sin(p.turn);
    for (const [x, z] of rim) { const X = p.x + x * c - z * s, Z = p.z + x * s + z * c, room = Z - floor(X); if (room < least) { least = room; at = k / 400; } }
  }
  if (!(least >= 0.05)) bad.push(`the case comes ${least.toFixed(3)} mm from the carriage at ${at.toFixed(2)} of its way`);
  for (const t of [0, 1]) { const p = pose(t, d); if (Math.abs(p.x) > 1e-6 || Math.abs(p.z - d.midZ) > 1e-6) bad.push(`the case is not seated at ${t}: x ${p.x.toFixed(3)}, z ${p.z.toFixed(3)}`); }
  return { failures: bad, least: +least.toFixed(3), at };
}

/**
 * The reader's switch. at: where it is, 0 to 1. press() sends the case to the other side; pressed while it moves, it stops there, and the next
 * press sends it on. step(dt) moves it and returns true when it has moved. still: it jumps instead (a frozen clock, reduced motion).
 */
export function makeFlip({ at = 0, still = false } = {}) {
  let t = unit(at), goal = t >= 0.5 ? 1 : 0, going = false;
  return {
    get at() { return t; },
    get going() { return going; },
    press() {
      if (still) { t = t >= 0.5 ? 0 : 1; goal = t; return; }
      if (going) { going = false; return; }
      if (t === goal) goal = 1 - goal;
      going = true;
    },
    step(dt) {
      if (!going) return false;
      const d = dt / TOTAL;
      if (Math.abs(goal - t) <= d) { t = goal; going = false; } else t += Math.sign(goal - t) * d;
      return true;
    },
  };
}
