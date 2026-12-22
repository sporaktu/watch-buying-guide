// The head of the Master Control Chronograph Calendar Q4138130 as numbers, mm. Pure maths (no three.js): node checks it.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock +X. z = 0 is the crown's axis.
//
// Where a figure comes from: [M] the maker's page for Q4138130; [P] the press; [R] read off the maker's 8000 px pictures;
// [E] estimate. How they were read, and the scales, are in research/watch3d/jlc-master-control-chronograph-calendar.md:
// front 89.0 px/mm at z = 0 and 90.3 at the dial, back 97.5, side 128.5 along z. The bracelet is in band.js.
export const DEG = Math.PI / 180;

export const D = {
  // ---- totals
  caseD: 40, thick: 12.05, lugWidth: 20,      // [M]
  lugToLug: 47,                               // [P] Monochrome; 47.3 on the front picture

  // ---- the stack, from the crystal down (side picture)
  crystalTopZ: 6.90,          // [R] the dome's top
  bezelTopZ: 5.81,            // [R] the bezel's upper edge, where the crystal comes out
  bezelLowZ: 4.66,            // [R] foot of the bezel's polished slope, top of its upright wall
  caseTopZ: 3.43,             // [R] top of the mid-case, foot of the bezel's wall
  flankLowZ: -2.17,           // [R] lower edge of the brushed flank (at 3 o'clock; it lifts a little towards the lugs)
  caseLowZ: -2.92,            // [R] under the polished chamfer below the flank: the case back starts here
  backWallZ: -4.25,           // [R] foot of the case back's upright wall, where it rounds over
  backTextOutZ: -4.45,        // [R] the lettered cone, outer edge...
  backTextInZ: -4.95,         // [R] ...and inner edge
  backZ: -5.15,               // [R] the back crystal's outer face, the lowest point of the head

  // ---- plan radii (front picture, back picture)
  caseR: 20.0,                // [M] the brushed flank
  bezelR: 19.45,              // [R] the bezel's upright wall
  bezelTopR: 17.95,           // [R] top edge of its slope
  crystalR: 17.65,            // [R] the crystal where it leaves the bezel
  rehautTopR: 17.35, rehautLowR: 16.55,   // [R] the plain steel wall inside, from the flange up to the crystal
  crystalSag: 1.0,            // [R] how far the dome falls from its middle to crystalR
  crystalT: 1.3,              // [E] its thickness
  backWallR: 19.0,            // [R] the case back at its joint with the case (back.js draws the waist and the roll below it)
  backRoundR: 17.7,           // [R] the end of its rounded polished shoulder
  backTextOutR: 17.55, backTextInR: 14.75,  // [R] the lettered cone
  backCrystalR: 14.45,        // [R] the back crystal
  backWindowR: 12.65,         // [R] the clear opening the movement shows through
  backCrystalT: 1.2,          // [E]
  backScrew: { at: 12.78, r: 0.88 },  // [R] four, at (+-12.78, +-12.78); r is the scoop they lie in

  // ---- lugs (front picture for x and y, side picture for z). Top right one; the rest are mirror images.
  // These are the first readings, for the checks and for the parts that meet the lugs; case.js draws from finer ones of its own.
  // Outer outline from where it leaves the round case to the tip, [x, y]
  lugOuter: [[16.4, 11.5], [15.2, 13.2], [14.1, 15.0], [13.35, 16.8], [12.9, 18.2], [12.55, 19.6], [12.25, 21.2], [12.1, 22.1], [11.85, 22.65], [11.35, 23.2], [10.7, 23.42], [10.0, 23.5]],
  lugInX: 10.0,               // [M] half the 20 mm between the lugs
  // The top line seen from the side, [y, z]: polished, falling to the tip
  lugTop: [[14.4, 3.43], [17.0, 3.4], [19.0, 2.35], [20.9, 1.05], [21.9, 0.0], [22.6, -1.0], [23.05, -2.0], [23.35, -3.0], [23.5, -3.9]],
  // The edge between the polished bevel and the brushed flank, [y, z]
  lugBevel: [[14.4, 3.43], [15.4, 3.0], [17.5, 2.0], [19.4, 1.0], [20.8, 0.0], [21.6, -1.0], [22.1, -2.0], [22.45, -3.0], [22.65, -3.9]],
  // The underside, [y, z]
  lugUnder: [[13.0, -2.12], [15.0, -2.15], [16.6, -2.3], [18.4, -2.6], [19.7, -3.0], [21.0, -3.45], [21.8, -3.9], [23.5, -3.9]],

  // ---- crown, pushers, correctors
  crown: { r: 2.7, x0: 20.2, x1: 22.0, capR: 2.28, capX: 22.55, markW: 3.5 },   // [R] fluted barrel, stepped polished cap, JL cut in it
  // Pushers: a block with a slightly round outer face; its axis leaves the centre at 26.6 degrees from 3 o'clock
  pusher: { deg: 26.6, reach: 21.5, wide: 4.75, z: 0.55, tall: 3.25, travel: 0.7 },   // [R] tall is along z
  corrector: { r: 1.02, z: 0.95, right: 4.35, left: 9.9 },   // [R] y of the two on the right flank and [P, sjx-side-1] the two on the left

  // ---- the dial (front picture, 90.3 px/mm)
  dialZ: 2.90,                // [E] the sunray field's face
  dialR: 14.70,               // [R] its edge, a fine bright step
  flangeZ0: 3.05, flangeZ1: 3.30,   // [E] the pulsometer flange, inner and outer edge
  flangeR0: 14.75, flangeR1: 16.5,  // [R]
  flangeLineR: 15.05,         // [R] the black circle that carries its scale
  pulseR: 15.75,              // [R] middle of its figures
  trackMajor: [13.25, 14.40], trackMinor: [14.08, 14.36],   // [R] 6 degrees and 1.5 degrees apart
  dotR: 14.05, dot: 0.36,     // [R] four round lume plots, black ring included
  sub: { x: 7.03, y: 0, r: 5.0 },        // [R] running seconds at -x, the 30-minute counter at +x
  moon: { y: -7.86, r: 5.02, ringR: 3.78 },   // [R] date ring round the moon phase
  windows: { x0: -3.75, x1: 3.74, y0: 4.65, y1: 7.02, in: [[-3.47, -0.21], [0.22, 3.48]], iy0: 4.87, iy1: 6.85 },   // [R] one frame, two openings
  twelve: { x0: -1.08, x1: 1.50, y0: 10.35, y1: 13.05 },   // [R] the applied 12
  emblem: { w: 1.82, y: 8.85 },          // [R] applied JL, its foot
  word: { w: 9.0, x: 0.03, y: 7.72 },    // [R] printed wordmark, its letters' feet
  marker: { tip: 10.73, out: 13.90, wide: 0.86, shortTip: 12.15, shortOut: 13.50, h: 0.42 },   // [R] eight long, two short (3 and 9); h [E]

  // ---- the hands' stack. Under / over, mm. [E], in this order on the real watch
  subHand: [3.30, 3.45], dateHand: [3.30, 3.45],
  hourHand: [3.75, 4.02], minuteHand: [4.16, 4.43], chronoHand: [4.56, 4.69], chronoHubZ: 4.92,
  hourL: 9.75, minuteL: 13.7, chronoL: 14.1, chronoTail: 5.95, subL: 4.5, subTail: 1.75, dateL: 4.25, dateTail: 1.75,   // [R]

  // ---- the movement, calibre 759: 6.85 mm thick [M]; what shows through the back
  movementR: 12.9,            // [E] a little over the window, so its edge never shows
  rotorR: 12.45,              // [R] 12.62 on the picture, less because it stands nearer the camera
  rotorZ: [-3.75, -3.35],     // [E] the rotor's plate, outer face first; its heavy rim goes to rotorRimZ
  rotorRimZ: -2.95,
  bridgeZ: -3.05,             // [E] the striped bridge's face
  deckZ: -2.80,               // [E] the outer plate's face, one step down
  plateZ: -1.30,              // [E] the mainplate seen in the openings
  movementTopZ: 2.45,         // [E] under the dial
};

