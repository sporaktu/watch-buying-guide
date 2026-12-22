// Calibre 52011 as numbers: what works.js (plate, train, bridges, balance) and rotor.js (rotor and Pellaton winding) share, mm.
// Marks as in dims.js; the pictures are named in research/watch3d/portugieser-automatic-42.md.
//
// THE FRAME. As you look at the back of the watch with 12 o'clock up: x to the right, y up, the crown at the LEFT (-x). Heights h
// rise towards the viewer; h = 0 is the underside of the mid-case and the world's z is -h. Both files build in this frame, faces
// towards +Z, and index.js turns the whole group over (rotation.y = Math.PI). Angles are clock angles seen from the back: 0 at
// 12 o'clock, growing clockwise; pt(r, deg) turns one into a point.
import { backGlass, D } from './dims.js';

export const pt = (r, deg) => [r * Math.sin(deg * Math.PI / 180), r * Math.cos(deg * Math.PI / 180)];

/** Heights. A part keeps between its own two; nothing else may enter that span over its ground. [E] throughout: no source
 *  gives the calibre's height, and these only have to keep the order the pictures show. */
export const H = {
  plateBottom: -5.3,     // behind the date disc
  plate: -3.35,          // the mainplate's face: perlage, seen round the rim, round the balance and between the bridges
  trainLow: -3.1, trainHigh: -2.35,      // going train's wheels, under the bridges; the barrels' toothed drums too
  ratchetLow: -2.1, ratchetHigh: -1.65,  // the barrels' big ratchet wheels, seen in the barrel bridge's two windows and past its rim
  bridgeLow: -2.2,       // underside of the bridges
  bridgeStep: -1.75,     // their lower outer step, a ledge that runs round outside the lettering
  bridge: -1.15,         // their upper face: rings of Geneva stripes, gold lettering
  balanceLow: -2.75, balanceHigh: -2.15, // the balance's rim
  hairspring: -1.95,
  balanceCock: -1.0,     // top of the balance's cock
  ceramicLow: -1.05, ceramic: -0.6,      // the black ceramic winding wheel stands on the bridges' level
  pawlLow: -1.05, pawl: -0.75,           // the two black pawls, in the ceramic wheel's own plane
  carrierLow: -0.7, carrier: -0.42,      // the grey brushed steel plate that holds the pawls
  rotorLow: -0.25,       // underside of the rotor's arms and hub
  rotor: 0.4,            // the rotor's brushed face
  hub: 0.55,             // the frosted disc on its middle, with the two screws
};

/** Where things are, [R] on atlas-maker.jpg and atlas-sjx.jpg (40 px a mm, the rotor's axis at 800, 800). */
export const AT = {
  balance: [0.07, 13.0], balanceR: 4.45,
  pallet: [2.6, 11.6],
  escape: [5.0, 10.55], escapeR: 2.35,
  fourth: [7.86, 7.53],          // jewel of the wheel under SWISS MADE
  centre: [5.15, 2.65],          // [R] a jewel seen past the rotor's arm on SJX's picture only
  third: [10.2, -0.25],
  barrelL: [-7.5, -9.57], barrelR: [7.45, -9.55],   // the two barrels' jewels, each in a polished sink
  crownWheels: [[0, -6.4], [0, -10.78]],             // the two jewels on the bar between the windows
  ceramic: [-7.9, 1.4], ceramicR: 3.2,
  carrierPivot: [-3.65, 7.6],    // the polished round post the pawl carrier rocks on
  seal: [-10.14, 6.56], sealR: 1.68,                   // PROBUS / IWC / SCAFUSIA in gold on the left bridge
  textR: 13.6,                   // [R] middle of the ring of gold lettering; measure it again on atlas-sjx.jpg
};

export const ROTOR = {
  R: 18.0,               // outside of the weight
  axis: 160.2,           // clock angle of its middle (the gold medallion) on the maker's picture: where it rests
  medallion: 13.87,      // the medallion's centre from the axis
  medallionR: 3.45,
  hubR: 3.25,
};

/** Returns a list of failures, empty when every check holds. */
export function checkCalibre() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  for (const r of [0, 6, 12, 17, 18]) {
    const under = -backGlass(r) - D.backGlassThick, top = r < 4 ? H.hub : H.rotor;
    need(under - top >= 0.25, `only ${(under - top).toFixed(2)} between the rotor and the back's sapphire at r ${r}`);
  }
  need(-H.plateBottom < D.dateDiscZ - 0.2, 'the mainplate reaches the date disc');
  need(H.rotorLow > H.carrier + 0.1 && H.rotorLow > H.ceramic + 0.1 && H.rotorLow > H.bridge + 0.3, 'the rotor does not clear the works');
  need(H.plate < H.trainLow && H.trainLow < H.trainHigh && H.trainHigh < H.bridgeLow, 'the train is out of order');
  need(H.bridgeLow < H.ratchetLow && H.ratchetHigh < H.bridge && H.bridgeStep < H.bridge, 'the bridges are out of order');
  need(H.balanceLow > H.plate + 0.2 && H.hairspring > H.balanceHigh && H.balanceCock > H.hairspring + 0.3, 'the balance is out of order');
  need(H.pawlLow >= H.ceramicLow && H.carrierLow > H.pawl, 'the pawls are out of order');
  need(ROTOR.R < D.backOpenR + 0.3, 'the rotor does not fit the back');
  const d = Math.hypot(AT.balance[0] - AT.escape[0], AT.balance[1] - AT.escape[1]);
  need(d > AT.escapeR + 0.5, 'the escape wheel is on the balance staff');
  return bad;
}
