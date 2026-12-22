// Every shared dimension of the Brew Metric, in millimetres, and the outlines more than one part follows. Pure maths (no
// three.js), so node can run checkDims(). Dial faces +z, 12 o'clock is +y, 3 o'clock is +x, z = 0 is the underside of the
// mid-case; angles on the dial are degrees clockwise from 12.
// Sources: [M] the maker, [P] press, [R] read off the maker's pictures with their cameras solved, [E] estimate;
// research/watch3d/brew-metric.md says how each was read.
export const DEG = Math.PI / 180;

export const D = {
  caseWidth: 36, lugToLug: 41.5, thickness: 10.75,       // [M] [P] [P]

  // --- mid-case
  sideX: 18.0, sideR: 33.8, sideTangentY: 9.4,           // [R] the flank in plan: an arc, then straight to the lug tip
  tipY: 20.75, tipX: 13.05, tipXOut: 13.4,               // [R] the lug tip: the deck's corner, the bevel's foot
  deckZ: 6.43, deckBreakY: 14.1, deckR: 6.2, deckSlopeY: 17.1,   // [R] the deck is level, turns down on a radius, runs straight to the tip
  bevelOut: 0.35, bevelDown: 0.55,                       // [R] the polished bevel between deck and flank
  flankLow: 0.93, flankLowY: 15.5, footY: 18.3, footR: 0.95,     // [R] the flank's lower edge between the lugs; the feet reach z 0
  underIn: 1.0,                                          // [R] the polished bevel under the flank, inwards at 3 o'clock
  slotX: 9.8, slotY: 17.2, slotR: 0.6, slotTop: 2.55,    // [R] [R] [R] [E] the notch between the lugs, open below: half width, its inner wall, corners, roof
  sill: [[20.1, 2.47], [20.72, 2.47], [20.97, 1.4], [20.9, 1.2], [20.1, 1.2]],   // [R] its face, [E] its depth: the brushed bar that closes the notch, [y, z] going
                                                         // round it. On retro-01 it runs from pixel row 2047 to 2063 at 6; at 12 the case hides it from there
  barY: 19.25, barZ: 1.25,                               // [R] [E] the spring bars

  // --- crown and pushers, all on one level
  axisZ: 2.77,                                           // [R]
  crownR: 2.985, crownX0: 18.05, crownX1: 20.42, crownEnd: 20.87, crownFaceR: 2.51,   // [R]
  crownSlots: 15, crownSlotL: 1.65, crownSlotW: 0.53, crownSlotX: 19.36, crownBean: 3.4,   // [R] the slots round it, their middle, and the bean on the end
  pusherR: 2.18, pusherAngle: 30, pusherEnd: [19.33, 11.11], pusherL: 3.0, stemR: 1.55, wellR: 2.5, wellL: 4.1, pusherTravel: 0.7,   // [R]; the well's depth and the travel [E]

  // --- bezel, a cushion as tall as it is wide (cushion() below)
  bezelIn: { a: 16.15, R: 34.6, rc: 5.5 },               // [R] the opening; every other outline of the bezel is an offset of it
  bezelTop: 9.12, bezelFlat: 0.93, bezelBevelOut: 1.40, bezelBevelZ: 7.9, bezelWall: 1.45, bezelFoot: 6.49,  // [R]; the bevel's height [P] photographs
  crystalTop: 9.17, crystalThick: 0.9, crystalBevel: 0.33, crystalGap: 0.06,   // [R]/[E] flat; its edge is a grey band 0.35 to 0.4 wide
  flangeOut: { a: 15.95, R: 34.4, rc: 5.3 }, flangeInR: 14.86, flangeInZ: 8.0, flangeOutZ: 8.12,     // [R] the polished frame between the cushion and the ring

  // --- dial
  dialZ: 6.0, dialR: 13.8,                               // [R]
  ringIn: 13.75, ringOut: 14.8, ringOutZ: 7.86,          // [R] the 1/5-second ring climbs from the dial to the frame
  dotR: 13.09, dotSize: 0.33, dotH: 0.2,                 // [R] [R] [E] the lume dots
  markIn: 9.65, markOut: 12.45, markInShort: 11.45, markW: 1.48, markLume: 0.6, markH: 0.6,          // [R]; the height [E]
  subMinutes: { angle: 292.6, dist: 7.45, r: 4.7 }, subSeconds: { angle: 180, dist: 7.57, r: 3.7 }, subDepth: 0.22,   // [R] [R] [E]
  dateAngle: 136.6, dateR: 11.72, dateLong: 3.5, dateWide: 2.48, dateDepth: 0.35,                      // [R] outside the bevelled frame
  beanAt: [6.18, -0.28], beanH: 2.5,                      // [R] pressed into the dial

  // --- hands: [underside, top]. Dial to crystal is 2.27: read through the crystal, everything stands a little high, so the gaps are true to the picture
  hourZ: [6.68, 6.84], minuteZ: [6.96, 7.12], sweepZ: [7.40, 7.54], subHandZ: [6.14, 6.26],         // [R] to 0.1
  hourL: 8.65, minuteL: 12.65, handW: 1.15, handSlot: 0.38, handTail: 2.7, handColour: 4.8, handLumeEnd: 0.88, hubR: 0.98,   // [R]
  sweepL: 12.77, sweepW: [0.44, 0.15], sweepHub: 0.7, sweepTailW: 0.55, sweepRing: [4.25, 0.75, 0.42],  // [R]
  subHandW: 0.35, subHandHub: 0.6, minuteCounterL: 4.6, secondsL: 3.6,                              // [R]
  pinTop: 7.72,

  // --- back plate, seen from behind
  backZ: -1.58,                                          // [R]
  backEdge: { a: 16.5, b: 16.9, Ra: 34.9, Rb: 34.9, rc: 5.9 }, backEdgeZ: -0.85,                     // [R] where its brushed bevel meets the upright wall
  backRim: { a: 14.8, b: 15.05, Ra: 33.2, Rb: 33.1, rc: 4.5 },          // [R] the polished rim's outer edge
  backChannel: [{ a: 13.92, b: 13.98, Ra: 32.3, Rb: 32.0, rc: 3.8 }, { a: 11.75, b: 11.75, Ra: 30.2, Rb: 29.8, rc: 1.8 }],   // [R] the blasted channel with the wording
  backSunk: 0.12,                                        // [E]
  backScrew: { x: 12.03, y: 13.08, r: 0.88, hole: 1.05 },                // [R]
  backBean: 5.9, backRing: [3.97, 4.48],                 // [R] the bean's height; the polished ring round it
};
D.bodyBottom = 0;