/** The crystal's faces at a radius: { top, under }. */
export function crystalAt(r) {
  const R = (D.crystalR ** 2 + D.crystalSag ** 2) / (2 * D.crystalSag), top = D.crystalTopZ - (R - Math.sqrt(R * R - r * r));
  return { top, under: top - D.crystalT };
}
/** Angle in degrees for a pulse of `rate` beats a minute counted over 30 beats: 30 beats last 1800 / rate seconds. */
export const pulseDeg = (rate) => 10800 / rate;

export const HANDS = ['subHand', 'dateHand', 'hourHand', 'minuteHand', 'chronoHand'];

/** Every figure that must agree with another. Returns the failures, for report.warnings. */
export function checkDims(d = D) {
  const bad = [], need = (ok, t) => { if (!ok) bad.push(t); }, near = (a, b, e, t) => need(Math.abs(a - b) <= e, `${t}: ${a.toFixed(3)}, not ${b}`);
  near(d.crystalTopZ - d.backZ, d.thick, 0.005, 'the stack does not add up to the maker\'s thickness');
  near(d.caseR * 2, d.caseD, 0.005, 'case diameter');
  near(d.lugInX * 2, d.lugWidth, 0.005, 'lug width');
  near(d.lugOuter.at(-1)[1] * 2, d.lugToLug, 0.3, 'lug to lug');
  const down = ['crystalTopZ', 'bezelTopZ', 'bezelLowZ', 'caseTopZ', 'flankLowZ', 'caseLowZ', 'backWallZ', 'backTextOutZ', 'backTextInZ', 'backZ'];
  down.forEach((k, i) => i && need(d[k] < d[down[i - 1]], `${k} is not under ${down[i - 1]}`));
  const inward = ['caseR', 'bezelR', 'bezelTopR', 'crystalR', 'rehautTopR', 'rehautLowR', 'flangeR1', 'flangeLineR', 'flangeR0', 'dialR'];
  inward.forEach((k, i) => i && need(d[k] < d[inward[i - 1]], `${k} is not inside ${inward[i - 1]}`));
  const back = ['backWallR', 'backRoundR', 'backTextOutR', 'backTextInR', 'backCrystalR', 'backWindowR', 'rotorR'];
  back.forEach((k, i) => i && need(d[k] < d[back[i - 1]], `${k} is not inside ${back[i - 1]}`));
  // The hands: 0.1 of air between any two that cross, 0.2 under the crystal at the hand's own tip.
  const order = [['subHand', 'hourHand'], ['dateHand', 'hourHand'], ['hourHand', 'minuteHand'], ['minuteHand', 'chronoHand']];
  for (const [a, b] of order) need(d[b][0] - d[a][1] >= 0.1 - 1e-9, `only ${(d[b][0] - d[a][1]).toFixed(2)} between ${a} and ${b}`);
  need(d.subHand[0] - d.dialZ >= 0.1, 'the small hands touch the dial');
  need(d.hourHand[0] - (d.dialZ + d.marker.h) >= 0.1, 'the hour hand touches a marker');
  for (const [k, l] of [['hourHand', d.hourL], ['minuteHand', d.minuteL], ['chronoHand', d.chronoL]]) need(crystalAt(l).under - d[k][1] >= 0.2, `${k} is ${(crystalAt(l).under - d[k][1]).toFixed(2)} under the crystal at its tip`);
  need(crystalAt(0).under - d.chronoHubZ >= 0.2, 'the centre hub touches the crystal');
  need(d.sub.x * 2 > d.sub.r * 2 && Math.hypot(d.sub.x, d.moon.y) > d.sub.r + d.moon.r, 'two sub-dials overlap');
  need(d.chronoL < d.dialR && d.minuteL < d.dialR, 'a hand is longer than the dial');
  // The movement: the rotor clears the back crystal and the bridge under it.
  need(d.rotorZ[0] - (d.backZ + d.backCrystalT) >= 0.1, 'the rotor touches the back crystal');
  need(d.bridgeZ - d.rotorZ[1] >= 0.1, 'the rotor touches the bridge');
  need(d.bridgeZ < d.deckZ && d.deckZ < d.plateZ && d.plateZ < d.movementTopZ && d.movementTopZ < d.dialZ, 'the movement\'s levels are out of order');
  near(d.movementTopZ - d.rotorZ[0], 6.85, 0.75, 'movement thickness against the maker\'s 6.85');
  return bad;
}
