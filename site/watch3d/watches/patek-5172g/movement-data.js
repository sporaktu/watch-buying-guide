// Where everything in the calibre CH 29-535 PS lies, in mm: read by movement.js and its three parts. No three.js: node loads it and runs checkCalibre().
//
// THE FRAME. u to the right, v up, h towards the eye, as you look at the open back with 6 o'clock UP and the crown on the RIGHT, which is how every one
// of the maker's back pictures stands and how its engraving reads. (0, 0) is the watch's middle. The calibre's group is turned half a turn about X, so
// u = watch x, v = - watch y, and h counts from the calibre's dial side (watch z = D.movementZ) up to 5.35, its highest part, under the back glass.
// Hands that turn clockwise on the dial turn ANTICLOCKWISE here: rotation.z = +angle.
//
// THE PICTURES. bare = the maker's straight picture of the bare calibre, 3840 px, 90.16 px a mm, middle at (1911.8, 1890.2). A part lying k mm lower
// than the bridges shows shifted there by k * 0.145 * (0.6, -0.8) mm: tools/grid.py takes that out when it is told the height. The axes marked [D] come
// from the maker's picture of the dial side, where the pivots are seen through their holes, and agree with the bare picture to 0.1.
export const AXES = {
  centre: [0, 0],                  // stopwatch wheel and, under it, the second wheel
  minute: [8.063, 1.790],          // [D] the 30-minute counter (dial: 3 o'clock)
  fourth: [-7.762, -3.048],        // [D] fourth wheel and on the same arbor the clutch's driving wheel; the clutch lever turns about it too
  clutch: [-5.88, 3.03],           // [R] the wheel the clutch lever carries, standing clear (at zero)
  third: [-4.877, -0.474],         // [D]
  balance: [-1.684, -8.309],       // [D]
  pallet: [-4.214, -7.301],        // [D]
  escape: [-6.745, -6.289],        // [D]
  column: [0, 8.38],               // [R] the column wheel
  hammer: [3.04, 9.91],            // [R] both hammers turn about this one, under the big ruby
  jumper: [10.19, -5.8],           // [R] the minute counter's jumper turns under this ruby
  mid: [7.07, -3.58],              // [R] the minute rocker's or its spring's ruby on the shield bridge
  barrel: [2.642, 7.161],          // [D] below the chronograph works, hardly seen
};
/** Heights [E]: solved from the maker's angled picture (tools/heights.py) to about 0.25, then set in an order in which nothing touches. */
export const H = {
  top: 5.35,
  floor: 1.2,                      // the main plate's pearled floor, under the balance
  rim: [0, 2.9],                   // the main plate's outer ring
  deck: 2.2,                       // the pearled deck at the upper left edge
  low: [2.78, 3.5],                // the striped lower bridge under the stopwatch's works; feet under it where no wheel runs
  bridgeEscape: [2.1, 3.3],        // the escape wheel's bridge, lower left
  pallet: [1.45, 1.95],            // the pallets' little bridge; under it
  fork: [1.24, 1.42], escape: [1.25, 1.37],
  fourth: [1.75, 1.93],            // the fourth wheel, low on the driving wheel's arbor
  third: [2.3, 2.5],
  balance: [2.65, 3.2],            // the balance's rim; its arms 2.8 to 3.0
  spring: [3.35, 3.5], overcoil: 3.85,
  cock: [4.05, 4.5],               // the balance cock (foot down to the floor)
  second: [3.35, 3.55],            // the big gilt wheel under the stopwatch wheel; it passes over the balance's rim
  snail: [4.1, 4.3],               // under the stopwatch wheel
  wheels: [4.35, 4.58],            // driving wheel, clutch wheel and stopwatch wheel run in one plane
  counter: [4.2, 4.38],            // the minute counter's saw-toothed wheel
  hearts: [4.62, 4.88], hammers: [4.64, 4.88],
  clutch: [4.64, 4.85],            // the clutch lever
  levers: [4.45, 4.8],             // the long operating levers along the crown side; the blocking lever
  ratchet: [3.3, 3.6], columns: [3.6, 4.95], cap: [4.98, 5.2],
  cockFourth: [4.88, 5.14],        // the steel cock over the fourth wheel (its foot down to the lower bridges)
  bridges: [4.92, 5.28],           // the three striped upper bridges: PATEK PHILIPPE, 29-535, the shield's
  screw: 5.33,                     // the highest screw heads
};
/** Toothed wheels: teeth [R] counted by the beat of their edge on the bare picture (tools/count.py), tip radius, height of a tooth. */
export const TEETH = {
  driver: { n: 80, r: 3.4, deep: 0.17 },       // 80 read as 79 to 81
  clutch: { n: 73, r: 3.02, deep: 0.16 },
  stop: { n: 160, r: 3.25, deep: 0.1 },        // half the driver's pitch, so that the clutch wheel drops in with little jump: read as 159 to 160
  second: { n: 75, r: 4.5, deep: 0.3 },
  counter: { n: 30, r: 2.35, deep: 0.24 },     // [M] 30 minutes
  third: { n: 66, r: 3.6, deep: 0.28 },        // [R] by its pitch below the driving wheel, to about 2 teeth
  fourth: { n: 72, r: 3.2, deep: 0.2 },        // [R] radius, under the driving wheel on the same arbor; [E] its teeth
  escape: { n: 20, r: 2.32, deep: 0.42 },      // [R] three teeth seen, 36 and 54 degrees apart
};
/** How far the clutch lever turns about the fourth's axis to bring its wheel into the stopwatch wheel (radians, clockwise here). */
export const CLUTCH_SWING = 0.066;
/** The Geneva stripes, one field over every striped bridge [R] tools/stripes.py: width, direction, where an edge lies along the direction square to them. */
export const STRIPE = { width: 2.25, angle: 55, at: 1.0, grain: 95 };
/** The number of the calibre shown in the maker's own pictures of this very watch. */
export const SERIAL = '7234712';