/**
 * A cushion outline: { a, b, Ra, Rb, rc } half width and height, the radius of the left and right sides, of top and bottom, and
 * of the corners. b and Rb default to a and R (or Ra). Returns `4 * (2 * n + m)` points { x, y, nx, ny } anticlockwise from 3
 * o'clock, n steps to half a side and m to a corner: two outlines made with the same n and m pair up point by point.
 */
export function cushion(c, n = 24, m = 16) {
  const a = c.a, b = c.b ?? a, Ra = c.Ra ?? c.R, Rb = c.Rb ?? c.R ?? Ra, rc = c.rc;
  const p = [a - Ra, 0], q = [0, b - Rb], r1 = Ra - rc, r2 = Rb - rc, d = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const k = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(r1 * r1 - k * k), e = [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
  const c1 = [p[0] + k * e[0] - h * e[1], p[1] + k * e[1] + h * e[0]], c2 = [p[0] + k * e[0] + h * e[1], p[1] + k * e[1] - h * e[0]];
  const o = c1[0] + c1[1] > c2[0] + c2[1] ? c1 : c2;                              // the corner's middle
  const t1 = Math.atan2(o[1] - p[1], o[0] - p[0]), t2 = Math.atan2(o[1] - q[1], o[0] - q[0]);
  const quarter = [], at = (cx, cy, r, t) => quarter.push({ x: cx + r * Math.cos(t), y: cy + r * Math.sin(t), nx: Math.cos(t), ny: Math.sin(t) });
  for (let i = 0; i < n; i++) at(p[0], p[1], Ra, t1 * i / n);
  for (let i = 0; i < m; i++) at(o[0], o[1], rc, t1 + (t2 - t1) * i / m);
  for (let i = 0; i <= n; i++) at(q[0], q[1], Rb, t2 + (Math.PI / 2 - t2) * i / n);
  const out = quarter.slice(0, -1);
  const flip = (sx, sy) => ({ x, y, nx, ny }) => ({ x: x * sx, y: y * sy, nx: nx * sx, ny: ny * sy });
  out.push(...quarter.slice().reverse().slice(0, -1).map(flip(-1, 1)), ...quarter.slice(0, -1).map(flip(-1, -1)), ...quarter.slice().reverse().slice(0, -1).map(flip(1, -1)));
  return out;
}
/** The same cushion moved outwards by d (inwards when negative): every radius grows by d, so the band between is d wide all round. */
export const grow = (c, d) => ({ a: c.a + d, b: (c.b ?? c.a) + d, Ra: (c.Ra ?? c.R) + d, Rb: (c.Rb ?? c.R ?? c.Ra) + d, rc: c.rc + d });

// The flank in plan: half the case's width at y (the foot of the upper bevel and the upright face below it).
const TAN = D.sideTangentY / Math.sqrt(D.sideR ** 2 - D.sideTangentY ** 2), XT = D.sideX - D.sideR + Math.sqrt(D.sideR ** 2 - D.sideTangentY ** 2);
export const flankX = (y) => { const v = Math.abs(y); return v <= D.sideTangentY ? D.sideX - D.sideR + Math.sqrt(D.sideR ** 2 - v * v) : XT - TAN * (v - D.sideTangentY); };
/** The flank's outward normal in plan at (x > 0, y): [nx, ny]. */
export const flankN = (y) => { const v = Math.min(Math.abs(y), D.sideTangentY), s = v / D.sideR; return [Math.sqrt(1 - s * s), Math.sign(y) * s]; };
// The deck: the brushed upper face, the same all across the case. Its slope is the tangent, dz/d|y|.
const TURN = Math.asin((D.deckSlopeY - D.deckBreakY) / D.deckR);
export const deck = (y) => {
  const v = Math.abs(y);
  if (v <= D.deckBreakY) return D.deckZ;
  if (v <= D.deckSlopeY) return D.deckZ - D.deckR + Math.sqrt(D.deckR ** 2 - (v - D.deckBreakY) ** 2);
  return D.deckZ - D.deckR * (1 - Math.cos(TURN)) - Math.tan(TURN) * (v - D.deckSlopeY);
};
export const deckSlope = (y) => { const v = Math.abs(y); return v <= D.deckBreakY ? 0 : v <= D.deckSlopeY ? -(v - D.deckBreakY) / Math.sqrt(D.deckR ** 2 - (v - D.deckBreakY) ** 2) : -Math.tan(TURN); };
/** The flank's lower edge at y: level between the lugs, then down in an S to the feet at z 0. */
export const flankFoot = (y) => { const t = Math.min(1, Math.max(0, (Math.abs(y) - D.flankLowY) / (D.footY - D.flankLowY))); return D.flankLow * (1 - t * t * (3 - 2 * t)); };
/** How far the polished bevel under the flank reaches inwards at y (it ends where the foot begins). */
export const underWidth = (y) => D.underIn * flankFoot(y) / D.flankLow;

/** A point at `r` from the middle on the line `deg` clockwise from 12. */
export const polar = (r, deg) => [r * Math.sin(deg * DEG), r * Math.cos(deg * DEG)];

/** Checks that must hold for the head to be a real watch. Returns the failures. */
export function checkDims() {
  const bad = [], need = (ok, t) => { if (!ok) bad.push(t); }, near = (a, b, e) => Math.abs(a - b) <= e;
  need(near(D.crystalTop - D.backZ, D.thickness, 0.02), `thickness ${(D.crystalTop - D.backZ).toFixed(2)}, not ${D.thickness}`);
  need(near(2 * flankX(0), D.caseWidth, 0.01), `width ${(2 * flankX(0)).toFixed(2)}, not ${D.caseWidth}`);
  need(near(2 * D.tipY, D.lugToLug, 0.01), `lug to lug ${(2 * D.tipY).toFixed(2)}, not ${D.lugToLug}`);
  need(near(flankX(D.tipY), D.tipXOut, 0.06), `the flank ends at ${flankX(D.tipY).toFixed(3)}, not at the lug tip's ${D.tipXOut}`);
  need(near(deck(D.tipY), 3.68, 0.08), `the deck ends at z ${deck(D.tipY).toFixed(3)}, read 3.68`);
  const rise = (list, gap, what) => { for (let i = 1; i < list.length; i++) need(list[i][1] - list[i - 1][1] >= gap - 1e-9, `${what}: ${list[i][0]} is ${(list[i][1] - list[i - 1][1]).toFixed(3)} above ${list[i - 1][0]}, under ${gap}`); };
  rise([['back face', D.backZ], ['back edge', D.backEdgeZ], ['underside', 0], ['flank foot', D.flankLow], ['axis', D.axisZ], ['bevel foot', D.deckZ - D.bevelDown], ['deck', D.deckZ], ['bezel foot', D.bezelFoot], ['bezel bevel', D.bezelBevelZ], ['bezel top', D.bezelTop], ['crystal', D.crystalTop]], 0.05, 'heights');
  const under = D.crystalTop - D.crystalThick;
  rise([['dial', D.dialZ], ['counter hands', D.subHandZ[1]], ['hour hand', D.hourZ[0]]], 0.2, 'over the counters');
  rise([['marker tops', D.dialZ + D.markH], ['hour hand', D.hourZ[0]]], 0.06, 'hands');
  rise([['hour hand', D.hourZ[1]], ['minute hand', D.minuteZ[0]]], 0.1, 'hands');
  rise([['minute hand', D.minuteZ[1]], ['centre seconds', D.sweepZ[0]]], 0.1, 'hands');
  rise([['centre pin', D.pinTop], ['crystal', under]], 0.2, 'under the crystal');
  need(under - D.flangeOutZ >= 0.1, `the frame comes within ${(under - D.flangeOutZ).toFixed(3)} of the crystal`);
  need(D.sweepL < D.ringIn && D.minuteL < D.ringIn, 'a hand reaches the ring');
  // the counters, the date and the markers must not run into each other
  const m = polar(D.subMinutes.dist, D.subMinutes.angle), s = polar(D.subSeconds.dist, D.subSeconds.angle);
  need(Math.hypot(m[0] - s[0], m[1] - s[1]) - D.subMinutes.r - D.subSeconds.r > 0.5, 'the counters meet');
  need(D.subMinutes.dist + D.subMinutes.r < D.dotR - D.dotSize - 0.1, 'the minute counter runs under the dots');
  need(D.subSeconds.dist + D.subSeconds.r < D.markInShort, 'the seconds counter runs under the marker at 6');
  need(D.dateR + D.dateLong / 2 < D.dialR, `the date window ends at ${(D.dateR + D.dateLong / 2).toFixed(2)}, outside the dial`);
  // the cushions nest, and the bezel stands inside the case
  const lim = (c) => cushion(c).map(p => Math.hypot(p.x, p.y)), inside = (i, o, gap, t) => { const A = lim(i), B = lim(o); need(A.every((v, k) => B[k] - v >= gap), t); };
  inside(D.flangeOut, D.bezelIn, 0.1, 'the frame is wider than the bezel opening');
  need(cushion(D.flangeOut).every(p => Math.hypot(p.x, p.y) > D.flangeInR + 0.4), 'the frame has no width at its narrowest');
  need(cushion(grow(D.bezelIn, D.bezelWall)).every(p => Math.abs(p.y) > D.deckBreakY || Math.abs(p.x) <= flankX(p.y) - D.bevelOut + 0.05), 'the bezel stands out over the bevel');   // [R] near y 10 its wall runs a hair over the bevel's edge, as on the front picture
  inside(D.backRim, D.backEdge, 0.6, 'the back rim is wider than its edge'); inside(D.backChannel[0], D.backRim, 0.4, 'the back channel cuts the rim'); inside(D.backChannel[1], D.backChannel[0], 1, 'the back channel has no floor');
  need(D.crownX0 > D.sideX && D.axisZ - D.crownR > D.backZ, 'the crown is out of place');
  need(D.slotY < D.barY && D.barY < D.tipY && D.slotTop < deck(D.tipY) - 0.4, 'the slot is out of place');
  return bad;
}
