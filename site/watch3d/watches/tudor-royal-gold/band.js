// The Royal's integrated bracelet as numbers: its written figures, the five rows, where each link lies, and the two
// solved halves of the loop. Pure maths (no three.js, no canvas), so node checks it before a link is drawn.
//
// How the real one is laid out [R]: every 6.87 mm there is a steel piece in each outer row and in the centre row, side
// by side with their joints in line; between them, half a link further on, the two slim gold rows bridge the joints.
// So the chain turns twice a pitch: here it is a chain of half-pitch segments, by turns gold (even) and steel (odd).
// Segment 0 is the gold that runs into the slots of the case; the last segment is gold too and runs into the clasp.
//
// The two halves are not alike: 8 steel links on the 12 o'clock half and 6 on the 6 o'clock half [R], so each half is
// solved with its own share of the bends, and the shapes were searched so both reach the same depth: the clasp is level.
import { DEG, solveLoop, widthAt, checkLoop } from '../../kit/loop.js';
import { D } from './dims.js';

export const BAND = {
  pitch: 3.435,          // [R] half the 6.87 from steel joint to steel joint
  segments: 17,          // [R] on the 12 o'clock half: 8 steel, 9 gold
  segments6: 13,         // [R] on the 6 o'clock half: 6 steel, 7 gold
  head: 13,              // [E] last pin of the 12 o'clock half to the seam (y = 0)...
  head6: 20.1,           // [E] ...and of the 6 o'clock half: the clasp sits off centre. 33.1 between the two last pins [R]
  pin0: [21.79, 0.05],    // [E] (y, z) of the pin inside the case's slot
  heading0: -52 * DEG,   // [R] the first gold leaves close to the case's end facet (60 degrees)
  widthLug: 23.7,        // [R]
  widthClasp: 15.9,      // [R] at the fifth joint, and constant from there to the clasp
  taperOffset: -1.7,     // the taper starts at the first steel link...
  taperLength: 27.5,     // [R] ...and is spent four links on
  taperLinear: 1,
  maxTurn: 24 * DEG,
  shape12: { peak: 0.51, peak2: 0.9285, second: 1.167, base: 0.131, spread: 0.164, spread2: 0.505 },
  shape6: { peak: 0.38, peak2: 0.829, second: 0.042, base: 0.13, spread: 0.426, spread2: 0.43 },
  claspTilt: 4 * DEG,    // [E] the closed clasp is a shallow arc: each end turns up by this much
  // the links' section
  steelR: 1.5,           // [R] half the thickness, and the radius of a steel link's fully rounded ends (pills, 2.2 : 1)
  steelOver: 0.15,       // the centre of each round end lies this far beyond the link's pin: 0.13 of air between two links
  goldUp: 1.35,          // [R] the gold sits slightly lower than the steel
  goldDown: 1.2,         // [E]
  goldOver: 1.117,       // [R] the gold runs this far beyond its pins (5.67 long), leaving a dark gap of 1.2 with a pin in it
  goldX: 3.43,           // [R] centre line of each gold row
  goldW: 2.2,            // [R]
  rowGap: 0.07,          // [E]
};

/** The same figures under the name tools/watch3d-loopcheck.mjs reads. */
export const BRACELET = BAND;

/** Bracelet width at a distance s along the chain from pin 0. */
export function bandWidth(s, o = BAND) { return widthAt(s, o); }

/** The five rows at width w, left to right: [{ index, metal, x0, x1 }]. Only the two outer rows taper. */
export function rowsAt(w, o = BAND) {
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
export const metalOf = (k) => (k % 2 ? 'steel' : 'gold');

/** The clasp's centre line, a shallow arc through the two last pins: z at y, and its slope angle there. */
export function claspLine(y, o = BAND) {
  const yc = (o.head - o.head6) / 2, half = (o.head + o.head6) / 2;
  const R = half / Math.sin(o.claspTilt), z0 = R * Math.cos(o.claspTilt);
  const u = y - yc;
  return { dz: z0 - Math.sqrt(R * R - u * u), angle: Math.asin(u / R) }; // dz is from the pins' own height, negative (down) between them
}

/**
 * Both halves. half12 is in its own frame, y running from the case towards +12; half6 is solved the same way and is
 * turned half a turn about z when it is built. claspZ is the height of the last pins.
 */
export function solveBand(o = BAND) {
  const failures = [];
  const L12 = solveLoop(o, o.shape12);
  const L6 = solveLoop({ ...o, segments: o.segments6, head: o.head6 }, o.shape6);
  for (const [name, L] of [['12 o\'clock half', L12], ['6 o\'clock half', L6]]) {
    failures.push(...checkLoop(L).map(f => `${name}: ${f}`));
    const N = L.pins.length - 1;
    if (-L.turns[N - 1] < o.claspTilt - 0.02) failures.push(`${name}: the last joint bends backwards against the clasp`);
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
