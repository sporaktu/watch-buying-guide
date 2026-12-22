// Every size of the Citizen Tsuyosa Automatic 40 mm (NJ0151-53M and its sister dials), in millimetres. No three.js here.
// Axes: +Z out of the dial, +Y to 12, +X to 3, z = 0 at the underside of the mid-case. Angles in degrees clockwise from 12.
// Marks: [M] the maker's figure, [P] press, [R] read off a picture (research/watch3d/citizen-tsuyosa.md says which and how),
// [E] an estimate, with its reason.
export const DEG = Math.PI / 180;

export const D = {
  // --- the case, from above -----------------------------------------------------------------------------------------
  caseR: 20.0,          // [M] 40 mm across, without the crown
  lugY: 22.5,           // [P] 45 mm lug to lug; the maker's front picture gives 44.6 to 45
  lugX: 11.35,          // [R] half the case's width at the lugs' tips
  // The outline is a circle of caseR from 3 o'clock to tangentA off it, then the straight tangent down to the tip (flankX below).
  tangentA: 26.1,       // [R] degrees; the straight runs at 0.49 mm across for each mm along
  chamferW: 0.62,       // [R] the polished chamfer along the flank, seen from above...
  chamferH: 1.05,       // [R] ...and its height, from the side
  fallY: 18.75,         // [R] from here to the tip the brushed top falls away in one flat facet...
  tipZ: 4.0,            // [R] ...to this height at |y| = lugY, where the chamfer has narrowed to nothing
  notchHalf: 4.62,      // [M] half the notch for the centre link: Citizen's "lug width" 9.1, and 0.07 of air a side
  notchY: 19.1,         // [R] the notch's inner end
  // --- the case, from the side (z) ------------------------------------------------------------------------------------
  topZ: 7.15,           // [R] the brushed top
  flankZ: 2.5,          // [R] the flank's lower edge between the lugs
  lugZ: 0.95,           // [R] the lugs' flat feet...
  // The underside is turned: flat at flankZ from the drum to footRiseR, then a cone down to lugZ at footR, all circles about the
  // dial's centre (the square-on back picture unwrapped about its centre; the side pictures put both 0.3 further out).
  footRiseR: 21.7, footR: 23.4,   // [R]
  footY1: 21.6,         // [R] the tip's end face leans out from here, at lugZ, to lugY at tipZ
  lowerR: 18.5, lowerR1: 19.7,    // [R] the drum under the flank, brushed round: a steep cone from z = 0 up to flankZ
  // --- bezel, crystal -----------------------------------------------------------------------------------------------------
  grooveR: 18.35,       // [R] the brushed neck between case and bezel...
  bezelZ0: 7.75,        // [R] ...up to the bezel's underside
  bezelR: 18.85,        // [R] the bezel's widest...
  bezelWideZ: 8.35,     // [R] ...down to bezelZ0 as an upright wall, up from here as one polished slope
  bezelInR: 17.35,      // [R] to its inner edge...
  bezelTop: 9.92,       // [R] ...at this height
  glassR: 17.29,        // [R] the sapphire's edge: only a hairline of gasket shows round it; it stands a hair over the bezel
  glassTop: 10.1,       // [M] with backZ: 12.1 mm thick, the lens not counted (the side picture gives 12.1 to the flat crystal)
  glassBevel: 0.4,      // [R] the sapphire's bevelled edge, a pale ring all round in the macros (tbz_8)
  glassUnder: 8.6,      // [E] 1.5 mm thick, so that the rehaut has the 2.3 mm its reflection shows
  glassIndex: 1.77,     // sapphire
  // --- the lens over the date: a round of lensHalfX cut off flat at |y| = lensHalfY ------------------------------------------
  lensX: 10.25, lensHalfX: 2.97, lensHalfY: 2.28,   // [R]
  lensRise: 0.74,       // [R] its crown over the crystal, side pictures (0.72 to 0.76)
  lensWall: 0.36,       // [R] its upright edge
  lensF: 8.6,           // [R] focal length: the date is seen 1.6 times as large
  lensDeep: 0.62,       // [E] seen aslant the real dome holds the date longer than a thin lens would
  // --- the dial's side ------------------------------------------------------------------------------------------------------
  dialZ: 6.25,          // [R] the dial's face: the rehaut's reflection is 2.3 mm tall
  dialR: 15.98,         // [R] visible dial, where the rehaut stands on it
  rehautR: 16.45,       // [R] the rehaut's top edge...
  rehautZ: 8.55,        // [R] ...at the crystal
  dialT: 0.4,           // [E] brass blank [M: brass]
  markIn: 10.55, markOut: 14.65, markW: 1.3, markH: 0.55,   // [R] applied markers: length, width; height [E] from the tilted macro
  markBevel: 0.23,      // [R] facets along both sides and the inner end; the outer end is cut square
  markPair: 0.89,       // [R] at 12 and 6 two of them, their middles this far each side
  mark3In: 13.2,        // [R] the short one at 3
  squareR: 15.37, squareW: 0.74,   // [R] the printed lume squares outside each hour
  trackIn: 14.8, trackOut: 15.65, trackW: 0.13,   // [R] minute strokes
  nameY: 7.1, nameCap: 1.4, nameW: 8.1,           // [R] CITIZEN: baseline, capitals, width
  autoY: -8.1, autoCap: 0.8, autoW: 8.1,          // [R] AUTOMATIC
  dateX: 10.15, dateW: 2.15, dateH: 1.85,         // [R] the window, taken back through the lens
  dateBevel: 0.16,      // [R] its sloped frame, pressed into the dial
  dateNum: 1.45,        // [R] height of the numerals on the disc
  dateDrop: 0.45,       // [E] the disc's face under the dial's
  // --- hands: outlines about their own axis, length to the tip, tail behind it --------------------------------------------------
  hourL: 9.9, hourTail: 2.6, hourW: 1.05, hourLume: [5.0, 9.1],         // [R]
  minuteL: 14.0, minuteTail: 2.55, minuteW: 1.05, minuteLume: [5.95, 13.2],   // [R]
  lumeW: 0.6,           // [R] the slot, square ended, across the ridge
  secondL: 14.1, secondTail: 3.8, secondW0: 0.35, secondW1: 0.15,       // [R] a needle, widest at the hub
  hourHub: 1.1, minuteHub: 0.86, secondHub: 0.6,    // [R] radii
  hourZ: 6.95, minuteZ: 7.4, secondZ: 7.82,         // [R] undersides: the tilted front picture puts the seconds 1.35 to 1.6 over the dial
  handT: 0.26, secondT: 0.12,   // [E] thickness at the ridge
  // --- crown -------------------------------------------------------------------------------------------------------------------
  crownA: 124,          // [R] degrees clockwise from 12: "4 o'clock"; its middle reads 122 to 126 on the maker's front and side pictures
  crownZ: 3.3, crownR: 2.6, crownX0: 18.3, crownX1: 21.4,    // [R] centre height, radius, from the pocket out to its plain polished end
  crownPocketR: 3.0,    // [R] the scoop in the flank round it
  crownTeeth: 30,       // [R]
  // --- the back: a screwed ring with six slots, sapphire ---------------------------------------------------------------------------
  backR: 18.2,          // [R] the ring's wall, just under z = 0
  backRingR: 17.0,      // [R] outside this the ring turns down steeply; inside it the engraved, polished ring...
  backGlassR: 13.25,    // [R] ...as far as the sapphire
  backZ: -2.0,          // [M] with glassTop
  backRimZ: -1.45,      // [R] the engraved ring's outer edge: it rises 0.45 to the glass
  backGlassUnder: -0.85,   // [E] 1.1 mm of sapphire
  backSlots: 6, backSlotW: 2.2,   // [R]
  // --- the movement, Citizen 8210 ------------------------------------------------------------------------------------------------------
  movR: 13.0, movT: 5.67,   // [P] the 82 family: 26 mm (11 1/2 lines) across, 5.67 high
  movTop: 5.85,         // the dial's underside; the rotor's outer face then lies at movTop - movT = 0.18
  beatHz: 3,            // [P] 21,600 an hour
};

