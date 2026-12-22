// Shared dimensions of the Studio Underd0g 01SERIES Watermel0n (Gen3), 01WMB, mm. Sources: research/watch3d/studio-underd0g-watermel0n.md.
// [M] maker, [P] press, [R] read off a named picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// No three.js here: node loads this file to run checkDims().
//
// THE BACK. Seen from behind with 12 o'clock up, the crown is on the LEFT (checked on Monochrome's picture of this watch's back: the
// minute counter's wheel lies towards the crown). Everything behind the dial (back.js, movement.js) is drawn as you look at the back,
// x to the right and y up, facing +Z, in a group that index.js turns half a turn about Y. In that group a height H towards the viewer is
// the world's z = -H.

export const D = {
  // --- mid-case (case.js) ---
  bandR: 19.0,          // [R] the brushed band, a little inside the bezel (side picture)
  bandTop: 4.25,        // [R] 5.09 on the first generation's side picture, less the 0.7 the third lost [P], fitted to the 10.1 below
  lugX: 10.15,          // [R] inner faces of the lugs, x = +-10.15: a 20 mm strap [M]
  lugTipY: 22.25,       // [M] 44.5 lug to lug
  barY: 20.4,           // [E] spring bar's axis...
  barZ: 0.75,           // [E]
  barR: 0.75,           // [E]
  // --- bezel (bezel.js): all polished, a wall and one facet over it ---
  bezelR: 19.25,        // [M] 38.5 across, the widest circle of the watch
  bezelZ0: 4.33,        // [R] a hairline gap over the band, then the upright wall...
  bezelBreakZ: 6.28,    // [R] ...to this edge, then the facet leans in...
  bezelTop: 7.35,       // [P] ...to its top: 10.1 with the back and without the crystal
  bezelTopR: 18.35,     // [R]
  // --- crystal: domed sapphire, inside and out (bezel.js) ---
  glassR: 18.05,        // [R] where it leaves the bezel (side picture: 18.03)
  glassWallZ: 8.35,     // [E] its side rises, leaning in slightly, to here...
  glassShoulderR: 16.6, // [R] ...and rolls over by here on to the dome
  glassShoulderZ: 9.25, // [E]
  glassTop: 10.15,      // [M] 12.9 over all
  glassThick: 1.5,      // [E]
  // --- crown and pushers (crown.js) ---
  crownZ: 2.45,         // [E] the stem's height: 2.3 over the dial side of a 5.85 movement
  crownR: 3.2,          // [R] 6.4 over the flutes, maker's photo
  crownX0: 19.85,       // [R] its inner face...
  crownX1: 23.0,        // [R] ...and its outer one
  pusherDeg: 26.1,      // [R] each pusher's middle, this far above and below 3 o'clock, square to the radius
  pusherW: 5.2,         // [R] along the case
  pusherH: 2.9,         // [R] front to back, on the side picture 0.6 of its width
  pusherR: 20.75,       // [R] its outer face, at rest, from the centre
  pusherZ: 2.2,         // [E]
  pusherTravel: 0.55,   // [E]
  // --- dial (dial.js): a textured plate below, and a smooth layer over it that carries the ring and the minute counter ---
  plateZ: 5.0,          // [E] face of the pink plate
  ringZ: 5.38,          // [E] face of the green ring and of the green minute counter
  secondsZ: 4.86,       // [E] the small seconds' floor, sunk in the pink plate
  plateSeenR: 14.38,    // [R] the ring layer's inner edge
  brightR: 14.93,       // [R] from that edge to here the ring is a brighter green, with the pale dashed minute track in it
  railR0: 14.97,        // [R] the tachymeter's rails: the middle of the inner line...
  railR1: 15.43,        // [R] ...and of the outer
  ringR: 17.15,         // [R] where the dial meets the steel ring under the crystal
  subX: 7.85,           // [R] centres of both sub-dials: 7.84 and 7.85 on two fronts, 7.8 to 7.9 between the arbors of the movement
  counterR: 5.66,       // [R] edge of the green minute counter, at +subX
  secondsR: 4.38,       // [R] outer edge of the small seconds' recess, at -subX
  seedR: 13.12,         // [R] middle of the seeds
  // --- hands (hands.js): height of each hand's highest flat, and how far it reaches from its axis ---
  smallHandZ: 5.8,      // [E] both sub-dials' hands
  hourZ: 6.3, minuteZ: 6.7, chronoZ: 7.1, capZ: 7.35,   // [E] the shadows on the maker's photo say the stack is tall
  hourLen: 10.0, minuteLen: 15.05, chronoLen: 15.2, chronoTail: 4.3,   // [R]
  secondsLen: 3.4, counterLen: 5.1,                     // [R]
  hubR: 1.24,           // [R] the hour hand's round foot
  // --- case back (back.js), z below 0 ---
  backR: 18.0,          // [R] outer edge of the screwed back
  backDishR: 16.05,     // [R] its outer slope is hollow, from backR in to here...
  backFlatR: 13.95,     // [R] ...then the flat ring with the engraving, in to here...
  backGlassR: 13.5,     // [R] ...and a bright bevel down to the glass
  backZ: -2.75,         // [P] 10.1 with bezelTop: the flat ring, the lowest point of the watch
  backGlassZ: -2.6,     // [E] the flat sapphire's outer face, a hair inside the chamfer round it
  backGlassThick: 1.1,  // [E]
  backTextR: 15.05,     // [R] middle of the letters
  backTextCap: 1.06,    // [R]
  backTurn: 26,         // [R] the first of the six key slots, degrees clockwise from 12 as seen from behind; the back screws on, so another watch's sits otherwise
  // --- movement (movement.js) ---
  moveR: 15.45,         // [P] 30.9 to 31.3 across
  moveFace: 4.6,        // [P] its dial side, z: 5.85 thick...
  moveTop: -1.25,       // [P] ...to its highest part, the jewels of the chronograph bridge
  moveK: 0.986,         // [R] work/movement-points.json is scaled to a 31.3 plate; times this it meets subX
  moveH0: 2.15,         // [R] height H in the turned group = moveK x h - moveH0, h the heights of movement-points.json
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const along = (table, v) => {      // straight between the points of a [v, w] table
  if (v <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) if (v <= table[i][0]) { const [a, p] = table[i - 1], [b, q] = table[i]; return p + (q - p) * (v - a) / (b - a); }
  return table[table.length - 1][1];
};
// The lug from the side [R], Worn & Wound's side picture at 41.8 px a mm where the lugs are: [|y|, how far under the band's top].
const LUG_TOP = [[12.6, 0], [14, 0.1], [16.2, 0.5], [18.6, 1.33], [20.3, 2.2], [21.4, 3.1], [21.95, 4.0], [22.25, 5.3]];
const LUG_UNDER = [[12.9, 0], [16.2, -0.17], [18.6, -0.6], [20.3, -1.0], [21.9, -1.35], [22.25, -1.4]];
/** Height of the lug's top edge at |y|: the band's top, then a quickening fall to the tip. */
export const lugTop = (y) => D.bandTop - along(LUG_TOP, Math.abs(y));
/** Its underside: level with the band's, then down below it. */
export const lugUnder = (y) => along(LUG_UNDER, Math.abs(y));

/** Outside of the front crystal: height at radius r. */
export function glassOuter(r) {
  const a = Math.abs(r), R = D.glassShoulderR, sag = D.glassTop - D.glassShoulderZ;
  if (a <= R) return D.glassTop - sag * (a / R) ** 2;
  const u = clamp01((a - R) / (D.glassR - R));
  return D.glassWallZ + (D.glassShoulderZ - D.glassWallZ) * Math.sqrt(Math.max(0, 1 - u * u)) - 2 * sag / R * (a - R) * (1 - u);
}
/** Its underside, domed too. */
export const glassInner = (r) => glassOuter(Math.min(Math.abs(r), 16.4) * 0.985) - D.glassThick;

/** The tachymeter, base 1000: the clock angle of a speed, 3600 / v seconds after 12. */
export const speedDeg = (v) => 21600 / v;
/** Its figures: standing on the ring, tops outward; tops inward; and set along the radius, read from the centre outwards. [R] */
export const SPEEDS = { out: [60, 55, 80, 70], in: [120, 110, 100, 90], spoke: [400, 360, 320, 300, 280, 260, 240, 220, 200, 180, 170, 160, 150, 140, 130] };
/** Its lines [R]: every speed that has one, read off the unrolled ring; the figured ones are thicker, and so are the bold ones. */
export const TICKS = [
  59, 58, 57, 56, 55, 400, 360, 340, 320, 300, 280, 260, 250, 240, 230, 220, 210, 200, 190, 185, 180, 175, 170, 165, 160, 155, 150, 145, 140, 135, 130, 125,
  120, 118, 116, 114, 112, 110, 108, 106, 104, 102, 100, 98, 96, 94, 92, 90, 89, 88, 87, 86, 85, 84, 83, 82, 81, 80, 79, 78, 77, 76, 75, 74, 73, 72, 71, 70,
  69, 68, 67, 66, 65, 64, 63, 62, 61, 60];

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  const near = (a, b, by, text) => need(Math.abs(a - b) <= by, `${text} is ${a.toFixed(2)}, not ${b}`);
  near(D.glassTop - D.backZ, 12.9, 0.05, 'the thickness');
  near(D.bezelTop - D.backZ, 10.1, 0.05, 'the thickness without the crystal');
  near(2 * D.bezelR, 38.5, 0.05, 'the diameter');
  near(2 * D.lugTipY, 44.5, 0.1, 'lug to lug');
  near(D.moveFace - D.moveTop, 5.85, 0.1, 'the movement\'s height');
  need(D.bandR < D.bezelR && D.bezelTopR < D.bezelR && D.glassR < D.bezelTopR, 'band, bezel and crystal are out of order');
  need(D.bandTop < D.bezelZ0 && D.bezelZ0 < D.bezelBreakZ && D.bezelBreakZ < D.bezelTop, 'the bezel\'s heights are out of order');
  need(D.bezelTop < D.glassWallZ && D.glassWallZ < D.glassShoulderZ && D.glassShoulderZ < D.glassTop, 'the crystal\'s heights are out of order');
  need(D.moveFace < D.secondsZ && D.secondsZ < D.plateZ && D.plateZ < D.ringZ - 0.2, 'movement, small seconds, plate and ring are out of order');
  need(D.plateSeenR < D.brightR && D.brightR < D.railR0 && D.railR0 < D.railR1 && D.railR1 < D.ringR && D.ringR < D.glassR, 'the dial\'s rings are out of order');
  need(D.subX + D.counterR < D.plateSeenR && D.subX - D.counterR > D.hubR, 'the minute counter meets the ring or the hub');
  need(D.subX - D.secondsR > D.hubR, 'the small seconds meet the hub');
  need(D.seedR + 0.5 < D.plateSeenR, 'the seeds reach the ring');
  need(D.counterLen < D.counterR && D.secondsLen < D.secondsR, 'a small hand is too long');
  need(D.smallHandZ - D.ringZ >= 0.2, 'the counter\'s hand touches the counter');
  need(D.hourZ - D.smallHandZ >= 0.35 && D.minuteZ - D.hourZ >= 0.3 && D.chronoZ - D.minuteZ >= 0.3 && D.capZ > D.chronoZ, 'the hands are too close');
  need(glassInner(0) - D.capZ >= 0.3 && glassInner(D.minuteLen) - D.minuteZ >= 0.3 && glassInner(D.chronoLen) - D.chronoZ >= 0.3, 'a hand touches the crystal');
  need(D.minuteLen < D.ringR && D.chronoLen < D.ringR, 'a hand reaches the steel ring');
  need(D.crownX0 > D.bezelR && D.crownX1 > D.crownX0, 'the crown is not clear of the bezel');
  need(D.pusherR - D.pusherTravel > D.bezelR + 0.3, 'a pushed pusher goes under the bezel');
  need(D.pusherZ + D.pusherH / 2 < D.bandTop && D.pusherZ - D.pusherH / 2 > 0, 'a pusher is out of the band');
  need(D.crownX0 * Math.sin(D.pusherDeg * Math.PI / 180) - D.pusherW / 2 > D.crownR + 0.5, 'crown and pusher collide');
  need(D.barY - D.bandR > 1.2 && D.lugTipY - D.barY > D.barR + 0.6, 'the spring bar is not in the lug, or the strap has no room');
  need(lugTop(D.barY) - D.barZ > D.barR + 0.3 && D.barZ - lugUnder(D.barY) > D.barR + 0.3, 'the spring bar is not inside the lug');
  need(D.backGlassR < D.backFlatR && D.backFlatR < D.backDishR && D.backDishR < D.backR && D.backR < D.bandR, 'the back\'s rings are out of order');
  need(D.moveTop - (D.backGlassZ + D.backGlassThick) >= 0.2, 'the movement touches the back\'s glass');
  need(D.moveR < D.bandR - 2, 'the movement does not fit the case');
  return bad;
}
