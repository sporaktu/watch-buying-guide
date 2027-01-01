// Hamilton's H-42 (built on the ETA 7001) as plain numbers: where each part stands, how high, how large, how it turns. No three.js, so node can
// check it. Axes: mm from the middle of the movement, x right and y up AS THE BACK SHOWS IT with 12 up (the crown at the left, -x); h is the
// height toward the back glass, 0 at the bridges' faces. In the watch that is (-x, y) and z = D.dialZ - D.dialThick - D.movementThick - h.
// [S] ETA's sheets (IH 7001, CT 7001). [R] read off two of Hamilton's pictures, each laid flat through its own camera; where both show a part its
// height comes from the two together, good to about 0.03. [E] estimate.
export const DEG = Math.PI / 180;

/** THE STACK. The dial seat is h -2.5 and the bridges' faces h 0: 2.50 in all [S]. */
export const H = {
  regulator: 0.09,        // [S] the regulator stands 0.09 over the bridges; [R] +0.08
  crown: 0.06, core: 0.05,                      // [R] the crown wheel's ring and its core
  ratchetScrew: 0.03, ratchet: 0.01,            // [R]
  eccentric: 0.03, click: 0.02, clickScrew: 0.04,                  // [R] [E] [E]
  band: 0.0, shockRing: 0.0,                    // [R] the regulator's band, the block of the shock setting
  face: 0,                // the three bridges, flat to radius 10.31 [R]; ETA gives 10.0
  lyre: -0.05, capJewel: -0.1,                  // [R]
  jewel: -0.07, bridgeScrew: -0.08,             // [R] every jewel's and screw's top a little under the face
  studHolder: -0.12, stud: -0.14,               // [R]
  slopeEdge: -0.35,       // the bridges' outer edge: 17 degrees from radius 10.31 to 11.45 [S] [R]
  sunk: -0.24,            // [E] the balance bridge's floor under the regulator
  recess: -0.42,          // [E] the floor of the winding wheels' recess
  centre: -0.45,          // [R] the center wheel
  spring: [-0.68, -0.55], // [E] the balance spring
  barrel: -0.7,           // [E] the barrel, under the center wheel
  plate: -0.9,            // [S] the main plate's top: 1.6 over the dial seat
  balance: -0.9,          // [R] the balance's rim
  third: -0.8,            // [E] under the center wheel
  arms: -1.0,             // [E] the balance's arms
  stem: -1.25,            // [S] the stem's middle: 1.25 over the dial seat
  fourth: -1.1,           // [E]
  palletBridge: -1.42, palletScrew: -1.49,      // [R]
  escape: -1.5, fork: -1.6,                     // [E] [R]
  flangeTop: -1.5, flangeLow: -2.05,            // [S] 1.0 and 0.45 over the dial seat
  ledge: -1.45, floor: -1.9,                    // [R] the plate under the balance: its upper floor, with 7001 on it, and the lower one, with V8 and ZH30 (the numbers, in both pictures)
  seat: -2.5,             // [S] where the dial lies
};
export const R = { flat: 10.31, out: 11.45, flange: 11.85, seat: 9.5 };      // [R] [S] [S] [S]: 23.7 across, 19 at the dial seat

export const CENTRE = [0, 0], FOURTH = [0, -6.45], BARREL = [-2.125, 5.684], BALANCE = [6.33, -0.966];      // [S]
export const THIRD = [-1.686, -3.589], ESCAPE = [3.095, -6.542], PALLET = [4.61, -3.93], CROWN = [-5.935, -0.007];      // [R]

/** Jewels [R]: the sink's rim, the stone, the top. */
export const JEWELS = {
  centre: { at: CENTRE, sink: 0.684, stone: 0.466, h: H.jewel, pivot: 0.16 }, fourth: { at: FOURTH, sink: 0.594, stone: 0.446, h: H.jewel, pivot: 0.085 },
  third: { at: THIRD, sink: 0.586, stone: 0.457, h: H.jewel, pivot: 0.085 }, escape: { at: ESCAPE, sink: 0.588, stone: 0.42, h: H.jewel, pivot: 0.075 },
  pallet: { at: PALLET, sink: 0.42, stone: 0.32, h: H.palletBridge - 0.05, pivot: 0.065 },
};
/** Bridge screws [R]: heads 1.48 across in sinks of 1.88. slot: degrees, as in the picture of the loose movement. */
export const SCREW = { r: 0.74, sink: 0.935 };
export const SCREWS = {
  barrel: [{ at: [-8.775, 3.314], slot: 7, sink: 0.915 }, { at: [3.904, 8.261], slot: 45 }], train: [{ at: [-8.272, -3.745], slot: -86 }, { at: [-4.587, -7.792], slot: 43 }, { at: [6.761, -6.924], slot: 13 }],
  balance: [{ at: [7.298, 5.397], slot: 84 }],
};
export const SMALL = { click: { at: [-7.25, 4.75], r: 0.6, slot: -3 }, crown: [{ at: [-5.965, 1.1], r: 0.53, slot: 17 }, { at: [-5.965, -1.03], r: 0.53, slot: 25 }], eccentric: { at: [6.28, 3.58], r: 0.58, slot: 91 },
  pallet: { at: [8.35, -3.04], r: 0.68, slot: 42, sink: 0.78 }, ratchet: { at: BARREL, r: 0.977, slot: -17 } };      // [R]