/** Half the case's width at y, at the flank: a circle, then its tangent down to the lug's tip. */
export function flankX(y) {
  const a = Math.abs(y), t = D.tangentA * DEG, yT = D.caseR * Math.sin(t);
  if (a <= yT) return Math.sqrt(D.caseR * D.caseR - a * a);
  return D.caseR * Math.cos(t) - Math.tan(t) * (a - yT);
}
/** Height of the brushed top at y: flat, then the lug's facet. */
export function topAt(y) {
  const a = Math.abs(y);
  return a <= D.fallY ? D.topZ : D.topZ - (D.topZ - D.tipZ) * (a - D.fallY) / (D.lugY - D.fallY);
}
/** The chamfer's width (from above) and height at y: even along the case, narrowing to nothing down the lug's facet. */
export function chamferAt(y) {
  const a = Math.abs(y), k = a <= D.fallY ? 1 : Math.max(0, 1 - (a - D.fallY) / (D.lugY - D.fallY));
  return { w: D.chamferW * k, h: D.chamferH * k };
}
/** The underside of the mid-case at (x, y): turned about the centre, then cut off by the leaning end face. */
export function underAt(x, y) {
  const r = Math.hypot(x, y), turned = D.flankZ + (D.lugZ - D.flankZ) * Math.min(1, Math.max(0, (r - D.footRiseR) / (D.footR - D.footRiseR)));
  return Math.max(turned, D.lugZ + (D.tipZ - D.lugZ) * (Math.abs(y) - D.footY1) / (D.lugY - D.footY1));
}
/** The outline of the lens: how far (x, y), from its centre, lies outside it (negative inside). CORNER rounds the cut. */
export const LENS_CORNER = 0.16;
export function lensEdge(x, y) {
  const p = Math.hypot(x, y) - D.lensHalfX + LENS_CORNER, q = Math.abs(y) - D.lensHalfY + LENS_CORNER;
  return Math.min(Math.max(p, q), 0) + Math.hypot(Math.max(p, 0), Math.max(q, 0)) - LENS_CORNER;
}
/** How deep the eye takes something d below the crystal's top to lie, looking in through the sapphire. */
export function lensDepth(z) {
  const d = D.glassTop - z, g = D.glassTop - D.glassUnder;
  return d < g ? d / D.glassIndex : d - g + g / D.glassIndex;
}
export const lensMagnifies = (z) => 1 / (1 - lensDepth(z) / D.lensF);