export function checkCalibre(H1 = H) {
  const H0 = { ...H1, floorTop: [0, H1.floor] };
  const bad = [], need = (ok, t) => { if (!ok) bad.push(t); }, dist = (a, b) => Math.hypot(AXES[a][0] - AXES[b][0], AXES[a][1] - AXES[b][1]);
  const T = TEETH;
  for (const [k, v] of Object.entries(H0)) for (const x of [].concat(v)) need(x >= 0 && x <= H0.top, `${k} stands out of the calibre`);
  const over = (a, b, air = 0.02) => need(H0[a][0] - H0[b][1] >= air, `${a} lies in ${b}`);
  over('second', 'balance', 0.1); over('pallet', 'fork'); over('low', 'third'); over('bridgeEscape', 'fourth'); over('third', 'fourth'); over('fork', 'floorTop'); over('snail', 'second'); over('wheels', 'snail'); over('hearts', 'wheels'); over('clutch', 'wheels'); over('cockFourth', 'clutch'); over('bridges', 'hammers'); over('cap', 'columns');
  need(H0.cock[0] - H0.overcoil >= 0.1, 'the balance cock lies on the spring');
  const mesh = (a, b, d) => T[a].r + T[b].r - d;
  const gear = mesh('driver', 'clutch', dist('fourth', 'clutch')); need(gear > 0.03 && gear < 0.17, `driving and clutch wheel overlap by ${gear.toFixed(2)}`);
  const clear = -mesh('clutch', 'stop', dist('clutch', 'centre')); need(clear > 0.1, `the clutch wheel is not clear at zero: ${clear.toFixed(2)}`);
  const [ox, oy] = AXES.fourth, c = Math.cos(-CLUTCH_SWING), s = Math.sin(-CLUTCH_SWING), x = AXES.clutch[0] - ox, y = AXES.clutch[1] - oy;
  const inMesh = mesh('clutch', 'stop', Math.hypot(ox + x * c - y * s, oy + x * s + y * c)); need(inMesh > 0.03 && inMesh < 0.1, `with the clutch in, the teeth overlap by ${inMesh.toFixed(3)}`);
  const fe = dist('fourth', 'escape') - T.fourth.r; need(fe > 0.1 && fe < 0.35, `the fourth wheel misses the escape pinion by ${fe.toFixed(2)}`);
  need(T.stop.n === 2 * T.driver.n, 'stopwatch and driving wheel would not both turn once a minute');
  need(dist('hammer', 'column') > 2.2, 'the column wheel reaches the hammers\' axis');
  return bad;
}