/** Winding [R]: teeth counted on the unrolled picture. */
export const RATCHET = { tip: 4.0, root: 3.67, teeth: 56, turn: 94.2, collar: 1.17 }, CROWNWHEEL = { tip: 3.06, root: 2.7, teeth: 42, turn: 8, bore: 2.11, core: 2.05 };

/** The train. Radii [R] for the center wheel and the balance, else from the distances between the axes [E]; teeth: 118 counted on the center
 *  wheel [R], the others [E]. They turn at the rates of poseAt, not by these counts. */
export const WHEELS = {
  centre: { at: CENTRE, tip: 3.45, root: 3.17, teeth: 118, rim: 2.5, arms: 4, arm: 0.52, turn: 2, h: H.centre, thick: 0.13 },
  third: { at: THIRD, tip: 2.95, root: 2.76, teeth: 105, rim: 2.42, arms: 4, arm: 0.34, turn: 20, h: H.third, thick: 0.12 },
  fourth: { at: FOURTH, tip: 2.75, root: 2.59, teeth: 96, rim: 2.28, arms: 4, arm: 0.3, turn: 45, h: H.fourth, thick: 0.1 },
  escape: { at: ESCAPE, tip: 2.6, root: 2.22, teeth: 15, rim: 1.95, arms: 4, arm: 0.26, turn: 10, h: H.escape, thick: 0.12 },
};
export const BALANCEWHEEL = { r: 4.75, flat: 4.6, in: 4.4, h: H.balance, thick: 0.4, arms: 3, arm: 0.42, armWide: 0.98, turn: 180 };      // [S] 9.5 across; [R]
export const SPRING = { r0: 0.55, r1: 2.42, turns: 13, last: 2.67, wide: 0.032, from: -128, key: -95.5, stud: -11.5 };      // [R] five coils seen 0.14 apart; [E] the rest
export const SHOCK = { ring: [0.97, 1.2], cap: 0.615 };      // [R]
export const HZ = 3, SWING = 270;              // [S] 21,600 beats an hour; [E] degrees either way

/** Where everything stands at a moment, in degrees, counterclockwise as the back shows it; b is kit beat(date, HZ). Six beats a second; the
 *  small seconds (the fourth wheel) go round once a minute, clockwise from the front, so the other way here; each wheel turns against its neighbor. */
export function poseAt(b) {
  const s = (b.beats + b.step) / (2 * HZ), side = b.beats % 2 ? 1 : -1;
  return { fourth: (s * 6) % 360, third: -(s * 6 / 7.5) % 360, centre: (s * 6 / 60) % 360, escape: -(s * 72) % 360, fork: 5 * side * (2 * b.step - 1), balance: b.swing * SWING };
}

/** The lowest a bridge may reach over a point: what turns under it. */
export function footAt(x, y) {
  const d = (at) => Math.hypot(x - at[0], y - at[1]);
  if (d(BALANCE) < 2.95) return -0.46;
  if (d(CENTRE) < 3.55) return H.centre + 0.05;
  if (d(BARREL) < 5.5) return H.barrel + 0.06;
  if (d(THIRD) < 3.05) return H.third + 0.06;
  return H.plate;
}

export function checkData() {
  const bad = [], need = (ok, t) => { if (!ok) bad.push(t); }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  need(Math.abs(H.face - H.seat - 2.5) < 1e-9 && Math.abs(H.plate - H.seat - 1.6) < 1e-9 && Math.abs(H.stem - H.seat - 1.25) < 1e-9, 'the stack is not ETA\'s 2.5, 1.6 and 1.25');
  // what turns keeps clear of what it passes over: [middle, radius, top, bottom]
  const disc = Object.entries(WHEELS).map(([k, w]) => [k, w.at, w.tip, w.h, w.h - w.thick]);
  disc.push(['barrel', BARREL, 5.38, H.barrel, -1.9], ['balance', BALANCE, BALANCEWHEEL.r, H.balance, H.balance - BALANCEWHEEL.thick], ['spring', BALANCE, 2.8, H.spring[1], H.spring[0]]);
  for (let i = 0; i < disc.length; i++) for (let j = i + 1; j < disc.length; j++) { const [a, pa, ra, ta, la] = disc[i], [b, pb, rb, tb, lb] = disc[j]; if (far(pa, pb) < ra + rb - 0.02 && !(la > tb + 0.01 || lb > ta + 0.01)) bad.push(`the ${a} runs into the ${b}`); }
  need(H.balance - BALANCEWHEEL.thick > H.palletBridge + 0.05, 'the balance touches the pallet bridge');
  need(Math.abs(far(BARREL, CROWN) - (RATCHET.tip + CROWNWHEEL.root + RATCHET.root + CROWNWHEEL.tip) / 2) < 0.2, 'the ratchet and crown wheels do not mesh');
  const t = poseAt({ beats: 360, step: 0, swing: 0 }), u = poseAt({ beats: 2, step: 0, swing: 0 }); need(Math.abs(t.fourth) < 1e-6 || Math.abs(t.fourth - 360) < 1e-6, 'the fourth wheel does not go round in a minute'); need(Math.abs(u.escape + 24) < 1e-6, 'the escape wheel does not take a tooth in two beats');
  return bad;
}