/** Everything that must hold between the sizes. Returns a list of what does not. */
export function checkDims(o = D) {
  const bad = [], need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (a, b, e, text) => need(Math.abs(a - b) <= e, `${text}: ${a.toFixed(3)}, not ${b}`);
  near(o.glassTop - o.backZ, 12.1, 0.001, 'thickness without the lens');
  near(2 * o.caseR, 40, 0.001, 'width');
  near(2 * o.lugY, 45, 0.001, 'lug to lug');
  near(flankX(o.lugY), o.lugX, 0.12, "the outline's half width at the tips");
  // the stack over the dial, each with air
  const stack = [['dial', o.dialZ], ['markers', o.dialZ + o.markH], ['hour hand', o.hourZ], ['hour hand top', o.hourZ + o.handT], ['minute hand', o.minuteZ],
    ['minute hand top', o.minuteZ + o.handT], ['seconds', o.secondZ], ['seconds top', o.secondZ + o.secondT], ['crystal', o.glassUnder]];
  for (let i = 1; i < stack.length; i++) {
    const air = stack[i][1] - stack[i - 1][1], part = stack[i][0].endsWith(' top') || stack[i][0] === 'markers';
    need(air > (part ? 0 : stack[i][0] === 'crystal' ? 0.2 : 0.099), `${stack[i][0]} stands ${air.toFixed(3)} over ${stack[i - 1][0]}`);
  }
  need(o.minuteL < o.trackOut && o.secondL < o.trackOut, 'a hand reaches past the minute track');
  need(o.trackOut < o.dialR && o.squareR + o.squareW / 2 < o.dialR, 'the track runs under the rehaut');
  need(o.dialR < o.rehautR && o.rehautR < o.glassR && o.glassR < o.bezelInR && o.bezelInR < o.bezelR, 'rehaut, crystal and bezel do not nest');
  need(o.lensX + o.lensHalfX < o.rehautR - 0.2, 'the lens reaches the rehaut');
  need(o.mark3In > o.lensX + o.lensHalfX - 0.1, 'the marker at 3 starts under the lens');
  const m = lensMagnifies(o.dialZ - o.dateDrop);
  need(m > 1.5 && m < 1.75, `the lens enlarges ${m.toFixed(2)} times; the picture shows 1.6`);
  need(o.dateW * m / 2 < o.lensHalfX && o.dateX - o.dateW / 2 > 8, 'the date is wider than its lens');
  // the movement between dial and back
  const rotor = o.movTop - o.movT;
  need(rotor - o.backGlassUnder > 0.3, `the rotor clears the back crystal by ${(rotor - o.backGlassUnder).toFixed(2)}`);
  need(o.movTop <= o.dialZ - o.dialT + 1e-9, 'the dial sits in the movement');
  need(o.movR < o.backGlassR + 0.01 && o.backGlassR < o.backRingR && o.backRingR < o.backR && o.backR < o.lowerR, 'back rings do not nest');
  // the case
  need(o.bezelZ0 > o.topZ && o.bezelR < o.caseR - o.chamferW, 'the bezel overhangs the brushed top');
  need(o.notchY > o.lowerR + 0.2, 'the notch cuts into the drum');
  need(o.lowerR1 > o.lowerR && o.lowerR1 < o.caseR && o.caseR < o.footRiseR && o.footRiseR < o.footR, 'the underside does not nest');
  need(o.crownZ + o.crownR < o.topZ - 0.2 && o.crownZ - o.crownR > 0, 'the crown does not fit the flank');
  need(o.crownX1 > o.caseR + 1 && o.crownX1 < o.caseR + 2.5, 'the crown stands out wrongly');
  return bad;
}
